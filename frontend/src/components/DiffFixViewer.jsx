import { useState } from 'react';
import { Copy, Check, ShieldCheck, AlertTriangle, Sparkles } from 'lucide-react';
import SeverityBadge from './SeverityBadge';
import toast from 'react-hot-toast';

export default function DiffFixViewer({ vulnerability, onApproveApply }) {
  const [copied, setCopied] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  const handleCopy = async () => {
    if (!vulnerability.secureCodeExample) return;
    await navigator.clipboard.writeText(vulnerability.secureCodeExample);
    setCopied(true);
    toast.success('Secure code copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-semibold text-white">{vulnerability.title}</h3>
            <SeverityBadge severity={vulnerability.severity} />
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
              {vulnerability.verificationSource === 'ai-advisory' ? 'AI Advisory' : 'Static Analysis'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Line {vulnerability.lineNumber || 1} • {vulnerability.owaspCategory || 'OWASP Top 10'}
            {vulnerability.cweId ? ` • ${vulnerability.cweId}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReviewed((r) => !r)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              reviewed
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-cyan-500/40'
            }`}
          >
            <Check className="w-3.5 h-3.5 inline mr-1" />
            {reviewed ? 'Reviewed' : 'Mark Reviewed'}
          </button>

          {vulnerability.secureCodeExample && (
            <button type="button" onClick={handleCopy} className="btn-secondary py-1.5 px-3 text-xs">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Fix'}
            </button>
          )}

          {onApproveApply && vulnerability.secureCodeExample && (
            <button
              type="button"
              onClick={() => onApproveApply(vulnerability)}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Approve & Apply
            </button>
          )}
        </div>
      </div>

      {/* Side-by-side Vulnerable vs Secure code */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-red-500/30 bg-red-950/20 overflow-hidden">
          <div className="px-3.5 py-2 bg-red-950/40 border-b border-red-500/20 flex items-center gap-2 text-xs font-semibold text-red-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            Vulnerable Code (Original)
          </div>
          <pre className="p-3.5 text-xs font-mono text-red-200 overflow-x-auto whitespace-pre-wrap">
            {vulnerability.affectedCode || '// No snippet captured'}
          </pre>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 overflow-hidden">
          <div className="px-3.5 py-2 bg-emerald-950/40 border-b border-emerald-500/20 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            Recommended Secure Implementation
          </div>
          <pre className="p-3.5 text-xs font-mono text-emerald-200 overflow-x-auto whitespace-pre-wrap">
            {vulnerability.secureCodeExample || vulnerability.recommendation}
          </pre>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <p className="font-semibold text-slate-200 mb-1">Why Original Code Is Unsafe</p>
          <p className="text-slate-400 leading-relaxed">{vulnerability.riskExplanation}</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <p className="font-semibold text-slate-200 mb-1">How Corrected Code Works</p>
          <p className="text-slate-400 leading-relaxed">
            {vulnerability.fixExplanation || vulnerability.recommendation}
          </p>
        </div>
      </div>
    </div>
  );
}

