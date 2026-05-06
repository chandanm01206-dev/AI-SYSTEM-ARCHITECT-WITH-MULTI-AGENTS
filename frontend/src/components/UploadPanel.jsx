import { useState, useCallback } from 'react'
import { uploadZip, uploadRepo } from '../api'
import toast from 'react-hot-toast'

export default function UploadPanel({ onUploadSuccess, loading, setLoading }) {
  const [mode, setMode]           = useState('zip')   // 'zip' | 'repo'
  const [repoUrl, setRepoUrl]     = useState('')
  const [dragging, setDragging]   = useState(false)
  const [progress, setProgress]   = useState(0)
  const [fileName, setFileName]   = useState(null)

  // ── ZIP drag & drop ──────────────────────────────────────────────────────

  const handleDrop = useCallback(async (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.zip')) {
      toast.error('Please drop a .zip file')
      return
    }
    await processZip(file)
  }, [])

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    await processZip(file)
  }

  const processZip = async (file) => {
    setFileName(file.name)
    setLoading(true)
    setProgress(0)
    try {
      const data = await uploadZip(file, setProgress)
      toast.success(`Parsed ${data.parsed.total_files} files successfully!`)
      onUploadSuccess(data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed')
    } finally {
      setLoading(false)
      setProgress(0)
    }
  }

  // ── GitHub Repo ──────────────────────────────────────────────────────────

  const handleRepoSubmit = async (e) => {
    e.preventDefault()
    if (!repoUrl.trim()) {
      toast.error('Please enter a GitHub URL')
      return
    }
    setLoading(true)
    const toastId = toast.loading('Cloning repo…')
    try {
      const data = await uploadRepo(repoUrl.trim())
      toast.success(`Parsed ${data.parsed.total_files} files!`, { id: toastId })
      onUploadSuccess(data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Repo clone failed', { id: toastId })
    } finally {
      setLoading(false)
    }
  }

  // ── Sample repos ─────────────────────────────────────────────────────────

  const SAMPLES = [
    { label: 'Flask', url: 'https://github.com/pallets/flask' },
    { label: 'FastAPI', url: 'https://github.com/fastapi/fastapi' },
    { label: 'React', url: 'https://github.com/facebook/react' },
  ]

  return (
    <div className="w-full max-w-2xl mx-auto animate-fade-in">
      {/* Mode Toggle */}
      <div className="flex gap-2 mb-6 p-1 glass-card rounded-xl w-fit">
        {['zip', 'repo'].map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              mode === m
                ? 'gradient-blue-purple text-dark-900 shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {m === 'zip' ? '📦 Upload ZIP' : '🔗 GitHub URL'}
          </button>
        ))}
      </div>

      {/* ZIP Upload */}
      {mode === 'zip' && (
        <div
          className={`upload-zone p-12 text-center cursor-pointer ${dragging ? 'drag-active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input').click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".zip"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="relative z-10">
            <div className="text-6xl mb-4 select-none">
              {loading ? '⏳' : fileName ? '✅' : '🗜️'}
            </div>
            {loading ? (
              <div className="space-y-3">
                <p className="text-slate-300 font-semibold">Parsing codebase…</p>
                <div className="w-64 mx-auto bg-dark-700 rounded-full overflow-hidden h-1.5">
                  <div
                    className="progress-bar h-full transition-all duration-300"
                    style={{ width: `${progress || 30}%` }}
                  />
                </div>
              </div>
            ) : fileName ? (
              <div>
                <p className="text-neon-blue font-semibold">{fileName}</p>
                <p className="text-slate-400 text-sm mt-1">Click to change file</p>
              </div>
            ) : (
              <div>
                <p className="text-slate-200 font-semibold text-lg">Drop your project ZIP here</p>
                <p className="text-slate-500 text-sm mt-2">or click to browse · .zip files only</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Repo URL */}
      {mode === 'repo' && (
        <form onSubmit={handleRepoSubmit} className="space-y-4">
          <div className="relative">
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className="w-full px-4 py-4 pl-12 rounded-xl text-slate-200 placeholder-slate-600
                         focus:outline-none focus:ring-2 focus:ring-neon-blue/40 text-sm font-mono
                         transition-all duration-200"
              style={{
                background: 'rgba(10,15,30,0.8)',
                border: '1px solid rgba(0,212,255,0.2)',
              }}
              disabled={loading}
            />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl">🔗</span>
          </div>

          {/* Sample repos */}
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-slate-500">Quick samples:</span>
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setRepoUrl(s.url)}
                className="badge badge-blue cursor-pointer hover:opacity-80 transition-opacity"
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-dark-900/40 border-t-dark-900 rounded-full animate-spin" />
                Cloning & Analysing…
              </span>
            ) : (
              '🚀 Analyse Repository'
            )}
          </button>
        </form>
      )}

      {/* Tips */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          { icon: '🔍', label: 'AST Parsing', desc: 'Python & JavaScript' },
          { icon: '🕸️', label: 'Dep Graph', desc: 'NetworkX powered' },
          { icon: '🤖', label: 'AI Insights', desc: 'Gemini 3.1 Pro (High)' },
        ].map((tip) => (
          <div key={tip.label} className="glass-card p-3 text-center">
            <div className="text-2xl mb-1">{tip.icon}</div>
            <div className="text-xs font-semibold text-slate-200">{tip.label}</div>
            <div className="text-xs text-slate-500 mt-0.5">{tip.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
