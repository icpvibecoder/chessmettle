import registryJson from "@/data/i18n/multilingual-registry.json";
import {
  DEFAULT_LOCALE,
  type SupportedLocale,
  isSupportedLocale,
  localeFromPath,
} from "@/i18n/locales";
import { useEffect, useSyncExternalStore } from "react";

export const PRODUCT_LOCALE_STORAGE_KEY = "chessanvil.productLocale";
const PRODUCT_LOCALE_EVENT = "chessanvil:product-locale";

export type ProductUi = {
  play: Record<string, string>;
  analysis: Record<string, string>;
  training: Record<string, string>;
  trainer: Record<string, string>;
};

type RegistryWithProductUi = {
  locales: Record<string, { ui?: { product?: ProductUi } }>;
};

const productCopies = (registryJson as RegistryWithProductUi).locales;

export function productLocaleFromSearch(
  search: string,
): SupportedLocale | null {
  const query = new URLSearchParams(search).get("lang")?.toLowerCase();
  return query && isSupportedLocale(query) && productCopies[query]?.ui?.product
    ? query
    : null;
}

function storedProductLocale(): SupportedLocale | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage
      .getItem(PRODUCT_LOCALE_STORAGE_KEY)
      ?.toLowerCase();
    return stored &&
      isSupportedLocale(stored) &&
      productCopies[stored]?.ui?.product
      ? stored
      : null;
  } catch {
    return null;
  }
}

/**
 * One UI-locale resolver for localized discovery and shared product routes.
 * URL locale/query wins, then the user's device-local preference, then default.
 */
export function resolveProductLocale(
  pathname = typeof window === "undefined" ? "/" : window.location.pathname,
  search = typeof window === "undefined" ? "" : window.location.search,
): SupportedLocale {
  const pathLocale = localeFromPath(pathname);
  if (pathLocale && productCopies[pathLocale]?.ui?.product) return pathLocale;
  return (
    productLocaleFromSearch(search) ?? storedProductLocale() ?? DEFAULT_LOCALE
  );
}

export function currentProductLocale(): SupportedLocale {
  return resolveProductLocale();
}

export function setProductLocale(
  locale: SupportedLocale,
  updateUrl = true,
): void {
  if (!isSupportedLocale(locale) || !productCopies[locale]?.ui?.product) return;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PRODUCT_LOCALE_STORAGE_KEY, locale);
    } catch {
      // Preference persistence is optional and must never block the product.
    }
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", locale);
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
    window.dispatchEvent(
      new CustomEvent(PRODUCT_LOCALE_EVENT, { detail: locale }),
    );
  }
}

function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PRODUCT_LOCALE_EVENT, listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener(PRODUCT_LOCALE_EVENT, listener);
    window.removeEventListener("popstate", listener);
  };
}

export function useProductLocale(): SupportedLocale {
  const locale = useSyncExternalStore(
    subscribe,
    resolveProductLocale,
    () => DEFAULT_LOCALE,
  );
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PRODUCT_LOCALE_STORAGE_KEY, locale);
    } catch {
      /* optional */
    }
  }, [locale]);
  return locale;
}

export function productUiForLocale(locale: SupportedLocale): ProductUi {
  return (
    productCopies[locale]?.ui?.product ??
    productCopies[DEFAULT_LOCALE]?.ui?.product ?? {
      play: {},
      analysis: {},
      training: {},
      trainer: {},
    }
  );
}

export function useProductUi(): ProductUi {
  return productUiForLocale(useProductLocale());
}

/** Backward-compatible non-hook access for deterministic helpers/tests. */
export function productUi(): ProductUi {
  return productUiForLocale(currentProductLocale());
}

export function productHref(
  path: string,
  locale = currentProductLocale(),
): string {
  const hashIndex = path.indexOf("#");
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const queryIndex = withoutHash.indexOf("?");
  const pathname =
    queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const search = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : "";
  const params = new URLSearchParams(search);
  params.set("lang", locale);
  const encoded = params.toString();
  return `${pathname}${encoded ? `?${encoded}` : ""}${hash}`;
}

export function isSharedProductPath(pathname: string): boolean {
  return (
    pathname === "/play" ||
    pathname === "/play/computer" ||
    pathname === "/analysis" ||
    pathname === "/training" ||
    pathname === "/intelligence" ||
    pathname === "/reference"
  );
}
