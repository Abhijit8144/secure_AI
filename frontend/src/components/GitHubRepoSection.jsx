import { useState } from 'react';
import { GitBranch, Globe, KeyRound, Play } from 'lucide-react';
import { scanAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function GitHubRepoSection({ scanType = 'full', onScanComplete, onScanningChange }) {
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleGitHubScan = async (e) => {
    e.preventDefault();
    if (!repoUrl.trim()) {
      toast.error('Please enter a GitHub repository URL.');
      return;
    }

    setSubmitting(true);
    if (onScanningChange) onScanningChange(true);
    try {
      const res = await scanAPI.analyzeGitHub({
        repoUrl: repoUrl.trim(),
        branch: branch.trim() || undefined,
        githubToken: githubToken.trim() || undefined,
        scanType
      });
      toast.success(
        `Scanned ${res.data.scannedFiles?.length || 0} files from ${res.data.scan.projectName}`
      );
      if (onScanComplete) onScanComplete(res.data.scan);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to scan GitHub repository.');
    } finally {
      setSubmitting(false);
      if (onScanningChange) onScanningChange(false);
    }
  };

  return (
    <form onSubmit={handleGitHubScan} className="glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Import & Scan GitHub Repository</h2>
            <p className="text-xs text-slate-400">
              Analyze a public (or token-authenticated private) GitHub repo directly (max 5 MB archive)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowToken((s) => !s)}
          className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
        >
          <KeyRound className="w-3.5 h-3.5" />
          {showToken ? 'Hide Private Token' : 'Private Repo Token?'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-7">
          <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="url"
            required
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/owner/repository"
            className="input-cyber pl-10"
          />
        </div>
        <div className="md:col-span-2">
          <input
            type="text"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Branch (auto)"
            className="input-cyber"
          />
        </div>
        <div className="md:col-span-3">
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 text-xs">
            <Play className="w-3.5 h-3.5" />
            {submitting ? 'Fetching & Scanning...' : 'Scan GitHub Repo'}
          </button>
        </div>
      </div>

      {showToken && (
        <div className="pt-1">
          <input
            type="password"
            value={githubToken}
            onChange={(e) => setGithubToken(e.target.value)}
            placeholder="Optional GitHub Personal Access Token (never stored)"
            className="input-cyber text-xs"
          />
        </div>
      )}
    </form>
  );
}

