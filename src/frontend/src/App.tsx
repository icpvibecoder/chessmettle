/**
 * App — router and providers only. The route tree owns layout and pages; the
 * template entry point already supplies QueryClientProvider and
 * InternetIdentityProvider.
 */

import { ProductAnalyticsBridge } from "@/components/analytics/ProductAnalyticsBridge";
import { router } from "@/routes/route-tree";
import { RouterProvider } from "@tanstack/react-router";

export default function App() {
  return (
    <>
      <ProductAnalyticsBridge />
      <RouterProvider router={router} />
    </>
  );
}
