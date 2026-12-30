import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CriticalMomentTag } from "@/lib/intelligence/subjective-evidence";
import {
  createOtbGame,
  readOtbGames,
  upsertOtbGame,
} from "@/lib/preparation/otb-companion";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, MapPinned, Save } from "lucide-react";
import { useMemo, useState } from "react";

const TAGS: { id: CriticalMomentTag; label: string }[] = [
  { id: "unsure", label: "Unsure" },
  { id: "surprised", label: "Surprised" },
  { id: "calculated-deeply", label: "Calculated deeply" },
  { id: "intuitive-move", label: "Intuitive" },
  { id: "forgot-preparation", label: "Forgot prep" },
  { id: "couldnt-find-plan", label: "No plan" },
  { id: "time-pressure", label: "Time pressure" },
];

export function OtbCompanionPanel({
  onGameSaved,
}: { onGameSaved?: () => void }) {
  const [opponent, setOpponent] = useState("");
  const [pgn, setPgn] = useState("");
  const [priorities, setPriorities] = useState("");
  const [refresh, setRefresh] = useState("");
  const [criticalNotes, setCriticalNotes] = useState("");
  const [calculationNotes, setCalculationNotes] = useState("");
  const [planNotes, setPlanNotes] = useState("");
  const [tags, setTags] = useState<CriticalMomentTag[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const games = useMemo(() => {
    void version;
    return readOtbGames();
  }, [version]);

  const toggle = (tag: CriticalMomentTag) =>
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  const save = () => {
    try {
      const game = createOtbGame({
        pgn,
        opponent,
        preGamePriorities: priorities
          .split(/\n|,/)
          .map((item) => item.trim())
          .filter(Boolean),
        repertoireRefresh: refresh
          .split(/\n|,/)
          .map((item) => item.trim())
          .filter(Boolean),
        criticalTags: tags,
        criticalNotes,
        calculationNotes,
        planNotes,
      });
      upsertOtbGame(game);
      setLastSavedId(game.id);
      setVersion((value) => value + 1);
      onGameSaved?.();
      setNotice(
        "OTB game saved locally with source provenance. Capture Recall Before Reveal on the analysis page before running Stockfish.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not save this OTB game.",
      );
    }
  };

  return (
    <section className="surface-forged rounded-sm p-5">
      <div className="flex items-start gap-3">
        <MapPinned className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
        <div>
          <p className="label-eyebrow">OTB Companion</p>
          <h3 className="mt-1 font-display text-xl font-bold uppercase">
            Carry the same learning loop over the board
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Prepare priorities before the game, capture memory immediately after
            it, then move the PGN into Recall Before Reveal and Stockfish
            review. Everything in this panel stays device-local.
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <label className="text-sm" htmlFor="otb-opponent">
          <span className="label-eyebrow">Opponent</span>
          <Input
            id="otb-opponent"
            className="mt-2"
            value={opponent}
            onChange={(event) => setOpponent(event.target.value)}
            maxLength={80}
          />
        </label>
        <label className="text-sm" htmlFor="otb-priorities">
          <span className="label-eyebrow">Pre-game priorities</span>
          <Input
            id="otb-priorities"
            className="mt-2"
            value={priorities}
            onChange={(event) => setPriorities(event.target.value)}
            placeholder="Defend first, manage clock, avoid early simplification"
          />
        </label>
        <label className="text-sm lg:col-span-2" htmlFor="otb-refresh">
          <span className="label-eyebrow">Repertoire refresh</span>
          <Input
            id="otb-refresh"
            className="mt-2"
            value={refresh}
            onChange={(event) => setRefresh(event.target.value)}
            placeholder="Lines/structures to refresh before the round"
          />
        </label>
        <label className="text-sm lg:col-span-2" htmlFor="otb-pgn">
          <span className="label-eyebrow">Post-game PGN</span>
          <Textarea
            id="otb-pgn"
            className="mt-2 min-h-32 font-mono text-xs"
            value={pgn}
            onChange={(event) => {
              setPgn(event.target.value);
              setLastSavedId(null);
            }}
            maxLength={120000}
            placeholder="Enter or paste the OTB game PGN"
          />
        </label>
        <label className="text-sm" htmlFor="otb-critical">
          <span className="label-eyebrow">Critical moments</span>
          <Textarea
            id="otb-critical"
            className="mt-2"
            value={criticalNotes}
            onChange={(event) => setCriticalNotes(event.target.value)}
            placeholder="Where did you feel the game turn?"
          />
        </label>
        <label className="text-sm" htmlFor="otb-calculation">
          <span className="label-eyebrow">Calculation notes</span>
          <Textarea
            id="otb-calculation"
            className="mt-2"
            value={calculationNotes}
            onChange={(event) => setCalculationNotes(event.target.value)}
            placeholder="What lines did you calculate?"
          />
        </label>
        <label className="text-sm lg:col-span-2" htmlFor="otb-plan">
          <span className="label-eyebrow">Plan notes</span>
          <Textarea
            id="otb-plan"
            className="mt-2"
            value={planNotes}
            onChange={(event) => setPlanNotes(event.target.value)}
            placeholder="What plan were you following?"
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {TAGS.map((tag) => (
          <Button
            key={tag.id}
            type="button"
            size="sm"
            variant={tags.includes(tag.id) ? "default" : "outline"}
            onClick={() => toggle(tag.id)}
          >
            {tag.label}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={save} disabled={!pgn.trim()}>
          <Save aria-hidden="true" /> Save OTB evidence
        </Button>
        <Link
          to="/analysis"
          onClick={() => {
            if (typeof window !== "undefined" && pgn.trim()) {
              window.sessionStorage.setItem(
                "chessanvil.analysis.pgn",
                pgn.trim(),
              );
              if (lastSavedId)
                window.sessionStorage.setItem(
                  "chessanvil.analysis.otb-id",
                  lastSavedId,
                );
            }
          }}
          className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:bg-secondary"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Recall +
          analyze
        </Link>
        <span className="text-xs text-muted-foreground">
          {games.length} OTB game{games.length === 1 ? "" : "s"} stored.
        </span>
      </div>
      {notice ? (
        <output className="mt-3 block text-xs text-primary" aria-live="polite">
          {notice}
        </output>
      ) : null}
    </section>
  );
}
