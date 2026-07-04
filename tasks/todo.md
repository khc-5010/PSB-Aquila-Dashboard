# Task: Stale-Contact Deep-Research Refresh

**Branch:** `claude/research-brief-prompt-regen-96sgr2` (restarted from `origin/main` @ 51c3c9e after PR #159 merged)
**Type:** Frontend-only, reusing existing endpoints. Mirrors the "generate prompt → run externally → paste JSON → validate → preview → human-confirm → write" pattern. NO backend/DB/ontology changes.
**Status:** COMPLETE — implemented + verified (build, logic harness, dedupe against live data). UI click-through accept pending Kyle's preview (env has no local server). Ready to commit.

## Goal
From a contact that's gone cold, run a targeted "where are they now" deep research and surface, **as reviewable proposals** (nothing auto-mutates):
- whether they've moved on from the company on file,
- a fresh contact and/or a newly discovered company worth adding,
- an **AI certainty score + sources** on each finding.
Accept/reject per finding; accepted new companies enter via the standard prospect-insert (Layer-1 auto-derives).

## Check-in decisions (confirmed)
1. **Write mechanism:** reuse existing endpoints (contacts PATCH/POST + prospect-create POST). Zero backend change.
2. **"Moved on":** note-append only, never delete.
3. Stated: paste-baseline only (Together.ai has no web browsing); certainty = ontology `Confirmed/Likely/Inferred`; Refresh on every contact (subtle stale hint from `last_contacted`).

---

## RECON FINDINGS (verified against live Neon DB + working tree)

### Contacts model — `prospect_contacts`
- Cols: `id`, `prospect_id` (FK→prospect_companies, ON DELETE CASCADE), `name` (NOT NULL), `role`, `email`, `phone`, `notes`, `source`, `last_contacted` (DATE), `created_by`, `created_at`, `updated_at`. **No status/staleness column; no UNIQUE on (prospect_id,email).**
- CRUD (all `?action=contacts` in `api/prospects.js`): GET list `:3113`; POST create `:4302` (logs `Contact added:`); PATCH update `:4793` via `contact_id` (**no** activity log); DELETE `:3794` via `contact_id`+`deleted_by` (logs `Contact removed:`).
- UI: `src/components/prospects/contacts/ContactsSection.jsx` — props `{ prospectId, onActivityChanged }`, self-fetches; per-contact hover cluster (`Pencil`/`Trash2`) at `:175-192` = home for a "Refresh" button. `ContactEditor.jsx` = inline form. Rendered at `ProspectDetail.jsx:1151`.

### Layer-1 company create (required path for new companies)
- `POST /api/prospects` (no action) `:4675` — only `company` required; INSERT then `rebuildOntologyForProspect(sql, id)` `:4707` auto-derives the Company node. **Canonical path.** No dedupe / no UNIQUE on `company` → check existence myself.

### Prompt-gen + propose/accept pattern (mirror target)
- `src/utils/researchPrompt.js` (`buildResearchPrompt`/`injectVariables`/`fetchResearchTemplate`; plain `fetch` for `/prompts/*.md`). `ExtractionPromptModal.jsx`, `ImportOntologyModal.jsx` (paste JSON → `validateImportData` → preview w/ confidence pills → import on explicit confirm).
- Server split: `?action=ai-extract-ontology` (GET, read-only, `parseExtractionJson`) vs `?action=import-ontology-extraction` (POST, confirmed writer). NOT reused here (no backend change) but the client-parse pattern is.

### ⚠️ KEY CONSTRAINT — Together.ai has NO web browsing (verified 3 ways)
Server-side agentic "where are they now" is impossible without fabricating → dangerous for people data. Baseline = external-Claude-with-web-search prompt-paste. Agentic option noted-and-rejected.

### Confidence vocabulary (reuse — spec-directed)
- Ontology `confidence`: **`Confirmed` | `Likely` | `Inferred`** (green/yellow/gray pills, `ImportOntologyModal.jsx:19`). Reuse per-finding.
- Dedupe MATCH confidence: reuse `src/utils/fdaMatch.js` `scoreFdaCandidate` (`strong|possible|weak`, `normalizeCompanyName`).

### Enums / stop-and-confirm
- `category` free-text, no DB CHECK. Novel category → buckets to `'Other'` (`getParentCategory`, `src/utils/categoryGroups.js`) → **stop-and-confirm trigger**. Safe default: accepted companies insert with `category` NULL.
- Function count 10/12; add `?action=` arms to `api/prospects.js` if ever needed (not needed here); `requireAuth` file-guard `:1448` covers new actions.

---

## PLAN (baseline — frontend-only)
1. **NEW template** `public/prompts/contact-refresh-template.md` — instructs external Claude (**web search ON**) to find "where are they now" and emit fenced-JSON `findings[]`, each with `type`, `certainty` (Confirmed/Likely/Inferred), `sources[]`, `rationale`, proposed data. Anti-fabrication rule.
2. **NEW util** `src/utils/contactRefreshPrompt.js` — `buildContactRefreshPrompt(contact, prospect)` (inject contact + company-on-file) + `parseContactFindings(text)` (fence-strip + JSON.parse) + `validateContactFindings(...)`.
3. **NEW modal** `src/components/prospects/contacts/ContactRefreshModal.jsx` (z-[60]) — steps: **Prompt** (editable textarea, copy) → **Paste** (JSON) → **Review** (per-finding cards: certainty pill, sources, rationale, proposed data, dedupe warnings, Accept/Reject).
4. **ContactsSection.jsx** — per-contact `RefreshCw` button in hover cluster; `onRefreshContact(contact)` prop; `refreshSignal` prop to re-fetch after accept.
5. **ProspectDetail.jsx** — `refreshingContact` state, render modal, add to `anySubModalOpen` Escape guard, wire post-accept refresh (`fetchActivityLog` + contacts re-fetch + optional prospect-list refresh).
6. **Accept dispatch:** contact_update → PATCH `?action=contacts`; new_contact → POST `?action=contacts`; new_company → POST `/api/prospects` (Layer-1); moved_on → append dated/sourced note to existing contact (never delete). Linked findings create company→contact in order.
7. **Dedupe:** review fetches company list, `fdaMatch` surfaces likely matches; exact normalized match requires explicit "create anyway"; contact dedupe by email/name within target.
8. **CLAUDE.md** — contacts model, Layer-1 path, prompt/propose pattern, no-web-browsing note.

## GUARDRAILS CHECKLIST
- [x] No auto-mutation — propose/parse writes nothing; each Accept is an explicit call to a tested endpoint. Structural, not UI-only.
- [x] Certainty surfaced — `Confirmed/Likely/Inferred` pills + `sources[]` per finding; "no source cited" flagged red.
- [x] Dedupe before insert — `fdaMatch.normalizeCompanyName` surfaces matches (verified vs live 925-company set); "link to existing" gate; contact dedupe by email/name.
- [x] New companies via Layer-1 — POST `/api/prospects` only (auto-derives Company node).
- [x] No silent enum/category change — category NEVER sent from research; suggestion → notes; inserted NULL.
- [x] Import boundaries — prospects-module endpoints only; no cross-module imports; no `api/` changes.
- [x] Verify: build + logic harness (13/13) + dedupe (3/3) on real data. UI click-through accept = Kyle's preview (no local server here).

## VERIFICATION PLAN
- `npm run build`; desktop invariant.
- Prompt generates with a real contact (all `{{vars}}` resolve).
- Findings JSON parses → proposals render with certainty + sources; dedupe surfaces a known duplicate.
- Accept: update contact (PATCH), add contact (POST), create company (POST /api/prospects) → confirm new Company ontology node auto-derives (query `ontology_entities` for new id); reject leaves everything untouched.
- Confirm no duplicate rows / no orphaned ontology edges after the run.
