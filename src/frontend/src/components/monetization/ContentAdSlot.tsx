import { useEntitlement } from "@/hooks/use-entitlement";
import { currentProductLocale } from "@/i18n/product-ui";
import {
  ADS_RUNTIME_CONFIG,
  type AdPlacement,
  adSlotId,
  advertisementLabel,
  isAdSafePath,
  loadAdsenseRuntime,
  mayRequestAds,
  requestAdsenseFill,
} from "@/lib/monetization/ads-provider";
import { trackProductEvent } from "@/lib/product-analytics";
import { useEffect, useMemo, useRef, useState } from "react";

interface ContentAdSlotProps {
  label?: string;
  placement?: AdPlacement;
  locale?: string;
}

function EligibleContentAdSlot({
  label,
  placement = "content",
  locale,
}: ContentAdSlotProps) {
  const { adsEligible, tier } = useEntitlement();
  const requested = useRef(false);
  const [failed, setFailed] = useState(false);
  const resolvedLocale = locale ?? currentProductLocale();
  const slotId = useMemo(() => adSlotId(placement), [placement]);
  const pathSafe =
    typeof window !== "undefined" && isAdSafePath(window.location.pathname);
  const requestAllowed =
    adsEligible && pathSafe && slotId !== null && mayRequestAds();

  useEffect(() => {
    if (!requestAllowed || requested.current) return;
    requested.current = true;
    trackProductEvent("ad_slot_eligible", {
      entry: `ad.${placement}`,
      locale: resolvedLocale,
    });
    void loadAdsenseRuntime()
      .then(() => {
        trackProductEvent("ad_request_started", {
          entry: `ad.${placement}`,
          locale: resolvedLocale,
        });
        requestAdsenseFill();
      })
      .catch(() => {
        setFailed(true);
        trackProductEvent("ad_request_failed", {
          entry: `ad.${placement}`,
          locale: resolvedLocale,
        });
      });
  }, [placement, requestAllowed, resolvedLocale]);

  if (!requestAllowed || failed || !slotId) return null;

  return (
    <aside
      className="my-10 min-h-32 border-y-2 border-border py-5"
      aria-label={label ?? advertisementLabel(resolvedLocale)}
      data-ad-placement={placement}
      data-entitlement={tier}
      data-ocid="ads.free_slot"
    >
      <p className="mb-3 text-center font-mono text-[0.625rem] uppercase tracking-[0.2em] text-muted-foreground">
        {label ?? advertisementLabel(resolvedLocale)}
      </p>
      <ins
        className="adsbygoogle block min-h-24 w-full overflow-hidden"
        data-ad-client={ADS_RUNTIME_CONFIG.publisherId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

/**
 * FREE-only advertising boundary. The provider script is not requested until
 * entitlement resolution completes and provider + consent configuration pass.
 * Premium therefore never merely hides an already-requested ad with CSS.
 */
export function ContentAdSlot(props: ContentAdSlotProps) {
  if (import.meta.env.VITE_ADS_ENABLED !== "true") return null;
  return <EligibleContentAdSlot {...props} />;
}
