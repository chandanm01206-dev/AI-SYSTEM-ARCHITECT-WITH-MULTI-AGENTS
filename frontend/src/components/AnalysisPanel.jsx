const SEVERITY_CONFIG = {
  high:   { color: 'text-red-400',   bg: 'bg-red-400/10',   border: 'border-red-400/30',   icon: '🔴' },
  medium: { color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/30', icon: '🟡' },
  low:    { color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30', icon: '🟢' },
}

const PRIORITY_CONFIG = {
  high:   { color: 'text-red-400',   icon: '⚡' },
  medium: { color: 'text-amber-400', icon: '💡' },
  low:    { color: 'text-green-400', icon: '📝' },
}

const PATTERN_BADGE = {
  MVC:            'badge-blue',
  Microservices:  'badge-purple',
  Monolith:       'badge-yellow',
  'Event-Driven': 'badge-green',
  Layered:        'badge-blue',
  Hexagonal:      'badge-purple',
  CQRS:           'badge-purple',
  Unknown:        '',
}

export default function AnalysisPanel({ analysis, parsedData, graphData, eli5Mode, onAnalyze, analyzing }) {
  if (!parsedData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-600">
        <div className="text-5xl">🤖</div>
        <p className="text-sm">AI analysis will appear here after upload</p>
      </div>
    )
  }

  if (!analysis && !analyzing) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
        <div className="text-center space-y-2">
          <div className="text-6xl mb-4">🏗️</div>
          <h3 className="text-lg font-bold text-slate-200">Ready to Analyse</h3>
          <p className="text-sm text-slate-500">
            {parsedData.total_files} files parsed · {Object.keys(parsedData.languages || {}).join(', ')}
          </p>
        </div>

        {/* Stats preview */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
          <StatCard icon="📄" value={parsedData.total_files} label="Files" />
          <StatCard icon="🕸️" value={graphData?.stats?.num_edges || 0} label="Dependencies" />
          <StatCard icon="🔄" value={graphData?.insights?.circular_count || 0} label="Cycles" color={graphData?.insights?.circular_count > 0 ? 'text-red-400' : 'text-neon-blue'} />
        </div>

        <button
          onClick={onAnalyze}
          className="btn-primary text-base px-8 py-4 animate-pulse-slow"
        >
          🤖 Run AI Analysis
        </button>
        <p className="text-xs text-slate-600 text-center">
          Requires Gemini API key in backend/.env
        </p>
      </div>
    )
  }

  if (analyzing) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6">
        <div className="text-6xl animate-spin">⚙️</div>
        <div className="text-center space-y-2">
          <p className="text-slate-200 font-semibold">Analysing Architecture…</p>
          <p className="text-slate-500 text-sm">Gemini 2.5 is reviewing your codebase</p>
        </div>
        <div className="w-48 bg-dark-700 rounded-full overflow-hidden h-1.5">
          <div className="progress-bar h-full w-2/3 animate-pulse" />
        </div>
      </div>
    )
  }

  const riskColor = analysis.risk_score > 60 ? 'text-red-400' : analysis.risk_score > 30 ? 'text-amber-400' : 'text-green-400'

  return (
    <div className="space-y-5 pb-4 animate-fade-in">

      {/* ELI5 Mode */}
      {eli5Mode && analysis.eli5_summary && (
        <div className="glass-card p-4 border border-purple-500/30">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">🧒</span>
            <span className="text-sm font-bold text-neon-purple">Explain Like I'm 5</span>
          </div>
          <p className="text-slate-300 text-sm leading-relaxed italic">
            "{analysis.eli5_summary}"
          </p>
        </div>
      )}

      {/* Overview */}
      <Section title="System Overview" icon="🌐">
        <p className="text-slate-300 text-sm leading-relaxed">{analysis.system_overview}</p>
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          {analysis.architecture_pattern && (
            <span className={`badge ${PATTERN_BADGE[analysis.architecture_pattern] || 'badge-blue'}`}>
              {analysis.architecture_pattern}
            </span>
          )}
          {analysis.architecture_confidence && (
            <span className="text-xs text-slate-500">
              Confidence: <span className="text-slate-300">{analysis.architecture_confidence}</span>
            </span>
          )}
          {analysis.tech_stack_detected?.map((t) => (
            <span key={t} className="badge badge-purple text-xs">{t}</span>
          ))}
        </div>
      </Section>

      {/* Risk Score */}
      <Section title="Risk Score" icon="⚠️">
        <div className="flex items-center gap-4">
          <div className={`text-4xl font-black ${riskColor}`}>{analysis.risk_score}</div>
          <div className="flex-1">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Safe</span><span>Risky</span>
            </div>
            <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${analysis.risk_score}%`,
                  background: analysis.risk_score > 60
                    ? 'linear-gradient(90deg, #f87171, #ef4444)'
                    : analysis.risk_score > 30
                    ? 'linear-gradient(90deg, #fbbf24, #f59e0b)'
                    : 'linear-gradient(90deg, #00d4ff, #00ff94)',
                }}
              />
            </div>
          </div>
        </div>
      </Section>

      {/* Component Breakdown */}
      {analysis.component_breakdown?.length > 0 && (
        <Section title="Component Breakdown" icon="🧩">
          <div className="space-y-2">
            {analysis.component_breakdown.map((c, i) => (
              <div key={i} className="bg-dark-900/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-neon-blue font-semibold text-sm">{c.name}</span>
                  {c.files?.map((f) => (
                    <span key={f} className="badge badge-blue font-mono text-xs">{f}</span>
                  ))}
                </div>
                <p className="text-slate-400 text-xs">{c.role}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Dependency Flow */}
      {analysis.dependency_flow && (
        <Section title="Dependency Flow" icon="🔀">
          <p className="text-slate-300 text-sm leading-relaxed">{analysis.dependency_flow}</p>
        </Section>
      )}

      {/* Design Issues */}
      {analysis.design_issues?.length > 0 && (
        <Section title="Design Issues" icon="🐛">
          <div className="space-y-2">
            {analysis.design_issues.map((issue, i) => {
              const cfg = SEVERITY_CONFIG[issue.severity] || SEVERITY_CONFIG.low
              return (
                <div key={i} className={`rounded-lg p-3 border ${cfg.bg} ${cfg.border}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span>{cfg.icon}</span>
                    <span className={`text-sm font-semibold ${cfg.color}`}>{issue.issue}</span>
                    <span className={`badge ml-auto text-xs ${cfg.color} border-current`} style={{ background: 'transparent' }}>
                      {issue.severity}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs leading-relaxed">{issue.description}</p>
                  {issue.affected_files?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {issue.affected_files.slice(0, 4).map((f) => (
                        <span key={f} className="badge badge-red font-mono text-xs">{f}</span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* Improvements */}
      {analysis.suggested_improvements?.length > 0 && (
        <Section title="Suggested Improvements" icon="🚀">
          <div className="space-y-2">
            {analysis.suggested_improvements.map((imp, i) => {
              const cfg = PRIORITY_CONFIG[imp.priority] || PRIORITY_CONFIG.low
              return (
                <div key={i} className="bg-dark-900/50 rounded-lg p-3 border border-white/5">
                  <div className="flex items-center gap-2 mb-1">
                    <span>{cfg.icon}</span>
                    <span className={`text-sm font-semibold ${cfg.color}`}>{imp.improvement}</span>
                  </div>
                  <p className="text-slate-400 text-xs leading-relaxed">{imp.description}</p>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {analysis._error && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3 text-xs text-red-400">
          ⚠ AI unavailable: {analysis._error}
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, value, label, color = 'text-neon-blue' }) {
  return (
    <div className="glass-card p-3 text-center">
      <div className="text-xl mb-1">{icon}</div>
      <div className={`text-lg font-bold ${color}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}

function Section({ title, icon, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span>{icon}</span>
        <h3 className="text-sm font-bold text-slate-200">{title}</h3>
        <div className="flex-1 h-px bg-white/5" />
      </div>
      {children}
    </div>
  )
}
