import Int "mo:core/Int";
import List "mo:core/List";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Expose "mo:caffeineai-oql/Expose";
import Types "types";

actor {
  let accessControlState : AccessControl.AccessControlState;
  let userStates : Map.Map<Principal, Types.UserState>;
  let productMetricCounts : Map.Map<Text, Types.ProductMetricCount>;
  let productMetricState : { var accepted : Nat; var lastPrunedDay : Nat };

  include MixinAuthorization(accessControlState, null);
  include Expose({ entities = [] });

  transient let maxSnapshotChars : Nat = 200_000;
  transient let maxDisplayNameChars : Nat = 48;
  transient let metricDayNs : Nat = 86_400_000_000_000;
  transient let metricRetentionDays : Nat = 400;
  transient let maxMetricRows : Nat = 50_000;
  transient let maxMetricLocaleChars : Nat = 16;
  transient let maxMetricEntryChars : Nat = 48;
  transient let maxMetricCountPerBucket : Nat = 10_000;

  func requireAuthenticated(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Sign in to use ChessAnvil cloud progress.");
    };
  };


  func requireAdmin(caller : Principal) {
    if (caller.isAnonymous() or not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin analytics access required.");
    };
  };

  func currentMetricDay() : Nat {
    Int.abs(Time.now()) / metricDayNs;
  };

  func safeMetricToken(value : Text, maxChars : Nat, fallback : Text) : Text {
    if (
      Text.size(value) == 0 or
      Text.size(value) > maxChars or
      value.contains(#char '|') or
      value.contains(#char '\n') or
      value.contains(#char '\r')
    ) {
      fallback;
    } else {
      value;
    };
  };

  func normalizedMetricLocale(value : Text) : Text {
    let token = safeMetricToken(value, maxMetricLocaleChars, "other");
    if (token == "en" or token == "fr" or token == "ru" or token == "zh-hans") token else "other";
  };

  func normalizedMetricEntry(event : Types.ProductMetricEvent, value : Text) : Text {
    let token = safeMetricToken(value, maxMetricEntryChars, "other");
    switch (event) {
      case (#session_started) { if (token == "app-session") token else "other" };
      case (#landing_view) { if (token == "home.landing") token else "other" };
      case (#task_started) {
        if (
          token == "play.computer" or token == "analysis.demo" or token == "analysis.fen" or
          token == "analysis.pgn" or token == "training.adaptive" or token == "training.starter"
        ) token else "other";
      };
      case (#valid_import) { if (token == "training.import.pgn") token else "other" };
      case (#analysis_completed) {
        if (token == "analysis.demo" or token == "analysis.fen" or token == "analysis.pgn") token else "other";
      };
      case (#mistake_saved) { if (token == "analysis.save-mistakes") token else "other" };
      case (#training_started) { if (token == "training.adaptive" or token == "training.starter") token else "other" };
      case (#training_attempt_failed) { if (token == "training.adaptive" or token == "training.starter") token else "other" };
      case (#training_revealed) { if (token == "training.adaptive" or token == "training.starter") token else "other" };
      case (#training_abandoned) { if (token == "training.adaptive" or token == "training.starter") token else "other" };
      case (#training_completed) { if (token == "training.adaptive" or token == "training.starter") token else "other" };
      case (#sign_in_attempted) {
        if (token == "account.signin" or token == "header.signin" or token == "mobile-nav.signin") token else "other";
      };
      case (#sign_in_succeeded) { if (token == "internet-identity") token else "other" };
      case (#activation_cohort) {
        if (
          token == "analysis.demo" or token == "analysis.fen" or token == "analysis.pgn" or
          token == "training.adaptive" or token == "training.starter"
        ) token else "other";
      };
      case (#return_d7_window) { if (token == "return-session") token else "other" };
      case (#return_d30_window) { if (token == "return-session") token else "other" };
      case (#ad_slot_eligible) "other";
      case (#ad_request_started) "other";
      case (#ad_request_failed) "other";
    };
  };

  func normalizedMetricCohortDay(event : Types.ProductMetricEvent, value : ?Nat, today : Nat) : ?Nat {
    switch (event, value) {
      case (#activation_cohort, ?day) { if (day == today) ?day else null };
      case (#return_d7_window, ?day) {
        if (day <= today and today - day >= 7 and today - day <= 13) ?day else null;
      };
      case (#return_d30_window, ?day) {
        if (day <= today and today - day >= 30 and today - day <= 36) ?day else null;
      };
      case _ null;
    };
  };

  func metricEventLabel(event : Types.ProductMetricEvent) : Text {
    switch (event) {
      case (#session_started) "session_started";
      case (#landing_view) "landing_view";
      case (#task_started) "task_started";
      case (#valid_import) "valid_import";
      case (#analysis_completed) "analysis_completed";
      case (#mistake_saved) "mistake_saved";
      case (#training_started) "training_started";
      case (#training_attempt_failed) "training_attempt_failed";
      case (#training_revealed) "training_revealed";
      case (#training_abandoned) "training_abandoned";
      case (#training_completed) "training_completed";
      case (#sign_in_attempted) "sign_in_attempted";
      case (#sign_in_succeeded) "sign_in_succeeded";
      case (#ad_slot_eligible) "ad_slot_eligible";
      case (#ad_request_started) "ad_request_started";
      case (#ad_request_failed) "ad_request_failed";
      case (#activation_cohort) "activation_cohort";
      case (#return_d7_window) "return_d7_window";
      case (#return_d30_window) "return_d30_window";
    };
  };

  func metricKey(day : Nat, event : Types.ProductMetricEvent, locale : Text, entry : Text, cohortDay : ?Nat) : Text {
    let cohort = switch (cohortDay) { case (?value) value.toText(); case null "-" };
    day.toText() # "|" # metricEventLabel(event) # "|" # locale # "|" # entry # "|" # cohort;
  };

  func pruneProductMetrics(today : Nat) {
    if (productMetricState.lastPrunedDay == today) return;
    productMetricState.lastPrunedDay := today;
    let cutoff = if (today > metricRetentionDays) today - metricRetentionDays else 0;
    let expired = List.empty<Text>();
    for ((key, row) in productMetricCounts.entries()) {
      if (row.day < cutoff) expired.add(key);
    };
    for (key in expired.values()) productMetricCounts.remove(key);
  };

  func normalizedName(name : Text) : Text {
    if (Text.size(name) > maxDisplayNameChars) {
      Runtime.trap("Display name is too long.");
    };
    name;
  };

  public shared query ({ caller }) func getMyAccount() : async ?Types.UserState {
    requireAuthenticated(caller);
    userStates.get(caller);
  };

  public shared ({ caller }) func ensureMyAccount(displayName : Text) : async Types.UserState {
    requireAuthenticated(caller);
    switch (userStates.get(caller)) {
      case (?existing) existing;
      case null {
        let now = Time.now();
        let created : Types.UserState = {
          displayName = normalizedName(displayName);
          snapshotJson = "";
          entitlement = "free";
          createdAt = now;
          updatedAt = now;
        };
        userStates.add(caller, created);
        created;
      };
    };
  };

  public shared ({ caller }) func setMyDisplayName(displayName : Text) : async Types.UserState {
    requireAuthenticated(caller);
    let now = Time.now();
    let current = switch (userStates.get(caller)) {
      case (?value) value;
      case null {
        {
          displayName = "";
          snapshotJson = "";
          entitlement = "free";
          createdAt = now;
          updatedAt = now;
        };
      };
    };
    let next : Types.UserState = {
      displayName = normalizedName(displayName);
      snapshotJson = current.snapshotJson;
      entitlement = current.entitlement;
      createdAt = current.createdAt;
      updatedAt = now;
    };
    userStates.add(caller, next);
    next;
  };

  public shared ({ caller }) func saveMySnapshot(snapshotJson : Text) : async Types.UserState {
    requireAuthenticated(caller);
    if (Text.size(snapshotJson) > maxSnapshotChars) {
      Runtime.trap("Cloud progress snapshot is too large.");
    };
    let now = Time.now();
    let current = switch (userStates.get(caller)) {
      case (?value) value;
      case null {
        {
          displayName = "";
          snapshotJson = "";
          entitlement = "free";
          createdAt = now;
          updatedAt = now;
        };
      };
    };
    let next : Types.UserState = {
      displayName = current.displayName;
      snapshotJson;
      entitlement = current.entitlement;
      createdAt = current.createdAt;
      updatedAt = now;
    };
    userStates.add(caller, next);
    next;
  };


  public shared func recordProductMetric(input : Types.ProductMetricInput) : async Bool {
    let today = currentMetricDay();
    pruneProductMetrics(today);
    let locale = normalizedMetricLocale(input.locale);
    let entry = normalizedMetricEntry(input.event, input.entry);
    let cohortDay = normalizedMetricCohortDay(input.event, input.cohortDay, today);
    let key = metricKey(today, input.event, locale, entry, cohortDay);
    switch (productMetricCounts.get(key)) {
      case (?current) {
        if (current.count >= maxMetricCountPerBucket) return false;
        productMetricCounts.add(key, { current with count = current.count + 1 });
      };
      case null {
        if (productMetricCounts.size() >= maxMetricRows) return false;
        productMetricCounts.add(key, {
          day = today;
          event = input.event;
          locale;
          entry;
          cohortDay;
          count = 1;
        });
      };
    };
    productMetricState.accepted += 1;
    true;
  };

  public shared query ({ caller }) func getProductMetricCounts(sinceDay : Nat, limit : Nat) : async [Types.ProductMetricCount] {
    requireAdmin(caller);
    let today = currentMetricDay();
    let retentionCutoff = if (today > metricRetentionDays) today - metricRetentionDays else 0;
    let floor = if (sinceDay > retentionCutoff) sinceDay else retentionCutoff;
    let rows = List.empty<Types.ProductMetricCount>();
    let cappedLimit = if (limit == 0 or limit > 5_000) 5_000 else limit;
    for (row in productMetricCounts.values()) {
      if (row.day >= floor and rows.size() < cappedLimit) rows.add(row);
    };
    rows.toArray();
  };

  public shared query ({ caller }) func getProductMetricAcceptedTotal() : async Nat {
    requireAdmin(caller);
    productMetricState.accepted;
  };

  public shared ({ caller }) func deleteMyChessData() : async () {
    requireAuthenticated(caller);
    ignore userStates.remove(caller);
  };
};
