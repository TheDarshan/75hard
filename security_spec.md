# 75 Hard Tracker Security Specification

## Data Invariants
1. A UserState must always have an ID, Name, and mapped tasks/inputs.
2. Users (Darshan and Deepika) can view each other's data to maintain accountability.
3. Data must strictly follow the `UserState` schema to prevent "Resource Poisoning".

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Spoofing**: Attempt to write a UserState where `id` doesn't match the path `userId`.
2. **Resource Poisoning**: Injection of a 10MB string into the `dailyLogs` array.
3. **Invalid Type**: Setting `currentDay` to a boolean.
4. **Shadow Field**: Adding a `isAdmin: true` field not defined in the schema.
5. **Missing Required**: Writing a document without the `tasks` map.
6. **Path Variable Poisoning**: Using a path ID with special characters like `../root`.
7. **Malformed List**: Setting `weightHistory` to a string instead of a list.
8. **Enum Violation**: Setting `status` to `invalid_status`.
9. **Unsigned Write**: Attempting to write without authentication (if restricted).
10. **State Shortcut**: Attempting to set `currentDay` to 100 on creation.
11. **Large Document**: Exceeding the 1MB Firestore document limit with junk keys.
12. **Recursive Write**: Attempting to trigger infinite loops via triggers (not applicable here but tested via depth rules).

## Test Runner
The following tests will be verified against the rules.
(Standard firestore.rules.test.ts structure would follow)
