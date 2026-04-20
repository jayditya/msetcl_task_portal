import { AlertCircle, ChevronDown, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'

// ── colour maps ───────────────────────────────────────────────────────────

const PRIORITY_STYLE = {
  Low:    'bg-green-100  text-green-800',
  Medium: 'bg-blue-100   text-blue-800',
  High:   'bg-orange-100 text-orange-800',
  Urgent: 'bg-red-100    text-red-800',
}

const STATUS_STYLE = {
  'Todo':                  'bg-slate-100  text-slate-700',
  'In-Progress':           'bg-blue-100   text-blue-700',
  'Awaiting-Verification': 'bg-amber-100  text-amber-700',
  'Completed':             'bg-green-100  text-green-700',
}

// ── sub-components ────────────────────────────────────────────────────────

function Badge({ text, styleMap }) {
  const cls = styleMap[text] ?? 'bg-gray-100 text-gray-700'
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {text}
    </span>
  )
}

/**
 * Inline status-update dropdown for a single task row.
 *
 * Shows a button with the current status; clicking it opens a popover
 * listing all `allowed_transitions`. Calls `onUpdated(newTask)` after
 * a successful PATCH, or sets `error` on a 400 response.
 */
function StatusDropdown({ task, onUpdated }) {
  const [open, setOpen]       = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const ref                   = useRef(null)

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  async function handleTransition(newStatus) {
    setOpen(false)
    setLoading(true)
    setError(null)
    try {
      // TaskViewSet uses MultiPartParser + FormParser, so we must send
      // FormData — not a plain JSON object. Axios detects FormData and sets
      // the correct multipart/form-data Content-Type automatically.
      // We only patch 'status'; the existing attachment is left untouched.
      const fd = new FormData()
      fd.append('status', newStatus)
      const { data } = await api.patch(`/api/tasks/tasks/${task.id}/`, fd)
      onUpdated(data)
    } catch (err) {
      // 400 from the TRANSITION_MAP validation gate → display the Django message.
      const detail =
        err.response?.data?.status?.[0] ||
        err.response?.data?.status ||
        err.response?.data?.detail ||
        'Could not update status. Please try again.'
      setError(String(detail))
    } finally {
      setLoading(false)
    }
  }

  if (task.status === 'Completed') {
    return <Badge text="Completed" styleMap={STATUS_STYLE} />
  }

  const transitions = task.allowed_transitions ?? []

  return (
    <div className="flex flex-col gap-1" ref={ref}>
      <div className="relative inline-block">
        <button
          onClick={() => { setOpen(o => !o); setError(null) }}
          disabled={loading || transitions.length === 0}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-transparent
                     hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={transitions.length === 0 ? 'No actions available for your role' : 'Update status'}
        >
          {loading ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <span className={`inline-block px-2 py-0.5 rounded-full ${STATUS_STYLE[task.status] ?? ''}`}>
              {task.status}
            </span>
          )}
          {!loading && transitions.length > 0 && <ChevronDown size={12} />}
        </button>

        {/* Dropdown menu */}
        {open && transitions.length > 0 && (
          <div className="absolute left-0 top-full mt-1 z-20 min-w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 overflow-hidden">
            <p className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wide border-b border-slate-100">
              Move to
            </p>
            {transitions.map(s => (
              <button
                key={s}
                onClick={() => handleTransition(s)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors text-left"
              >
                <span className={`inline-block w-2 h-2 rounded-full ${STATUS_STYLE[s]?.split(' ')[0] ?? 'bg-gray-400'}`} />
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline error message */}
      {error && (
        <div className="flex items-start gap-1.5 max-w-56 p-2 rounded-md bg-red-50 border border-red-200">
          <AlertCircle size={13} className="text-red-500 mt-0.5 shrink-0" />
          <p className="text-xs text-red-700 leading-tight">{error}</p>
        </div>
      )}
    </div>
  )
}

// ── main component ─────────────────────────────────────────────────────────

/**
 * @param {object}   props
 * @param {Array}    props.tasks       – Array of task objects from the API
 * @param {boolean}  props.loading     – Show skeleton while true
 * @param {Function} props.onTaskUpdate– Callback(updatedTask) after a successful PATCH
 */
export default function TaskTable({ tasks = [], loading = false, onTaskUpdate }) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-48" />
              <div className="h-4 bg-slate-200 rounded w-20 ml-auto" />
              <div className="h-4 bg-slate-200 rounded w-24" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center bg-white rounded-xl border border-slate-200 shadow-sm py-16">
        <p className="text-slate-400 text-sm">No tasks found.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {['Task', 'Project', 'Priority', 'Due Date', 'Status / Action'].map(h => (
              <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map(task => (
            <tr key={task.id} className="hover:bg-slate-50 transition-colors">
              {/* Title */}
              <td className="px-6 py-4">
                <p className="font-medium text-slate-800">{task.title}</p>
                {task.description && (
                  <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{task.description}</p>
                )}
              </td>

              {/* Project */}
              <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                {task.project_title ?? '—'}
              </td>

              {/* Priority */}
              <td className="px-6 py-4 whitespace-nowrap">
                <Badge text={task.priority} styleMap={PRIORITY_STYLE} />
              </td>

              {/* Due date */}
              <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                {task.due_date
                  ? new Date(task.due_date).toLocaleDateString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric',
                    })
                  : '—'}
              </td>

              {/* Status / action */}
              <td className="px-6 py-4">
                <StatusDropdown
                  task={task}
                  onUpdated={onTaskUpdate}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
