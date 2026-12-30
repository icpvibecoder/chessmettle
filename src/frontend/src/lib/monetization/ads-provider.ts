export type AdPlacement = "content" | "summary" | "between-modules";
export type AdProvider = "adsense" | "disabled";

export interface AdsRuntimeConfig {
  enabled: boolean;
  provider: AdProvider;
  publisherId: string;
  consentReady: boolean;
  consentMode: "certified-cmp" | "disabled";
  slots: Record<AdPlacement, string>;
}

const raw = (name: string): string =>
  String((import.meta.env as Record<string, unknown>)[name] ?? "").trim();

function normalizeProvider(value: string): AdProvider {
  return value.toLowerCase() === "adsense" ? "adsense" : "disabled";
}

export const ADS_RUNTIME_CONFIG: AdsRuntimeConfig = {
  enabled: raw("VITE_ADS_ENABLED") === "true",
  provider: normalizeProvider(raw("VITE_AD_PROVIDER")),
  publisherId: raw("VITE_ADS_PUBLISHER_ID"),
  consentReady: raw("VITE_ADS_CMP_READY") === "true",
  consentMode:
    raw("VITE_ADS_CONSENT_MODE") === "certified-cmp"
      ? "certified-cmp"
      : "disabled",
  slots: {
    content: raw("VITE_ADS_SLOT_CONTENT"),
    summary: raw("VITE_ADS_SLOT_SUMMARY"),
    "between-modules": raw("VITE_ADS_SLOT_BETWEEN_MODULES"),
  },
};

export const ADSENSE_SCRIPT_ORIGIN = "https://pagead2.googlesyndication.com";
const ADSENSE_PUBLISHER_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,20}$/;

export function isValidAdsensePublisherId(value: string): boolean {
  return ADSENSE_PUBLISHER_RE.test(value);
}

export function isValidAdsenseSlotId(value: string): boolean {
  return ADSENSE_SLOT_RE.test(value);
}

export function isAdProviderConfigured(
  config: AdsRuntimeConfig = ADS_RUNTIME_CONFIG,
): boolean {
  return (
    config.enabled &&
    config.provider === "adsense" &&
    isValidAdsensePublisherId(config.publisherId) &&
    Object.values(config.slots).every(isValidAdsenseSlotId)
  );
}

/**
 * Provider requests fail closed until a deployment explicitly confirms that
 * its approved consent path is ready. For AdSense personalized advertising in
 * the EEA/UK/Switzerland this must be a Google-certified TCF CMP configured by
 * the publisher; ChessMettle does not pretend its own UI is such a CMP.
 */
export function mayRequestAds(
  config: AdsRuntimeConfig = ADS_RUNTIME_CONFIG,
): boolean {
  return (
    isAdProviderConfigured(config) &&
    config.consentReady &&
    config.consentMode === "certified-cmp"
  );
}

export function adSlotId(
  placement: AdPlacement,
  config: AdsRuntimeConfig = ADS_RUNTIME_CONFIG,
): string | null {
  const value = config.slots[placement];
  return isValidAdsenseSlotId(value) ? value : null;
}

const PRODUCT_PATH_PREFIXES = [
  "/account",
  "/analysis",
  "/training",
  "/play",
  "/puzzles",
  "/openings/repertoire",
  "/intelligence",
  "/mistakes",
];

/** Defense-in-depth: even a misplaced ad component cannot request on private
 * or high-interaction core product routes. */
export function isAdSafePath(pathname: string): boolean {
  const path = pathname.split("?")[0].split("#")[0] || "/";
  return !PRODUCT_PATH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

let loader: Promise<void> | null = null;

export function loadAdsenseRuntime(
  config: AdsRuntimeConfig = ADS_RUNTIME_CONFIG,
): Promise<void> {
  if (!mayRequestAds(config)) {
    return Promise.reject(
      new Error("Advertising runtime is not release-ready."),
    );
  }
  if (typeof document === "undefined") return Promise.resolve();
  if (loader) return loader;

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-chessanvil-ad-provider="adsense"]',
  );
  if (existing?.dataset.loaded === "true") return Promise.resolve();

  loader = new Promise<void>((resolve, reject) => {
    const script = existing ?? document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.chessanvilAdProvider = "adsense";
    script.src = `${ADSENSE_SCRIPT_ORIGIN}/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.publisherId)}`;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => reject(new Error("Ad provider script failed to load.")),
      { once: true },
    );
    if (!existing) document.head.appendChild(script);
  }).catch((error) => {
    loader = null;
    throw error;
  });

  return loader;
}

export function requestAdsenseFill(): void {
  if (typeof window === "undefined") return;
  const target = window as unknown as {
    adsbygoogle?: Array<Record<string, never>>;
  };
  target.adsbygoogle = target.adsbygoogle ?? [];
  target.adsbygoogle.push({});
}

const ADVERTISEMENT_LABELS: Record<string, string> = {
  en: "Advertisement",
  fr: "Publicité",
  ru: "Реклама",
  "zh-hans": "广告",
};

export function advertisementLabel(locale?: string): string {
  const key = (locale ?? "en").toLowerCase();
  return ADVERTISEMENT_LABELS[key] ?? ADVERTISEMENT_LABELS.en;
}
