export default function InsightsBar({ graphData, parsedData }) {
  if (!graphData) return null

  const { stats = {}, insights = {} } = graphData
  const langs = parsedData?.languages || {}

  const tiles = [
    {
      icon: '📄',
      value: parsedData?.total_files ?? 0,
      label: 'Files',
      color: 'text-neon-blue',
    },
    {
      icon: '🕸️',
      value: stats.num_edges ?? 0,
      label: 'Dependencies',
      color: 'text-neon-purple',
    },
    {
      icon: '🔄',
      value: insights.circular_count ?? 0,
      label: 'Cycles',
      color: insights.circular_count > 0 ? 'text-red-400' : 'text-green-400',
    },
    {
      icon: '🔗',
      value: insights.coupled_count ?? 0,
      label: 'Coupled',
      color: insights.coupled_count > 3 ? 'text-amber-400' : 'text-green-400',
    },
    {
      icon: '🏝️',
      value: insights.isolated_files?.length ?? 0,
      label: 'Isolated',
      color: 'text-slate-400',
    },
    {
      icon: '🔬',
      value: stats.num_components ?? 0,
      label: 'Components',
      color: 'text-neon-blue',
    },
  ]

  return (
    <div className="flex items-center gap-3 px-4 py-2 overflow-x-auto border-t border-white/5">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="flex items-center gap-2 px-3 py-1.5 glass-card rounded-lg shrink-0"
        >
          <span className="text-sm">{t.icon}</span>
          <span className={`text-sm font-bold ${t.color}`}>{t.value}</span>
          <span className="text-xs text-slate-500">{t.label}</span>
        </div>
      ))}

      {/* Language breakdown */}
      <div className="ml-auto flex items-center gap-2 shrink-0">
        {Object.entries(langs).map(([lang, count]) => (
          <div key={lang} className="flex items-center gap-1.5">
            <span className="text-xs">
              {lang === 'python' ? '🐍' : lang === 'typescript' ? '🔷' : '🟨'}
            </span>
            <span className="text-xs text-slate-400 capitalize">{lang}</span>
            <span className="badge badge-blue text-xs">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
