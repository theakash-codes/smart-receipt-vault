# Security Specification for Smart Receipt Vault

## Data Invariants
1. A receipt must belong to exactly one user (`userId`).
2. A receipt must have a valid price (non-negative).
3. Timestamps (`createdAt`, `updatedAt`) must be set by the server.
4. Users can only read, update, or delete their own receipts.

## The Dirty Dozen Payloads (Rejection Tests)
1. **Identity Spoofing**: Register a receipt for another user's UID.
2. **Access Breach**: Attempt to read a receipt belonging to another user.
3. **Ghost Fields**: Add `isVerified: true` to a receipt.
4. **ID Poisoning**: Use a 1MB string as a receipt document ID.
5. **Price Manipulation**: Set a negative price.
6. **Timeline Fraud**: Manually set `createdAt` to a past or future date instead of `request.time`.
7. **Privilege Escalation**: Attempt to update `userId` after creation.
8. **PII Leak**: List receipts without a `userId` filter to see all users' data.
9. **No Auth Write**: Attempt to create a receipt while signed out.
10. **Resource Exhaustion**: Send a 1MB string in `productName`.
11. **Type Poisoning**: Send a list instead of a number for `price`.
12. **Malformed UUID**: Use an invalid character in the document ID.

## Test Runner (Logic Check)
The `firestore.rules` will be verified against these scenarios using standard Boolean logic in the rule blocks.
