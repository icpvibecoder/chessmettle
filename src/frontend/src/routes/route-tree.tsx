/**
 * Minimal route tree for build resolution.
 * The full route tree was not present in the archive.
 * This provides a working router export so the app can bootstrap.
 */
import { createRouter, createRootRoute, createRoute } from "@tanstack/react-router";
import { NotFoundPage } from "./not-found";

const rootRoute = createRootRoute();

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <div>ChessMettle</div>,
});

const notFoundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "*",
  component: NotFoundPage,
});

const routeTree = rootRoute.addChildren([indexRoute, notFoundRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
