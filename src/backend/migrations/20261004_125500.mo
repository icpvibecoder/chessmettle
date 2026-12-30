import Map "mo:core/Map";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  public type UserState = {
    displayName : Text;
    snapshotJson : Text;
    entitlement : Text;
    createdAt : Int;
    updatedAt : Int;
  };

  public type ProductMetricEvent = {
    #session_started;
    #landing_view;
    #task_started;
    #valid_import;
    #analysis_completed;
    #mistake_saved;
    #training_started;
    #training_attempt_failed;
    #training_revealed;
    #training_abandoned;
    #training_completed;
    #sign_in_attempted;
    #sign_in_succeeded;
    #ad_slot_eligible;
    #ad_request_started;
    #ad_request_failed;
    #activation_cohort;
    #return_d7_window;
    #return_d30_window;
  };

  public type ProductMetricCount = {
    day : Nat;
    event : ProductMetricEvent;
    locale : Text;
    entry : Text;
    cohortDay : ?Nat;
    count : Nat;
  };

  // Folded October 5 deployment repair: Caffeine check-limit=1 upgrades
  // directly from the preserved predecessor state after 20260930_071500.mo.
  public type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    userStates : Map.Map<Principal, UserState>;
  };

  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    userStates : Map.Map<Principal, UserState>;
    productMetricCounts : Map.Map<Text, ProductMetricCount>;
    productMetricState : { var accepted : Nat; var lastPrunedDay : Nat };
  };

  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      userStates = old.userStates;
      productMetricCounts = Map.empty();
      productMetricState = { var accepted = 0; var lastPrunedDay = 0 };
    };
  };
};
