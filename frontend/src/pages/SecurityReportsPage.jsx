import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { FileText, Download, ShieldCheck } from 'lucide-react';
import { scanAPI, reportAPI } from '../services/api';
import LoadingScanner from '../components/LoadingScanner';
import EmptyState from '../components/EmptyState';
import SeverityBadge from '../components/SeverityBadge';
import toast from 'react-hot-toast';

export default function SecurityReportsPage() {
  const location = useLocation();
  const initialId = location.state?.scanId || '';

  const [scans, setScans] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const loadScans = async () => {
      try {
        const res = await scanAPI.getScans({ limit: 30 });
        const list = res.data.scans || [];
        setScans(list);
        if (!initialId && list.length > 0) {
          setSelectedId(list[0]._id);
        } else if (list.length === 0) {
          setLoading(false);
        }
      } catch {
        toast.error('Failed to load scans');
        setLoading(false);
      }
    };
    loadScans();
  }, [initialId]);

  useEffect(() => {
    if (!selectedId) return;
    const loadReport = async () => {
      setLoading(true);
      try {
        const res = await reportAPI.getSummary(selectedId);
        setReport(res.data.report);
      } catch {
        toast.error('Could not load report summary');
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [selectedId]);

  const handleDownloadPdf = async () => {
    if (!report) return;
    setDownloading(true);
    try {
      const res = await reportAPI.downloadPdf(report._id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${report.projectName || 'security'}_audit_report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('PDF report downloaded!');
    } catch {
      toast.error('PDF generation failed');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingScanner label="Preparing security audit report..." />;

  if (scans.length === 0) {
    return (
      <EmptyState
        title="No reports available"
        description="Complete a code review or security scan to generate downloadable PDF reports."
        action={
          <Link to="/scanner" className="btn-primary">
            Run First Scan
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            Security Reports
          </h1>
          <p className="text-sm text-slate-400">Preview audit findings and export executive PDF reports</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="input-cyber max-w-xs text-xs"
          >
            {scans.map((s) => (
              <option key={s._id} value={s._id}>
                {s.projectName} ({new Date(s.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>

          <button type="button" onClick={handleDownloadPdf} disabled={downloading || !report} className="btn-primary text-xs">
            <Download className="w-4 h-4" />
            {downloading ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {report && (
        <div className="glass-card p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-800 pb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                Audit Report #{report._id.slice(-8)}
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">{report.projectName}</h2>
              <p className="text-xs text-slate-400 mt-1">
                File: {report.fileName} • Language: {report.language.toUpperCase()} • Date:{' '}
                {new Date(report.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-4 text-center">
              <div className="px-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <p className="text-[11px] text-slate-400">Security Score</p>
                <p className="text-xl font-bold text-cyan-400">{report.securityScore}/100</p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <p className="text-[11px] text-slate-400">Quality Score</p>
                <p className="text-xl font-bold text-purple-400">{report.codeQualityScore}/100</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">Executive Summary</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {report.aiSummary?.overview || 'Static security analysis completed.'}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Vulnerability Breakdown ({report.totalVulnerabilities})
            </h3>
            {report.vulnerabilities?.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> No security vulnerabilities detected.
              </div>
            ) : (
              report.vulnerabilities.map((v, i) => (
                <div key={v._id || i} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-white">{v.title}</span>
                    <SeverityBadge severity={v.severity} />
                  </div>
                  <p className="text-xs text-slate-400">{v.description}</p>
                  <p className="text-xs text-cyan-300">Recommendation: {v.recommendation}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

