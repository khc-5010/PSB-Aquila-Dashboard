import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { useAuth, authFetch } from '../../context/AuthContext'
import { buildResearchPrompt } from '../../utils/researchPrompt'
import { copyText } from '../../utils/exportProspect'

export default function AttachResearchModal({ prospect, onClose, onSaved, existingAttachment = null }) {
  const { user } = useAuth()
  const isEditing = !!existingAttachment
  const [content, setContent] = useState(existingAttachment?.content || '')
  // Content view: 'edit' (brief textarea) | 'preview' (rendered brief) | 'regen' (regenerate prompt, edit mode only)
  const [view, setView] = useState('edit')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Regenerate-prompt state (edit mode only). The generated prompt is copy-only text for an external
  // research session — it is deliberately kept separate from `content` so it can never be saved as the brief.
  const [regenPrompt, setRegenPrompt] = useState('')
  const [regenMode, setRegenMode] = useState(null) // 'clean' | 'refresh' — which mode last generated
  const [regenLoading, setRegenLoading] = useState(false)
  const [regenError, setRegenError] = useState(null)
  const [regenCopied, setRegenCopied] = useState(false)

  async function handleSave() {
    if (!content.trim()) return
    setSaving(true)
    setError(null)

    try {
      const url = isEditing
        ? '/api/prospects?action=update-attachment'
        : '/api/prospects?action=attach'

      const body = isEditing
        ? {
            attachment_id: existingAttachment.id,
            content: content.trim(),
            updated_by: user?.name || null,
          }
        : {
            prospect_id: prospect.id,
            attachment_type: 'research_brief',
            title: `Research Brief — ${prospect.company}`,
            content: content.trim(),
            created_by: user?.name || null,
          }

      const res = await authFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to save')
      }

      onSaved()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Regenerate the research-brief prompt (edit mode). 'refresh' seeds with the current brief so the
  // re-run reports what changed since it; 'clean' ignores the brief and uses structured fields only.
  // Reuses the single shared generator (buildResearchPrompt) — no second prompt generator.
  async function handleRegenerate(mode) {
    setRegenLoading(true)
    setRegenError(null)
    setRegenMode(mode)
    try {
      const seed = content || existingAttachment?.content || ''
      const text = await buildResearchPrompt(prospect, { mode, existingBrief: seed })
      setRegenPrompt(text)
    } catch (err) {
      setRegenError(err.message)
    } finally {
      setRegenLoading(false)
    }
  }

  async function handleRegenCopy() {
    const ok = await copyText(regenPrompt)
    if (ok) {
      setRegenCopied(true)
      setTimeout(() => setRegenCopied(false), 2000)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-[#041E42]">{isEditing ? 'Edit Research Brief' : 'Attach Research Brief'}</h3>
            <p className="text-sm text-gray-500 mt-0.5">{prospect.company}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Toggle */}
        <div className="flex px-5 pt-3 gap-2">
          <button
            onClick={() => setView('edit')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${view === 'edit' ? 'bg-[#041E42] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            Edit
          </button>
          <button
            onClick={() => setView('preview')}
            disabled={!content.trim()}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-40 ${view === 'preview' ? 'bg-[#041E42] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            Preview
          </button>
          {isEditing && (
            <button
              onClick={() => setView('regen')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ml-auto ${view === 'regen' ? 'bg-[#041E42] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              Regenerate prompt
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {view === 'preview' ? (
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          ) : view === 'regen' ? (
            <div className="flex flex-col h-full">
              <p className="text-xs text-gray-500 mb-2">
                Generate a prompt to run in a new research session. This is copy-only &mdash; it does not change the saved brief.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleRegenerate('refresh')}
                  disabled={regenLoading}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border disabled:opacity-50 ${regenMode === 'refresh' ? 'bg-[#041E42] text-white border-[#041E42]' : 'bg-white text-[#041E42] border-[#041E42]/40 hover:bg-[#041E42]/5'}`}
                >
                  Refresh prompt (find what&rsquo;s new)
                </button>
                <button
                  onClick={() => handleRegenerate('clean')}
                  disabled={regenLoading}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border disabled:opacity-50 ${regenMode === 'clean' ? 'bg-[#041E42] text-white border-[#041E42]' : 'bg-white text-[#041E42] border-[#041E42]/40 hover:bg-[#041E42]/5'}`}
                >
                  Clean-slate prompt (from fields)
                </button>
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 mb-3">
                {regenMode === 'refresh'
                  ? 'Refresh: seeded with the current brief so the re-run reports what changed or is new since it.'
                  : regenMode === 'clean'
                  ? 'Clean slate: built from structured company fields only, ignoring the existing brief.'
                  : 'Pick a mode to generate a prompt, then edit it below before copying.'}
              </p>

              {regenLoading ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">Building prompt&hellip;</div>
              ) : regenError ? (
                <div className="flex-1 flex items-center justify-center text-red-500 text-sm">{regenError}</div>
              ) : regenPrompt ? (
                <>
                  <textarea
                    value={regenPrompt}
                    onChange={(e) => setRegenPrompt(e.target.value)}
                    spellCheck={false}
                    className="flex-1 w-full min-h-[240px] font-mono text-sm text-gray-800 bg-gray-50 border border-gray-300 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-[#041E42]/20 resize-none"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] text-gray-400">Editable &mdash; tweak terms before copying.</span>
                    <button
                      onClick={handleRegenCopy}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#041E42] rounded-lg hover:bg-[#041E42]/90 min-w-[130px]"
                    >
                      {regenCopied ? 'Copied!' : 'Copy prompt'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
                  No prompt generated yet &mdash; pick a mode above.
                </div>
              )}
            </div>
          ) : (
            <textarea
              autoFocus
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste the research brief markdown here..."
              className="w-full h-full min-h-[300px] font-mono text-sm border border-gray-300 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-[#041E42]/20 resize-none"
            />
          )}
          {error && (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-200">
          {!isEditing ? (
            <p className="text-xs text-gray-400">
              Status will auto-advance to &ldquo;Outreach Ready&rdquo;
            </p>
          ) : (
            <div />
          )}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!content.trim() || saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#041E42] rounded-lg hover:bg-[#041E42]/90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEditing ? 'Update Research Brief' : 'Save Research Brief'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
