import {
  BarChart3,
  Building2,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  LogOut,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const DESIGNATION_LABELS = {
  SE:  'Superintending Engineer',
  EE:  'Executive Engineer',
  AEE: 'Asst. Executive Engineer',
  AE:  'Assistant Engineer',
  JE:  'Junior Engineer',
}

const NAV = [
  { to: '/dashboard',          label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/dashboard/tasks',    label: 'My Tasks',  Icon: ClipboardList   },
  { to: '/dashboard/projects', label: 'Projects',  Icon: FolderKanban    },
  { to: '/dashboard/reports',  label: 'Reports',   Icon: BarChart3       },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const location         = useLocation()

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  const initials = user?.full_name
    ? user.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '??'

  function isActive(to) {
    // Exact match for the root dashboard; prefix match for sub-routes.
    return to === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname.startsWith(to)
  }

  return (
    <aside
      style={{ width: '16rem', minHeight: '100vh', flexShrink: 0 }}
      className="flex flex-col bg-slate-900 text-slate-100"
    >

      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600 shrink-0">
          <Building2 size={18} className="text-white" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-wide">MSETCL</p>
          <p className="text-xs text-slate-400">Task Portal</p>
        </div>
      </div>

      {/* User card */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-700">
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500 text-white font-semibold text-sm shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{user?.full_name ?? '—'}</p>
          <p className="text-xs text-slate-400 truncate">
            {DESIGNATION_LABELS[user?.designation] ?? user?.designation ?? '—'}
          </p>
          <p className="text-xs text-slate-500 truncate">{user?.department ?? '—'}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
            className={[
              'px-3 py-2.5 rounded-lg text-sm font-medium transition-colors select-none',
              isActive(to)
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-700 hover:text-white',
            ].join(' ')}
          >
            <Icon size={16} />
            <span className="flex-1">{label}</span>
            <ChevronRight size={12} className="opacity-40" />
          </Link>
        ))}
      </nav>

      {/* Employee ID */}
      <div className="px-5 py-3 border-t border-slate-700">
        <p className="text-xs text-slate-500">Employee ID</p>
        <p className="text-xs font-mono text-slate-300 truncate">{user?.employee_id ?? '—'}</p>
      </div>

      {/* Logout */}
      <div className="px-3 pb-5">
        <button
          onClick={handleLogout}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%' }}
          className="px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-red-600 hover:text-white transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>

    </aside>
  )
}
