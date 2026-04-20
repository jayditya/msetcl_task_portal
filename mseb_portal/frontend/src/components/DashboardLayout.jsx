import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

/**
 * Shared layout wrapper for all protected dashboard routes.
 * Renders the persistent Sidebar on the left and the matched
 * child route's page component on the right via <Outlet />.
 */
export default function DashboardLayout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }} className="bg-slate-100">
      <Sidebar />
      {/* Content column — scrolls independently; sidebar stays fixed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  )
}
