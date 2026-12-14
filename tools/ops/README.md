# Operations pilot

The production site imports none of these files. Keep the project standalone and private. Never paste a member export, credentials, logs or mailbox contents into Git.

## Verify locally

Run `node tools/ops/test.cjs` for the offline Apps Script adapter and safety cases. For the full check use `sh tools/ops/verify.sh /absolute/path/to/another/checkout/.next` from the isolated checkout with dependencies installed. The separate dev cache supplies font CSS and font files. The build replaces this checkout’s .next output. Stop its local preview first. The fixture accepts only read requests to the loopback database URL and returns empty lists. Application availability, sign-in and authenticated views cannot be tested against empty data.

## Review on a copy

Use the existing standalone project. Keep the manifest in sync and compare the editor with Pilot.gs before changing anything. No deployments or triggers. Confirm the owner and private spreadsheet ID in Project Settings. Never point COPY_ID at the live tracker.

1. Use Today for the private snapshot and Requests for a single verified Call or Post per person. Check current projects, consent, chat, Sent, Drafts and Scheduled first. Preview is wording only.
2. After owner authorization, set MODE to PREVIEW and run previewPilot. Compare the counts with the last seven days of inbox replies. Check unmatched and excluded messages manually, including alias rewrites, archived mail, missed group deliveries and replies outside the window. A reaction is not a commitment.
3. RECORD requires a separate decision. It appends only to Review and Suggestions. Source IDs prevent duplicate receipt logging. Suggestions are limited to one per address across both kinds for the lifetime of the ledger. Preserve ledgers between tests. Reconcile interrupted writes before retrying. Return MODE to OFF.
4. Never apply a stale suggestion. Reopen the thread and compare the current roster with the snapshot. Ignore superseded entries. Do not change another person's membership based on a missing reply.

For regression testing, replay.cjs accepts JSON on stdin with people and either events or messages. Use synthetic rows with email in column D. For messages, supply Gmail-style header arrays and decoded UTF-8 plain text in body.data. It tests routing with a local decoding stub. Output includes identifiers and hashes, so keep it private. The history and workbook utilities are local audit tools only.
