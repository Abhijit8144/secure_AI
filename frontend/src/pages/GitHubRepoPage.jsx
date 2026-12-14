import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GitBranch, ArrowRight, CheckCircle2 } from 'lucide-react';
import GitHubRepoSection from '../components/GitHubRepoSection';
import LoadingScanner from '../components/LoadingScanner';
import ScoreGauge from '../components/ScoreGauge';
import SeverityBadge from '../components/SeverityBadge';
import DownloadVulnerabilitiesBar from '../components/DownloadVulnerabilitiesBar';

export default function GitHubRepoPage() {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <GitBranch className="w-6 h-6 text-purple-400" />
          GitHub Repository Scanner
        </h1>
        <p className="text-sm text-slate-400">
          Import a public or token-authenticated GitHub repository to run OWASP security & code quality analysis
        </p>
      </div>

      <GitHubRepoSection
        scanType="full"
        onScanningChange={setScanning}
        onScanComplete={(scan) => setScanResult(scan)}
      />

      {scanning && <LoadingScanner label="Fetching GitHub archive and scanning source files..." />}

      {scanResult && !scanning && (
        <div className="space-y-6">
          <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <ScoreGauge score={scanResult.securityScore} label="Security Score" size={110} />
              <ScoreGauge score={scanResult.codeQualityScore} label="Quality Score" size={110} />
              <div>
                <h2 className="text-lg font-bold text-white">{scanResult.projectName}</h2>
                <p className="text-xs text-slate-400 mt-1">{scanResult.fileName}</p>
                <p className="text-xs text-slate-300 mt-1">
                  {scanResult.totalVulnerabilities} vulnerabilities • {scanResult.codeIssues?.length || 0} code issues • {scanResult.lineCount} lines
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DownloadVulnerabilitiesBar scan={scanResult} />
              <Link to={`/scans/${scanResult._id}`} className="btn-secondary text-xs">
                Full Scan Report <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/fix-suggestions" state={{ scan: scanResult }} className="btn-primary text-xs">
                Review AI Fix Suggestions
              </Link>
            </div>
          </div>

          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-semibold text-white">
              Detected Vulnerabilities ({scanResult.vulnerabilities?.length || 0})
            </h3>
            {scanResult.vulnerabilities?.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                No OWASP vulnerabilities matched in this repository.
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

