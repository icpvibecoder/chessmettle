import { useCloudAccount } from "@/hooks/use-cloud-account";
import {
  entitlementPolicy,
  normalizeTier,
  shouldLoadAds,
} from "@/lib/monetization/entitlements";

/**
 * Single runtime source for entitlement decisions. Components should consume
 * this hook instead of scattering plan-string checks through the UI.
 *
 * Ads are fail-closed for authenticated users while their account entitlement
 * is still resolving. This prevents a future Premium account from briefly
 * loading a Free-tier ad request during app startup.
 */
export function useEntitlement() {
  const cloud = useCloudAccount();
  const tier = normalizeTier(cloud.account?.entitlement);
  const policy = entitlementPolicy(tier);
  const providerEnabled = import.meta.env.VITE_ADS_ENABLED === "true";
  const entitlementResolved =
    !cloud.isAuthenticated || (!cloud.actorLoading && !cloud.accountLoading);

  return {
    tier,
    policy,
    entitlementResolved,
    adsEligible: entitlementResolved && shouldLoadAds(tier, providerEnabled),
    accountLoading: cloud.accountLoading,
    isAuthenticated: cloud.isAuthenticated,
  };
}
