import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { HomeDashboard } from './pages/HomeDashboard.jsx';
import { ComingSoonPage } from './pages/ComingSoonPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

function PublicOnly({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <LoginPage />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <RegisterPage />
          </PublicOnly>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <HomeDashboard />
          </ProtectedRoute>
        }
      />

      {/* Lightweight Phase 2 placeholder routes (matching PDF navigation structure) */}
      <Route
        path="/income"
        element={
          <ProtectedRoute>
            <ComingSoonPage
              title="Income Management"
              description="Phase 1 focuses on Login & Home Dashboard. Dedicated income tracking will be added next."
              highlights={[
                'Manual & freelance income',
                'Automatic monthly salary rules',
                'FD interest auto-payouts',
                'Auto-added & Pending badges',
              ]}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/expense"
        element={
          <ProtectedRoute>
            <ComingSoonPage
              title="Expense & Budget Tracking"
              description="Full expense categorization, shared bills, monthly budgets, and 80%/100% alerts are queued for the next phase."
              highlights={[
                'Default & custom categories',
                'Monthly budget progress bars',
                'Shared expense splits',
                'Internal transfer manager',
              ]}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <ComingSoonPage
              title="Financial Reports"
              description="Historical summaries, comparisons, and CSV/PDF exports will be built on top of the Phase 1 database schema."
              highlights={[
                'Daily / Monthly / Yearly summaries',
                'Savings trend graphs',
                'Month vs previous month',
                'CSV & PDF export',
              ]}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/other"
        element={
          <ProtectedRoute>
            <ComingSoonPage
              title="Accounts, FD Vault & Debts"
              description="Bank accounts, Fixed Deposit Vault, recurring rules, loans, and offline sync settings will live here."
              highlights={[
                'Multiple bank & cash wallets',
                'Fixed Deposit Vault',
                'Credit cards & loan repayments',
                'Savings goals & offline sync',
              ]}
            />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
