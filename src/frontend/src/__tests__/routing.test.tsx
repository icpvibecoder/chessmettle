/**
 * Route-level integration coverage.
 *
 * The accepted behavior is that the app loads without a blank screen on the
 * default route, that the landing page carries the primary "Play Computer"
 * call to action, that `/play` renders the interactive board, and that an
 * unknown path resolves to a genuine 404 rather than falling back to the
 * homepage. These journeys render the real route tree with a memory history so
 * the router's own matching and not-found handling are exercised.
 */

import { router } from "@/routes/route-tree";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router";
import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderWithAppProviders } from "./test-render";

function renderAt(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const testRouter = createRouter({
    routeTree: router.routeTree,
    history,
  });
  return renderWithAppProviders(<RouterProvider router={testRouter} />);
}

afterEach(() => {
  document.head.innerHTML = "";
});

describe("default route", () => {
  it("renders the landing page without a blank screen", async () => {
    renderAt("/");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /strategic\. resilient\. precise\./i,
      }),
    ).toBeInTheDocument();
  });

  it("exposes the primary Play Computer call to action", async () => {
    renderAt("/");
    const cta = await screen.findByTestId("home.play_button");
    expect(cta).toHaveTextContent(/play the computer/i);
    expect(cta).toHaveAttribute("href", "/play");
  });
});

describe("play route", () => {
  it("renders the interactive board at /play", async () => {
    renderAt("/play");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /play the computer/i,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("board.canvas")).toBeInTheDocument();
    expect(screen.getByTestId("board.square.e2")).toBeInTheDocument();
  });
});

describe("private training routes", () => {
  for (const [path, heading] of [
    ["/training", /today[’']s training/i],
    ["/training/mistakes", /mistake library/i],
    ["/openings/repertoire", /your repertoire/i],
  ] as const) {
    it(`renders ${path} as a noindex personal workspace`, async () => {
      renderAt(path);
      expect(
        await screen.findByRole(
          "heading",
          { level: 1, name: heading },
          { timeout: 15_000 },
        ),
      ).toBeInTheDocument();
      await waitFor(() => {
        expect(
          document.head
            .querySelector('meta[name="robots"]')
            ?.getAttribute("content"),
        ).toBe("noindex, nofollow");
      });
      expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    }, 20_000);
  }
});

describe("unknown routes", () => {
  it("renders a genuine 404 instead of the homepage", async () => {
    renderAt("/definitely-not-a-real-page");
    expect(
      await screen.findByRole("heading", { level: 1, name: /off the board/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("not_found.page")).toBeInTheDocument();
    // The homepage hero must not be present on a 404.
    expect(screen.queryByTestId("home.hero")).not.toBeInTheDocument();
  });

  it("marks the 404 noindex and omits a canonical", async () => {
    renderAt("/nope");
    await screen.findByTestId("not_found.page");
    await waitFor(() => {
      expect(
        document.head
          .querySelector('meta[name="robots"]')
          ?.getAttribute("content"),
      ).toBe("noindex, nofollow");
    });
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
