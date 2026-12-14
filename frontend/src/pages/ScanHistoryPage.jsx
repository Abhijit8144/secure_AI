import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Trash2, Eye, GitCompare, FileText } from 'lucide-react';
import { scanAPI } from '../services/api';
import { LANGUAGES, SEVERITY_ORDER } from '../utils/constants';
import LoadingScanner from '../components/LoadingScanner';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

export default function ScanHistoryPage() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('');
  const [severity, setSeverity] = useState('');
  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [comparison, setComparison] = useState(null);

  const fetchScans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await scanAPI.getScans({
        search: search || undefined,
        language: language || undefined,
        severity: severity || undefined
      });
      setScans(res.data.scans || []);
    } catch {
      toast.error('Failed to load scan history');
    } finally {
      setLoading(false);
    }
  }, [search, language, severity]);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const handleDelete = async (id) => {
    try {
      await scanAPI.deleteScan(id);
      setScans((prev) => prev.filter((s) => s._id !== id));
      setSelectedForCompare((prev) => prev.filter((sid) => sid !== id));
      toast.success('Scan deleted');
    } catch {
      toast.error('Failed to delete scan');
    }
  };

  const toggleCompare = (id) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const runCompare = async () => {
    if (selectedForCompare.length !== 2) return;
    try {
      const res = await scanAPI.compareScans(selectedForCompare[0], selectedForCompare[1]);
      setComparison(res.data.comparison);
    } catch {
      toast.error('Failed to compare scans');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="w-6 h-6 text-cyan-400" />
            Scan History
          </h1>
          <p className="text-sm text-slate-400">Search, filter, inspect, delete, or compare your past security scans</p>
        </div>

        {selectedForCompare.length === 2 && (
          <button type="button" onClick={runCompare} className="btn-primary text-xs">
            <GitCompare className="w-4 h-4" />
            Compare Selected (2)
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project or file name..."
            className="input-cyber pl-10"
          />
        </div>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-cyber">
          <option value="">All Languages</option>
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="input-cyber">
          <option value="">All Severities</option>
          {SEVERITY_ORDER.map((sev) => (
            <option key={sev} value={sev}>
              Has {sev}
            </option>
          ))}
        </select>
      </div>

      {/* Comparison Modal/Card */}
      {comparison && (
        <div className="glass-card p-5 border-cyan-500/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
              <GitCompare className="w-4 h-4" />
              Scan Comparison Result
            </h2>
            <button
              type="button"
              onClick={() => setComparison(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <p className="text-slate-400">Baseline Scan</p>
              <p className="font-semibold text-white mt-1">{comparison.first.projectName}</p>
              <p className="text-slate-300 mt-1">Security: {comparison.first.securityScore}/100</p>
              <p className="text-slate-300">Quality: {comparison.first.codeQualityScore}/100</p>
              <p className="text-slate-300">Vulnerabilities: {comparison.first.totalVulnerabilities}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <p className="text-slate-400">Target Scan</p>
              <p className="font-semibold text-white mt-1">{comparison.second.projectName}</p>
              <p className="text-slate-300 mt-1">Security: {comparison.second.securityScore}/100</p>
              <p className="text-slate-300">Quality: {comparison.second.codeQualityScore}/100</p>
              <p className="text-slate-300">Vulnerabilities: {comparison.second.totalVulnerabilities}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <p className="text-slate-400">Delta (Target vs Baseline)</p>
              <p className={`font-semibold mt-2 ${comparison.delta.securityScore >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                Security Score: {comparison.delta.securityScore >= 0 ? `+${comparison.delta.securityScore}` : comparison.delta.securityScore}
              </p>
              <p className={`font-semibold mt-1 ${comparison.delta.codeQualityScore >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                Quality Score: {comparison.delta.codeQualityScore >= 0 ? `+${comparison.delta.codeQualityScore}` : comparison.delta.codeQualityScore}
              </p>
              <p className={`font-semibold mt-1 ${comparison.delta.totalVulnerabilities <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                Vulnerabilities: {comparison.delta.totalVulnerabilities >= 0 ? `+${comparison.delta.totalVulnerabilities}` : comparison.delta.totalVulnerabilities}
              </p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingScanner label="Fetching scan records..." />
      ) : scans.length === 0 ? (
        <EmptyState
          title="No matching scan records"
          description="Try clearing your filters or run a new security scan."
          action={
            <Link to="/scanner" className="btn-primary">
              New Security Scan
            </Link>
          }
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 text-slate-400">
                  <th className="p-3.5">Compare</th>
                  <th className="p-3.5">Project / File</th>
                  <th className="p-3.5">Language</th>
                  <th className="p-3.5">Security</th>
                  <th className="p-3.5">Quality</th>
                  <th className="p-3.5">Findings</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {scans.map((scan) => (
                  <tr key={scan._id} className="hover:bg-slate-800/30">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedForCompare.includes(scan._id)}
                        onChange={() => toggleCompare(scan._id)}
                        className="rounded border-slate-700 bg-slate-900 text-cyan-400"
                      />
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-white">{scan.projectName}</p>
                      <p className="text-[11px] text-slate-400">{scan.fileName}</p>
                    </td>
                    <td className="p-3.5 uppercase text-slate-300">{scan.language}</td>
                    <td className="p-3.5 font-semibold text-cyan-300">{scan.securityScore}/100</td>
                    <td className="p-3.5 font-semibold text-purple-300">{scan.codeQualityScore}/100</td>
                    <td className="p-3.5 text-slate-300">
                      {scan.totalVulnerabilities} vulns ({scan.severityCounts?.Critical || 0} Crit)
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(scan.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <Link
                        to={`/scans/${scan._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-cyan-300 hover:bg-slate-700"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </Link>
                      <Link
                        to="/reports"
                        state={{ scanId: scan._id }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
                      >
                        <FileText className="w-3.5 h-3.5" /> Report
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(scan._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

