#!/usr/bin/env node

const enabled = process.env.VITE_ADS_ENABLED === "true";
const provider = String(process.env.VITE_AD_PROVIDER ?? "").trim().toLowerCase();
const publisherId = String(process.env.VITE_ADS_PUBLISHER_ID ?? "").trim();
const consentReady = process.env.VITE_ADS_CMP_READY === "true";
const consentMode = String(process.env.VITE_ADS_CONSENT_MODE ?? "").trim();
const slots = {
  content: String(process.env.VITE_ADS_SLOT_CONTENT ?? "").trim(),
  summary: String(process.env.VITE_ADS_SLOT_SUMMARY ?? "").trim(),
  betweenModules: String(process.env.VITE_ADS_SLOT_BETWEEN_MODULES ?? "").trim(),
};

const failures = [];
const publisherPattern = /^ca-pub-\d{10,20}$/;
const slotPattern = /^\d{6,20}$/;

if (!enabled) {
  console.log("[phase5-ads-config] PASS — advertising disabled; no provider request will be emitted.");
  process.exit(0);
}

if (provider !== "adsense") failures.push("VITE_AD_PROVIDER must be adsense when advertising is enabled");
if (!publisherPattern.test(publisherId)) failures.push("VITE_ADS_PUBLISHER_ID must be a real ca-pub-* publisher id");
for (const [name, value] of Object.entries(slots)) {
  if (!slotPattern.test(value)) failures.push(`VITE_ADS_SLOT_${name === "betweenModules" ? "BETWEEN_MODULES" : name.toUpperCase()} must be a real numeric ad unit id`);
}
if (!consentReady) failures.push("VITE_ADS_CMP_READY must be true before provider requests are enabled");
if (consentMode !== "certified-cmp") failures.push("VITE_ADS_CONSENT_MODE must be certified-cmp");

if (failures.length) {
  console.error("[phase5-ads-config] BLOCK — enabled advertising is incomplete:");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("[phase5-ads-config] PASS — provider, publisher, slots and consent release gate are configured.");
