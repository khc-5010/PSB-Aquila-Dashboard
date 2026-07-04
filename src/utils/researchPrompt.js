// Single source of truth for the deep-research-brief prompt.
//
// The generator used to live inline in ResearchPromptModal.jsx. It was extracted here so the
// Edit Brief modal can REGENERATE the prompt in two modes without duplicating the generator
// (see CLAUDE.md → Research Workflow & Attachments). Both callers import from this module:
//   - ResearchPromptModal (pre-brief "Generate Research Prompt") uses mode 'clean'.
//   - AttachResearchModal (Edit Brief → Regenerate prompt) uses 'clean' and 'refresh'.
//
// Client-only. The template is a static asset, so it uses plain fetch (NOT authFetch) — never
// send the session token to a static file. (Vercel serverless cannot import from src/ anyway.)

let templateCache = null

/** Fetch (and module-cache) the deep-research prompt template. */
export async function fetchResearchTemplate() {
  if (templateCache) return templateCache
  const res = await fetch('/prompts/deep-research-template.md')
  if (!res.ok) throw new Error('Failed to load template')
  templateCache = await res.text()
  return templateCache
}

/**
 * Replace every {{var}} with prospect[var]. This is an IDENTITY MAP over prospect_companies
 * column names (there is no separate mapping object) — a "clean-slate from structured fields"
 * prompt is exactly this. Missing / null / empty → 'N/A'. (Moved verbatim from ResearchPromptModal.)
 */
export function injectVariables(template, p) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const val = p?.[key]
    if (val === null || val === undefined || val === '') return 'N/A'
    return String(val)
  })
}

// Prepended in 'refresh' mode. The base template has no {{brief_content}} slot, so the prior brief
// is composed AROUND the injected base prompt rather than interpolated into it.
const REFRESH_DIRECTIVE = `UPDATE MODE — REFRESH OF AN EXISTING RESEARCH BRIEF

A prior research brief for this company already exists (included at the end of this prompt under
"EXISTING RESEARCH BRIEF"). Treat it as the current baseline. Your job is to find and report what has
CHANGED or is NEW since it was written — for example: new market/technology signals, acquisitions or
ownership changes, leadership moves, capacity or press additions, new certifications, new facilities or
sites, and corrections to previously-recorded facts. Extend and correct the prior brief rather than
starting from scratch, and call out explicitly where nothing has changed. Follow the full research
framework below for structure and scoring.

`

const EXISTING_BRIEF_HEADER = `

=== EXISTING RESEARCH BRIEF (reference — identify what has changed or is new since this) ===

`

/**
 * Build the research-brief prompt.
 *   mode 'clean'   → structured fields only. Byte-identical to the original Generate Research Prompt.
 *   mode 'refresh' → same base prompt, wrapped with an UPDATE directive and the prior brief appended,
 *                    so a re-run looks for what is new/changed. Falls back to clean output if no brief.
 */
export async function buildResearchPrompt(prospect, { mode = 'clean', existingBrief = null } = {}) {
  const template = await fetchResearchTemplate()
  const base = injectVariables(template, prospect)
  if (mode === 'refresh' && existingBrief && existingBrief.trim()) {
    return `${REFRESH_DIRECTIVE}${base}${EXISTING_BRIEF_HEADER}${existingBrief.trim()}\n`
  }
  return base
}
