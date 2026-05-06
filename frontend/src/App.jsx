import { useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { analyzeProject, analyzeAgents } from './api'

import UploadPanel         from './components/UploadPanel'
import DependencyGraph     from './components/DependencyGraph'
import FileExplorer        from './components/FileExplorer'
import AnalysisPanel       from './components/AnalysisPanel'
import AgentAnalysisPanel  from './components/AgentAnalysisPanel'
import InsightsBar         from './components/InsightsBar'
import ErrorBoundary       from './components/ErrorBoundary'

// ── View modes ────────────────────────────────────────────────────────────────
const VIEWS = ['upload', 'explore']

export default function App() {
  const [view, setView]           = useState('upload')   // 'upload' | 'explore'
  const [session, setSession]     = useState(null)        // { session_id, parsed, graph }
  const [analysis, setAnalysis]   = useState(null)
  const [agentAnalysis, setAgentAnalysis] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [agentAnalyzing, setAgentAnalyzing] = useState(false)
  const [loading, setLoading]     = useState(false)
  const [selectedNode, setSelectedNode] = useState(null)
  const [eli5Mode, setEli5Mode]   = useState(false)
  const [rightPanel, setRightPanel] = useState('agents') // 'agents' | 'analysis' | 'files'

  // ── Handle upload success ────────────────────────────────────────────────
  const handleUploadSuccess = useCallback((data) => {
    setSession(data)
    setAnalysis(null)
    setAgentAnalysis(null)
    setSelectedNode(null)
    setView('explore')
  }, [])

  // ── Run single AI analysis (legacy) ──────────────────────────────────────
  const handleAnalyze = useCallback(async () => {
    if (!session) return
    setAnalyzing(true)
    try {
      const data = await analyzeProject(session.session_id)
      setAnalysis(data.analysis)
      toast.success('Architecture analysis complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Analysis failed. Check your API key.')
    } finally {
      setAnalyzing(false)
    }
  }, [session])

  // ── Run multi-agent pipeline ─────────────────────────────────────────────
  const handleAgentAnalyze = useCallback(async () => {
    if (!session) return
    setAgentAnalyzing(true)
    try {
      const data = await analyzeAgents(session.session_id)
      setAgentAnalysis(data.agent_analysis)
      toast.success('5-Agent pipeline complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Agent analysis failed.')
    } finally {
      setAgentAnalyzing(false)
    }
  }, [session])

  // ── Node click ───────────────────────────────────────────────────────────
  const handleNodeClick = useCallback((node) => {
    setSelectedNode(node)
    setRightPanel('files')
  }, [])

  // ── Reset ────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setSession(null)
    setAnalysis(null)
    setAgentAnalysis(null)
    setSelectedNode(null)
    setView('upload')
  }

  const isBusy = loading || analyzing || agentAnalyzing

  return (
    <div className="min-h-screen bg-dark-900 bg-grid flex flex-col" style={{ position: 'relative' }}>
      {/* Ambient orbs */}
      <div className="orb orb-blue w-96 h-96 top-0 left-0" />
      <div className="orb orb-purple w-80 h-80 bottom-0 right-0" />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="relative z-10 border-b border-white/5 px-6 py-4 flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold text-dark-900"
            style={{ background: 'linear-gradient(135deg, #00d4ff, #a855f7)' }}
          >
            ⬡
          </div>
          <div>
            <div className="text-sm font-bold gradient-text leading-none">AI System Architect</div>
            <div className="text-xs text-slate-500 leading-none mt-0.5">Multi-Agent Architecture Analysis</div>
          </div>
        </div>

        {/* Nav tabs (only when exploring) */}
        {view === 'explore' && (
          <nav className="ml-6 flex gap-1 p-1 glass-card rounded-xl">
            {[
              { key: 'agents',   icon: '🧠', label: 'Agent Pipeline' },
              { key: 'analysis', icon: '🤖', label: 'Quick Analysis' },
              { key: 'files',    icon: '📁', label: 'File Explorer' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setRightPanel(tab.key)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  rightPanel === tab.key
                    ? 'gradient-blue-purple text-dark-900'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </nav>
        )}

        {/* Right controls */}
        <div className="ml-auto flex items-center gap-3">
          {view === 'explore' && (
            <>
              {/* ELI5 toggle */}
              <button
                onClick={() => setEli5Mode((v) => !v)}
                title="Explain Like I'm 5"
                className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                  eli5Mode
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                🧒 ELI5
              </button>

              {/* Quick Analyze button */}
              {!analysis && !analyzing && rightPanel === 'analysis' && (
                <button
                  onClick={handleAnalyze}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  🤖 Quick Analyse
                </button>
              )}
            </>
          )}

          {/* New upload */}
          {view === 'explore' && (
            <button onClick={handleReset} className="btn-secondary text-xs px-3 py-2">
              ↩ New Upload
            </button>
          )}

          {/* Status dot */}
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${isBusy ? 'bg-amber-400 animate-pulse' : session ? 'bg-green-400' : 'bg-slate-600'}`} />
            <span className="text-xs text-slate-500">
              {loading ? 'Parsing…' : analyzing ? 'Analysing…' : agentAnalyzing ? 'Agents Running…' : session ? 'Ready' : 'Idle'}
            </span>
          </div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <main className="flex-1 relative z-10 overflow-hidden">
        {view === 'upload' ? (
          /* ─ Upload Screen ─ */
          <div className="flex flex-col items-center justify-center min-h-full p-8 gap-8">
            {/* Hero */}
            <div className="text-center max-w-xl animate-slide-up">
              <div className="text-7xl mb-6">🏗️</div>
              <h1 className="text-4xl font-extrabold gradient-text mb-3 leading-tight">
                Understand Any Codebase
              </h1>
              <p className="text-slate-400 text-base leading-relaxed">
                Upload a ZIP or paste a GitHub URL. Get instant dependency graphs,
                architecture patterns, and AI-powered design insights from
                <span className="text-neon-blue font-semibold"> 5 specialized AI agents</span>.
              </p>
            </div>

            <UploadPanel
              onUploadSuccess={handleUploadSuccess}
              loading={loading}
              setLoading={setLoading}
            />
          </div>
        ) : (
          /* ─ Explorer Screen ─ */
          <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 65px)' }}>
            {/* Stats bar */}
            <InsightsBar graphData={session?.graph} parsedData={session?.parsed} />

            {/* Split layout */}
            <div className="flex flex-1 overflow-hidden">
              {/* LEFT — Graph */}
              <div className="flex-1 flex flex-col border-r border-white/5 min-w-0">
                <div className="panel-header px-4 py-3">
                  <span className="text-neon-blue">🕸️</span>
                  <span className="text-sm font-semibold text-slate-200">Dependency Graph</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {session?.graph?.nodes?.length} nodes · {session?.graph?.links?.length} edges
                  </span>
                  {session?.graph?.insights?.circular_count > 0 && (
                    <span className="badge badge-red ml-auto text-xs">
                      ⚠ {session.graph.insights.circular_count} cycles
                    </span>
                  )}
                </div>
                <div className="flex-1 relative overflow-hidden">
                  <ErrorBoundary>
                    <DependencyGraph
                      graphData={session?.graph}
                      onNodeClick={handleNodeClick}
                      selectedNode={selectedNode}
                    />
                  </ErrorBoundary>
                </div>
              </div>

              {/* RIGHT — Panel */}
              <div className="w-96 flex flex-col overflow-y-auto bg-dark-800/50 shrink-0">
                <div className="flex-1 p-4">
                  {rightPanel === 'agents' ? (
                    <AgentAnalysisPanel
                      agentAnalysis={agentAnalysis}
                      onRunAgents={handleAgentAnalyze}
                      analyzing={agentAnalyzing}
                      parsedData={session?.parsed}
                      graphData={session?.graph}
                    />
                  ) : rightPanel === 'analysis' ? (
                    <AnalysisPanel
                      analysis={analysis}
                      parsedData={session?.parsed}
                      graphData={session?.graph}
                      eli5Mode={eli5Mode}
                      onAnalyze={handleAnalyze}
                      analyzing={analyzing}
                    />
                  ) : (
                    <FileExplorer
                      parsedData={session?.parsed}
                      graphData={session?.graph}
                      sessionId={session?.session_id}
                      onFileSelect={handleNodeClick}
                      selectedNode={selectedNode}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
