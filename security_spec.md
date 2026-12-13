# Security Specification — QuizFlash Firestore Rules

## Data Invariants
1. User profile documents (`/users/{userId}`) belong strictly to `{userId}` or an admin; no email or PII is exposed in public collections.
2. Friend discovery uses `/friendCodes/{friendCode}` (`allow get` only; `allow list: if false`) and separates `create` vs `update` ownership so no user can overwrite another user's code or scrape the directory.
3. Multiplayer scores (`/rooms/{roomId}/scores/{playerUid}`) require `/rooms/{roomId}` to exist and `{playerUid}` to be in `participantUids` (Master Gate), and joins are strictly append-only (`hasAll(existing)` + `+1`).
4. Once a room reaches `status == 'finished'`, non-admin updates are blocked (Terminal State Locking).
5. Private study groups (`/groups/{groupId}`) restrict `list` to `memberUids` and enforce append-only joins.
6. Friend requests (`/friendRequests/{requestId}`) block self-invites and allow only the recipient (`toUid`) to transition `status` to `'accepted'`.
7. Feedback reports (`/reports/{reportId}`) can only be created with `status == 'enregistre'` and `authorUid == request.auth.uid`; only verified admins can update `status` or `adminNote`.
8. Admin custom questions (`/customQuestions/{questionId}`) and admin list views are restricted to verified admins (`request.auth.token.email == 'paulin.brunnengreber@gmail.com' && request.auth.token.email_verified == true` or `/admins/$(uid)`).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/userA`.
2. UserB reading `/users/userA` (PII isolation breach).
3. UserA creating `/users/userA` with a ghost field `isAdmin: true` (Shadow Field).
4. UserA updating `/users/userA` with `createdAt` modified (Immutable field breach).
5. UserA creating `/users/invalid..id!` with illegal characters (ID Poisoning).
6. UserA attempting `list` on `/friendCodes` to scrape all users, or UserB overwriting UserA's `/friendCodes/QF-AAA`.
7. Unverified email spoofing admin email (`email_verified: false`).
8. UserA creating `/reports/rep1` with `authorUid: 'userB'` (Identity spoofing).
9. UserA creating `/reports/rep1` with `status: 'resolu'` directly.
10. UserA updating `/friendRequests/uA_uB` to force `status: 'accepted'` without UserB's consent.
11. UserC (not in `participantUids`) writing `/rooms/r1/scores/userC`, or joining while removing `hostUid` from `participantUids`.
12. UserA writing `/customQuestions/q1` without verified admin privileges.
