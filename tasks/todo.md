# Task: Research Brief Prompt Regeneration (persist / regenerate from Edit Brief modal)

**Branch:** `claude/research-brief-prompt-regen-96sgr2`
**Type:** Frontend-only (prompt generation is 100% client-side). No backend, no schema, no template edits.
**Status:** COMPLETE — implemented + verified (build, byte-identity, real-prospect, ontology decoupling); docs updated. Check-in answers: leave extraction untouched · inline in modal · make both editable.

## Goal
Add the ability to regenerate the research-brief prompt at any time from inside the existing
**Edit Brief** modal, in two modes, with the output landing in an **editable** field before copy:
1. **Refresh / Update** — regenerate seeded with the existing brief, so a re-run looks for what's
   *new or changed* since the last brief.
2. **Re-run / Clean slate** — regenerate from the company's structured fields only, ignoring the
   prior brief, so it can be hand-edited (e.g. "this site is part of a larger enterprise").

---

## RECON FINDINGS (verified against working tree)

### Prompt generation (the function to reuse)
- **`src/components/prospects/ResearchPromptModal.jsx`** — the ONLY prompt generator + its sole entry point.
  - Template fetched at line ~19: `fetch('/prompts/deep-research-template.md')`, cached in a module-level `templateCache`.
  - `injectVariables(template, p)` (lines ~33–39): regex `template.replace(/\{\{(\w+)\}\}/g, (m,key) => p[key] ?? 'N/A')`.
    **Identity map** — every `{{var}}` == a `prospect_companies` column name. No mapping object to extend.
  - **Output is READ-ONLY** — renders in a `<pre>` (lines ~82–84); footer is only Close + Copy to Clipboard.
    (The task assumed it was editable; it is not. New feature must add an editable `<textarea>`.)
  - The template has **no `{{brief_content}}` slot** — the research prompt never sees brief text.
    "Seeded with existing brief" must be composed *around* the base prompt, not via a template var.
- Launched from `ProspectDetail.jsx:790` ("Generate Research Prompt" button → `setShowPromptModal(true)`).

### Button-swap logic
- **`ProspectDetail.jsx:352`** — `const researchBrief = attachments.find(a => a.attachment_type === 'research_brief')`.
- **`ProspectDetail.jsx:770–804`** — ternary on `researchBrief`:
  - brief present → renders `<ResearchBriefPanel>` (which contains the **"Edit Brief"** button, `ResearchBriefPanel.jsx:115–125`, fires `onEdit` → `setEditingBrief(researchBrief)` at `:777`).
  - no brief → shows "Generate Research Prompt" + "Attach Research Brief" buttons.

### Edit Brief modal (where the two buttons go)
- **`src/components/prospects/AttachResearchModal.jsx`** (139 lines) — handles BOTH create + edit.
  - Props: `{ prospect, onClose, onSaved, existingAttachment = null }`; `const isEditing = !!existingAttachment` (:7).
  - Rendered edit-mode at `ProspectDetail.jsx:1208–1218` (`existingAttachment={editingBrief}`).
  - Layout: header (:60–71) → Edit/Preview toggle row (:73–88) → body textarea/preview (:90–108) → footer button cluster (:110–134, `Cancel` + `Update/Save`).
  - Save: `handleSave()` (:13–55) POSTs to `?action=update-attachment` (edit) or `?action=attach` (create).

### Backend save handlers (in `api/prospects.js`) — NOT to be changed
- `?action=attach` (:4255–4300): INSERT into `prospect_attachments`; on `research_brief`, auto-advances
  `prospect_status` to 'Outreach Ready' if in (Identified/Prioritized/Research Complete) + logs transition. No ontology.
- `?action=update-attachment` (:4226–4252): UPDATE content/title only. Explicit comment: do NOT auto-advance status. No ontology.
- `?action=delete-attachment` (:3755–3767): DELETE row only. No ontology.

### ⚠️ CRITICAL — the task's extraction premise is INACCURATE
> "Saving a research brief triggers Layer-2 ontology extraction..."

**It does not.** Layer-2 extraction is **100% manual**: user copies an extraction prompt
(`ExtractionPromptModal`) or clicks "Extract with AI" (`ImportOntologyModal` → read-only
`?action=ai-extract-ontology`), then **manually confirms an import** → `?action=import-ontology-extraction`
(the ONLY Layer-2 writer). Brief attach/update/delete perform **zero** ontology writes; there is no FK
from ontology tables to `prospect_attachments`. Traced all 6 `rebuildOntology*` call sites — none is the brief path.

**Consequences for this task:**
- Re-saving a brief **cannot** duplicate/orphan ontology edges (save is a no-op on the ontology). The
  "idempotent re-extraction" guardrail is satisfied trivially by NOT touching the save/extraction path.
- My feature only **generates prompt text** (upstream of even writing a brief) → zero ontology interaction.
- Pre-existing latent issue (out of scope): stale Layer-2 edges are never pruned across brief revisions.
  Flagged as an open question; NOT fixing it here.

---

## PROPOSED PLAN (files to touch)

1. **NEW `src/utils/researchPrompt.js`** — extract the single generator so it's reused, not reinvented:
   - `fetchResearchTemplate()` (moves the fetch + module cache)
   - `injectVariables(template, prospect)` (moved verbatim)
   - `buildResearchPrompt(prospect, { mode = 'clean', existingBrief = null })`:
     - `clean` → `injectVariables(template, prospect)` (byte-identical to today's output)
     - `refresh` → base prompt + an "UPDATE mode" directive + the prior brief appended for reference
2. **EDIT `ResearchPromptModal.jsx`** — call `buildResearchPrompt(prospect,{mode:'clean'})` (single source of truth). Output identical → no regression. *(Optionally make its field editable too — see Decision 3.)*
3. **EDIT `AttachResearchModal.jsx`** (edit mode only) — add a collapsible "Regenerate research prompt"
   section with two buttons (Refresh / Clean-slate) + an **editable `<textarea>`** (separate from the
   brief-content textarea) + a Copy button. Uses `buildResearchPrompt`.
4. **NO** changes to: backend, DB, `deep-research-template.md`, ontology, ProspectDetail data plumbing
   (`AttachResearchModal` already receives the full `prospect` — confirm at implementation).
5. **CLAUDE.md** — document the reusable generator + the manual-extraction clarification.

## OPEN DECISIONS (checking in before implementing)
1. **Extraction scope** — leave the save/extraction path untouched (recommended), or also address stale-edge pruning (bigger, riskier)?
2. **UX placement** — inline collapsible section in the Edit Brief modal (recommended, no new modal stacking) vs. a separate stacked prompt modal?
3. **Existing modal** — also make the pre-brief "Generate Research Prompt" modal editable for consistency, or leave it read-only?
4. Button labels + "what's new since last brief" phrasing — proposing defaults; will refine in `implementation-notes.html`.

## GUARDRAILS CHECKLIST
- [x] Idempotent re-extraction — N/A confirmed (save path writes 0 ontology rows; no FK to attachments). Extraction untouched.
- [x] Reuse, don't reinvent — ONE generator `buildResearchPrompt` in `src/utils/researchPrompt.js`, imported by both modals.
- [x] Editable output preserved — regenerate output is an editable `<textarea>`; existing modal also upgraded to editable.
- [x] No enum/category changes.
- [x] Import boundaries — client util only; no cross-module server-action imports; no `api/` changes.
- [x] Verify both paths: (a) both modes generate correct prompts (harness + real prospect), (b) save endpoints + brief textarea untouched, (c) ontology decoupled (0 attachment refs; handlers have no ontology SQL).

## VERIFICATION PLAN
- `npm run build` PASS; desktop layout invariant.
- Clean-mode output **byte-identical** to pre-refactor (diff generated strings).
- Generation correctness for both modes against a real prospect (Node harness using DATABASE_URL).
- Re-save safety: code inspection shows attach/update/delete handlers untouched; DB query shows a sample
  prospect's Layer-2 edge count stable (demonstrates decoupling).
