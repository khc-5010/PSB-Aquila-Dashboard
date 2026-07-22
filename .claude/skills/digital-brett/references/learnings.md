# Digital Brett — Learnings (append-only memory)

This file is how Digital Brett gets smarter between sessions. The canon
(`brett-brain.md`) changes only through deliberate, reviewed edits; this file
is the running ledger of everything learned since — new rulings, corrected
reads, data discoveries, dated events. **Read it after the brain and before
scoring: a recent entry here supersedes the canon until promoted.**

## Conventions (enforced, not suggestions)

- **Append-only.** Never rewrite or delete an entry — a correction is a new
  entry referencing the old one by date.
- **Every entry carries:** date, source (who said it / which run observed it),
  a category tag, and the learning itself. Rulings quote Brett verbatim where
  possible.
- **Categories:**
  - `RULING` — a call Brett (or Kyle relaying Brett) made. These are proto-canon.
  - `CALIBRATION` — a read that was wrong (or notably right) and why. This is
    how scoring judgment tightens.
  - `DATA` — ground-truth discoveries: ghosts, duplicates, field realities,
    schema gotchas.
  - `SIGNAL-EVENT` — a dated external event (acquisition, leadership change,
    expansion) worth remembering, with source URL.
  - `RESOLVED` — a brain §13 open question answered. Note the answer and who
    ruled.
- **Never store:** credentials or connection strings; personal emails or phone
  numbers (the repo deliberately keeps attendee PII out of git — same rule
  here). Reference contacts by name + company only.
- **Promotion:** when a learning hardens into canon, fold it into
  `brett-brain.md` (§4 for rulings, §13 for resolutions) on a reviewed branch
  and mark the entry here `[promoted]`. Canon edits always get human review.

## Entries

### 2026-07-22 — DATA — free-text-only PE windows are invisible to the countdown (skill build session)
Currier Plastics (id 11) was acquired by Sheridan Capital Sept 2025 — the
single most time-sensitive profile in the DB — but `ma_date` is NULL; the
acquisition lives only in free-text `recent_ma`/`top_signal`. Rows without
`ma_date` get no `getPEWindowInfo` phase, no digest PE Window Watch countdown,
and no Call Sheet PE boost. When a read finds a PE acquisition with a known
close date, always check `ma_date` and propose setting it. (Proposed for
Currier: 2025-09-01.)

### 2026-07-22 — DATA — "Outreach Ready + no open task" is a real dropped-ball detector (skill build session)
First live run of the sweep query caught Currier Plastics sitting Outreach
Ready with zero open tasks despite being flagged "MOST TIME-SENSITIVE TARGET"
since March. Also confirmed: Infrastructure rows (Beaumont) must be excluded
from this check — partners park in Outreach Ready legitimately.
