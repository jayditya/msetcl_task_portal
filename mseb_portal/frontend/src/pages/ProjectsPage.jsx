import { AlertTriangle, CalendarDays, FolderKanban, Loader2, Plus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import CreateProjectModal from '../components/CreateProjectModal'
import { useAuth } from '../context/AuthContext'

// Designations allowed to create projects: SE, EE, AEE, AE (not JE)
const CAN_CREATE_PROJECT = ['SE', 'EE', 'AEE', 'AE']

function ProjectCard({ project }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-50 shrink-0">
          <FolderKanban size={16} className="text-blue-600" />
        </div>
        <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
          {project.department}
        </span>
      </div>

      <div>
        <h3 className="font-semibold text-slate-800 text-sm leading-snug">{project.title}</h3>
        {project.description && (
          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{project.description}</p>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-auto">
        <CalendarDays size={12} />
        <span>
          {new Date(project.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          {' → '}
          {new Date(project.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-500">By {project.created_by_name}</span>
        <span className="text-xs font-medium text-blue-600">{project.task_count ?? 0} task{project.task_count !== 1 ? 's' : ''}</span>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const { user }                    = useAuth()
  const canCreate                   = CAN_CREATE_PROJECT.includes(user?.designation)

  const [projects, setProjects]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [showModal, setShowModal]   = useState(false)

  const fetchProjects = useCallback(async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const { data } = await api.get('/api/tasks/projects/')
      setProjects(data)
    } catch (err) {
      setFetchError(err.response?.data?.detail || 'Failed to load projects.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchProjects() }, [fetchProjects])

  function handleProjectCreated(newProject) {
    setProjects(prev => [newProject, ...prev])
  }

  return (
    <main className="flex-1 flex flex-col min-w-0">

      <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Projects</h1>
          <p className="text-xs text-slate-400">Projects you are involved in</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchProjects}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition-colors"
          >
            <RefreshCw size={13} />
            Refresh
          </button>

          {/* Visible only to SE, EE, AEE, AE */}
          {canCreate && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800
                         text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus size={14} />
              Add New Project
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 p-8">
        {fetchError ? (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertTriangle size={16} className="text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{fetchError}</p>
            <button onClick={fetchProjects} className="ml-auto text-xs text-red-600 underline">Retry</button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-14 text-slate-400 gap-2">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Loading projects…</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <FolderKanban size={36} className="mb-3 opacity-30" />
            <p className="text-sm">No projects found.</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400 mb-4">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map(p => <ProjectCard key={p.id} project={p} />)}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <CreateProjectModal
          onClose={() => setShowModal(false)}
          onCreated={handleProjectCreated}
        />
      )}
    </main>
  )
}
