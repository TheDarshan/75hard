# 75 Hard Tracker Security Specification

## Data Invariants
1. **Zero-Trust Identity**: Each user document `/users/{userId}` belongs strictly and exclusively to the authenticated user where `request.auth.uid == userId`.
2. **Strict Privacy & PII Protection**: Biometric metrics (age, height, weight, body fat %, notes, logs) are confidential. Cross-user reading or listing is strictly prohibited.
3. **Immutable Identity**: The `id` property in the incoming UserState document must always match `request.auth.uid` and `{userId}` path parameter.
4. **Data Integrity**: Input and task schemas are strictly validated with finite boundaries (e.g. valid age, height, weight, body fat values).

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Unauthenticated Read**: Attempting to read `/users/{userId}` without signing in (Rejected: `request.auth != null`).
2. **Cross-User Snooping**: User B attempting to read User A's `/users/{userA_id}` (Rejected: `request.auth.uid == userId`).
3. **Cross-User Modification**: User B attempting to overwrite User A's `/users/{userA_id}` (Rejected: `request.auth.uid == userId`).
4. **Identity Spoofing on Create**: Creating a document where `id` in payload differs from `request.auth.uid`.
5. **Path Poisoning**: Passing a malicious path like `/users/..%2Fother`.
6. **Resource Poisoning**: Injecting an unbounded 10MB payload into `dailyLogs` or notes.
7. **Negative or Out-of-Bounds Metrics**: Setting age < 0 or > 150, or negative weight.
8. **Invalid Status Transition**: Bypassing allowed status strings.
9. **Malicious Admin Escalation**: Attempting to inject elevated roles or flags into user document.
10. **Query Scraping (Unbounded List)**: Querying all `/users` without `where('id', '==', auth.uid)`.
11. **Type Poisoning**: Sending boolean for `currentDay` or numbers for string notes.
12. **Orphaned User Document**: Writing to a mismatched user path.
