import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CodeReviewPage from './pages/CodeReviewPage';
import SecurityScannerPage from './pages/SecurityScannerPage';
import GitHubRepoPage from './pages/GitHubRepoPage';
import VulnerabilityDetailsPage from './pages/VulnerabilityDetailsPage';
import AiFixSuggestionsPage from './pages/AiFixSuggestionsPage';
import ScanHistoryPage from './pages/ScanHistoryPage';
import SecurityReportsPage from './pages/SecurityReportsPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#f1f5f9',
              border: '1px solid #1e293b'
            }
          }}
        />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/code-review" element={<CodeReviewPage />} />
              <Route path="/scanner" element={<SecurityScannerPage />} />
              <Route path="/github-scan" element={<GitHubRepoPage />} />
              <Route path="/scans/:id" element={<VulnerabilityDetailsPage />} />
              <Route path="/fix-suggestions" element={<AiFixSuggestionsPage />} />
              <Route path="/history" element={<ScanHistoryPage />} />
              <Route path="/reports" element={<SecurityReportsPage />} />
              <Route path="/profile" element={<ProfilePage />} />

              <Route element={<ProtectedRoute requireAdmin />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

