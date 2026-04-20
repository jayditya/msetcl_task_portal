import axios from 'axios'

/**
 * Central axios instance for the MSETCL Task Management Portal.
 *
 * The Vite dev-server proxy forwards /api/* → http://127.0.0.1:8000/api/*
 * so baseURL can stay as '/' (no hard-coded port).
 */
const api = axios.create({
  baseURL: '/',
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor ────────────────────────────────────────────────────
// Attach the DRF token stored in localStorage to every outgoing request.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Token ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor ───────────────────────────────────────────────────
// On 401 (expired / invalid token), wipe local storage and send the user
// back to the login page without needing access to the React Router context.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // Hard redirect — avoids stale auth state in the SPA.
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

export default api
