import {
  AlertTriangle, CheckCircle2, ClipboardList, Clock,
  Loader2, Plus, RefreshCw, Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import CreateTaskModal from '../components/CreateTaskModal'
import StatsCard from '../components/StatsCard'
import TaskTable from '../components/TaskTable'
import { useAuth } from '../context/AuthContext'

// ── endpoint selection ────────────────────────────────────────────────────────

/**
 * Returns the correct API endpoint based on the user's designation.
 *
 * SE          → department-overview  (all tasks in department + division stats)
 * EE / AEE    → assigned-by-me      (team tasks I manage + division stats)
 * AE          → assigned-by-me      (team tasks I manage + division stats)
 * JE / other  → my-tasks            (only tasks assigned to me)
 */
function endpointFor(designation) {
  if (designation === 'SE')                       return '/api/tasks/tasks/department-overview/'
  if (['EE', 'AEE', 'AE'].includes(designation)) return '/api/tasks/tasks/assigned-by-me/'
  return '/api/tasks/tasks/my-tasks/'
}

function sectionLabelFor(designation) {
  if (designation === 'SE')                       return 'Department Task List'
  if (['EE', 'AEE', 'AE'].includes(designation)) return 'Tasks Assigned by Me'
  return 'My Assigned Tasks'
}

// ── helpers ───────────────────────────────────────────────────────────────────

function derivePersonalStats(tasks) {
  return {
    total:      tasks.length,
    inProgress: tasks.filter(t => t.status === 'In-Progress').length,
    awaiting:   tasks.filter(t => t.status === 'Awaiting-Verification').length,
    completed:  tasks.filter(t => t.status === 'Completed').length,
  }
}

// ── component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user } = useAuth()
  const designation = user?.designation ?? ''

  // JEs (and users without a designation) see the personal view
  const isFieldWorker = !['SE', 'EE', 'AEE', 'AE'].includes(designation)

  const [tasks,         setTasks]         = useState([])
  const [divisionStats, setDivisionStats] = useState(null)   // populated for senior roles
  const [loading,       setLoading]       = useState(true)
  const [fetchError,    setFetchError]    = useState(null)
  const [showModal,     setShowModal]     = useState(false)

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const { data } = await api.get(endpointFor(designation))

      if (Array.isArray(data)) {
        // my-tasks → plain Task array
        setTasks(data)
        setDivisionStats(null)
      } else {
        // assigned-by-me / department-overview → { tasks, division_overview, … }
        setTasks(data.tasks ?? [])
        setDivisionStats(data.division_overview ?? null)
      }
    } catch (err) {
      setFetchError(err.response?.data?.detail || 'Failed to load tasks. Please refresh.')
    } finally {
      setLoading(false)
    }
  }, [designation])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  function handleTaskUpdate(updated) {
    setTasks(prev => prev.map(t => (t.id === updated.id ? updated : t)))
  }

  function handleTaskCreated(newTask) {
    // Prepend the new task so it appears at the top
    setTasks(prev => [newTask, ...prev])
    // For manager roles, refresh to update division stats accurately
    if (!isFieldWorker) fetchTasks()
  }

  const personalStats = derivePersonalStats(tasks)

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <main className="flex-1 flex flex-col min-w-0">

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">
            Welcome back, {user?.full_name?.split(' ')[0] ?? 'Employee'}
          </h1>
          <p className="text-xs text-slate-400">{today}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchTasks}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition-colors"
          >
            <RefreshCw size={13} />
            Refresh
          </button>

          {/* Add New Task — accessible to all users */}
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800
                       text-white text-xs font-semibold transition-colors shadow-sm"
          >
            <Plus size={14} />
            Add New Task
          </button>
        </div>
      </header>

      <div className="flex-1 p-8 space-y-8">

        {/* ── Senior officer: Division / Department Overview ────────────── */}
        {divisionStats && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Division Overview
              </h2>
              {divisionStats.subordinate_count > 0 && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Users size={11} />
                  {divisionStats.subordinate_count} team member{divisionStats.subordinate_count !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                label="Total Tasks"
                value={divisionStats.total_tasks}
                Icon={ClipboardList}
                color="bg-blue-50"
                iconColor="text-blue-600"
              />
              <StatsCard
                label="In Progress"
                value={divisionStats.by_status?.['In-Progress'] ?? 0}
                Icon={Clock}
                color="bg-amber-50"
                iconColor="text-amber-600"
              />
              <StatsCard
                label="Pending Verification"
                value={divisionStats.by_status?.['Awaiting-Verification'] ?? 0}
                Icon={AlertTriangle}
                color="bg-orange-50"
                iconColor="text-orange-500"
              />
              <StatsCard
                label="Completed"
                value={divisionStats.by_status?.Completed ?? 0}
                Icon={CheckCircle2}
                color="bg-green-50"
                iconColor="text-green-600"
              />
            </div>
          </section>
        )}

        {/* ── Field worker: Personal Task Summary ──────────────────────── */}
        {isFieldWorker && (
          <section>
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
              My Task Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard label="Total Tasks"          value={personalStats.total}      Icon={ClipboardList} color="bg-blue-50"   iconColor="text-blue-600"   />
              <StatsCard label="In Progress"          value={personalStats.inProgress} Icon={Clock}         color="bg-amber-50"  iconColor="text-amber-600"  />
              <StatsCard label="Pending Verification" value={personalStats.awaiting}   Icon={AlertTriangle} color="bg-orange-50" iconColor="text-orange-500" />
              <StatsCard label="Completed"            value={personalStats.completed}  Icon={CheckCircle2}  color="bg-green-50"  iconColor="text-green-600"  />
            </div>
          </section>
        )}

        {/* ── Task table ───────────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              {sectionLabelFor(designation)}
            </h2>
            {!loading && (
              <span className="text-xs text-slate-400">
                {tasks.length} task{tasks.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {fetchError ? (
            <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200">
              <AlertTriangle size={16} className="text-red-500 shrink-0" />
              <p className="text-sm text-red-700">{fetchError}</p>
              <button onClick={fetchTasks} className="ml-auto text-xs text-red-600 underline">Retry</button>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-14 text-slate-400 gap-2">
              <Loader2 size={18} className="animate-spin" />
              <span className="text-sm">Loading tasks…</span>
            </div>
          ) : (
            <TaskTable tasks={tasks} loading={false} onTaskUpdate={handleTaskUpdate} />
          )}
        </section>

      </div>

      {/* ── Create Task modal ─────────────────────────────────────────────── */}
      {showModal && (
        <CreateTaskModal
          onClose={() => setShowModal(false)}
          onCreated={handleTaskCreated}
        />
      )}
    </main>
  )
}
