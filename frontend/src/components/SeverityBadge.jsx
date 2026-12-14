const STYLES = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/40',
  High: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
  Medium: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
  Low: 'bg-sky-500/15 text-sky-400 border-sky-500/40',
  Informational: 'bg-slate-500/15 text-slate-300 border-slate-500/40'
};

export default function SeverityBadge({ severity = 'Informational' }) {
  const cls = STYLES[severity] || STYLES.Informational;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {severity}
    </span>
  );
}

