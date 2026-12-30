import { useEffect } from "react";
import { applySeo, resolveSeo, type SeoMeta } from "@/lib/seo";
import type { JsonLdNode } from "@/lib/structured-data";

/**
 * Keep client-side route transitions aligned with the SEO metadata already
 * emitted by the public-route prerenderer. The centralized resolver remains
 * the single source of truth for titles, canonicals, robots and alternates.
 */
export function useSeo(meta: SeoMeta, structuredData: JsonLdNode[] = []): void {
  const alternatesKey = JSON.stringify(meta.alternates ?? []);
  const structuredDataKey = JSON.stringify(structuredData);

  useEffect(() => {
    applySeo(resolveSeo(meta));

    // Reuse the prerendered JSON-LD element on first hydration, then replace it
    // on route changes instead of accumulating duplicate structured-data tags.
    let script = document.head.querySelector<HTMLScriptElement>(
      'script[type="application/ld+json"]',
    );

    if (structuredData.length > 0) {
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.dataset.chessmettleRouteJsonld = "true";
      script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": structuredData,
      });
    } else if (script) {
      script.remove();
    }

    return () => {
      const current = document.head.querySelector<HTMLScriptElement>(
        'script[data-chessmettle-route-jsonld="true"]',
      );
      current?.remove();
    };
  }, [
    meta.title,
    meta.description,
    meta.path,
    meta.noindex,
    meta.image,
    meta.type,
    meta.locale,
    alternatesKey,
    structuredDataKey,
  ]);
}
