import { useState } from 'react'

// ── Agent metadata ────────────────────────────────────────────────────────────
const AGENTS = [
  { id: 1, name: 'Repository Analyzer',     icon: '📦', type: 'heuristic', color: 'neon-blue' },
  { id: 2, name: 'Dependency Analyzer',      icon: '🔗', type: 'heuristic', color: 'neon-purple' },
  { id: 3, name: 'Architecture Reasoner',    icon: '🏛️', type: 'ai',        color: 'neon-green' },
  { id: 4, name: 'Security & Risk Analyzer', icon: '🛡️', type: 'ai',        color: 'neon-pink' },
  { id: 5, name: 'Documentation Generator',  icon: '📖', type: 'ai',        color: 'neon-blue' },
]

const SEVERITY_STYLE = {
  critical: { bg: 'bg-red-500/15',    border: 'border-red-500/30',    text: 'text-red-400',    icon: '🔴' },
  high:     { bg: 'bg-red-400/10',    border: 'border-red-400/30',    text: 'text-red-400',    icon: '🔴' },
  medium:   { bg: 'bg-amber-400/10',  border: 'border-amber-400/30',  text: 'text-amber-400',  icon: '🟡' },
  low:      { bg: 'bg-green-400/10',  border: 'border-green-400/30',  text: 'text-green-400',  icon: '🟢' },
}

export default function AgentAnalysisPanel({ agentAnalysis, onRunAgents, analyzing, parsedData, graphData }) {
  const [activeAgent, setActiveAgent] = useState(null)
  const [expandedSection, setExpandedSection] = useState(null)

  // ── Not yet uploaded ──────────────────────────────────────────────────
  if (!parsedData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-600">
        <div className="text-5xl">🤖</div>
        <p className="text-sm">Multi-agent analysis will appear here</p>
      </div>
    )
  }

  // ── Ready to run ──────────────────────────────────────────────────────
  if (!agentAnalysis && !analyzing) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
        <div className="text-center space-y-2">
          <div className="text-6xl mb-4">🧠</div>
          <h3 className="text-lg font-bold text-slate-200">Multi-Agent Pipeline</h3>
          <p className="text-sm text-slate-500">
            5 specialized AI agents will analyse your codebase sequentially
          </p>
        </div>

        {/* Agent cards preview */}
        <div className="w-full space-y-2">
          {AGENTS.map((agent, i) => (
            <div key={agent.id} className="flex items-center gap-3 glass-card p-3 rounded-xl">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                   style={{ background: 'rgba(0,212,255,0.1)' }}>
                {agent.icon}
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-slate-200">{agent.name}</div>
                <div className="text-xs text-slate-500">
                  {agent.type === 'ai' ? '🤖 AI-Powered' : '⚡ Heuristic'}
                </div>
              </div>
              <span className="text-xs text-slate-600">Agent {agent.id}</span>
              {i < AGENTS.length - 1 && (
                <div className="absolute left-6 -bottom-2 text-slate-600 text-xs">↓</div>
              )}
            </div>
          ))}
        </div>

        <button onClick={onRunAgents} className="btn-primary text-base px-8 py-4 w-full">
          🧠 Run 5-Agent Analysis
        </button>
        <p className="text-xs text-slate-600 text-center">
          Agents 1-2 are heuristic (instant) · Agents 3-5 use Gemini AI
        </p>
      </div>
    )
  }

  // ── Running ───────────────────────────────────────────────────────────
  if (analyzing) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6">
        <div className="text-6xl animate-spin">⚙️</div>
        <div className="text-center space-y-2">
          <p className="text-slate-200 font-semibold">Running Agent Pipeline…</p>
          <p className="text-slate-500 text-sm">5 agents analysing sequentially</p>
        </div>
        <div className="w-full space-y-2 px-4">
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 glass-card p-2 rounded-lg">
              <div className="w-5 h-5 border-2 border-neon-blue/40 border-t-neon-blue rounded-full animate-spin" />
              <span className="text-xs text-slate-400">{agent.icon} {agent.name}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Results ───────────────────────────────────────────────────────────
  const { repository_analysis, dependency_analysis, architecture_analysis, security_analysis, documentation, pipeline_metadata } = agentAnalysis
  const meta = pipeline_metadata || {}

  return (
    <div className="space-y-4 pb-4 animate-fade-in overflow-y-auto">

      {/* Pipeline status bar */}
      <div className="glass-card p-3 rounded-xl">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-200">🧠 Pipeline Complete</span>
          <span className="text-xs text-slate-500">{meta.total_elapsed_seconds}s total</span>
        </div>
        <div className="flex gap-1">
          {(meta.agent_details || []).map((a, i) => (
            <button
              key={i}
              onClick={() => setActiveAgent(activeAgent === i ? null : i)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                a.status === 'success'
                  ? activeAgent === i ? 'bg-green-500/20 text-green-300 border border-green-500/40' : 'bg-green-500/10 text-green-400'
                  : 'bg-red-500/10 text-red-400'
              }`}
              title={`${a.name}: ${a.elapsed_seconds}s`}
            >
              {AGENTS[i]?.icon} {a.elapsed_seconds}s
            </button>
          ))}
        </div>
      </div>

      {/* Agent 1: Repository Analysis */}
      {repository_analysis && (
        <AgentSection
          agent={AGENTS[0]}
          detail={meta.agent_details?.[0]}
          expanded={expandedSection === 'repo'}
          onToggle={() => setExpandedSection(expandedSection === 'repo' ? null : 'repo')}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <span className="badge badge-blue">{repository_analysis.project_type}</span>
              {repository_analysis.frameworks?.map(fw => (
                <span key={fw} className="badge badge-purple text-xs">{fw}</span>
              ))}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{repository_analysis.summary}</p>
            {repository_analysis.entry_points?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">Entry Points</div>
                <div className="flex flex-wrap gap-1">
                  {repository_analysis.entry_points.map(ep => (
                    <span key={ep} className="badge badge-green font-mono text-xs">{ep}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AgentSection>
      )}

      {/* Agent 2: Dependency Analysis */}
      {dependency_analysis && (
        <AgentSection
          agent={AGENTS[1]}
          detail={meta.agent_details?.[1]}
          expanded={expandedSection === 'dep'}
          onToggle={() => setExpandedSection(expandedSection === 'dep' ? null : 'dep')}
        >
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <MiniStat label="Nodes" value={dependency_analysis.graph_stats?.total_nodes} />
              <MiniStat label="Edges" value={dependency_analysis.graph_stats?.total_edges} />
              <MiniStat label="Density" value={`${((dependency_analysis.graph_stats?.density || 0) * 100).toFixed(1)}%`} />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{dependency_analysis.dependency_summary}</p>
            {dependency_analysis.core_modules?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">Core Modules</div>
                {dependency_analysis.core_modules.map((m, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs py-1">
                    <span className="text-neon-blue font-mono">{m.label}</span>
                    <span className="text-slate-500">— {m.reason}</span>
                  </div>
                ))}
              </div>
            )}
            {dependency_analysis.circular_dependencies?.length > 0 && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                <div className="text-xs text-red-400 font-semibold">⚠ {dependency_analysis.circular_dependencies.length} Circular Dependencies</div>
              </div>
            )}
          </div>
        </AgentSection>
      )}

      {/* Agent 3: Architecture Analysis */}
      {architecture_analysis && (
        <AgentSection
          agent={AGENTS[2]}
          detail={meta.agent_details?.[2]}
          expanded={expandedSection === 'arch'}
          onToggle={() => setExpandedSection(expandedSection === 'arch' ? null : 'arch')}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge badge-blue">{architecture_analysis.architecture_pattern}</span>
              <span className="text-xs text-slate-500">
                Confidence: <span className="text-slate-300">{architecture_analysis.confidence}</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{architecture_analysis.overview}</p>

            {architecture_analysis.components?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1.5">Components</div>
                <div className="space-y-1.5">
                  {architecture_analysis.components.map((c, i) => (
                    <div key={i} className="bg-dark-900/50 rounded-lg p-2">
                      <div className="text-xs font-semibold text-neon-blue">{c.name}</div>
                      <div className="text-xs text-slate-400">{c.responsibility}</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {c.files?.slice(0, 4).map(f => (
                          <span key={f} className="badge badge-purple font-mono text-xs">{f}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {architecture_analysis.data_flow?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">Data Flow</div>
                <div className="space-y-1">
                  {architecture_analysis.data_flow.map((step, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <span className="text-neon-blue font-bold mt-px">{i + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {architecture_analysis.reasoning && (
              <div className="bg-dark-900/50 rounded-lg p-3 border-l-2 border-neon-blue/40">
                <div className="text-xs text-slate-500 font-semibold mb-1">🧠 Reasoning</div>
                <p className="text-xs text-slate-300 leading-relaxed italic">{architecture_analysis.reasoning}</p>
              </div>
            )}
          </div>
        </AgentSection>
      )}

      {/* Agent 4: Security Analysis */}
      {security_analysis && (
        <AgentSection
          agent={AGENTS[3]}
          detail={meta.agent_details?.[3]}
          expanded={expandedSection === 'sec'}
          onToggle={() => setExpandedSection(expandedSection === 'sec' ? null : 'sec')}
        >
          <div className="space-y-3">
            {/* Risk Score */}
            <div className="flex items-center gap-4">
              <div className={`text-3xl font-black ${
                security_analysis.overall_risk_score > 60 ? 'text-red-400' :
                security_analysis.overall_risk_score > 30 ? 'text-amber-400' : 'text-green-400'
              }`}>
                {security_analysis.overall_risk_score}
              </div>
              <div className="flex-1">
                <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${security_analysis.overall_risk_score}%`,
                      background: security_analysis.overall_risk_score > 60
                        ? 'linear-gradient(90deg, #f87171, #ef4444)'
                        : security_analysis.overall_risk_score > 30
                        ? 'linear-gradient(90deg, #fbbf24, #f59e0b)'
                        : 'linear-gradient(90deg, #00d4ff, #00ff94)',
                    }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">{security_analysis.risk_summary}</p>
              </div>
            </div>

            {/* Security Risks */}
            {security_analysis.security_risks?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1.5">🔒 Security Risks</div>
                <div className="space-y-1.5">
                  {security_analysis.security_risks.map((risk, i) => {
                    const s = SEVERITY_STYLE[risk.severity] || SEVERITY_STYLE.low
                    return (
                      <div key={i} className={`rounded-lg p-2 border ${s.bg} ${s.border}`}>
                        <div className="flex items-center gap-1.5">
                          <span>{s.icon}</span>
                          <span className={`text-xs font-semibold ${s.text}`}>{risk.issue}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{risk.description}</p>
                        {risk.recommendation && (
                          <p className="text-xs text-neon-green mt-1">💡 {risk.recommendation}</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {security_analysis.recommendations?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1.5">🚀 Recommendations</div>
                <div className="space-y-1">
                  {security_analysis.recommendations.map((rec, i) => {
                    const s = SEVERITY_STYLE[rec.priority] || SEVERITY_STYLE.low
                    return (
                      <div key={i} className="flex items-start gap-2 text-xs py-1">
                        <span>{s.icon}</span>
                        <div>
                          <span className={`font-semibold ${s.text}`}>{rec.title}</span>
                          <span className="text-slate-400 ml-1">— {rec.description}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </AgentSection>
      )}

      {/* Agent 5: Documentation */}
      {documentation && (
        <AgentSection
          agent={AGENTS[4]}
          detail={meta.agent_details?.[4]}
          expanded={expandedSection === 'doc'}
          onToggle={() => setExpandedSection(expandedSection === 'doc' ? null : 'doc')}
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">{documentation.project_summary}</p>

            {documentation.eli5_summary && (
              <div className="glass-card p-3 border border-purple-500/30 rounded-xl">
                <div className="flex items-center gap-1.5 mb-1">
                  <span>🧒</span>
                  <span className="text-xs font-bold text-neon-purple">ELI5</span>
                </div>
                <p className="text-xs text-slate-300 italic leading-relaxed">"{documentation.eli5_summary}"</p>
              </div>
            )}

            {documentation.onboarding_guide && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">🚀 Onboarding Guide</div>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{documentation.onboarding_guide}</p>
              </div>
            )}

            {documentation.developer_notes?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">📝 Developer Notes</div>
                <ul className="space-y-1">
                  {documentation.developer_notes.map((note, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                      <span className="text-neon-blue">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </AgentSection>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function AgentSection({ agent, detail, expanded, onToggle, children }) {
  return (
    <div className="panel overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full panel-header cursor-pointer hover:bg-white/[0.02] transition-colors"
      >
        <span className="text-lg">{agent.icon}</span>
        <div className="flex-1 text-left">
          <div className="text-xs font-bold text-slate-200">{agent.name}</div>
          <div className="text-xs text-slate-500">
            {agent.type === 'ai' ? '🤖 AI' : '⚡ Heuristic'}
            {detail && ` · ${detail.elapsed_seconds}s`}
          </div>
        </div>
        {detail?.status === 'success' && <span className="badge badge-green text-xs">✓</span>}
        {detail?.status === 'error' && <span className="badge badge-red text-xs">✗</span>}
        <span className={`text-xs text-slate-500 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>
      {expanded && (
        <div className="p-4 border-t border-white/5 animate-slide-up">
          {children}
        </div>
      )}
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-dark-900/50 rounded-lg p-2 text-center">
      <div className="text-neon-blue font-bold text-sm">{value}</div>
      <div className="text-slate-500 text-xs">{label}</div>
    </div>
  )
}
