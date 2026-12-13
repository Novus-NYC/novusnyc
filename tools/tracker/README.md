# Marketing tracker connection

The Google Sheet is the team's record. The portal's Marketing Projects page reads it and saves edits back through `Tracker.gs`. There is no second copy and no database table.

What it can change: every column on the two project tabs except the business name, and rows in its own Deliverables tab. It can also add a project. It doesn't touch People, Open Leads or the WhatsApp tabs.

An open page checks the sheet every 15 seconds, and again when someone comes back to it. It waits while a project is open for editing. Phone and email columns load only when someone opens a project's details.

Check-ins go in the newest Saturday column. If the sheet doesn't have this week's yet, the first check-in saved adds it.

How it avoids mistakes:

- An edit is refused if anyone changed that row after the page loaded it.
- Text is stored as text, so Sheets can't turn it into a date, number or formula.
- Rows are found by business name at the moment of saving, so sorting the sheet is safe. Two rows with the same name are refused.
- Notes and check-ins are added to, never replaced. Links inside notes are kept.
- Every change is written to the Change log tab with who made it, and can be undone from the page until someone edits that cell again.
- Only portal owners and admins can open the page. Requests are signed and expire after five minutes.

## Test without touching anything real

    node tools/tracker/test.cjs
    node tools/ops/local.cjs

The second command opens the portal on http://localhost:3418 with made-up data. The sign-in is in the file.

## Connect it

Try it on a copy of the tracker first, then repeat with the live sheet's ID.

1. Create a new Apps Script project in the Novus account. Paste in `Tracker.gs` and `appsscript.json`.
2. In Project Settings, add script properties: `SHEET_ID`, `SECRET` (at least 32 random characters), and `MODE` set to `READ`.
3. Run `setUpTracker` once and approve the permission. It adds empty Deliverables and Change log tabs at the end of the sheet.
4. Deploy as a web app that runs as you, with access for anyone. The address alone gives no access without the secret.
5. In Vercel, set `TRACKER_API_URL` to the web app address and `TRACKER_API_SECRET` to the same secret, then deploy.
6. Open Marketing Projects and compare it with the sheet. When it matches, change `MODE` to `WRITE`.

To switch it off, set `MODE` to `OFF`. The sheet keeps working as it always has.
