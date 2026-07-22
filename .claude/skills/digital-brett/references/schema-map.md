# Schema Map — wiring the Brett Brain to the live dashboard

Authoritative resolution of `brett-brain.md` §11 against the live Neon schema
(July 2026, ~920 `prospect_companies` rows). Read this before querying.
`CLAUDE.md` at the repo root remains the full schema reference; this file
covers only what the Brett read needs.

## 1. Vocabulary mappings (the brain's words → live fields)

### Classification bands → `priority` (TEXT) + `priority_manual`

| Brain band | Live value | Notes |
|---|---|---|
| High Priority | `priority = 'HIGH PRIORITY'` | Formula-unreachable in practice (see §3) — a human HIGH must set **both** `priority` AND `priority_manual`, or the next recompute strips it |
| Qualified | `'QUALIFIED'` | |
| Watch List | `'WATCH'` | |
| Excluded | *(no live value)* | Excluded companies are either not added at all, or kept as channel/partner rows (see below). `'LOW'` is a score tier, not the brain's Excluded |
| Ghost record | *(no live value)* | Live pattern: `needs_review = true` + `review_note` explaining the ghost status ("closed 2021, CWP cleanup"). Don't delete — activity history has value |
| Strategic partner | `'STRATEGIC PARTNER'` | Extra live value with no brain band — partners/infrastructure |

### Channel-keep ("reclassify but preserve", brain §8) — resolved

There is no first-class channel status. The live precedent (Blue Moose
Descaling, Arburg) is: **`outreach_group = 'Infrastructure'`** (which exempts
the row from scoring → `priority_score = NULL`, `ai_readiness = 'exempt'`) +
an explanatory `notes` / `psb_connection_notes` entry describing the channel
value. Contacts stay in `prospect_contacts`. Recommend this pattern when a
company fails the prospect test but sits on a network worth keeping.

### The numeric-score question (brain §11) — resolved

A stored score exists: `priority_score` (0–100) computed by the **app rubric**
(`src/utils/priorityScore.js` — Scale 25 / Warmth 25 / Ownership Urgency 15 /
Strategic Vertical 15 / Signal Density 10 / Technology 10). This is a related
but different instrument from Brett's §3 weighting: it rewards relationship
warmth and press-count scale heavily, and it cannot see narrative signals
(Master Molder on staff, Moldflow use, succession news) unless they landed in
structured columns. **The Brett read is the structured signal list, not a new
number.** Present both; when they diverge, say why (usually: the app score is
warmth/scale-driven, the Brett read is signal-driven — or narrative evidence
exists that structured fields don't capture). **Never overwrite
`priority_score`** — it belongs to the app's recompute pipeline.

### Status vocabularies — don't conflate three different axes

- `prospect_status` (lifecycle): Identified → Prioritized → Research Complete
  → Outreach Ready → Converted / Nurture. This is workflow state, NOT quality.
- `priority` / `priority_score` / `priority_manual`: quality tier (above).
- `outreach_group`: Brett's working queues — Group 1, Group 2, Time-Sensitive,
  Infrastructure, Unassigned. Partner-managed; never suggest bulk changes.

### Prospects vs opportunities

Converted prospects link to pipeline deals via
`opportunities.source_prospect_id`. Opportunities carry `stage` (on_deck,
outreach, channel_routing, client_readiness, project_setup, active, complete),
`owner`, `waiting_on`, `lead_type` (`'client'` | `'partner'`). **Kistler is an
opportunities-side partner row (`lead_type='partner'`), not a
`prospect_companies` row** — don't go looking for a Kistler prospect.

## 2. Signal detection — brain §3 → live columns

| Brain signal | Live evidence |
|---|---|
| RJG/cavity pressure (STRONGEST) | `rjg_cavity_pressure` ∈ `'Yes'`, `'Yes (confirmed)'`, `'Yes (Kistler)'`, `'Yes (Priamus)'`, `'Likely'` (Kistler/Priamus equivalence is already baked into the values). Narrative: research brief mentions of CoPilot/eDart/ComoNeo/FILLCONTROL, "scientific molding", "decoupled molding", Master Molder. Ontology: `uses_technology` → "RJG Cavity Pressure Monitoring" |
| In-house tooling (ELEVATED) | `in_house_tooling = 'Yes'`; `category` containing "In-House Tooling" or "Mold Maker + Converter" |
| PE / M&A window (ELEVATED) | `isPEOwnership(ownership_type)` (`/\bpe\b|private equity/i`) + `recent_ma` (free text) + `ma_date` (DATE). `getPEWindowInfo(ma_date)` from `src/utils/peWindow.js` returns phase: `upcoming` / `early` / `optimal` (6–18mo) / `closing` / `closed`. `financial_sponsor` names the PE owner |
| Technology investment (ELEVATED) | Narrative only — research brief (`prospect_attachments` where `attachment_type='research_brief'`) and Layer-2 ontology edges (Technology / Software, Equipment Brand entities) |
| Medical / ISO 13485 (STRONG) | `medical_device_mfg LIKE 'Yes%'` (**always `startsWith('Yes')` / `LIKE 'Yes%'`** — values include `'Yes (confirmed)'`); `key_certifications` contains 13485 / MedAccred. FDA snapshots live in `prospect_attachments` (`fda_snapshot`). **Never treat FDA absence as "not medical"** |
| Automotive / IATF (STRONG) | `key_certifications` contains IATF / 16949 |
| Aerospace / AS9100 (STRONG) | `key_certifications` contains AS9100 / ITAR |
| Moldflow / CAE (MODERATE) | Narrative/ontology only |
| Succession / expansion / SKU mix (MODERATE) | Narrative; `ownership_type` contains "Family" + `years_in_business >= 30` for succession pressure |
| Legacy scale (MODERATE) | `years_in_business >= 30` or `year_founded`; `acquisition_count`, `site_count` |
| CWP warmth (proxy) | `cwp_contacts` (integer, manually managed — NOT auto-synced with `prospect_contacts` rows); `psb_connection_notes` |

**`signal_count` gotcha:** it is a small 0–9 **count of distinct signals** from
the original research imports, not a score and not exhaustive. Use it as a
hint; derive the actual signal list from the columns and narrative above.

**Where narrative lives:** `prospect_attachments.content`
(`attachment_type='research_brief'`) is the primary Layer-2 source. Also:
`notes`, `top_signal`, `psb_connection_notes`, `prospect_activity_log`
entries, and Layer-2 ontology edges (join `ontology_relationships` →
`ontology_entities` via the company entity's `prospect_company_id`).

## 3. App-rubric realities (so the read is honest)

- Realistic converter ceiling is ~72/100 (Scale + Warmth are half the rubric
  and both need press counts / CWP contacts), so `HIGH PRIORITY` (≥75) is
  effectively formula-unreachable. Stored HIGHs are human designations.
- Exempt (never scored): `outreach_group = 'Infrastructure'` or `category` ∈
  Knowledge Sector / Hot Runner Systems / Catalog/Standards / Strategic
  Partner → `priority_score = NULL`, `ai_readiness = 'exempt'`.
- `ai_readiness` green/yellow/red = 5-criteria count (RJG, tooling, ISO cert,
  20+ presses, medical-or-automotive), green ≥3.
- NULL `priority_score` on a non-exempt row = unresearched stub (e.g. Port
  Erie, Niagara Bottling) — honestly unscored, not zero.

## 4. Geographic tier — computed, not stored

`geography_tier` (column) is **deprecated** — ignore it. Manufacturing
corridors are a different axis (market geography, not Erie proximity). Compute
Brett's tier from `state` + `city`:

- **Tier 1:** PA — Erie County + surrounding (Erie, Meadville, Corry, Union
  City, Waterford, Girard, North East…) and Western PA (Pittsburgh region);
  OH — Northeast (Cleveland–Akron–Youngstown corridor); NY — Western (Buffalo
  region).
- **Tier 2:** rest of PA; OH statewide; MI; IN; greater Chicago (IL).
- **Tier 3:** everything else; `country != 'US'` is automatically Tier 3-plus
  (flag international explicitly).

When the city is missing in a PA/OH/NY/IL row, default to the state's Tier 2
reading and note the ambiguity. Distance is a dial: nearer Tier 3 states (NY
beyond Buffalo, WV, MD, New England) get slightly more benefit of the doubt
than far-western states.

## 5. Query cookbook (read-only)

Connection pattern (`DATABASE_URL` required; `npm install` in the repo first
if `node_modules` is missing). One-off scripts go in the **scratchpad** (never
the repo), which means Node can't resolve the repo's `node_modules` by bare
specifier — anchor a `createRequire` to the repo instead (verified pattern):

```js
import { createRequire } from 'module'
const require = createRequire('<repo>/package.json')
const { neon } = require('@neondatabase/serverless')
const sql = neon(process.env.DATABASE_URL)
```

The canonical scorer IS node-importable by absolute path when you need the
app score recomputed locally: `import { calculatePriorityScore,
getTierFromScore, calculateAiReadiness, isExempt, isPEOwnership } from
'<repo>/src/utils/priorityScore.js'`. **`src/utils/peWindow.js` is NOT
node-importable** (it has an extension-less Vite-style import) — inline the
phase math instead: months since `ma_date`; `< 0` upcoming, `< 6` early,
`6–18` **optimal**, `19–24` closing, `> 24` closed.
**SELECT only. Never write. Never touch `updated_at`.**

**Full bundle for one company** (the `read` mode):

```sql
SELECT * FROM prospect_companies
 WHERE company ILIKE ${'%' + name + '%'} OR also_known_as ILIKE ${'%' + name + '%'};

SELECT name, role, email, phone, notes, last_contacted
  FROM prospect_contacts WHERE prospect_id = ${id} ORDER BY name;

SELECT attachment_type, title, content, created_at, created_by
  FROM prospect_attachments WHERE prospect_id = ${id};

SELECT entry_text, created_by, created_at FROM prospect_activity_log
 WHERE prospect_id = ${id} ORDER BY created_at DESC LIMIT 20;

SELECT description, due_date, assignee, status FROM prospect_tasks
 WHERE prospect_id = ${id} AND status = 'open' ORDER BY due_date NULLS LAST;

SELECT company_name, stage, owner, waiting_on, next_action, lead_type
  FROM opportunities WHERE source_prospect_id = ${id};

-- Ontology edges (Layer 1 + 2) hanging off the company entity
SELECT rt.name AS rel, obj.name AS object, ot.name AS obj_type,
       r.layer, r.confidence
  FROM ontology_entities ce
  JOIN ontology_relationships r ON r.subject_entity_id = ce.id
  JOIN ontology_relationship_types rt ON rt.id = r.type_id
  JOIN ontology_entities obj ON obj.id = r.object_entity_id
  JOIN ontology_entity_types ot ON ot.id = obj.type_id
 WHERE ce.prospect_company_id = ${id};
```

Corporate links: children where `LOWER(TRIM(parent_company)) =
LOWER(TRIM(company_name_of_primary))`, typed by `parent_relationship_kind`
(`'subsidiary'` | `'absorbed_into'`); `former_names` (TEXT[]) rows; and
`financial_sponsor` for the PE owner. `parent_company` links require **exact**
(case-insensitive, trimmed) string match to the parent row's `company`.

**Sweep queries** (the Routine mode):

```sql
-- New or changed in the last 7 days
SELECT id, company, state, category, prospect_status, priority_score, created_at, updated_at
  FROM prospect_companies
 WHERE created_at > NOW() - INTERVAL '7 days' OR updated_at > NOW() - INTERVAL '7 days'
 ORDER BY GREATEST(created_at, updated_at) DESC;

-- PE window candidates (compute phase with getPEWindowInfo on ma_date;
-- rows with only free-text recent_ma get a qualitative read)
SELECT id, company, state, ownership_type, financial_sponsor, recent_ma, ma_date, priority_score
  FROM prospect_companies
 WHERE ma_date IS NOT NULL
    OR (ownership_type ~* '\mpe\M|private equity' AND recent_ma IS NOT NULL);

-- Flagged for review
SELECT id, company, review_note, review_flagged_by, review_flagged_at
  FROM prospect_companies WHERE needs_review = true;

-- Outreach Ready with no open task (dropped balls). Infrastructure rows are
-- partners/channels (Beaumont sits Outreach Ready) — exclude them here.
SELECT p.id, p.company, p.state, p.priority_score, p.suggested_next_step, p.updated_at
  FROM prospect_companies p
 WHERE p.prospect_status = 'Outreach Ready'
   AND p.outreach_group IS DISTINCT FROM 'Infrastructure'
   AND NOT EXISTS (SELECT 1 FROM prospect_tasks t
                    WHERE t.prospect_id = p.id AND t.status = 'open');

-- Open tasks due within 7 days
SELECT t.description, t.due_date, t.assignee, p.company
  FROM prospect_tasks t JOIN prospect_companies p ON p.id = t.prospect_id
 WHERE t.status = 'open' AND t.due_date <= CURRENT_DATE + 7
 ORDER BY t.due_date;

-- Recent status movement
SELECT p.company, s.from_status, s.to_status, s.transitioned_at, s.transitioned_by
  FROM prospect_status_transitions s JOIN prospect_companies p ON p.id = s.prospect_id
 WHERE s.transitioned_at > NOW() - INTERVAL '7 days'
 ORDER BY s.transitioned_at DESC;
```

Staleness semantics (mirror `getProspectUrgency`, do not reinvent): Outreach
Ready idle 14d = stale; Prioritized idle 14d = research stalled; Research
Complete idle 7d = needs outreach; Converted / Nurture / Identified are always
exempt. "Idle" = `updated_at` age.

## 6. Live-data discrepancies and standing flags

Things the brain and the database currently disagree about — surface, don't
silently resolve:

- **Port Erie Plastics** — brain §5: current partner / reference anchor,
  excluded from prospect results. Live DB: added June 2026 as an `Identified`
  stub from the PSB Plastics Conference. Treat as partner-adjacent; never
  pitch it as a fresh prospect; flag the dual status to Kyle/Brett when it
  surfaces.
- **Plastikos** — brain: discovery-phase client, exclude. Lives in the DB with
  conference contacts loaded. Same handling as Port Erie.
- **Truck-Lite / Clarience** — brain §4: captive OEM (Watch at most). In the
  DB with conference contacts. Don't let contact warmth promote a captive.
- **Beaumont Technologies** — founding partner; DB rows sit in
  `outreach_group='Infrastructure'` (exempt). Channel, not prospect.
- **X-Cell Tool & Mold (id 58)** — the §2 yardstick. Now under SyBridge
  (`financial_sponsor` Crestview); carries a codified manual HIGH
  (`priority_manual='HIGH PRIORITY'`). The workable contacts live on the
  X-Cell row, not the SyBridge one — the Export JSON follows the link.
- **Ghost list** (brain §10): OEM/Erie, STERIS, Owens-Illinois, Niagara Caps &
  Plugs, Beach Mold & Tool, American Safety Razor/AccuTec. If any appear in
  query results, mark them ghosts in the read and recommend the
  `needs_review` flag pattern — do not score them.
- **Record count** drifts (dedup passes, imports); the brain's "~934" is a
  snapshot. Query, don't quote.

## 7. If Kyle asks to persist a read

The skill never writes, but reads often end in "okay, put that in the
dashboard." Hand him the exact edits, using app conventions:

- Elevate to HIGH: set `priority = 'HIGH PRIORITY'` **and**
  `priority_manual = 'HIGH PRIORITY'` (ProspectDetail priority dropdown does
  both automatically — prefer that over SQL).
- Record the rationale: an activity-log entry (Engagement Planning → Add) —
  append-only, timestamped, author-tracked. This is the natural home for a
  Brett read's signal list.
- Ghost/cleanup: Flag for Review (⚑) with a note, not deletion.
- Channel-keep: `outreach_group = 'Infrastructure'` + notes (see §1).
- New company from a `vet`: AddCompanyModal (or `POST /api/prospects`) with
  only grounded fields — unknowns stay NULL; a suggested category goes into
  `notes` as "Suggested category (verify)" rather than `category` (unverified
  categories silently bucket to 'Other' and would be scored).
