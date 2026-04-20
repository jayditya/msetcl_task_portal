/**
 * @param {object}   props
 * @param {string}   props.label   – "Total Tasks", "In-Progress", etc.
 * @param {number}   props.value   – The count to display
 * @param {string}   props.color   – Tailwind bg colour for the icon box, e.g. "bg-blue-100"
 * @param {string}   props.iconColor – Tailwind text colour for the icon, e.g. "text-blue-600"
 * @param {React.ElementType} props.Icon – A Lucide icon component
 */
export default function StatsCard({ label, value, color, iconColor, Icon }) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-sm">
      <div className={`flex items-center justify-center w-12 h-12 rounded-lg ${color} shrink-0`}>
        <Icon size={22} className={iconColor} />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-800 leading-none">{value ?? '—'}</p>
        <p className="text-sm text-slate-500 mt-0.5">{label}</p>
      </div>
    </div>
  )
}
