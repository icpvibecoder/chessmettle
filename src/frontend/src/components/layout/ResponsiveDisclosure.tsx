import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

interface ResponsiveDisclosureProps {
  title: ReactNode;
  eyebrow?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  mobileDefaultOpen?: boolean;
  lazyMount?: boolean;
  onOpenChange?: (open: boolean) => void;
  ocid?: string;
  id?: string;
  /** Open the mobile disclosure automatically when the current URL hash targets it. */
  openWhenHashMatches?: boolean;
}

/**
 * Progressive disclosure for long ChessMettle surfaces.
 * Desktop keeps the full section visible; phones get a compact disclosure.
 * `lazyMount` defers expensive phone-only content until the user opens it.
 */
export function ResponsiveDisclosure({
  title,
  eyebrow,
  description,
  children,
  className,
  contentClassName,
  mobileDefaultOpen = false,
  lazyMount = false,
  onOpenChange,
  ocid,
  id,
  openWhenHashMatches = true,
}: ResponsiveDisclosureProps) {
  const isMobile = useIsMobile(768);
  const [mobileOpen, setMobileOpen] = useState(mobileDefaultOpen);
  const [openedOnce, setOpenedOnce] = useState(mobileDefaultOpen);

  useEffect(() => {
    if (!isMobile) return;
    const hashMatch =
      openWhenHashMatches &&
      Boolean(id) &&
      typeof window !== "undefined" &&
      window.location.hash === `#${id}`;
    setMobileOpen(mobileDefaultOpen || hashMatch);
    if (hashMatch) setOpenedOnce(true);
  }, [id, isMobile, mobileDefaultOpen, openWhenHashMatches]);

  useEffect(() => {
    if (
      !isMobile ||
      !openWhenHashMatches ||
      !id ||
      typeof window === "undefined"
    )
      return;
    const syncHash = () => {
      if (window.location.hash !== `#${id}`) return;
      setMobileOpen(true);
      setOpenedOnce(true);
    };
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [id, isMobile, openWhenHashMatches]);

  useEffect(() => {
    if (!isMobile) setOpenedOnce(true);
  }, [isMobile]);

  const open = isMobile ? mobileOpen : true;
  const renderChildren = !lazyMount || !isMobile || openedOnce || mobileOpen;

  return (
    <details
      id={id}
      open={open}
      data-ocid={ocid}
      className={cn("responsive-disclosure group", className)}
      onToggle={(event) => {
        if (!isMobile) return;
        const next = event.currentTarget.open;
        setMobileOpen(next);
        if (next) setOpenedOnce(true);
        onOpenChange?.(next);
      }}
    >
      <summary className="responsive-disclosure-summary cursor-pointer list-none md:hidden">
        <span className="flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0">
            {eyebrow ? (
              <span className="label-eyebrow block">{eyebrow}</span>
            ) : null}
            <span className="mt-0.5 block truncate font-display text-sm font-bold uppercase tracking-tight">
              {title}
            </span>
            {description ? (
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                {description}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </span>
      </summary>
      {renderChildren ? (
        <div className={cn("responsive-disclosure-content", contentClassName)}>
          {children}
        </div>
      ) : null}
    </details>
  );
}
