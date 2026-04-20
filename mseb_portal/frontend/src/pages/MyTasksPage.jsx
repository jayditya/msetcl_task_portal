import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import TaskTable from '../components/TaskTable'

const STATUSES = ['All', 'Todo', 'In-Progress', 'Awaiting-Verification', 'Completed']

export default function MyTasksPage() {
  const [tasks, setTasks]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [activeFilter, setFilter]   = useState('All')

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const params = activeFilter !== 'All' ? { status: activeFilter } : {}
      const { data } = await api.get('/api/tasks/tasks/my-tasks/', { params })
      setTasks(data)
    } catch (err) {
      setFetchError(err.response?.data?.detail || 'Failed to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [activeFilter])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  function handleTaskUpdate(updated) {
    setTasks(prev => prev.map(t => (t.id === updated.id ? updated : t)))
  }

  return (
    <main className="flex-1 flex flex-col min-w-0">

      <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">My Tasks</h1>
          <p className="text-xs text-slate-400">All tasks assigned to you</p>
        </div>
        <button
          onClick={fetchTasks}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition-colors"
        >
          <RefreshCw size={13} />
          Refresh
        </button>
      </header>

      <div className="flex-1 p-8 space-y-6">

        {/* Status filter tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeFilter === s
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
              }`}
            >
              {s}
            </button>
          ))}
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
            <span className="text-sm">Loading…</span>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
            <TaskTable tasks={tasks} loading={false} onTaskUpdate={handleTaskUpdate} />
          </>
        )}
      </div>
    </main>
  )
}
