import { AlertCircle, CalendarDays, FileText, FolderKanban, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../api/axios'

const DEPARTMENTS = ['Civil', 'Electrical', 'Transmission', 'HR', 'IT', 'Finance']

const LABEL = 'block text-sm font-medium text-slate-700 mb-1.5'
const INPUT =
  'w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-800 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ' +
  'placeholder:text-slate-400 transition bg-white'

export default function CreateProjectModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    department: '',
  })
  const [saving, setSaving]           = useState(false)
  const [error, setError]             = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    setFieldErrors(prev => ({ ...prev, [name]: undefined }))
    setError(null)
  }

  function parseErrors(data) {
    const fields = {}
    let general  = null
    for (const [key, val] of Object.entries(data)) {
      const msg = Array.isArray(val) ? val.join(' ') : String(val)
      if (key === 'non_field_errors' || key === 'detail' || key === 'error') {
        general = msg
      } else {
        fields[key] = msg
      }
    }
    return { fields, general }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSaving(true)
    try {
      const { data } = await api.post('/api/tasks/projects/', {
        title:       form.title.trim(),
        description: form.description.trim(),
        start_date:  form.start_date,
        end_date:    form.end_date,
        department:  form.department,
      })
      onCreated(data)
      onClose()
    } catch (err) {
      if (err.response?.data) {
        const { fields, general } = parseErrors(err.response.data)
        setFieldErrors(fields)
        setError(general || (Object.keys(fields).length ? 'Please fix the errors below.' : 'Failed to create project.'))
      } else {
        setError('Unable to reach the server. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  const err = (name) => fieldErrors[name]
    ? <p className="mt-1 text-xs text-red-600">{fieldErrors[name]}</p>
    : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Add New Project</h2>
            <p className="text-xs text-slate-400 mt-0.5">Fill in the project details below</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle size={15} className="text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Title */}
          <div>
            <label className={LABEL}>
              <FolderKanban size={13} className="inline mr-1 mb-0.5" />
              Project Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. 33kV Feeder Maintenance — MIDC"
              className={`${INPUT} ${fieldErrors.title ? 'border-red-400' : ''}`}
            />
            {err('title')}
          </div>

          {/* Description */}
          <div>
            <label className={LABEL}>
              <FileText size={13} className="inline mr-1 mb-0.5" />
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Scope, milestones, and execution notes…"
              className={`${INPUT} resize-none ${fieldErrors.description ? 'border-red-400' : ''}`}
            />
            {err('description')}
          </div>

          {/* Department */}
          <div>
            <label className={LABEL}>Department <span className="text-red-500">*</span></label>
            <select
              name="department"
              value={form.department}
              onChange={handleChange}
              required
              className={`${INPUT} ${fieldErrors.department ? 'border-red-400' : ''}`}
            >
              <option value="">— Select —</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {err('department')}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>
                <CalendarDays size={13} className="inline mr-1 mb-0.5" />
                Start Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="start_date"
                value={form.start_date}
                onChange={handleChange}
                required
                className={`${INPUT} ${fieldErrors.start_date ? 'border-red-400' : ''}`}
              />
              {err('start_date')}
            </div>
            <div>
              <label className={LABEL}>
                <CalendarDays size={13} className="inline mr-1 mb-0.5" />
                End Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="end_date"
                value={form.end_date}
                onChange={handleChange}
                required
                className={`${INPUT} ${fieldErrors.end_date ? 'border-red-400' : ''}`}
              />
              {err('end_date')}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white
                       text-sm font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}
