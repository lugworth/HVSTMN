# GLADE Firestore Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths under `/databases/{database}/documents` are denied for both reads and writes.
2. **Strict PII Isolation**: `/users/{userId}` holds `email`, `displayName`, and `photoURL`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own profile. `list` on `/users` is strictly forbidden (`allow list: if false`).
3. **Master Gate on Subcollection**: No read, list, create, update, or delete on `/users/{userId}/saves/{slotId}` is permitted unless the parent `/users/{userId}` document exists and belongs to the verified caller.
4. **Strict Slot ID Whitelist**: Only `auto`, `slot1`, and `slot2` are valid `{slotId}` document IDs (`^(auto|slot1|slot2)$`), preventing arbitrary subcollection spam or Denial-of-Wallet junk IDs.
5. **Anti-Update-Gap & Immutable Fields**: Both `create` and `update` invoke `isValidUserProfile` / `isValidCloudSave`. `uid`, `slotId`, and `createdAt` are immutable after creation; `updatedAt` and `createdAt` must equal `request.time`.
6. **Secure List Queries**: `allow list` on `/users/{userId}/saves` requires `resource.data.uid == request.auth.uid` plus parent profile existence, preventing client-delegated query scraping.
7. **Native Maps & Size Boundaries**: Every string and map has explicit `.size()` bounds synchronized verbatim with `firebase-blueprint.json`. No `JSON.stringify` payloads.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Unauthenticated read/write**: `request.auth == null` reading `/users/alice` or `/users/alice/saves/slot1`.
2. **Unverified email write**: `request.auth = { uid: "alice", token: { email_verified: false } }` creating `/users/alice`.
3. **Cross-user PII peek**: `bob` attempting `get` on `/users/alice`.
4. **User directory scraping**: `alice` attempting `list` on `/users`.
5. **Identity spoofing on create**: `alice` writing `/users/alice/saves/slot1` with `uid: "bob"`.
6. **Shadow/ghost field injection**: `alice` creating or updating `/users/alice` with extra field `isAdmin: true`.
7. **Orphaned subcollection write**: `alice` creating `/users/alice/saves/slot1` before `/users/alice` exists.
8. **ID poisoning / invalid slot name**: `alice` creating `/users/alice/saves/evil_slot_999` or a 200-char slot ID.
9. **Client-forged timestamp**: `alice` creating `/users/alice/saves/slot1` with `createdAt` != `request.time`.
10. **Immutable field tampering on update**: `alice` updating `/users/alice/saves/slot1` to change `createdAt` or `slotId`.
11. **Value/type poisoning on update**: `alice` updating `/users/alice/saves/slot1` with `farmer: ""` (violates `minLength: 1`), `season: 9`, or `farmer` exceeding `maxLength: 64`.
12. **Cross-user save deletion**: `bob` attempting `delete` on `/users/alice/saves/slot1`.
