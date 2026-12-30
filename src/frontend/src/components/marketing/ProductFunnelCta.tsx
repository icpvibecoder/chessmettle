import { trackProductEvent } from "@/lib/product-analytics";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

interface ProductFunnelCtaProps {
  eyebrow: string;
  title: string;
  body: string;
  label: string;
  to: "/analysis" | "/training" | "/openings/repertoire";
  source: string;
}

/** Contextual SEO-to-product handoff. Never blocks the useful public content. */
export function ProductFunnelCta({
  eyebrow,
  title,
  body,
  label,
  to,
  source,
}: ProductFunnelCtaProps) {
  return (
    <aside
      className="mt-8 border-2 border-primary bg-primary/5 p-5"
      data-ocid="product_funnel.cta"
    >
      <p className="label-eyebrow text-primary">{eyebrow}</p>
      <h2 className="mt-2 font-display text-xl font-bold uppercase">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        {body}
      </p>
      <Link
        to={to}
        onClick={() =>
          trackProductEvent("onboarding_start", {
            source,
            entry: `seo-handoff.${source}`,
          })
        }
        className="mt-4 inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground shadow-forged-sm"
      >
        {label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
