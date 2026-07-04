// Stale-contact "where are they now?" deep-research prompt + findings parser.
//
// Mirrors the research-brief prompt flow (src/utils/researchPrompt.js): fetch a static
// /prompts/*.md template, inject {{vars}}, hand the copy-only prompt to the user to run in an
// EXTERNAL Claude session with web search on, then paste the returned JSON back for review.
// (The in-app Together.ai model cannot browse the web, so live "where are they now" research
// MUST happen in a web-search-capable session — see implementation-notes.html.)
//
// Reuses the generic injectVariables from researchPrompt.js (identity map, missing -> 'N/A').
// Client-only; the template is a static asset -> plain fetch, never authFetch.

import { injectVariables } from './researchPrompt'

let contactTemplateCache = null

export async function fetchContactRefreshTemplate() {
  if (contactTemplateCache) return contactTemplateCache
  const res = await fetch('/prompts/contact-refresh-template.md')
  if (!res.ok) throw new Error('Failed to load contact-refresh template')
  contactTemplateCache = await res.text()
  return contactTemplateCache
}

/** Build the targeted deep-research prompt for one stale contact + the company on file. */
export async function buildContactRefreshPrompt(contact, prospect) {
  const template = await fetchContactRefreshTemplate()
  const data = {
    contact_name: contact?.name,
    contact_role: contact?.role,
    contact_email: contact?.email,
    contact_phone: contact?.phone,
    contact_source: contact?.source,
    contact_notes: contact?.notes,
    last_contacted: contact?.last_contacted ? String(contact.last_contacted).split('T')[0] : null,
    company_on_file: prospect?.company,
    company_city: prospect?.city,
    company_state: prospect?.state,
    company_website: prospect?.website,
  }
  return injectVariables(template, data)
}

// Strip ```json fences / prose and parse the first {...} block. Mirrors parseExtractionJson
// (api/prospects.js). Returns the parsed object, or null if nothing parseable.
export function parseContactFindings(text) {
  if (!text) return null
  let s = String(text).trim()
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) s = fenced[1].trim()
  const first = s.indexOf('{')
  const last = s.lastIndexOf('}')
  if (first === -1 || last === -1 || last < first) return null
  try {
    return JSON.parse(s.slice(first, last + 1))
  } catch {
    return null
  }
}

// SYNC: certainty vocabulary reuses the ontology's (ImportOntologyModal VALID_CONFIDENCES /
// api/prospects.js AI_EXTRACT_CONFIDENCES). Certainty is optional on a finding (defaults to
// the softest interpretation in the UI); type is required.
export const CONTACT_CERTAINTIES = ['Confirmed', 'Likely', 'Inferred']
export const CONTACT_FINDING_TYPES = ['contact_update', 'moved_on', 'new_company', 'new_contact']

/** Validate parsed findings; returns an array of human-readable error strings (empty = valid). */
export function validateContactFindings(data) {
  const errors = []
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    errors.push('Top-level result must be a JSON object.')
    return errors
  }
  if (!Array.isArray(data.findings)) {
    errors.push('Result is missing a "findings" array.')
    return errors
  }
  if (data.findings.length === 0) errors.push('"findings" is empty — nothing to review.')
  data.findings.forEach((f, i) => {
    const at = `findings[${i}]`
    if (!f || typeof f !== 'object') {
      errors.push(`${at} must be an object.`)
      return
    }
    if (!CONTACT_FINDING_TYPES.includes(f.type)) {
      errors.push(`${at}.type "${f.type}" must be one of: ${CONTACT_FINDING_TYPES.join(', ')}.`)
    }
    if (f.certainty && !CONTACT_CERTAINTIES.includes(f.certainty)) {
      errors.push(`${at}.certainty "${f.certainty}" must be one of: ${CONTACT_CERTAINTIES.join(', ')}.`)
    }
    if (f.type === 'contact_update' && (!f.fields || typeof f.fields !== 'object')) {
      errors.push(`${at} (contact_update) needs a "fields" object.`)
    }
    if (f.type === 'moved_on' && !f.to_company) {
      errors.push(`${at} (moved_on) needs a "to_company".`)
    }
    if (f.type === 'new_company' && !(f.company && f.company.company)) {
      errors.push(`${at} (new_company) needs "company.company".`)
    }
    if (f.type === 'new_contact' && !(f.contact && f.contact.name)) {
      errors.push(`${at} (new_contact) needs "contact.name".`)
    }
  })
  return errors
}
