/** Product mobile navigation with localized task handoff. */
import { ChessMettleWordmark } from "@/components/brand/ChessMettleWordmark";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { localeFromPath } from "@/i18n/locales";
import {
  localizedNavigationHref,
  localizedTaskHref,
} from "@/i18n/product-handoff";
import { productHref, useProductLocale } from "@/i18n/product-ui";
import {
  RUNTIME_CHROME_COPY,
  runtimeLocalizedNavigation,
} from "@/i18n/runtime-navigation";
import { trackProductEvent } from "@/lib/product-analytics";
import { SITE_TAGLINE } from "@/lib/site-config";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link, useLocation } from "@tanstack/react-router";

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
const ITEMS = [
  {
    kind: "anchor",
    label: "Product",
    href: "/#product",
    description: "See the ChessMettle intelligence stack.",
  },
  {
    kind: "anchor",
    label: "How it works",
    href: "/#how-it-works",
    description: "Follow the evidence-to-improvement loop.",
  },
  {
    kind: "anchor",
    label: "Chess MRI",
    href: "/#chess-mri",
    description: "See the diagnostic and graph model.",
  },
  {
    kind: "route",
    label: "Play",
    href: "/play",
    description: "Take on Stockfish in the browser.",
  },
  {
    kind: "route",
    label: "Intelligence",
    href: "/intelligence",
    description:
      "Open Chess MRI, Meta-Coach, PlayerOS and the full personal intelligence stack.",
  },
  {
    kind: "route",
    label: "Reference Games",
    href: "/reference",
    description:
      "Compare positions with verified human-game evidence when available.",
  },
  {
    kind: "route",
    label: "Openings",
    href: "/openings",
    description: "Explore lines and repertoire material.",
  },
  {
    kind: "route",
    label: "Learn",
    href: "/learn",
    description: "Work through chess learning material.",
  },
  {
    kind: "anchor",
    label: "Pricing",
    href: "/#pricing",
    description: "Free launch access and Premium status.",
  },
  {
    kind: "route",
    label: "About",
    href: "/about",
    description: "How ChessMettle is built and why.",
  },
] as const;

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const { isAuthenticated, login, isInitializing, isLoggingIn } =
    useInternetIdentity();
  const location = useLocation();
  const productLocale = useProductLocale();
  const locale = localeFromPath(location.pathname) ?? productLocale;
  const localizedNav = runtimeLocalizedNavigation(locale);
  const copy = RUNTIME_CHROME_COPY[locale];
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[20rem] border-l-2 border-border bg-card p-0"
        data-ocid="mobile_nav.sheet"
      >
        <SheetHeader className="border-b-2 border-border px-5 py-4 text-left">
          <SheetTitle className="sr-only">
            {copy?.mobileNav ?? "ChessMettle navigation"}
          </SheetTitle>
          <ChessMettleWordmark compact />
          <SheetDescription className="font-mono text-[0.625rem] uppercase tracking-[0.2em]">
            {SITE_TAGLINE}
          </SheetDescription>
        </SheetHeader>
        <nav
          className="flex flex-col p-3"
          aria-label={copy?.mobileNav ?? "Mobile"}
          data-ocid="mobile_nav.nav"
        >
          {localizedNav ? (
            <>
              {localizedNav.map((item) => (
                <a
                  key={item.id}
                  href={localizedNavigationHref(item.id, locale!)}
                  onClick={() => onOpenChange(false)}
                  className="flex flex-col gap-0.5 rounded-sm border-2 border-transparent px-3 py-3 transition-snap hover:border-border hover:bg-secondary"
                >
                  <span className="font-display text-sm font-semibold uppercase tracking-wide">
                    {item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </a>
              ))}
              <a
                href={productHref("/intelligence", locale!)}
                onClick={() => onOpenChange(false)}
                className="flex flex-col gap-0.5 rounded-sm border-2 border-transparent px-3 py-3 transition-snap hover:border-border hover:bg-secondary"
              >
                <span className="font-display text-sm font-semibold uppercase tracking-wide">
                  {copy?.intelligence ?? "Intelligence"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {copy?.intelligenceDescription ??
                    "Open your personal chess intelligence and coaching tools."}
                </span>
              </a>
              <a
                href={productHref("/reference", locale!)}
                onClick={() => onOpenChange(false)}
                className="flex flex-col gap-0.5 rounded-sm border-2 border-transparent px-3 py-3 transition-snap hover:border-border hover:bg-secondary"
              >
                <span className="font-display text-sm font-semibold uppercase tracking-wide">
                  {copy?.referenceGames ?? "Reference Games"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {copy?.referenceDescription ??
                    "Compare positions with verified human-game evidence when available."}
                </span>
              </a>
            </>
          ) : (
            ITEMS.map((item) =>
              item.kind === "anchor" ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => onOpenChange(false)}
                  className="flex flex-col gap-0.5 rounded-sm border-2 border-transparent px-3 py-3 transition-snap hover:border-border hover:bg-secondary"
                >
                  <span className="font-display text-sm font-semibold uppercase tracking-wide">
                    {item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => onOpenChange(false)}
                  className="flex flex-col gap-0.5 rounded-sm border-2 border-transparent px-3 py-3 transition-snap hover:border-border hover:bg-secondary"
                >
                  <span className="font-display text-sm font-semibold uppercase tracking-wide">
                    {item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </Link>
              ),
            )
          )}
        </nav>
        <div className="border-t-2 border-border px-4 py-3">
          <LanguageSwitcher />
        </div>
        <div className="space-y-2 border-t-2 border-border p-3">
          {locale ? (
            <a
              href={localizedTaskHref("hub.training", locale) ?? "/training"}
              onClick={() => {
                trackProductEvent("free_cta", {
                  source: `mobile-nav:${locale}`,
                });
                onOpenChange(false);
              }}
              className="flex w-full justify-center rounded-sm bg-primary px-3 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground"
            >
              {copy?.playNow ?? "Start training"}
            </a>
          ) : (
            <Link
              to="/training"
              onClick={() => {
                trackProductEvent("free_cta", { source: "mobile-nav" });
                onOpenChange(false);
              }}
              className="flex w-full justify-center rounded-sm bg-primary px-3 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground"
            >
              Start Training Free
            </Link>
          )}
          {isAuthenticated ? (
            <Link
              to="/account"
              onClick={() => onOpenChange(false)}
              className="flex justify-center rounded-sm border-2 border-border px-3 py-3 font-display text-sm font-semibold uppercase tracking-wide"
            >
              {copy?.accountProgress ?? "Account & progress"}
            </Link>
          ) : (
            <Button
              variant="outline"
              className="w-full rounded-sm"
              onClick={() => {
                trackProductEvent("sign_in_attempted", {
                  source: "mobile-nav",
                  entry: "mobile-nav.signin",
                  locale: locale ?? undefined,
                });
                login();
              }}
              disabled={isInitializing || isLoggingIn}
            >
              {isLoggingIn
                ? (copy?.signingIn ?? "Signing in…")
                : (copy?.signIn ?? "Sign in")}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
