import { useState, useEffect } from 'react'
import { explainFile } from '../api'
import toast from 'react-hot-toast'

const COMPLEXITY_COLOR = {
  simple:   'text-green-400',
  moderate: 'text-amber-400',
  complex:  'text-red-400',
  unknown:  'text-slate-400',
}

export default function FileExplorer({ parsedData, graphData, sessionId, onFileSelect, selectedNode }) {
  const [search, setSearch]         = useState('')
  const [sortBy, setSortBy]         = useState('lines')  // 'name' | 'lines' | 'imports'
  const [explanation, setExplanation] = useState(null)
  const [explaining, setExplaining]   = useState(false)

  const files = parsedData?.files || []

  const filtered = files
    .filter((f) =>
      !search || f.path.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'lines')   return b.lines - a.lines
      if (sortBy === 'imports') return b.imports.length - a.imports.length
      return a.name.localeCompare(b.name)
    })

  // Fetch file explanation when selectedNode changes
  useEffect(() => {
    if (!selectedNode || !sessionId) return
    setExplanation(null)
    setExplaining(true)
    explainFile(sessionId, selectedNode.id)
      .then((data) => setExplanation(data.explanation))
      .catch((err) => {
        toast.error('Could not explain file')
        setExplanation(null)
      })
      .finally(() => setExplaining(false))
  }, [selectedNode?.id, sessionId])

  const graphNode = graphData?.nodes?.find((n) => n.id === selectedNode?.id)

  return (
    <div className="flex flex-col h-full gap-4">
      {/* File list header */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-neon-blue">📁</span>
          <span className="text-sm font-semibold text-slate-200">
            Files ({files.length})
          </span>
          <div className="ml-auto flex gap-2">
            {['name', 'lines', 'imports'].map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`text-xs px-2 py-1 rounded-md transition-all ${
                  sortBy === s ? 'badge-blue' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="p-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files…"
            className="w-full px-3 py-2 rounded-lg text-xs text-slate-300 placeholder-slate-600 focus:outline-none"
            style={{
              background: 'rgba(5,8,17,0.8)',
              border: '1px solid rgba(0,212,255,0.15)',
            }}
          />
        </div>

        {/* File list */}
        <div className="overflow-y-auto max-h-56 px-2 pb-2">
          {filtered.map((f) => {
            const node = graphData?.nodes?.find((n) => n.id === f.path)
            const isSelected = selectedNode?.id === f.path
            return (
              <button
                key={f.path}
                onClick={() => onFileSelect(node || { id: f.path, label: f.name, ...f })}
                className={`w-full text-left px-3 py-2 rounded-lg mb-1 transition-all duration-150 group ${
                  isSelected
                    ? 'bg-neon-blue/10 border border-neon-blue/30'
                    : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs">
                    {f.language === 'python' ? '🐍' : f.language === 'typescript' ? '🔷' : '🟨'}
                  </span>
                  <span className={`text-xs font-mono truncate flex-1 ${
                    isSelected ? 'text-neon-blue' : 'text-slate-300 group-hover:text-slate-100'
                  }`}>
                    {f.path}
                  </span>
                </div>
                <div className="flex gap-3 mt-0.5 pl-5">
                  <span className="text-slate-600 text-xs">{f.lines}L</span>
                  <span className="text-slate-600 text-xs">{f.imports.length} imports</span>
                  {node?.in_cycle && <span className="text-red-500 text-xs">⚠ cycle</span>}
                </div>
              </button>
            )
          })}
          {filtered.length === 0 && (
            <p className="text-center text-slate-600 text-xs py-4">No files found</p>
          )}
        </div>
      </div>

      {/* File Detail Panel */}
      {selectedNode && (
        <div className="panel flex-1 overflow-y-auto animate-slide-up">
          <div className="panel-header">
            <span className="text-neon-purple">🔬</span>
            <span className="text-sm font-semibold text-slate-200 truncate">{selectedNode.label}</span>
            {graphNode?.in_cycle && <span className="badge badge-red ml-auto text-xs">Circular</span>}
            {graphNode?.tightly_coupled && <span className="badge badge-yellow ml-auto text-xs">Coupled</span>}
          </div>

          <div className="p-4 space-y-4">
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Lines"   value={selectedNode.lines?.toLocaleString() || '—'} />
              <Stat label="Imports" value={selectedNode.imports?.length ?? '—'} />
              <Stat label="Fns"     value={selectedNode.functions?.length ?? '—'} />
            </div>

            {/* Imports list */}
            {selectedNode.imports?.length > 0 && (
              <Section title="Imports">
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.imports.slice(0, 15).map((imp) => (
                    <span key={imp} className="badge badge-blue font-mono">{imp}</span>
                  ))}
                  {selectedNode.imports.length > 15 && (
                    <span className="badge badge-purple">+{selectedNode.imports.length - 15} more</span>
                  )}
                </div>
              </Section>
            )}

            {/* Functions */}
            {selectedNode.functions?.length > 0 && (
              <Section title="Functions">
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.functions.slice(0, 12).map((fn) => (
                    <span key={fn} className="badge badge-purple font-mono text-xs">{fn}()</span>
                  ))}
                </div>
              </Section>
            )}

            {/* Classes */}
            {selectedNode.classes?.length > 0 && (
              <Section title="Classes">
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.classes.map((cls) => (
                    <span key={cls} className="badge badge-green font-mono text-xs">{cls}</span>
                  ))}
                </div>
              </Section>
            )}

            {/* AI Explanation */}
            <div className="border-t border-white/5 pt-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-neon-purple text-sm">🤖</span>
                <span className="text-xs font-semibold text-slate-300">AI Explanation</span>
              </div>

              {explaining ? (
                <div className="space-y-2">
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-4/5" />
                  <div className="skeleton h-4 w-3/4" />
                </div>
              ) : explanation ? (
                <div className="space-y-3">
                  <ExplainItem icon="🎯" label="Purpose" value={explanation.purpose} />
                  <ExplainItem icon="🏗️" label="Role in System" value={explanation.role_in_system} />
                  <ExplainItem icon="⚙️" label="Dependencies" value={explanation.dependencies_explanation} />

                  {explanation.potential_issues?.length > 0 && (
                    <div>
                      <div className="text-xs text-slate-400 font-semibold mb-1.5 flex items-center gap-1">
                        <span>⚠️</span> Potential Issues
                      </div>
                      <ul className="space-y-1">
                        {explanation.potential_issues.map((issue, i) => (
                          <li key={i} className="text-xs text-red-400 flex items-start gap-1.5">
                            <span>•</span> {issue}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Complexity:</span>
                    <span className={`text-xs font-semibold ${COMPLEXITY_COLOR[explanation.complexity] || 'text-slate-400'}`}>
                      {explanation.complexity}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  Click a file node in the graph or a file in the list to get AI explanation
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-dark-900/50 rounded-lg p-2 text-center">
      <div className="text-neon-blue font-bold text-sm">{value}</div>
      <div className="text-slate-500 text-xs">{label}</div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <div className="text-xs text-slate-400 font-semibold mb-1.5">{title}</div>
      {children}
    </div>
  )
}

function ExplainItem({ icon, label, value }) {
  if (!value) return null
  return (
    <div>
      <div className="text-xs text-slate-400 font-semibold mb-0.5">{icon} {label}</div>
      <p className="text-xs text-slate-300 leading-relaxed">{value}</p>
    </div>
  )
}
