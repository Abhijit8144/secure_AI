import { useEffect, useState } from 'react';
import { Shield, Users, Activity, Server, AlertTriangle } from 'lucide-react';
import { adminAPI } from '../services/api';
import StatCard from '../components/StatCard';
import LoadingScanner from '../components/LoadingScanner';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    try {
      const [ovRes, usersRes] = await Promise.all([adminAPI.getOverview(), adminAPI.listUsers()]);
      setOverview(ovRes.data.overview);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleToggleStatus = async (u) => {
    try {
      const res = await adminAPI.updateUser(u.id, { isActive: !u.isActive });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...res.data.user } : item)));
      toast.success(`Updated ${u.email} status`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleRoleChange = async (u, role) => {
    try {
      const res = await adminAPI.updateUser(u.id, { role });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...res.data.user } : item)));
      toast.success(`Updated ${u.email} role to ${role}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  if (loading) return <LoadingScanner label="Loading system administration telemetry..." />;
  if (!overview) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-purple-400" />
          Admin Dashboard
        </h1>
        <p className="text-sm text-slate-400">Platform-wide user management, vulnerability telemetry, and system health</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Users"
          value={overview.users.total}
          subtitle={`${overview.users.active} active accounts`}
          icon={Users}
          accent="cyan"
        />
        <StatCard
          title="Total Scans"
          value={overview.scans.total}
          subtitle={`Avg Security: ${overview.averages.securityScore}/100`}
          icon={Activity}
          accent="purple"
        />
        <StatCard
          title="Global Vulnerabilities"
          value={overview.vulnerabilities.total}
          subtitle={`${overview.vulnerabilities.Critical} Critical • ${overview.vulnerabilities.High} High`}
          icon={AlertTriangle}
          accent="red"
        />
        <StatCard
          title="System Health"
          value={overview.systemHealth.status.toUpperCase()}
          subtitle={`DB: ${overview.systemHealth.databaseState} • ${overview.systemHealth.memoryMb} MB RSS`}
          icon={Server}
          accent="emerald"
        />
      </div>

      {/* System Health Details */}
      <div className="glass-card p-5 flex flex-wrap gap-6 text-xs text-slate-300">
        <span>Node.js: <strong className="text-white">{overview.systemHealth.nodeVersion}</strong></span>
        <span>Uptime: <strong className="text-white">{overview.systemHealth.uptimeSeconds}s</strong></span>
        <span>AI Integration: <strong className={overview.systemHealth.aiConfigured ? 'text-emerald-400' : 'text-amber-400'}>
          {overview.systemHealth.aiConfigured ? `Enabled (${overview.systemHealth.aiProvider})` : 'SAST-Only (No AI_API_KEY)'}
        </strong></span>
      </div>

      {/* User Management */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/70">
          <h2 className="text-sm font-semibold text-white">User Management</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="p-3.5">User</th>
                <th className="p-3.5">Organization</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Scans</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30">
                  <td className="p-3.5">
                    <p className="font-semibold text-white">{u.name}</p>
                    <p className="text-[11px] text-slate-400">{u.email}</p>
                  </td>
                  <td className="p-3.5 text-slate-300">{u.organization || '—'}</td>
                  <td className="p-3.5">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="input-cyber py-1 px-2 text-xs max-w-[120px]"
                    >
                      <option value="developer">developer</option>
                      <option value="reviewer">reviewer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-3.5 text-slate-300">{u.scanCount}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        u.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(u)}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Activity */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Recent Platform Activity</h2>
        <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
          {overview.recentActivity.map((log) => (
            <div key={log._id} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-cyan-400">{log.action}</span>
                <span className="text-slate-400 ml-2">{log.details}</span>
              </div>
              <span className="text-slate-500 shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

