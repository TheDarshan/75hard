# 75 Hard Tracker Security Specification

## Data Invariants
1. **Zero-Trust Verified Identity**: Every `/users/{userId}` document belongs strictly to an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`).
2. **Strict Privacy & PII Protection**: Biometrics (`age`, `height`, `weight`, `startingWeight`, `bodyFat`), email, notes, and logs are never readable or listable by other users.
3. **Immutable Identity & Baseline**: `id` must always match `request.auth.uid` and `{userId}` on create and remain unchanged on update. Once set, `profile.startingWeight` cannot be overwritten.
4. **Action-Based Strict Updates**: Updates are partitioned into explicit actions (`affectedKeys().hasOnly(...)`) wrapped by full schema validation (`isValidUserState(incoming())`).
5. **Bounded Resources**: Strings, maps, and arrays (`weightHistory`, `history`, `dailyLogs`) carry explicit size limits to prevent resource poisoning.
6. **Self-Serve Deletion**: Verified owners may delete their own `/users/{userId}` document during permanent account deletion.

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Unauthenticated Read**: Read `/users/{userId}` with `request.auth == null` → DENIED.
2. **Unverified Email Access**: Read or write `/users/{userId}` with `request.auth.token.email_verified == false` → DENIED.
3. **Cross-User Snooping**: User B reads User A's `/users/{userA}` → DENIED.
4. **Cross-User Modification / Deletion**: User B updates or deletes User A's `/users/{userA}` → DENIED.
5. **Identity Spoofing on Create**: Create `/users/{uid}` where payload `id != request.auth.uid` → DENIED.
6. **Shadow / Ghost Field Escalation**: Create or update containing `isAdmin: true` or `role: "admin"` → DENIED via `hasOnly`.
7. **Path Poisoning**: Access `/users/bad$id%2F..` → DENIED via `isValidId` regex.
8. **Out-of-Bounds Biometrics**: Set `age: 5`, `height: 999`, `weight: -10`, or `bodyFat: 99` → DENIED.
9. **Baseline Tampering**: Overwrite existing `profile.startingWeight` to spoof weight loss delta → DENIED.
10. **Array Exhaustion**: Write > 150 items in `dailyLogs` or > 200 items in `weightHistory` → DENIED.
11. **Unbounded List Scraping**: Execute collection query on `/users` without `where('id', '==', auth.uid)` → DENIED.
12. **Type Poisoning**: Send boolean for `currentDay`, string for `profile.weight`, or invalid `status` enum → DENIED.
