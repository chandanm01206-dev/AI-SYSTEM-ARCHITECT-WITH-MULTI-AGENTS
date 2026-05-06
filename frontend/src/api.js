import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120_000, // 2 min for large repos
})

// ─── Upload Endpoints ─────────────────────────────────────────────────────

export const uploadZip = async (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  const res = await api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100))
    },
  })
  return res.data
}

export const uploadRepo = async (repoUrl) => {
  const res = await api.post('/upload-repo', { repo_url: repoUrl })
  return res.data
}

// ─── Analysis Endpoints ───────────────────────────────────────────────────

export const analyzeProject = async (sessionId) => {
  const res = await api.post('/analyze', { session_id: sessionId })
  return res.data
}

export const getGraph = async (sessionId) => {
  const res = await api.get(`/graph/${sessionId}`)
  return res.data
}

export const explainFile = async (sessionId, filePath) => {
  const res = await api.post('/explain-file', {
    session_id: sessionId,
    file_path: filePath,
  })
  return res.data
}

// ─── Multi-Agent Analysis ─────────────────────────────────────────────────

export const analyzeAgents = async (sessionId) => {
  const res = await api.post('/analyze-agents', { session_id: sessionId })
  return res.data
}

// ─── Health Check ─────────────────────────────────────────────────────────

export const healthCheck = async () => {
  const res = await api.get('/health')
  return res.data
}

export default api
