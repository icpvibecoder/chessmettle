import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useMemo, useState } from "react";

const SUPPORT_EMAIL =
  (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim() ?? "";
const SUPPORT_URL =
  (import.meta.env.VITE_SUPPORT_URL as string | undefined)?.trim() ?? "";
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(SUPPORT_EMAIL);
const validSupportUrl = (() => {
  try {
    return new URL(SUPPORT_URL).protocol === "https:";
  } catch {
    return false;
  }
})();

function safeFilename(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "issue"
  );
}

export function ContactIssueForm() {
  const [kind, setKind] = useState("Content correction");
  const [page, setPage] = useState("");
  const [detail, setDetail] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!page && typeof window !== "undefined") setPage(window.location.href);
  }, [page]);

  const configured = validEmail || validSupportUrl;
  const report = useMemo(
    () =>
      `ChessMettle ${kind}\nPage: ${page || "not supplied"}\n\n${detail.trim()}\n`,
    [detail, kind, page],
  );

  const copyReport = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(report);
      return true;
    } catch {
      return false;
    }
  };

  const downloadReport = () => {
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `chessmettle-${safeFilename(kind)}-report.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const submit = async () => {
    if (!detail.trim()) {
      setStatus("Describe the issue before creating a report.");
      return;
    }
    if (validEmail) {
      window.location.href = `mailto:${encodeURIComponent(SUPPORT_EMAIL)}?subject=${encodeURIComponent(`ChessMettle — ${kind}`)}&body=${encodeURIComponent(report)}`;
      setStatus("Your mail app should open with the report prepared.");
      return;
    }
    if (validSupportUrl) {
      const copied = await copyReport();
      window.open(SUPPORT_URL, "_blank", "noopener,noreferrer");
      setStatus(
        copied
          ? "Report copied. The configured support channel opened in a new tab."
          : "The configured support channel opened in a new tab. Paste the report details there.",
      );
      return;
    }
    const copied = await copyReport();
    downloadReport();
    setStatus(
      copied
        ? "No delivery destination is configured in this preview. The report was copied and downloaded so it is not lost."
        : "No delivery destination is configured in this preview. The report was downloaded so it is not lost.",
    );
  };

  return (
    <section
      className="surface-forged mt-8 rounded-sm p-5"
      aria-labelledby="contact-form-title"
    >
      <p className="label-eyebrow">Issue report</p>
      <h2
        id="contact-form-title"
        className="mt-1 font-display text-xl font-bold uppercase"
      >
        Prepare a useful report
      </h2>
      <div className="mt-4 grid gap-4">
        <label className="text-sm" htmlFor="contact-kind">
          Issue type
        </label>
        <select
          id="contact-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="w-full rounded-sm border-2 border-border bg-background px-3 py-2"
        >
          <option>Content correction</option>
          <option>Accessibility issue</option>
          <option>Privacy request</option>
          <option>Security concern</option>
          <option>Other feedback</option>
        </select>
        <label className="text-sm" htmlFor="contact-page">
          Page URL or route
        </label>
        <Input
          id="contact-page"
          value={page}
          onChange={(e) => setPage(e.target.value)}
          placeholder="https://chessanvil.com/..."
        />
        <label className="text-sm" htmlFor="contact-details">
          Details
        </label>
        <textarea
          id="contact-details"
          className="min-h-32 w-full rounded-sm border-2 border-border bg-background px-3 py-2"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="Describe the exact position, move, statement, accessibility problem or request. Do not include passwords or authentication secrets."
        />
        <div>
          <Button type="button" onClick={submit}>
            {validEmail
              ? "Open email report"
              : validSupportUrl
                ? "Open support channel"
                : "Save report"}
          </Button>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          {validEmail
            ? `Support mailbox: ${SUPPORT_EMAIL}`
            : validSupportUrl
              ? "A monitored support destination is configured for this deployment."
              : "This preview has no delivery destination configured. Production launch certification requires a monitored support email or HTTPS support channel."}
        </p>
        {!configured ? (
          <p className="text-xs leading-5 text-muted-foreground">
            Saving the report keeps your correction details available without
            inventing a contact address.
          </p>
        ) : null}
        {status ? (
          <output className="block text-sm text-primary" aria-live="polite">
            {status}
          </output>
        ) : null}
      </div>
    </section>
  );
}
