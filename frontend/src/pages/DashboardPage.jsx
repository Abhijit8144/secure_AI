import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertOctagon,
  Activity,
  CheckCircle2,
  ArrowUpRight,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
  Cell
} from 'recharts';
import { scanAPI } from '../services/api';
import StatCard from '../components/StatCard';
import ScoreGauge from '../components/ScoreGauge';
import LoadingScanner from '../components/LoadingScanner';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await scanAPI.getDashboardStats();
        setStats(res.data.stats);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return <LoadingScanner label="Loading security telemetry..." />;
  }

  if (!stats || stats.totalScans === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
          <p className="text-sm text-slate-400">Real-time overview of your code security and quality posture</p>
        </div>
        <EmptyState
          title="No security scans yet"
          description="Run your first AI Code Review or OWASP Security Scan to see security scores, vulnerability distributions, and trends."
          action={
            <Link to="/scanner" className="btn-primary">
              Launch Security Scanner
            </Link>
          }
        />
      </div>
    );
  }

  const severityChartData = [
    { name: 'Critical', count: stats.Critical, color: '#ef4444' },
    { name: 'High', count: stats.High, color: '#f97316' },
    { name: 'Medium', count: stats.Medium, color: '#f59e0b' },
    { name: 'Low', count: stats.Low, color: '#38bdf8' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Security Score Dashboard</h1>
          <p className="text-sm text-slate-400">Aggregated metrics across {stats.totalScans} completed scans</p>
        </div>
        <Link to="/code-review" className="btn-secondary text-xs">
          Run AI Code Review
        </Link>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Overall Security Score"
          value={`${stats.avgSecurityScore}/100`}
          delta={stats.securityImprovement}
          subtitle="Weighted OWASP deduction model"
          icon={ShieldCheck}
          accent="cyan"
        />
        <StatCard
          title="Code Quality Score"
          value={`${stats.avgQualityScore}/100`}
          subtitle="Maintainability & clean code"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Vulnerabilities"
          value={stats.totalVulnerabilities}
          subtitle={`${stats.Critical} Critical • ${stats.High} High`}
          icon={AlertOctagon}
          accent="red"
        />
        <StatCard
          title="Successful Scans"
          value={stats.totalScans}
          subtitle={`${stats.Medium} Medium • ${stats.Low} Low`}
          icon={Activity}
          accent="purple"
        />
      </div>

      {/* Gauges + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 flex flex-col justify-between">
          <h2 className="text-sm font-semibold text-white mb-4">Average Posture</h2>
          <div className="flex items-center justify-around py-2">
            <ScoreGauge score={stats.avgSecurityScore} label="Security Score" />
            <ScoreGauge score={stats.avgQualityScore} label="Code Quality" />
          </div>
          <div className="mt-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 flex gap-2">
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>
              Transparent Scoring: Starts at 100. Deducts 25 per Critical (cap 75), 15 per High (cap 45),
              8 per Medium (cap 32), 3 per Low (cap 15).
            </span>
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-white mb-4">Security & Quality Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.trend}>
                <defs>
                  <linearGradient id="secGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="qualGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="securityScore"
                  name="Security Score"
                  stroke="#22d3ee"
                  fill="url(#secGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="codeQualityScore"
                  name="Quality Score"
                  stroke="#a855f7"
                  fill="url(#qualGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Severity Bar Chart + Recent Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold text-white mb-4">Vulnerability Severity Breakdown</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {severityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Recent Audits</h2>
            <Link to="/history" className="text-xs text-cyan-400 hover:underline">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Project</th>
                  <th className="pb-2.5 font-medium">Language</th>
                  <th className="pb-2.5 font-medium">Security</th>
                  <th className="pb-2.5 font-medium">Findings</th>
                  <th className="pb-2.5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats.recentScans.map((scan) => (
                  <tr key={scan._id} className="hover:bg-slate-800/30">
                    <td className="py-3 font-medium text-white">{scan.projectName}</td>
                    <td className="py-3 uppercase text-slate-400">{scan.language}</td>
                    <td className="py-3">
                      <span
                        className={`font-semibold ${
                          scan.securityScore >= 80
                            ? 'text-emerald-400'
                            : scan.securityScore >= 55
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}
                      >
                        {scan.securityScore}/100
                      </span>
                    </td>
                    <td className="py-3 text-slate-300">{scan.totalVulnerabilities} vulns</td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/scans/${scan._id}`}
                        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                      >
                        Inspect <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

