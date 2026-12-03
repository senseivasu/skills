# Module: API, Backend & CLI Contract Testing

Applicable to **REST/GraphQL/gRPC services, serverless functions, and CLI tools**.

## 1. API & Backend Checks
- **Happy-Path & Schema Validation**: Verify status codes, response shapes, types, and pagination/sorting.
- **Negative & Malformed Payloads**:
  - Missing required fields, wrong types, negative/out-of-range numbers, oversized payloads, and invalid enum values should return clean `4xx` errors—never `500`.
- **Auth & Access Control**: Unauthenticated (`401`) and unauthorized/cross-tenant (`403`) requests are rejected without leaking sensitive data.
- **Idempotency & Concurrency**: Duplicate writes, retries, and invalid state transitions behave deterministically.

## 2. CLI Checks
- **Exit Codes & Streams**: Valid runs exit `0` with clean `stdout`; invalid flags, missing files, or bad inputs exit non-zero with actionable `stderr`.
- **Edge Inputs**: Quoted paths with spaces, empty stdin, missing env vars, and `--help` / `--version` flags.
