import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Play, FileUp, ArrowRight, CheckCircle2 } from 'lucide-react';
import CodeEditorPanel from '../components/CodeEditorPanel';
import GitHubRepoSection from '../components/GitHubRepoSection';
import LoadingScanner from '../components/LoadingScanner';
import SeverityBadge from '../components/SeverityBadge';
import ScoreGauge from '../components/ScoreGauge';
import DownloadVulnerabilitiesBar from '../components/DownloadVulnerabilitiesBar';
import { scanAPI } from '../services/api';
import { SAMPLE_SNIPPETS } from '../utils/constants';
import toast from 'react-hot-toast';

export default function SecurityScannerPage() {
  const [code, setCode] = useState(SAMPLE_SNIPPETS.javascript);
  const [language, setLanguage] = useState('javascript');
  const [projectName, setProjectName] = useState('OWASP Security Audit');
  const [fileName, setFileName] = useState('app.js');
  const [selectedFile, setSelectedFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const runSecurityScan = async () => {
    if (!code.trim()) {
      toast.error('Please enter or upload source code to scan.');
      return;
    }

    setScanning(true);
    try {
      let res;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('language', language);
        formData.append('projectName', projectName);
        formData.append('scanType', 'security');
        res = await scanAPI.uploadFile(formData);
        setSelectedFile(null);
      } else {
        res = await scanAPI.analyzeCode({
          sourceCode: code,
          language,
          projectName,
          fileName,
          scanType: 'security'
        });
      }

      setScanResult(res.data.scan);
      toast.success(`Security scan finished: ${res.data.scan.totalVulnerabilities} vulnerabilities found`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Security scan failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-cyan-400" />
            Security Vulnerability Scanner
          </h1>
          <p className="text-sm text-slate-400">
            OWASP Top 10 Static Analysis (SQLi, XSS, CSRF, Command Injection, SSRF, Secrets, Path Traversal)
          </p>
        </div>
        <button type="button" onClick={runSecurityScan} disabled={scanning} className="btn-primary">
          <Play className="w-4 h-4" />
          {scanning ? 'Scanning...' : selectedFile ? 'Scan Uploaded File' : 'Run Security Scan'}
        </button>
      </div>

      {selectedFile && (
        <div className="px-4 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <FileUp className="w-4 h-4" />
            Ready to upload & scan file securely: <strong>{selectedFile.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSelectedFile(null)}
            className="text-slate-400 hover:text-white underline"
          >
            Clear file attachment
          </button>
        </div>
      )}

      <GitHubRepoSection
        scanType="security"
        onScanningChange={setScanning}
        onScanComplete={(scan) => setScanResult(scan)}
      />

      <CodeEditorPanel
        code={code}
        onChangeCode={(val) => {
          setCode(val);
          if (selectedFile) setSelectedFile(null);
        }}
        language={language}
        onChangeLanguage={setLanguage}
        projectName={projectName}
        onChangeProjectName={setProjectName}
        fileName={fileName}
        onChangeFileName={setFileName}
        onFileSelected={(file) => setSelectedFile(file)}
      />

      {scanning && <LoadingScanner label="Scanning for OWASP Top 10 vulnerabilities..." />}

      {scanResult && !scanning && (
        <div className="space-y-6">
          <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <ScoreGauge score={scanResult.securityScore} label="Security Score" size={110} />
              <div>
                <h2 className="text-lg font-bold text-white">{scanResult.projectName}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {scanResult.totalVulnerabilities} vulnerabilities detected across {scanResult.lineCount} lines
                </p>
                <div className="flex flex-wrap gap-2 mt-3 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-400">
                    Critical: {scanResult.severityCounts?.Critical || 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-400">
                    High: {scanResult.severityCounts?.High || 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400">
                    Medium: {scanResult.severityCounts?.Medium || 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400">
                    Low: {scanResult.severityCounts?.Low || 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DownloadVulnerabilitiesBar scan={scanResult} />
              <Link to={`/scans/${scanResult._id}`} className="btn-secondary text-xs">
                Full Vulnerability Details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/fix-suggestions" state={{ scan: scanResult }} className="btn-primary text-xs">
                Review AI Fix Suggestions
              </Link>
            </div>
          </div>

          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-semibold text-white">Detected Vulnerabilities</h3>
            {scanResult.vulnerabilities.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                No OWASP vulnerabilities matched in this scan.
              </div>
            ) : (
              scanResult.vulnerabilities.map((v, idx) => (
                <div key={v._id || idx} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">{v.title}</span>
                      <SeverityBadge severity={v.severity} />
                    </div>
                    <span className="text-xs text-slate-400">
                      Line {v.lineNumber} • {v.cweId || v.owaspCategory}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{v.description}</p>
                  {v.affectedCode && (
                    <pre className="p-2.5 rounded-lg bg-red-950/30 border border-red-500/20 text-red-200 font-mono text-xs overflow-x-auto">
                      {v.affectedCode}
                    </pre>
                  )}
                  <p className="text-xs text-cyan-300">Fix: {v.recommendation}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

