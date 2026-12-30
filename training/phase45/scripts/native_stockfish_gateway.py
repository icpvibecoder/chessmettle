#!/usr/bin/env python3
"""ChessAnvil Phase 45 optional native Stockfish gateway.

This is an owned, bounded reference service for deployment *outside* ICP
canisters. It intentionally does not provision infrastructure, store PGNs, or
accept browser-embedded secrets. Put it behind a trusted same-origin reverse
proxy/session-auth layer, or bind it to loopback for local validation.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import queue
import re
import subprocess
import threading
import time
from dataclasses import dataclass
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import chess

UCI_RE = re.compile(r"^[a-h][1-8][a-h][1-8][qrbn]?$")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def path_fingerprint(path: str | None) -> str | None:
    if not path:
        return None
    return hashlib.sha256(path.encode("utf-8")).hexdigest()[:16]


def reconstruct_board(context: dict[str, Any]) -> tuple[chess.Board, str]:
    fen = context.get("fen")
    if not isinstance(fen, str):
        raise ValueError("context.fen is required")
    target = chess.Board(fen)
    origin = context.get("origin")
    moves = context.get("movesUci") or []
    if not isinstance(moves, list) or any(not isinstance(x, str) or not UCI_RE.match(x) for x in moves):
        raise ValueError("movesUci must contain valid UCI moves")

    if origin == "startpos":
        board = chess.Board()
        position_prefix = "position startpos"
    elif origin == "fen" and isinstance(context.get("baseFen"), str):
        board = chess.Board(context["baseFen"])
        position_prefix = f"position fen {context['baseFen']}"
    else:
        # Exact six-field current FEN is still valid, but pre-position
        # repetition cannot be reconstructed.
        return target, f"position fen {fen}"

    for uci in moves:
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise ValueError(f"illegal move in supplied history: {uci}")
        board.push(move)
    if board.fen() != target.fen():
        raise ValueError("base position + moves do not reconstruct current FEN")
    suffix = f" moves {' '.join(moves)}" if moves else ""
    return board, f"{position_prefix}{suffix}"


@dataclass
class EngineIdentity:
    name: str
    options: dict[str, str]
    net: str | None


class UciProcess:
    def __init__(self, binary: Path, hard_timeout_s: float):
        self.binary = binary
        self.hard_timeout_s = hard_timeout_s
        self.proc = subprocess.Popen(
            [str(binary)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        self.lines: queue.Queue[str] = queue.Queue()
        self.reader = threading.Thread(target=self._reader, daemon=True)
        self.reader.start()

    def _reader(self) -> None:
        assert self.proc.stdout is not None
        for line in self.proc.stdout:
            self.lines.put(line.rstrip("\n"))

    def send(self, command: str) -> None:
        if self.proc.poll() is not None:
            raise RuntimeError("Stockfish process exited unexpectedly")
        assert self.proc.stdin is not None
        self.proc.stdin.write(command + "\n")
        self.proc.stdin.flush()

    def read_until(self, predicate, timeout_s: float) -> list[str]:
        deadline = time.monotonic() + min(timeout_s, self.hard_timeout_s)
        output: list[str] = []
        while time.monotonic() < deadline:
            try:
                line = self.lines.get(timeout=min(0.1, max(0.01, deadline - time.monotonic())))
            except queue.Empty:
                continue
            output.append(line)
            if predicate(line):
                return output
        raise TimeoutError("UCI response deadline exceeded")

    def close(self) -> None:
        try:
            if self.proc.poll() is None:
                self.send("quit")
                self.proc.wait(timeout=1.0)
        except Exception:
            try:
                self.proc.kill()
            except Exception:
                pass


def parse_identity(lines: list[str]) -> EngineIdentity:
    name = "Stockfish"
    options: dict[str, str] = {}
    net: str | None = None
    for line in lines:
        if line.startswith("id name "):
            name = line[8:].strip() or name
        elif line.startswith("option name "):
            body = line[len("option name "):]
            option_name = body.split(" type ", 1)[0].strip()
            options[option_name] = line
            if option_name == "EvalFile":
                match = re.search(r"\bdefault\s+([^\s]+)", line)
                if match:
                    net = match.group(1)
    return EngineIdentity(name=name, options=options, net=net)


def parse_info(lines: list[str]) -> dict[str, Any]:
    best_move = None
    best_info: dict[str, Any] = {}
    for line in lines:
        if line.startswith("bestmove "):
            parts = line.split()
            best_move = parts[1] if len(parts) > 1 and parts[1] != "(none)" else None
        if not line.startswith("info ") or " score " not in line or " pv " not in line:
            continue
        parts = line.split()
        try:
            depth = int(parts[parts.index("depth") + 1]) if "depth" in parts else 0
        except Exception:
            depth = 0
        if depth < best_info.get("depth", -1):
            continue
        result: dict[str, Any] = {"depth": depth}
        for key, out_key in (("nodes", "nodes"), ("nps", "nps"), ("tbhits", "tbHits")):
            if key in parts:
                try:
                    result[out_key] = int(parts[parts.index(key) + 1])
                except Exception:
                    result[out_key] = None
        score_idx = parts.index("score")
        if score_idx + 2 < len(parts):
            kind = parts[score_idx + 1]
            try:
                value = int(parts[score_idx + 2])
            except ValueError:
                value = None
            result["scoreCpSideToMove"] = value if kind == "cp" else None
            result["mateSideToMove"] = value if kind == "mate" else None
        pv_idx = parts.index("pv")
        result["pv"] = parts[pv_idx + 1:]
        best_info = result
    best_info.setdefault("pv", [])
    best_info.setdefault("scoreCpSideToMove", None)
    best_info.setdefault("mateSideToMove", None)
    best_info.setdefault("depth", None)
    best_info.setdefault("nodes", None)
    best_info.setdefault("nps", None)
    best_info.setdefault("tbHits", None)
    best_info["bestMove"] = best_move or (best_info["pv"][0] if best_info["pv"] else None)
    return best_info


class Gateway:
    def __init__(self, binary: Path, max_jobs: int, max_timeout_ms: int, max_movetime_ms: int, max_threads: int, max_hash_mb: int, syzygy_path: str | None):
        self.binary = binary
        self.binary_sha256 = sha256_file(binary)
        self.max_timeout_ms = max_timeout_ms
        self.max_movetime_ms = max_movetime_ms
        self.max_threads = max_threads
        self.max_hash_mb = max_hash_mb
        self.syzygy_path = syzygy_path
        self.slots = threading.BoundedSemaphore(max_jobs)
        self.identity = self._probe_identity()

    def _probe_identity(self) -> EngineIdentity:
        uci = UciProcess(self.binary, 10)
        try:
            uci.send("uci")
            lines = uci.read_until(lambda line: line == "uciok", 8)
            return parse_identity(lines)
        finally:
            uci.close()

    def health(self) -> dict[str, Any]:
        return {
            "schema": 1,
            "ready": True,
            "engineName": self.identity.name,
            "binarySha256": self.binary_sha256,
            "net": self.identity.net,
            "supportedOptions": sorted(self.identity.options),
            "syzygy": {
                "configured": bool(self.syzygy_path),
                "pathFingerprint": path_fingerprint(self.syzygy_path),
            },
        }

    def search(self, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        if not self.slots.acquire(blocking=False):
            return HTTPStatus.TOO_MANY_REQUESTS, {"error": "native queue full"}
        started = time.monotonic()
        uci: UciProcess | None = None
        try:
            context = payload.get("context") or {}
            board, position_command = reconstruct_board(context)
            requested_identity = payload.get("identity") or {}
            requested_sha = requested_identity.get("artifactSha256")
            if isinstance(requested_sha, str) and requested_sha and requested_sha.lower() != self.binary_sha256.lower():
                return HTTPStatus.CONFLICT, {"error": "configured native artifact checksum does not match gateway binary"}

            timeout_ms = max(250, min(self.max_timeout_ms, int(payload.get("timeoutMs") or self.max_timeout_ms)))
            budget = payload.get("budget") or {}
            movetime_ms = max(100, min(self.max_movetime_ms, int(budget.get("moveTimeMs") or 1000), timeout_ms - 50))
            threads = max(1, min(self.max_threads, int(budget.get("threads") or 1)))
            hash_mb = max(16, min(self.max_hash_mb, int(budget.get("hashMb") or 64)))
            search_moves = payload.get("searchMoves") or []
            if not isinstance(search_moves, list):
                raise ValueError("searchMoves must be a list")
            legal_roots = {move.uci() for move in board.legal_moves}
            search_moves = list(dict.fromkeys(search_moves))[:12]
            if any(not isinstance(move, str) or move not in legal_roots for move in search_moves):
                raise ValueError("searchMoves contains an illegal root move")

            uci = UciProcess(self.binary, timeout_ms / 1000 + 2)
            uci.send("uci")
            handshake = uci.read_until(lambda line: line == "uciok", min(8, timeout_ms / 1000))
            identity = parse_identity(handshake)
            applied: list[str] = []

            def apply(name: str, value: Any) -> None:
                if name not in identity.options:
                    return
                command = f"setoption name {name} value {value}"
                uci.send(command)
                applied.append(command)

            apply("Hash", hash_mb)
            apply("Threads", threads)
            apply("MultiPV", 1)
            apply("UCI_LimitStrength", "false")
            apply("Skill Level", 20)
            apply("UCI_ShowWDL", "true")
            if self.syzygy_path:
                apply("SyzygyPath", self.syzygy_path)

            uci.send("isready")
            uci.read_until(lambda line: line == "readyok", min(8, timeout_ms / 1000))
            uci.send(position_command)
            go = "go"
            if search_moves:
                go += " searchmoves " + " ".join(search_moves)
            go += f" movetime {movetime_ms}"
            uci.send(go)
            lines = uci.read_until(lambda line: line.startswith("bestmove "), timeout_ms / 1000)
            parsed = parse_info(lines)

            if parsed["bestMove"] and parsed["bestMove"] not in legal_roots:
                raise RuntimeError("native Stockfish emitted an illegal root move")
            elapsed_ms = max(0, round((time.monotonic() - started) * 1000))
            response = {
                "readiness": "pass",
                "engineName": identity.name,
                "net": identity.net,
                **parsed,
                "elapsedMs": elapsed_ms,
                "supportedOptions": sorted(identity.options),
                "appliedOptions": applied,
                "syzygy": {
                    "configured": bool(self.syzygy_path),
                    "pathFingerprint": path_fingerprint(self.syzygy_path),
                },
                "notes": [
                    "Native Stockfish ran outside ICP on explicitly configured infrastructure.",
                    "No position or PGN was persisted by this gateway.",
                ],
            }
            return HTTPStatus.OK, response
        except (ValueError, chess.InvalidMoveError) as exc:
            return HTTPStatus.BAD_REQUEST, {"error": str(exc)}
        except TimeoutError as exc:
            return HTTPStatus.GATEWAY_TIMEOUT, {"error": str(exc)}
        except Exception as exc:
            return HTTPStatus.INTERNAL_SERVER_ERROR, {"error": f"native worker failed: {exc}"}
        finally:
            if uci is not None:
                uci.close()
            self.slots.release()


class Handler(BaseHTTPRequestHandler):
    gateway: Gateway
    trusted_proxy_header: str
    require_trusted_proxy: bool

    def log_message(self, fmt: str, *args: Any) -> None:
        # Metadata only. Do not log request bodies/FEN/PGNs.
        print(f"[phase45-native] {self.address_string()} {fmt % args}")

    def _authorized(self) -> bool:
        if not self.require_trusted_proxy:
            return self.client_address[0] in {"127.0.0.1", "::1"}
        value = self.headers.get(self.trusted_proxy_header)
        return bool(value and value.strip())

    def _write_json(self, status: int, body: dict[str, Any]) -> None:
        data = json.dumps(body, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("cache-control", "no-store")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:  # noqa: N802
        if self.path != "/health":
            self._write_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
            return
        if not self._authorized():
            self._write_json(HTTPStatus.UNAUTHORIZED, {"error": "trusted gateway authentication required"})
            return
        self._write_json(HTTPStatus.OK, self.gateway.health())

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/phase45/native/stockfish/search":
            self._write_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
            return
        if not self._authorized():
            self._write_json(HTTPStatus.UNAUTHORIZED, {"error": "trusted gateway authentication required"})
            return
        try:
            length = int(self.headers.get("content-length", "0"))
            if length <= 0 or length > 256_000:
                raise ValueError("invalid request size")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or payload.get("schema") != 1:
                raise ValueError("unsupported request schema")
        except Exception as exc:
            self._write_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        status, body = self.gateway.search(payload)
        self._write_json(status, body)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--stockfish", default=os.getenv("PHASE45_STOCKFISH_BIN"))
    parser.add_argument("--host", default=os.getenv("PHASE45_NATIVE_HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.getenv("PHASE45_NATIVE_PORT", "8765")))
    parser.add_argument("--max-jobs", type=int, default=int(os.getenv("PHASE45_NATIVE_MAX_JOBS", "1")))
    parser.add_argument("--max-timeout-ms", type=int, default=int(os.getenv("PHASE45_NATIVE_MAX_TIMEOUT_MS", "120000")))
    parser.add_argument("--max-movetime-ms", type=int, default=int(os.getenv("PHASE45_NATIVE_MAX_MOVETIME_MS", "90000")))
    parser.add_argument("--max-threads", type=int, default=int(os.getenv("PHASE45_NATIVE_MAX_THREADS", "8")))
    parser.add_argument("--max-hash-mb", type=int, default=int(os.getenv("PHASE45_NATIVE_MAX_HASH_MB", "1024")))
    parser.add_argument("--syzygy-path", default=os.getenv("PHASE45_SYZYGY_PATH"))
    parser.add_argument("--trusted-proxy-header", default=os.getenv("PHASE45_TRUSTED_PROXY_HEADER", "X-Phase45-User"))
    parser.add_argument("--allow-loopback-no-proxy", action="store_true")
    args = parser.parse_args()

    if not args.stockfish:
        parser.error("--stockfish or PHASE45_STOCKFISH_BIN is required")
    binary = Path(args.stockfish).resolve()
    if not binary.is_file() or not os.access(binary, os.X_OK):
        parser.error(f"Stockfish binary is not executable: {binary}")
    if args.host not in {"127.0.0.1", "::1", "localhost"} and args.allow_loopback_no_proxy:
        parser.error("--allow-loopback-no-proxy is only safe on loopback")

    gateway = Gateway(
        binary=binary,
        max_jobs=max(1, min(16, args.max_jobs)),
        max_timeout_ms=max(1000, min(300000, args.max_timeout_ms)),
        max_movetime_ms=max(500, min(240000, args.max_movetime_ms)),
        max_threads=max(1, min(128, args.max_threads)),
        max_hash_mb=max(16, min(16384, args.max_hash_mb)),
        syzygy_path=args.syzygy_path,
    )
    Handler.gateway = gateway
    Handler.trusted_proxy_header = args.trusted_proxy_header
    Handler.require_trusted_proxy = not args.allow_loopback_no_proxy
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(json.dumps({"status": "ready", "bind": f"{args.host}:{args.port}", **gateway.health()}))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
