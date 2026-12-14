export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan', delta }) {
  const accentMap = {
    cyan: 'from-cyan-500/20 to-blue-500/10 text-cyan-400 border-cyan-500/30',
    purple: 'from-purple-500/20 to-indigo-500/10 text-purple-400 border-purple-500/30',
    red: 'from-red-500/20 to-rose-500/10 text-red-400 border-red-500/30',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/30',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/30'
  };

  return (
    <div className="glass-card-hover p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold text-white tracking-tight">{value}</span>
          {delta !== undefined && delta !== 0 && (
            <span className={`text-xs font-semibold ${delta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl bg-gradient-to-br border ${accentMap[accent] || accentMap.cyan}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}

