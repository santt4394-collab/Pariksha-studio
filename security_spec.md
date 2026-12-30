# Security Specification — Pariksha Studio (Firestore)

## 1. Data Invariants
1. **Owner-Only Privacy (PII Isolation)**: Every document under `/users/{userId}` (including `email`), `/users/{userId}/papers/{paperId}`, and `/users/{userId}/quizAttempts/{attemptId}` is readable and writable ONLY by the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Master Gate**: Any write or read under `/users/{userId}/papers/{paperId}` or `/users/{userId}/quizAttempts/{attemptId}` requires the parent `/users/{userId}` document to exist via `exists()`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `id`, and `createdAt` cannot be altered on update; `createdAt` on create and `updatedAt` on update must equal `request.time`.
4. **Strict Keys & No Ghost Fields**: Every create checks `keys().hasAll(...) && keys().hasOnly(...)`. Every update uses an action branch with `affectedKeys().hasOnly(...)`.
5. **Bounded Types & Sizes**: Every string, array (`generalInstructions.size() <= 10`, `sections.size() <= 6`), and ID path variable (`^[a-zA-Z0-9_\-]+$`, `<= 128`) is strictly validated.
6. **Immutable Quiz Attempts**: Quiz attempt records are append-only (or deletable by owner); client updates are denied so recorded scores cannot be tampered with.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/alice`.
2. Verified user `bob` reading `/users/alice` (PII leak attempt).
3. Verified user `bob` listing `/users/alice/papers`.
4. Unverified email (`email_verified: false`) creating `/users/alice`.
5. `alice` creating `/users/alice` with spoofed `ownerId: "bob"`.
6. `alice` creating `/users/alice` with ghost field `isAdmin: true`.
7. `alice` creating `/users/alice` with forged `createdAt` (client timestamp instead of `request.time`).
8. `alice` updating `/users/alice` to mutate `ownerId` or `createdAt`.
9. `alice` creating `/users/alice/papers/bad$id!` (ID poisoning).
10. `alice` creating `/users/alice/papers/p1` with `sections` size > 6 or `paperTitle` > 200 chars (Denial of Wallet).
11. `alice` creating `/users/alice/papers/p1` with invalid `maxMarks: 999`.
12. `alice` updating `/users/alice/quizAttempts/q1` to change `score` after submission.
