import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Map "mo:core/Map";
import Set "mo:core/Set";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Array "mo:core/Array";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // Types

  module TargetMonth {
    public func compare(t1 : TargetMonth, t2 : TargetMonth) : Order.Order {
      switch (Text.compare(t1.userId, t2.userId)) {
        case (#equal) { Text.compare(t1.month, t2.month) };
        case (order) { order };
      };
    };
  };

  module SaleCategoryTarget {
    public func compare(s1 : SaleCategoryTarget, s2 : SaleCategoryTarget) : Order.Order {
      switch (Text.compare(s1.category, s2.category)) {
        case (#equal) { Text.compare(s1.target.toText(), s2.target.toText()) };
        case (order) { order };
      };
    };
  };

  type TargetMonth = {
    userId : Text;
    month : Text;
  };

  type SaleCategoryTarget = {
    category : Text;
    target : Nat;
    achieve : Nat;
  };

  public type UserProfile = {
    id : Text;
    name : Text;
    role : Text; // "admin" or "salesperson"
  };

  type BackendEntryPayment = {
    targetMonth : TargetMonth;
    allCategories : [SaleCategoryTarget];
  };

  module BackendEntryPayment {
    public func compare(e1 : BackendEntryPayment, e2 : BackendEntryPayment) : Order.Order {
      TargetMonth.compare(e1.targetMonth, e2.targetMonth);
    };
  };

  module Month {
    public func compare(m1 : Month, m2 : Month) : Order.Order {
      Text.compare(m1.name, m2.name);
    };
  };

  type Month = {
    name : Text;
    allEntries : [BackendEntryPayment];
  };

  let monthsMap = Map.empty<Text, Month>();

  // Authorization
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User profiles mapping Principal to UserProfile
  let userProfiles = Map.empty<Principal, UserProfile>();
  
  // Mapping userId (Text) to Principal for reverse lookup
  let userIdToPrincipal = Map.empty<Text, Principal>();

  // Required profile management functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    
    // Remove old userId mapping if exists
    switch (userProfiles.get(caller)) {
      case (?oldProfile) {
        userIdToPrincipal.remove(oldProfile.id);
      };
      case null {};
    };
    
    userProfiles.add(caller, profile);
    userIdToPrincipal.add(profile.id, caller);
  };

  // Admin function to create salesperson accounts
  public shared ({ caller }) func createSalesperson(userPrincipal : Principal, profile : UserProfile) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can create salesperson accounts");
    };
    
    // Assign user role to the salesperson
    AccessControl.assignRole(accessControlState, caller, userPrincipal, #user);
    
    // Remove old userId mapping if exists
    switch (userProfiles.get(userPrincipal)) {
      case (?oldProfile) {
        userIdToPrincipal.remove(oldProfile.id);
      };
      case null {};
    };
    
    userProfiles.add(userPrincipal, profile);
    userIdToPrincipal.add(profile.id, userPrincipal);
  };

  // List all users (admin only)
  public query ({ caller }) func listAllUsers() : async [UserProfile] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can list all users");
    };
    
    userProfiles.values().toArray();
  };

  // Helper function to check if caller can access userId's data
  func canAccessUserData(caller : Principal, userId : Text) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    
    switch (userProfiles.get(caller)) {
      case (?profile) {
        profile.id == userId;
      };
      case null { false };
    };
  };

  public shared ({ caller }) func saveMonthName(monthName : Text) : async Bool {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can save month names");
    };
    if (monthsMap.containsKey(monthName)) { return false };
    let monthData : Month = {
      name = monthName;
      allEntries = [];
    };
    monthsMap.add(monthName, monthData);
    true;
  };

  public query ({ caller }) func allMonths() : async [Text] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view months");
    };
    monthsMap.keys().toArray().sort();
  };

  public query ({ caller }) func isValidMonth(monthName : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can check months");
    };
    monthsMap.containsKey(monthName);
  };

  public query ({ caller }) func allBackendEntryPaymentsForMonth(monthName : Text) : async [BackendEntryPayment] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all users' data for a month");
    };
    
    switch (monthsMap.get(monthName)) {
      case (null) { Runtime.trap("Month does not exist") };
      case (?month) { month.allEntries.sort() };
    };
  };

  public shared ({ caller }) func saveNewEntryForMonth(entry : BackendEntryPayment) : async Bool {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can save entries");
    };

    let monthName = entry.targetMonth.month;
    let month = switch (monthsMap.get(monthName)) {
      case (null) { Runtime.trap("Internal error: Month should have been saved before") };
      case (?month) { month };
    };

    let entriesList = List.fromArray<BackendEntryPayment>(month.allEntries);
    entriesList.add(entry);
    let updatedEntries = entriesList.toArray();

    let prevMonthData : Month = {
      name = monthName;
      allEntries = updatedEntries;
    };
    monthsMap.add(monthName, prevMonthData);
    true;
  };

  // Admin function to update an existing entry (replaces categories in place)
  public shared ({ caller }) func updateEntryForMonth(entry : BackendEntryPayment) : async Bool {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can update entries");
    };

    let monthName = entry.targetMonth.month;
    let month = switch (monthsMap.get(monthName)) {
      case (null) { Runtime.trap("Month does not exist") };
      case (?m) { m };
    };

    let userId = entry.targetMonth.userId;
    var found = false;
    let updatedEntries = month.allEntries.map(
      func(e) {
        if (e.targetMonth.userId == userId and e.targetMonth.month == monthName) {
          found := true;
          entry;
        } else {
          e;
        };
      }
    );

    if (not found) {
      Runtime.trap("Entry not found for user in this month");
    };

    let updatedMonth : Month = {
      name = monthName;
      allEntries = updatedEntries;
    };
    monthsMap.add(monthName, updatedMonth);
    true;
  };

  public query ({ caller }) func allBackendEntryPaymentsForUserForMonth(monthName : Text, userId : Text) : async [BackendEntryPayment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view entries");
    };
    
    if (not canAccessUserData(caller, userId)) {
      Runtime.trap("Unauthorized: Can only view your own data");
    };
    
    switch (monthsMap.get(monthName)) {
      case (null) { Runtime.trap("Month does not exist") };
      case (?month) {
        month.allEntries.filter(func(e) { e.targetMonth.userId == userId }).sort();
      };
    };
  };

  public query ({ caller }) func allBackendEntryPaymentsForUserAllMonths(userId : Text) : async [BackendEntryPayment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view entries");
    };
    
    if (not canAccessUserData(caller, userId)) {
      Runtime.trap("Unauthorized: Can only view your own data");
    };
    
    let allEntries = List.empty<BackendEntryPayment>();

    for (month in monthsMap.values()) {
      let filtered = month.allEntries.filter(func(e) { e.targetMonth.userId == userId });
      allEntries.addAll(filtered.values());
    };

    allEntries.toArray().sort();
  };

  // Function for salesperson to update their own achievements
  public shared ({ caller }) func updateOwnAchievements(monthName : Text, categoryUpdates : [SaleCategoryTarget]) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update achievements");
    };
    
    let userProfile = switch (userProfiles.get(caller)) {
      case (?profile) { profile };
      case null { Runtime.trap("User profile not found") };
    };
    
    let userId = userProfile.id;
    
    let month = switch (monthsMap.get(monthName)) {
      case (null) { Runtime.trap("Month does not exist") };
      case (?m) { m };
    };
    
    // Find and update the user's entry
    let updatedEntries = month.allEntries.map(
      func(entry) {
        if (entry.targetMonth.userId == userId and entry.targetMonth.month == monthName) {
          // Update only the achieve values, keep targets unchanged
          let updatedCategories = entry.allCategories.map(
            func(cat) {
              let updateOpt = categoryUpdates.find(
                func(update) { update.category == cat.category }
              );
              switch (updateOpt) {
                case (?update) {
                  {
                    category = cat.category;
                    target = cat.target; // Keep original target
                    achieve = update.achieve; // Update achievement
                  };
                };
                case null { cat };
              };
            }
          );
          {
            targetMonth = entry.targetMonth;
            allCategories = updatedCategories;
          };
        } else {
          entry;
        };
      }
    );
    
    let updatedMonth : Month = {
      name = monthName;
      allEntries = updatedEntries;
    };
    monthsMap.add(monthName, updatedMonth);
    true;
  };
};
