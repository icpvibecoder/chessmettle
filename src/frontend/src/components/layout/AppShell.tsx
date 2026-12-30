/**
 * AppShell — the outer frame every route renders inside. Header, main content
 * region, and footer with distinct background zones. The skip link gives
 * keyboard users a direct path past the navigation.
 */

import { LanguageSuggestionBanner } from "@/components/i18n/LanguageSuggestionBanner";
import { MobileRailAccessibility } from "@/components/layout/MobileRailAccessibility";
import { MobileTaskBar } from "@/components/layout/MobileTaskBar";
import { ReturnTaskLink } from "@/components/layout/ReturnTaskLink";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PwaStatusBar } from "@/components/product/PwaStatusBar";
import { productHref, useProductLocale } from "@/i18n/product-ui";
import { RUNTIME_CHROME_COPY } from "@/i18n/runtime-navigation";
import type { ReactNode } from "react";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const locale = useProductLocale();
  const copy = RUNTIME_CHROME_COPY[locale];
  return (
    <div className="mobile-task-clearance flex min-h-screen flex-col bg-background">
      <MobileRailAccessibility />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-wider focus:text-primary-foreground"
        data-ocid="shell.skip_link"
      >
        Skip to content
      </a>
      <SiteHeader />
      <LanguageSuggestionBanner />
      <PwaStatusBar />
      <ReturnTaskLink />
      <nav
        aria-label="Personal intelligence"
        className="hidden border-b border-border/70 bg-secondary/35 md:block"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-end px-4 py-1.5 sm:px-6 lg:px-8">
          <a
            href={productHref("/intelligence", locale)}
            className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-primary"
          >
            {copy?.intelligenceCenter ?? "Intelligence Center"}
          </a>
        </div>
      </nav>
      <main
        id="main-content"
        className="flex-1 bg-background"
        data-ocid="shell.main"
      >
        {children}
      </main>
      <SiteFooter />
      <MobileTaskBar />
    </div>
  );
}
