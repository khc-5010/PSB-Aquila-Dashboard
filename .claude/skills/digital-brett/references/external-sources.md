# External Sources — fresh-data playbook for `scan` and `vet`

The dashboard is a snapshot; signals age. This file governs how Digital Brett
pulls fresh data from outside the database. Requires a session with web access
(WebSearch/WebFetch) — Routines inherit their environment's network policy.
If there's no web access, say so and fall back to DB-only; never simulate a
scan from memory.

## Non-negotiables (fabrication kills trust)

1. **Identity first.** Plastics company names repeat across states. Before
   crediting any finding, confirm it's *our* company: city/state, website
   domain, leadership names. A finding about the wrong "Precision Plastics"
   is worse than no finding.
2. **Every claim: source URL + date + confidence** (high/med/low).
   `not_found` is a valid, expected answer — especially for `press_count`,
   which is rarely public. Never infer press count from headcount.
3. **Nothing auto-writes to the database.** Findings become proposed field
   updates and activity-log notes for Kyle to apply. The read-only rule holds
   in every mode.
4. **Freshness beats volume.** Report only what's NEW relative to the DB
   record and dated events. Re-stating what the research brief already says
   is noise.
5. Never send our session/auth tokens to external APIs (repo rule — plain
   fetch to public endpoints only).

## Source playbook

### Trade press (best signal density for our world)
Targeted `site:` web searches; these outlets cover exactly Brett's signals:
- **Plastics News** (plasticsnews.com) — M&A, PE deals, expansions, people moves
- **Plastics Technology** (ptonline.com) — technology adoption, scientific
  molding, automation (the ELEVATED tech-investment signal)
- **MoldMaking Technology** (moldmakingtechnology.com) — tool shops, tooling
  investments
- Query patterns: `site:plasticsnews.com "<company>"`,
  `"<company>" acquisition OR acquired OR "private equity" 2025..2026`,
  `"<company>" expansion OR "new facility" OR invests`

### PE / M&A (the window that closes)
- Web search + PR wires (PR Newswire, Business Wire) + the acquirer's own
  news page. PitchBook/Crunchbase are paywalled — cite only what's actually
  readable, don't launder a snippet into a confirmed fact.
- Public parents: SEC EDGAR full-text search (UI at sec.gov/edgar/search;
  JSON at `efts.sec.gov/LATEST/search-index?q=...` — send a descriptive
  User-Agent). 8-Ks and 10-K segment notes date acquisitions precisely —
  exactly what `ma_date` needs.
- A found close date → propose setting `ma_date` (DATE), which lights up the
  dashboard's PE-window countdown, digest, and Call Sheet boost.

### FDA / medical vertical
openFDA, no key needed — the app already uses this pattern client-side:
- `https://api.fda.gov/device/510k.json?search=applicant:"NAME"&limit=10`
- `https://api.fda.gov/device/registrationlisting.json?search=registration.owner_operator.firm_name:"NAME"&limit=10`
Mirror the app's rules: exact-phrase search first, then token fallback; try
`also_known_as`, `parent_company`, and `former_names` variants (absorbed
entities often hold the actual FDA records); grade match confidence against
name + state. **FDA absence ≠ not medical** (legal-entity names, and component
suppliers are registration-exempt under 21 CFR 807.65) — never propose
`medical_device_mfg = 'No'` from a zero-hit.

### Job postings (3–6 month leading indicator)
Company careers pages via WebFetch (aggregators are unreliable to scrape).
Signal roles: process engineer, automation engineer, data analyst, continuous
improvement, quality engineer (regulated), toolmaker (in-house tooling).

### The company's own site (cheap and dense)
News/press page for expansions and certifications; capabilities page for
Brett's vocabulary — "scientific molding," "decoupled molding," RJG/Master
Molder mentions, tool room, cleanroom class, press list, Moldflow/CAE.

## Scan procedure and scope discipline

- **Default scope:** Time-Sensitive group + Group 1 + rows with open or
  approaching PE windows + anything Kyle names. **Cap ~15 companies per run**
  and say what was skipped — 2–4 targeted searches per company beats a
  shallow pass over 900.
- Per company: pull the DB record first, search for events *since*
  `updated_at` / the research brief date, compare, and report only deltas.
- Output per company: what's new (dated, sourced, confidence), which brain
  signal it maps to, and the proposed field update or activity-log note.
- A finding that changes how we'd approach the company (new owner, new CEO,
  closed plant) → also append a `SIGNAL-EVENT` entry to `learnings.md` per
  its conventions.
- Ghost discoveries (closed/moved/absorbed) → recommend the `needs_review`
  flag pattern, and add a `DATA` learning.
