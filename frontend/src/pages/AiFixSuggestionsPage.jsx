import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Wrench, ShieldCheck, CheckCircle2 } from 'lucide-react';
import Editor from '@monaco-editor/react';
import { scanAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import DiffFixViewer from '../components/DiffFixViewer';
import LoadingScanner from '../components/LoadingScanner';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

export default function AiFixSuggestionsPage() {
  const location = useLocation();
  const { isDark } = useTheme();
  const passedScan = location.state?.scan || null;

  const [scans, setScans] = useState([]);
  const [selectedScan, setSelectedScan] = useState(passedScan);
  const [loading, setLoading] = useState(!passedScan);
  const [stagedCode, setStagedCode] = useState(passedScan?.sourceCode || '');
  const [appliedCount, setAppliedCount] = useState(0);

  useEffect(() => {
    const loadScans = async () => {
      try {
        const res = await scanAPI.getScans({ limit: 15 });
        setScans(res.data.scans || []);
        if (!passedScan && res.data.scans?.length > 0) {
          const detail = await scanAPI.getScanById(res.data.scans[0]._id);
          setSelectedScan(detail.data.scan);
          setStagedCode(detail.data.scan.sourceCode || '');
        }
      } catch {
        toast.error('Failed to load scans for fix review');
      } finally {
        setLoading(false);
      }
    };
    loadScans();
  }, [passedScan]);

  const handleSelectScan = async (scanId) => {
    setLoading(true);
    try {
      const res = await scanAPI.getScanById(scanId);
      setSelectedScan(res.data.scan);
      setStagedCode(res.data.scan.sourceCode || '');
      setAppliedCount(0);
    } catch {
      toast.error('Could not load selected scan');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveApply = (vuln) => {
    if (!vuln.secureCodeExample) return;
    if (vuln.affectedCode && stagedCode.includes(vuln.affectedCode)) {
      setStagedCode((prev) => prev.replace(vuln.affectedCode, vuln.secureCodeExample));
    } else {
      setStagedCode((prev) => `${prev}\n\n// Approved Fix for ${vuln.title}:\n${vuln.secureCodeExample}`);
    }
    setAppliedCount((c) => c + 1);
    toast.success(`Applied approved fix for "${vuln.title}" to staged editor`);
  };

  if (loading) return <LoadingScanner label="Loading AI fix recommendations..." />;

  if (!selectedScan) {
    return (
      <EmptyState
        title="No scan selected for fix review"
        description="Run a security scan first to review side-by-side vulnerable vs. secure code recommendations."
        action={
          <Link to="/scanner" className="btn-primary">
            Go to Security Scanner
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
            <Wrench className="w-6 h-6 text-cyan-400" />
            AI Fix Suggestions
          </h1>
          <p className="text-sm text-slate-400">
            Review side-by-side diffs before approving any change. Original code is never modified automatically.
          </p>
        </div>

        {scans.length > 0 && (
          <select
            value={selectedScan._id}
            onChange={(e) => handleSelectScan(e.target.value)}
            className="input-cyber max-w-xs text-xs"
          >
            {scans.map((s) => (
              <option key={s._id} value={s._id}>
                {s.projectName} ({s.language.toUpperCase()} - {s.totalVulnerabilities} vulns)
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedScan.vulnerabilities?.length === 0 ? (
        <div className="glass-card p-6 flex items-center gap-3 text-emerald-300">
          <CheckCircle2 className="w-5 h-5" />
          <span>No security vulnerabilities require remediation in {selectedScan.projectName}.</span>
        </div>
      ) : (
        <div className="space-y-5">
          {selectedScan.vulnerabilities.map((vuln, idx) => (
            <DiffFixViewer
              key={vuln._id || idx}
              vulnerability={vuln}
              onApproveApply={handleApproveApply}
            />
          ))}
        </div>
      )}

      {/* User-approved staged workspace */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-semibold text-white">
              Approved Changes Staging Editor ({appliedCount} fixes applied by you)
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(stagedCode);
              toast.success('Staged code copied to clipboard');
            }}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            Copy Staged Code
          </button>
        </div>
        <Editor
          height="320px"
          language={selectedScan.language}
          theme={isDark ? 'vs-dark' : 'light'}
          value={stagedCode}
          onChange={(val) => setStagedCode(val ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', monospace",
            scrollBeyondLastLine: false
          }}
        />
      </div>
    </div>
  );
}

