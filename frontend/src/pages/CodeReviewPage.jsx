import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Play, Sparkles, CheckCircle2, ArrowRight, Copy, Lightbulb } from 'lucide-react';
import CodeEditorPanel from '../components/CodeEditorPanel';
import LoadingScanner from '../components/LoadingScanner';
import ScoreGauge from '../components/ScoreGauge';
import DownloadVulnerabilitiesBar from '../components/DownloadVulnerabilitiesBar';
import { scanAPI } from '../services/api';
import { SAMPLE_SNIPPETS } from '../utils/constants';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { id: 'all', label: 'All Findings' },
  { id: 'error', label: 'Errors' },
  { id: 'smell', label: 'Code Smells' },
  { id: 'inefficiency', label: 'Inefficiencies' },
  { id: 'duplication', label: 'Duplication' },
  { id: 'style', label: 'Style' }
];

export default function CodeReviewPage() {
  const [code, setCode] = useState(SAMPLE_SNIPPETS.javascript);
  const [language, setLanguage] = useState('javascript');
  const [projectName, setProjectName] = useState('Code Quality Review');
  const [fileName, setFileName] = useState('review-snippet.js');
  const [selectedFile, setSelectedFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');

  const handleAnalyze = async () => {
    if (!selectedFile && !code.trim()) {
      toast.error('Please paste or upload source code / ZIP first.');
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
        formData.append('scanType', 'review');
        res = await scanAPI.uploadFile(formData);
        setSelectedFile(null);
      } else {
        res = await scanAPI.analyzeCode({
          sourceCode: code,
          language,
          projectName,
          fileName,
          scanType: 'review'
        });
      }
      setResult(res.data.scan);
      setActiveCategory('all');
      toast.success('Code quality review completed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Code review failed.');
    } finally {
      setScanning(false);
    }
  };

  const filteredIssues =
    result?.codeIssues?.filter(
      (issue) => activeCategory === 'all' || issue.category === activeCategory
    ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Code2 className="w-6 h-6 text-cyan-400" />
            AI Code Review & Quality Analysis
          </h1>
          <p className="text-sm text-slate-400">
            Identify programming errors, code smells, inefficiencies, duplication, and clean coding improvements
          </p>
        </div>
        <button type="button" onClick={handleAnalyze} disabled={scanning} className="btn-primary">
          <Play className="w-4 h-4" />
          {scanning ? 'Analyzing...' : selectedFile ? 'Review Uploaded File / ZIP' : 'Run AI Code Review'}
        </button>
      </div>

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

      {scanning && <LoadingScanner label="Inspecting code quality, smells, and complexity..." />}

      {result && !scanning && (
        <div className="space-y-6">
          <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex justify-around">
              <ScoreGauge score={result.codeQualityScore} label="Code Quality" size={110} />
              <ScoreGauge score={result.securityScore} label="Security Score" size={110} />
            </div>
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Review Summary
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {result.lineCount} lines
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    AI Status: {result.aiSummary?.status || 'disabled'}
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {result.aiSummary?.overview || 'Static code review completed.'}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <DownloadVulnerabilitiesBar scan={result} />
                <Link to={`/scans/${result._id}`} className="btn-secondary py-1.5 px-3 text-xs">
                  View Full Scan Report <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link to="/fix-suggestions" state={{ scan: result }} className="btn-primary py-1.5 px-3 text-xs">
                  Open Fix Suggestions
                </Link>
              </div>
            </div>
          </div>

          {/* Clean Coding Practices */}
          {result.aiSummary?.cleanCodingPractices?.length > 0 && (
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                Clean Coding Recommendations
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-300">
                {result.aiSummary.cleanCodingPractices.map((tip, i) => (
                  <li key={i} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Code Quality Issues */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-white">
                Code Quality Findings ({filteredIssues.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const count =
                    cat.id === 'all'
                      ? result.codeIssues?.length || 0
                      : result.codeIssues?.filter((i) => i.category === cat.id).length || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                        activeCategory === cat.id
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredIssues.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                No issues in this category!
              </div>
            ) : (
              <div className="space-y-3">
                {filteredIssues.map((issue, i) => (
                  <div key={issue._id || i} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{issue.title}</span>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 uppercase">
                          {issue.category}
                        </span>
                        <span className="text-slate-400">Line {issue.lineNumber || 1}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">{issue.description}</p>
                    {issue.affectedCode && (
                      <pre className="p-2.5 rounded-lg bg-red-950/25 border border-red-500/20 text-red-200 font-mono text-xs overflow-x-auto">
                        {issue.affectedCode}
                      </pre>
                    )}
                    <p className="text-xs text-cyan-300">Suggestion: {issue.suggestion}</p>
                    {issue.optimizedCode && (
                      <div className="relative">
                        <pre className="p-2.5 pr-20 rounded-lg bg-emerald-950/25 border border-emerald-500/20 text-emerald-300 font-mono text-xs overflow-x-auto">
                          {issue.optimizedCode}
                        </pre>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(issue.optimizedCode);
                            toast.success('Suggested code copied');
                          }}
                          className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-800/90 text-slate-200 hover:text-white text-[11px] flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
