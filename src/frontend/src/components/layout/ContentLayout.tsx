/**
 * ContentLayout — the Swiss editorial grid for long-form and multi-column
 * content. A main column plus an optional sticky sidebar, collapsing to a
 * single column on small screens. Future Learn and Openings pages reuse this
 * so thousands of content pages share one layout without redesign.
 */

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface ContentLayoutProps {
  children: ReactNode;
  /** Optional sidebar rendered beside the main column. */
  aside?: ReactNode;
  /** Which side the sidebar sits on at desktop widths. */
  asidePosition?: "left" | "right";
  className?: string;
}

export function ContentLayout({
  children,
  aside,
  asidePosition = "right",
  className,
}: ContentLayoutProps) {
  if (!aside) {
    return (
      <div
        className={cn("prose-editorial max-w-3xl", className)}
        data-ocid="content"
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]",
        asidePosition === "left" && "lg:grid-cols-[18rem_minmax(0,1fr)]",
        className,
      )}
      data-ocid="content"
    >
      {asidePosition === "left" ? (
        <aside className="lg:order-first" data-ocid="content.aside">
          {aside}
        </aside>
      ) : null}
      <div className="min-w-0">{children}</div>
      {asidePosition === "right" ? (
        <aside
          className="lg:sticky lg:top-24 lg:self-start"
          data-ocid="content.aside"
        >
          {aside}
        </aside>
      ) : null}
    </div>
  );
}
