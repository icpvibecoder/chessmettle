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

  public type ProductMetricInput = {
    event : ProductMetricEvent;
    locale : Text;
    entry : Text;
    cohortDay : ?Nat;
  };

  public type ProductMetricCount = {
    day : Nat;
    event : ProductMetricEvent;
    locale : Text;
    entry : Text;
    cohortDay : ?Nat;
    count : Nat;
  };
};
