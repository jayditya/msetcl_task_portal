import { BarChart3 } from 'lucide-react'

export default function ReportsPage() {
  return (
    <main className="flex-1 flex flex-col min-w-0">
      <header className="bg-white border-b border-slate-200 px-8 py-4">
        <h1 className="text-lg font-semibold text-slate-800">Reports</h1>
        <p className="text-xs text-slate-400">Analytics and audit trails</p>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 mb-4">
          <BarChart3 size={28} className="text-slate-400" />
        </div>
        <h2 className="text-base font-semibold text-slate-700 mb-1">Reports — Coming Soon</h2>
        <p className="text-sm text-slate-400 max-w-xs">
          Task completion reports, overdue summaries, and department-wise analytics will be available here in Phase 4.
        </p>
      </div>
    </main>
  )
}
