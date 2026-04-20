import { AlertCircle, CalendarDays, FileText, Loader2, Paperclip, UserCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1.5'
const INPUT_CLASS  =
  'w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-800 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ' +
  'placeholder:text-slate-400 transition bg-white'
const SELECT_CLASS = INPUT_CLASS

/**
 * Modal dialog for creating a new task.
 *
 * Props
 * ─────
 * onClose   () → void        — called when the modal should be dismissed
 * onCreated (task) → void    — called with the newly created task object
 */
export default function CreateTaskModal({ onClose, onCreated }) {
  const { user } = useAuth()

  const [projects,   setProjects]   = useState([])
  const [employees,  setEmployees]  = useState([])
  const [loadingRef, setLoadingRef] = useState(true)   // loading reference data

  const [form, setForm] = useState({
    project:     '',
    title:       '',
    description: '',
    assigned_to: '',
    priority:    'Medium',
    due_date:    '',
  })
  const [attachment, setAttachment] = useState(null)   // File object or null
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const fileInputRef = useRef(null)

  // ── Load reference data once ─────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const params = user?.department ? { department: user.department } : {}
        const [projRes, empRes] = await Promise.all([
          api.get('/api/tasks/projects/'),
          api.get('/api/accounts/employees/', { params }),
        ])
        if (!cancelled) {
          setProjects(projRes.data)
          setEmployees(empRes.data)
        }
      } catch {
        // Non-fatal — dropdowns will be empty; user sees an empty picker
      } finally {
        if (!cancelled) setLoadingRef(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user?.department])

  // ── Close on Escape ───────────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // ── Handlers ─────────────────────────────────────────────────────────────
  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setFieldErrors(fe => ({ ...fe, [name]: undefined }))
    setError(null)
  }

  function handleFile(e) {
    setAttachment(e.target.files[0] ?? null)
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

    // ── Build FormData (required because the endpoint uses MultiPartParser) ─
    const fd = new FormData()
    fd.append('project',     form.project)
    fd.append('title',       form.title.trim())
    fd.append('description', form.description.trim())
    fd.append('assigned_to', form.assigned_to)
    fd.append('priority',    form.priority)
    if (form.due_date)  fd.append('due_date',   form.due_date)
    if (attachment)     fd.append('attachment', attachment)

    setSaving(true)
    try {
      const { data } = await api.post('/api/tasks/tasks/', fd)
      onCreated(data)
      onClose()
    } catch (err) {
      if (err.response?.data) {
        const { fields, general } = parseErrors(err.response.data)
        setFieldErrors(fields)
        setError(general || (Object.keys(fields).length ? 'Please fix the errors below.' : 'Failed to create task.'))
      } else {
        setError('Unable to reach the server. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* Card */}
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Add New Task</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {user?.department
                ? `Assigning within ${user.department} department`
                : 'Fill in the task details below'}
            </p>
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

          {/* Global error */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle size={15} className="text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Project */}
          <div>
            <label className={LABEL_CLASS}>Project <span className="text-red-500">*</span></label>
            <select
              name="project"
              value={form.project}
              onChange={handleChange}
              required
              disabled={loadingRef}
              className={`${SELECT_CLASS} ${fieldErrors.project ? 'border-red-400' : ''}`}
            >
              <option value="">
                {loadingRef ? 'Loading projects…' : '— Select a project —'}
              </option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            {fieldErrors.project && <p className="mt-1 text-xs text-red-600">{fieldErrors.project}</p>}
          </div>

          {/* Title */}
          <div>
            <label className={LABEL_CLASS}>
              <FileText size={13} className="inline mr-1 mb-0.5" />
              Task Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. Transformer Oil BDV Testing"
              className={`${INPUT_CLASS} ${fieldErrors.title ? 'border-red-400' : ''}`}
            />
            {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className={LABEL_CLASS}>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Detailed work instructions, safety notes, acceptance criteria…"
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>

          {/* Assignee + Priority — side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>
                <UserCheck size={13} className="inline mr-1 mb-0.5" />
                Assign To <span className="text-red-500">*</span>
              </label>
              <select
                name="assigned_to"
                value={form.assigned_to}
                onChange={handleChange}
                required
                disabled={loadingRef}
                className={`${SELECT_CLASS} ${fieldErrors.assigned_to ? 'border-red-400' : ''}`}
              >
                <option value="">
                  {loadingRef ? 'Loading…' : '— Select —'}
                </option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.designation || emp.employee_id})
                  </option>
                ))}
              </select>
              {fieldErrors.assigned_to && <p className="mt-1 text-xs text-red-600">{fieldErrors.assigned_to}</p>}
            </div>

            <div>
              <label className={LABEL_CLASS}>Priority <span className="text-red-500">*</span></label>
              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className={SELECT_CLASS}
              >
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* Due Date + Attachment — side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>
                <CalendarDays size={13} className="inline mr-1 mb-0.5" />
                Due Date
              </label>
              <input
                type="date"
                name="due_date"
                value={form.due_date}
                onChange={handleChange}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                <Paperclip size={13} className="inline mr-1 mb-0.5" />
                Attachment
              </label>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFile}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-2.5 rounded-lg border border-dashed border-slate-300 text-sm
                           text-slate-500 hover:border-blue-400 hover:text-blue-600 transition-colors text-left truncate"
              >
                {attachment ? attachment.name : 'Choose file…'}
              </button>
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
            form="create-task-form"
            onClick={handleSubmit}
            disabled={saving || loadingRef}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white
                       text-sm font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Creating…' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  )
}
