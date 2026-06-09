import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/api/v1`
    : '/api/v1',
  timeout: 60_000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — attach token
api.interceptors.request.use(
  (config) => {
    const raw = localStorage.getItem('documind-auth')
    if (raw) {
      const { state } = JSON.parse(raw)
      if (state?.accessToken) {
        config.headers.Authorization = `Bearer ${state.accessToken}`
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const raw = localStorage.getItem('documind-auth')
      if (raw) {
        const { state } = JSON.parse(raw)
        if (state?.refreshToken) {
          try {
            const { data } = await axios.post(
              `${api.defaults.baseURL}/auth/refresh`,
              { refresh_token: state.refreshToken }
            )
            api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`
            original.headers.Authorization = `Bearer ${data.access_token}`
            return api(original)
          } catch {
            window.location.href = '/login'
          }
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api

// ── Typed API helpers ─────────────────────────────────────────

export const authApi = {
  login:    (d) => api.post('/auth/login', d),
  register: (d) => api.post('/auth/register', d),
  me:       ()  => api.get('/auth/me'),
  refresh:  (d) => api.post('/auth/refresh', d),
}

export const documentsApi = {
  upload:  (form) => api.post('/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list:    (ws)   => api.get('/documents/', { params: ws ? { workspace_id: ws } : {} }),
  get:     (id)   => api.get(`/documents/${id}`),
  status:  (id)   => api.get(`/documents/${id}/status`),
  delete:  (id)   => api.delete(`/documents/${id}`),
}

export const chatApi = {
  createSession: (d)  => api.post('/chat/sessions', d),
  listSessions:  ()   => api.get('/chat/sessions'),
  deleteSession: (id) => api.delete(`/chat/sessions/${id}`),
  sendMessage:   (sessionId, d) => api.post(`/chat/sessions/${sessionId}/messages`, d),
  getMessages:   (id) => api.get(`/chat/sessions/${id}/messages`),
}

export const searchApi = {
  semantic: (d) => api.post('/search/semantic', d),
}

export const workspacesApi = {
  create: (d)  => api.post('/workspaces/', d),
  list:   ()   => api.get('/workspaces/'),
  invite: (id, d) => api.post(`/workspaces/${id}/invite`, d),
  delete: (id) => api.delete(`/workspaces/${id}`),
}
