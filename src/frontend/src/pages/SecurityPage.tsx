import { PageLayout } from "@/components/layout/PageLayout";
import { useSeo } from "@/hooks/use-seo";
import {
  Bug,
  Fingerprint,
  LockKeyhole,
  PackageCheck,
  ServerCog,
  ShieldCheck,
} from "lucide-react";

const controls = [
  [
    Fingerprint,
    "Caller-bound accounts",
    "Cloud account methods derive ownership from the authenticated caller principal. The frontend does not submit a user principal for the backend to trust.",
  ],
  [
    LockKeyhole,
    "Anonymous rejection",
    "Cloud account creation, reads, writes and deletion reject anonymous callers in the Motoko canister.",
  ],
  [
    ServerCog,
    "Bounded storage",
    "Cloud progress uses a versioned allowlist and hard size ceilings in both the browser and backend to reduce storage-abuse risk.",
  ],
  [
    ShieldCheck,
    "Local-first authentication surface",
    "ChessMettle uses Caffeine's Internet Identity integration and does not implement its own password system.",
  ],
  [
    PackageCheck,
    "Build-time security gates",
    "Production builds fail on forbidden deployment hosts, dangerous browser execution sinks, hard-coded credential patterns, source maps and selected backend authorization regressions.",
  ],
  [
    Bug,
    "Upgrade discipline",
    "ChessMettle avoids custom pre-upgrade hooks and keeps Caffeine's migration and stable-state compatibility checks in the deployment workflow.",
  ],
] as const;

export function SecurityPage() {
  useSeo({
    title: "Security",
    description:
      "ChessMettle security architecture for Internet Identity, user data, ICP canisters and production builds.",
    path: "/security",
  });

  return (
    <PageLayout
      eyebrow="Release integrity"
      title="Security"
      description="ChessMettle uses layered controls across the browser, Internet Identity, the Motoko backend and the Caffeine deployment gate."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Security" }]}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {controls.map(([Icon, title, body]) => (
          <section key={title} className="surface-forged rounded-sm p-5">
            <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold uppercase">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {body}
            </p>
          </section>
        ))}
      </div>

      <section className="mt-6 surface-engraved rounded-sm p-5">
        <h2 className="font-display text-lg font-bold uppercase">
          No security guarantee is absolute
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Security is an ongoing engineering process. ChessMettle intentionally
          stores minimal account data, keeps chess computation browser-side
          where practical and treats every new backend method, dependency and
          deployment origin as a new review boundary.
        </p>
      </section>
    </PageLayout>
  );
}
