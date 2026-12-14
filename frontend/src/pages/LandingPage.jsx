import { Link } from 'react-router-dom';
import { ShieldCheck, Code2, FileText, Lock, ArrowRight, Cpu, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'OWASP Top 10 Scanner',
    desc: 'Detects SQLi, XSS, CSRF, Command Injection, SSRF, Path Traversal, Hardcoded Secrets, and Insecure Deserialization.'
  },
  {
    icon: Cpu,
    title: 'AI + Static Analysis Hybrid',
    desc: 'Combines deterministic SAST rules with AI-assisted code review while clearly distinguishing verified vs advisory findings.'
  },
  {
    icon: Code2,
    title: '7+ Languages Supported',
    desc: 'Analyze JavaScript, TypeScript, Python, Java, C, C++, and PHP directly in a Monaco-powered dark editor or via file upload.'
  },
  {
    icon: FileText,
    title: 'Executive PDF Reports',
    desc: 'Export audit-ready PDF security reports with transparent scoring methodology, CWE references, and secure code fixes.'
  }
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#111214] text-[#f4f5f7]">
      <header className="border-b border-[#2d3038] bg-[#16181c]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#f4f5f7] via-[#d2d6de] to-[#9ea4b0] flex items-center justify-center shadow-glow">
              <Lock className="w-5 h-5 text-[#111214]" />
            </div>
            <span className="font-bold text-lg text-[#f4f5f7] tracking-tight">SecureCode AI</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2 px-4 text-xs">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2 px-4 text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary py-2 px-4 text-xs">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-6 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1f2228] border border-[#323640] text-[#c7ccd4] text-xs font-medium mb-6">
            <ShieldCheck className="w-4 h-4 text-[#e2e5ea]" />
            Enterprise DevSecOps & AI Code Auditing Platform
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#f4f5f7] max-w-4xl mx-auto leading-tight">
            Ship Secure Code with{' '}
            <span className="bg-gradient-to-r from-[#ffffff] via-[#d2d6de] to-[#8e95a3] bg-clip-text text-transparent">
              AI-Powered Security Auditing
            </span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Automatically detect OWASP Top 10 vulnerabilities, uncover code smells, review side-by-side
            remediations, and generate downloadable PDF security reports before deploying to production.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to={isAuthenticated ? '/scanner' : '/register'} className="btn-primary px-6 py-3 text-sm">
              Start Security Audit
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-sm">
              Sign In to Workspace
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero Untrusted Code Execution
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Transparent 0–100 Scoring
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> User-Approved Fix Workflow
            </span>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-6 pb-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass-card-hover p-6">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        SecureCode AI — Automated Code Review & Security Auditor
      </footer>
    </div>
  );
}

