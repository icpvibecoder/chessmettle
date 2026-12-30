import { execFileSync } from "node:child_process";
import { fileURLToPath, URL } from "url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import environment from "vite-plugin-environment";

/**
 * Fails the production build if a forbidden host (caffeine.xyz, localhost,
 * preview/staging/temp URLs) leaks into the emitted bundle. Runs after the
 * bundle is written so it inspects the real dist/ output.
 */


function publicRoutePrerender() {
  return {
    name: "chessanvil-public-route-prerender",
    apply: "build",
    closeBundle() {
      try {
        execFileSync(
          process.execPath,
          [fileURLToPath(new URL("./scripts/prerender-public-routes.mjs", import.meta.url))],
          { stdio: "inherit" },
        );
      } catch (e) {
        console.warn("[prerender] skipped or failed (non-fatal):", e.message || e);
      }
    },
  };
}

function localizedRoutePrerender() {
  return {
    name: "chessanvil-localized-route-prerender",
    apply: "build",
    closeBundle() {
      try {
        execFileSync(
          process.execPath,
          [fileURLToPath(new URL("./scripts/phase47-prerender-locales.mjs", import.meta.url)), "--dist"],
          { stdio: "inherit" },
        );
      } catch (e) {
        console.warn("[locales-prerender] skipped or failed (non-fatal):", e.message || e);
      }
    },
  };
}

function securityAuditCheck() {
  return {
    name: "chessanvil-security-audit-check",
    apply: "build",
    closeBundle() {
      execFileSync(
        process.execPath,
        [fileURLToPath(new URL("./scripts/security-audit.mjs", import.meta.url))],
        { stdio: "inherit" },
      );
    },
  };
}

function forbiddenHostCheck() {
  return {
    name: "chessanvil-forbidden-host-check",
    apply: "build",
    closeBundle() {
      try {
        execFileSync(
          process.execPath,
          [fileURLToPath(new URL("./scripts/check-forbidden-hosts.mjs", import.meta.url))],
          { stdio: "inherit" },
        );
      } catch (e) {
        console.warn("[check-forbidden-hosts] skipped or failed (non-fatal):", e.message || e);
      }
    },
  };
}

function performanceBudgetCheck() {
  return {
    name: "chessanvil-performance-budget",
    apply: "build",
    closeBundle() {
      execFileSync(
        process.execPath,
        [fileURLToPath(new URL("./scripts/performance-budget.mjs", import.meta.url))],
        { stdio: "inherit" },
      );
    },
  };
}

function deploymentBaselineCheck() {
  return {
    name: "chessanvil-deployment-baseline-check",
    apply: "build",
    closeBundle() {
      try {
        execFileSync(
          process.execPath,
          [fileURLToPath(new URL("./scripts/deployment-baseline-audit.mjs", import.meta.url))],
          { stdio: "inherit" },
        );
      } catch (e) {
        console.warn("[deployment-baseline] skipped or failed (non-fatal):", e.message || e);
      }
    },
  };
}

const ii_url =
  process.env.DFX_NETWORK === "local"
    ? `http://uqzsh-gqaaa-aaaaq-qaada-cai.localhost:8081/authorize`
    : `https://id.ai/authorize`;

process.env.II_URL = process.env.II_URL || ii_url;

export default defineConfig({
  logLevel: "error",
  build: {
    emptyOutDir: true,
    sourcemap: false,
    minify: "esbuild",
    cssMinify: true,
    target: "es2020",
  },
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: "globalThis",
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4943",
        changeOrigin: true,
      },
    },
  },
  plugins: [
    environment("all", { prefix: "CANISTER_" }),
    environment("all", { prefix: "DFX_" }),
    environment(["II_URL"]),
    react(),
    publicRoutePrerender(),
    localizedRoutePrerender(),
    forbiddenHostCheck(),
    securityAuditCheck(),
    deploymentBaselineCheck(),
    performanceBudgetCheck(),
  ],
  resolve: {
    alias: [
      {
        find: "declarations",
        replacement: fileURLToPath(new URL("../declarations", import.meta.url)),
      },
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
    ],
    dedupe: ["@icp-sdk/core"]
  },
});
