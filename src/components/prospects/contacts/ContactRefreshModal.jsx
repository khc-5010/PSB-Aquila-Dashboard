import { useState, useEffect } from 'react'
import { X, Copy, Check, ExternalLink, AlertTriangle } from 'lucide-react'
import { useAuth, authFetch } from '../../../context/AuthContext'
import { buildContactRefreshPrompt, parseContactFindings, validateContactFindings } from '../../../utils/contactRefreshPrompt'
import { normalizeCompanyName } from '../../../utils/fdaMatch'
import { copyText } from '../../../utils/exportProspect'

// Stale-contact "where are they now?" refresh. Two steps: (1) generate the deep-research prompt
// to run in an EXTERNAL Claude session with web search on; (2) paste the returned JSON and review
// each finding as an accept/reject PROPOSAL. Nothing writes until the user accepts a finding, and
// each accept calls an existing, tested endpoint (contacts PATCH/POST, or the Layer-1 prospect
// create POST). The parse/preview path performs no writes — no-auto-mutation is structural.

const FINDING_META = {
  contact_update: { label: 'Update this contact', hint: 'Corrected fields for the existing record' },
  moved_on: { label: 'Moved on', hint: 'Noted on the existing record — never deletes it' },
  new_company: { label: 'New company to add', hint: 'Enters via the standard insert (ontology auto-derives)' },
  new_contact: { label: 'New contact to add', hint: 'Added under the chosen company' },
}

function CertaintyPill({ level }) {
  const l = level || 'Inferred'
  const cls = l === 'Confirmed' ? 'bg-green-100 text-green-700'
    : l === 'Likely' ? 'bg-yellow-100 text-yellow-700'
    : 'bg-gray-100 text-gray-600'
  return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${cls}`}>{l}</span>
}

function Sources({ sources }) {
  const list = Array.isArray(sources) ? sources : sources ? [sources] : []
  if (list.length === 0) return <span className="text-[11px] text-red-500 italic">no source cited</span>
  return (
    <div className="flex flex-col gap-0.5">
      {list.map((s, i) => (
        typeof s === 'string' && /^https?:\/\//i.test(s) ? (
          <a key={i} href={s} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#041E42] hover:underline inline-flex items-center gap-1 break-all">
            <ExternalLink className="w-3 h-3 flex-shrink-0" />{s}
          </a>
        ) : (
          <span key={i} className="text-[11px] text-gray-500 break-words">{String(s)}</span>
        )
      ))}
    </div>
  )
}

// Keep only allowed, non-empty fields from an AI-proposed object.
function pickFields(obj, keys) {
  const out = {}
  if (!obj || typeof obj !== 'object') return out
  for (const k of keys) {
    const v = obj[k]
    if (v !== null && v !== undefined && String(v).trim() !== '') out[k] = String(v).trim()
  }
  return out
}

const today = () => new Date().toISOString().slice(0, 10)
const srcStr = (f) => (Array.isArray(f.sources) ? f.sources.join(', ') : f.sources || '')

export default function ContactRefreshModal({ contact, prospect, onClose, onApplied }) {
  const { user } = useAuth()
  const [view, setView] = useState('prompt') // 'prompt' | 'results'

  const [promptText, setPromptText] = useState('')
  const [promptLoading, setPromptLoading] = useState(true)
  const [promptError, setPromptError] = useState(null)
  const [copied, setCopied] = useState(false)

  const [rawJson, setRawJson] = useState('')
  const [parseError, setParseError] = useState(null)
  const [parsing, setParsing] = useState(false)
  const [summary, setSummary] = useState('')
  const [items, setItems] = useState(null) // null until parsed
  const [companies, setCompanies] = useState(null)
  const [prospectContacts, setProspectContacts] = useState([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const text = await buildContactRefreshPrompt(contact, prospect)
        if (!cancelled) setPromptText(text)
      } catch (e) {
        if (!cancelled) setPromptError(e.message)
      } finally {
        if (!cancelled) setPromptLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [contact, prospect])

  async function handleCopy() {
    const ok = await copyText(promptText)
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2000) }
  }

  // Fetch existing companies + this prospect's contacts once, for dedupe surfacing.
  async function fetchDedupeData() {
    let companyList = companies
    if (!companyList) {
      try {
        const res = await authFetch('/api/prospects')
        const data = res.ok ? await res.json() : []
        companyList = (Array.isArray(data) ? data : []).map(p => ({
          id: p.id, company: p.company, state: p.state, norm: normalizeCompanyName(p.company),
        }))
      } catch { companyList = [] }
      setCompanies(companyList)
    }
    try {
      const res = await authFetch(`/api/prospects?action=contacts&id=${prospect.id}`)
      const data = res.ok ? await res.json() : []
      setProspectContacts(Array.isArray(data) ? data : [])
    } catch { /* non-fatal */ }
    return companyList
  }

  async function handleParse() {
    setParseError(null)
    setParsing(true)
    try {
      const parsed = parseContactFindings(rawJson)
      if (!parsed) {
        setParseError('Could not find valid JSON. Paste the ```json block the research session returned.')
        return
      }
      const errs = validateContactFindings(parsed)
      if (errs.length) {
        setParseError(errs.slice(0, 6).join('  ·  '))
        return
      }
      const companyList = await fetchDedupeData()
      const newItems = parsed.findings.map(f => {
        let matches = []
        if (f.type === 'new_company' && f.company?.company) {
          const norm = normalizeCompanyName(f.company.company)
          matches = companyList
            .filter(c => c.norm && (c.norm === norm || (norm.length >= 5 && (c.norm.startsWith(norm) || norm.startsWith(c.norm)))))
            .slice(0, 5)
        }
        return { finding: f, status: 'pending', error: null, createdId: null, linkChoice: null, matches }
      })
      setSummary(parsed.summary || '')
      setItems(newItems)
    } finally {
      setParsing(false)
    }
  }

  function updateItem(idx, patch) {
    setItems(prev => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  async function patchContact(contactId, fields) {
    const res = await authFetch(`/api/prospects?action=contacts&contact_id=${contactId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields),
    })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to update contact')
  }

  // Resolve the company a new_contact should attach to.
  function resolveTargetCompanyId(finding, allItems) {
    if (finding.target === 'same_prospect') return prospect.id
    const companyItem = allItems.find(it => it.finding.type === 'new_company')
    if (!companyItem) return prospect.id // no new company in payload → fall back to this prospect
    return companyItem.linkChoice || companyItem.createdId // null until the company is resolved
  }

  async function acceptFinding(idx) {
    const item = items[idx]
    const f = item.finding
    updateItem(idx, { status: 'saving', error: null })
    try {
      if (f.type === 'contact_update') {
        const fields = pickFields(f.fields, ['role', 'email', 'phone', 'notes', 'last_contacted'])
        if (Object.keys(fields).length === 0) throw new Error('No usable fields in this proposal.')
        await patchContact(contact.id, fields)
        updateItem(idx, { status: 'done' })
      } else if (f.type === 'moved_on') {
        const note = `[Refresh ${today()}] Appears to have moved on from ${prospect.company}`
          + (f.to_company ? ` to ${f.to_company}` : '')
          + ` — ${f.certainty || 'Inferred'}.`
          + (srcStr(f) ? ` src: ${srcStr(f)}` : '')
        const existing = contact.notes ? `${contact.notes}\n` : ''
        await patchContact(contact.id, { notes: existing + note })
        updateItem(idx, { status: 'done' })
      } else if (f.type === 'new_company') {
        if (item.linkChoice) {
          updateItem(idx, { status: 'done', createdId: item.linkChoice }) // linked to existing — no create
        } else {
          const c = f.company || {}
          const suggested = c.category ? ` Suggested category (verify before classifying): ${c.category}.` : ''
          // NOTE: category is intentionally NOT sent — never insert a research-proposed category
          // (novel values silently bucket to "Other"); a human classifies after adding.
          const notes = [
            c.notes || '',
            `Added via contact refresh of ${contact.name} (${prospect.company}). ${f.certainty || 'Inferred'}.`,
            srcStr(f) ? `src: ${srcStr(f)}.` : '',
            suggested,
          ].filter(Boolean).join(' ').trim()
          const body = {
            company: c.company,
            website: c.website || null,
            city: c.city || null,
            state: c.state || null,
            notes,
            source_report: `Contact refresh (${today()})`,
            prospect_status: 'Identified',
            added_by: user?.name || 'Unknown',
          }
          const res = await authFetch('/api/prospects', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
          })
          if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to create company')
          const created = await res.json()
          updateItem(idx, { status: 'done', createdId: created.id })
        }
      } else if (f.type === 'new_contact') {
        const targetId = resolveTargetCompanyId(f, items)
        if (!targetId) throw new Error('Accept the new company first, so we know where to add this contact.')
        const c = f.contact || {}
        const body = {
          prospect_id: targetId,
          name: c.name,
          role: c.role || null,
          email: c.email || null,
          phone: c.phone || null,
          source: `Contact refresh (${f.certainty || 'Inferred'})`,
          notes: srcStr(f) ? `src: ${srcStr(f)}` : null,
          created_by: user?.name || 'Unknown',
        }
        const res = await authFetch('/api/prospects?action=contacts', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to add contact')
        updateItem(idx, { status: 'done' })
      }
      onApplied?.()
    } catch (e) {
      updateItem(idx, { status: 'error', error: e.message })
    }
  }

  // Warn if a same-prospect new_contact looks like an existing one.
  function contactDupWarning(f) {
    if (f.type !== 'new_contact' || f.target !== 'same_prospect') return null
    const c = f.contact || {}
    const email = (c.email || '').toLowerCase().trim()
    const name = (c.name || '').toLowerCase().trim()
    const hit = prospectContacts.find(pc =>
      (email && (pc.email || '').toLowerCase().trim() === email) ||
      (name && (pc.name || '').toLowerCase().trim() === name))
    return hit ? `Looks like existing contact "${hit.name}"${hit.email ? ` (${hit.email})` : ''}` : null
  }

  const doneCount = items ? items.filter(it => it.status === 'done').length : 0

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-[#041E42]">Refresh contact — {contact.name}</h3>
            <p className="text-sm text-gray-500 mt-0.5 truncate">
              On file at {prospect.company}{contact.role ? ` · ${contact.role}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 max-sm:p-2.5" title="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step toggle */}
        <div className="flex px-5 pt-3 gap-2">
          <button
            onClick={() => setView('prompt')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${view === 'prompt' ? 'bg-[#041E42] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            1 · Prompt
          </button>
          <button
            onClick={() => setView('results')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${view === 'results' ? 'bg-[#041E42] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            2 · Paste &amp; review{items ? ` (${doneCount}/${items.length})` : ''}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {view === 'prompt' ? (
            <div className="flex flex-col h-full">
              <p className="text-xs text-gray-500 mb-2">
                Copy this prompt and run it in a <strong>new Claude session with web search ON</strong>. Paste the JSON it returns into the &ldquo;Paste &amp; review&rdquo; tab. This is copy-only — it changes nothing here.
              </p>
              {promptLoading ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">Building prompt…</div>
              ) : promptError ? (
                <div className="flex-1 flex items-center justify-center text-red-500 text-sm">{promptError}</div>
              ) : (
                <>
                  <textarea
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    spellCheck={false}
                    className="flex-1 w-full min-h-[300px] font-mono text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-[#041E42]/20 resize-none"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] text-gray-400">Editable — tweak before copying.</span>
                    <button onClick={handleCopy} className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#041E42] rounded-lg hover:bg-[#041E42]/90 min-w-[150px] justify-center">
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copied!' : 'Copy prompt'}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : !items ? (
            <div className="flex flex-col h-full">
              <p className="text-xs text-gray-500 mb-2">
                Paste the JSON returned by the research session. It's parsed into reviewable proposals — <strong>nothing is saved until you Accept a finding.</strong>
              </p>
              <textarea
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='{ "findings": [ ... ] }'
                spellCheck={false}
                className="flex-1 w-full min-h-[280px] font-mono text-sm border border-gray-300 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-[#041E42]/20 resize-none"
              />
              {parseError && <p className="mt-2 text-sm text-red-600">{parseError}</p>}
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleParse}
                  disabled={!rawJson.trim() || parsing}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#041E42] rounded-lg hover:bg-[#041E42]/90 disabled:opacity-50"
                >
                  {parsing ? 'Parsing…' : 'Parse findings'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              {summary && <p className="text-sm text-gray-700 mb-3 bg-blue-50 border border-blue-100 rounded-lg p-3">{summary}</p>}
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500">
                  {items.length} finding{items.length !== 1 ? 's' : ''} · nothing saves until you Accept. Rejecting touches nothing.
                </p>
                <button onClick={() => { setItems(null); setRawJson('') }} className="text-xs text-gray-500 hover:text-[#041E42] underline">
                  Paste different results
                </button>
              </div>

              <div className="space-y-3">
                {items.map((item, idx) => {
                  const f = item.finding
                  const meta = FINDING_META[f.type] || { label: f.type, hint: '' }
                  const dupWarn = contactDupWarning(f)
                  return (
                    <div key={idx} className={`border rounded-lg p-3 ${item.status === 'done' ? 'border-green-200 bg-green-50/40' : item.status === 'rejected' ? 'border-gray-200 bg-gray-50 opacity-60' : 'border-gray-200'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-gray-900">{meta.label}</span>
                            <CertaintyPill level={f.certainty} />
                          </div>
                          <p className="text-[11px] text-gray-400">{meta.hint}</p>
                        </div>
                        <div className="flex-shrink-0">
                          {item.status === 'done' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700"><Check className="w-4 h-4" />Applied</span>
                          ) : item.status === 'rejected' ? (
                            <button onClick={() => updateItem(idx, { status: 'pending' })} className="text-xs text-gray-500 hover:text-[#041E42] underline">Undo</button>
                          ) : (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => acceptFinding(idx)}
                                disabled={item.status === 'saving'}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-[#041E42] rounded hover:bg-[#041E42]/90 disabled:opacity-50"
                              >
                                {item.status === 'saving' ? 'Saving…' : 'Accept'}
                              </button>
                              <button
                                onClick={() => updateItem(idx, { status: 'rejected' })}
                                disabled={item.status === 'saving'}
                                className="px-2.5 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded hover:bg-gray-50"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Proposed data */}
                      <div className="mt-2 text-sm text-gray-700 space-y-1">
                        {f.type === 'contact_update' && f.fields && (
                          <ul className="list-disc list-inside">
                            {Object.entries(pickFields(f.fields, ['role', 'email', 'phone', 'notes', 'last_contacted'])).map(([k, v]) => (
                              <li key={k}><span className="text-gray-500">{k}:</span> {v}</li>
                            ))}
                          </ul>
                        )}
                        {f.type === 'moved_on' && (
                          <p>Left <strong>{prospect.company}</strong>{f.to_company ? <> → now at <strong>{f.to_company}</strong></> : ''}. <span className="text-gray-500">Adds a dated note to this contact; never deletes.</span></p>
                        )}
                        {f.type === 'new_company' && f.company && (
                          <p><strong>{f.company.company}</strong>{f.company.city || f.company.state ? ` — ${[f.company.city, f.company.state].filter(Boolean).join(', ')}` : ''}{f.company.website ? ` · ${f.company.website}` : ''}</p>
                        )}
                        {f.type === 'new_contact' && f.contact && (
                          <p><strong>{f.contact.name}</strong>{f.contact.role ? ` · ${f.contact.role}` : ''}{f.contact.email ? ` · ${f.contact.email}` : ''}{f.contact.phone ? ` · ${f.contact.phone}` : ''}
                            <span className="text-gray-500"> → {f.target === 'same_prospect' ? prospect.company : 'the new company above'}</span>
                          </p>
                        )}
                        {f.rationale && <p className="text-xs text-gray-500 italic">{f.rationale}</p>}
                      </div>

                      {/* Sources */}
                      <div className="mt-2"><Sources sources={f.sources} /></div>

                      {/* Dedupe surfacing */}
                      {f.type === 'new_company' && item.matches && item.matches.length > 0 && item.status !== 'done' && (
                        <div className="mt-2 text-xs bg-amber-50 border border-amber-200 rounded p-2">
                          <p className="inline-flex items-center gap-1 text-amber-800 font-medium"><AlertTriangle className="w-3.5 h-3.5" />Possible existing match{item.matches.length > 1 ? 'es' : ''} — link instead of creating a duplicate?</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {item.matches.map(m => (
                              <button
                                key={m.id}
                                onClick={() => updateItem(idx, { linkChoice: item.linkChoice === m.id ? null : m.id })}
                                className={`px-2 py-0.5 rounded border text-[11px] ${item.linkChoice === m.id ? 'bg-[#041E42] text-white border-[#041E42]' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                              >
                                {item.linkChoice === m.id ? '✓ ' : ''}{m.company}{m.state ? ` (${m.state})` : ''} · #{m.id}
                              </button>
                            ))}
                          </div>
                          <p className="mt-1 text-[11px] text-amber-700">
                            {item.linkChoice ? 'Will link to the selected company (no new row created).' : 'Accept to create a NEW company, or pick a match above to link instead.'}
                          </p>
                        </div>
                      )}
                      {dupWarn && item.status !== 'done' && (
                        <p className="mt-2 text-[11px] text-amber-700 inline-flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />{dupWarn}</p>
                      )}

                      {item.status === 'error' && <p className="mt-2 text-xs text-red-600">{item.error}</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">Read-only until you Accept · new companies enter via the standard insert (ontology auto-derives).</p>
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            {doneCount > 0 ? 'Done' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  )
}
