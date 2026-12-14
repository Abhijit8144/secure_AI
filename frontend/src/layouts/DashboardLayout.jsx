import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  ShieldAlert,
  Wrench,
  History,
  FileText,
  User,
  Shield,
  LogOut,
  Menu,
  X,
  Lock,
  Sun,
  Moon,
  GitBranch
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/code-review', label: 'AI Code Review', icon: Code2 },
  { to: '/scanner', label: 'Security Scanner', icon: ShieldAlert },
  { to: '/github-scan', label: 'GitHub Repo', icon: GitBranch },
  { to: '/fix-suggestions', label: 'AI Fix Suggestions', icon: Wrench },
  { to: '/history', label: 'Scan History', icon: History },
  { to: '/reports', label: 'Security Reports', icon: FileText },
  { to: '/profile', label: 'Profile', icon: User }
];

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out securely');
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-gradient-to-r from-[#2a2e36] to-[#1f2228] text-[#f4f5f7] border border-[#4b5160]/70 shadow-glow'
        : 'text-slate-600 dark:text-[#a1a7b3] hover:text-slate-900 dark:hover:text-[#f4f5f7] hover:bg-slate-200/70 dark:hover:bg-[#22252b]'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#111214] text-slate-900 dark:text-[#f4f5f7] transition-colors duration-200">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white/95 dark:bg-[#16181c]/95 backdrop-blur-xl border-r border-slate-200 dark:border-[#2d3038] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#2d3038]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#f4f5f7] via-[#d2d6de] to-[#9ea4b0] flex items-center justify-center shadow-glow">
              <Lock className="w-5 h-5 text-[#111214]" />
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-[#f4f5f7] tracking-tight block leading-none">
                SecureCode AI
              </span>
              <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-[#a1a7b3]">
                Enterprise Auditor
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={navLinkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}

          {isAdmin && (
            <div className="pt-3 mt-3 border-t border-slate-800/80">
              <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-purple-400">
                Administration
              </p>
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Shield className="w-4 h-4" />
                Admin Dashboard
              </NavLink>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-[#2d3038] space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1f2228] border border-slate-200 dark:border-[#2d3038]">
            <p className="text-xs font-semibold text-slate-900 dark:text-[#f4f5f7] truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-[#a1a7b3] truncate">{user?.email}</p>
            <span className="mt-1.5 inline-block text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 dark:bg-[#2a2e36] text-slate-700 dark:text-[#e2e5ea] border border-slate-300 dark:border-[#3d424e]">
              {user?.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content (offset for fixed sidebar on desktop) */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-[#2d3038] bg-white/85 dark:bg-[#16181c]/85 backdrop-blur-md flex items-center justify-between sticky top-0 z-30 transition-colors duration-200">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>SAST + AI Security Pipeline Ready</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </button>
            <NavLink to="/scanner" className="btn-primary py-1.5 px-3.5 text-xs">
              + New Security Scan
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

