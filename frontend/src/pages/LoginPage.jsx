import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  PlayCircle,
  ShieldCheck,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../api/authApi.js';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, enterSampleMode } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Forgot Password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState({ type: '', message: '' });
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, rememberMe });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSamplePreview = () => {
    enterSampleMode();
    navigate('/dashboard', { replace: true });
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotStatus({ type: '', message: '' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setForgotSubmitting(true);
    try {
      const res = await authApi.forgotPassword(forgotEmail.trim());
      setForgotStatus({ type: 'success', message: res.message });
    } catch (err) {
      setForgotStatus({
        type: 'error',
        message: err.message || 'Could not process reset request right now.',
      });
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col lg:flex-row"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      {/* Left Brand Showcase (Desktop) */}
      <div
        className="hidden lg:flex lg:w-1/2 xl:w-[46%] flex-col justify-between p-12 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(155deg, #1E3A5F 0%, #162B47 55%, #0F1F36 100%)',
        }}
      >
        <div
          className="absolute -top-24 -right-24 h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ backgroundColor: '#14B8A6' }}
        />
        <div
          className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ backgroundColor: '#60A5FA' }}
        />

        <div className="relative z-10">
          <Logo size="lg" light />
        </div>

        <div className="relative z-10 space-y-8 my-auto py-8">
          <div className="space-y-3 max-w-md">
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              Clarity over every rupee you earn, spend &amp; save.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Track bank accounts, cash wallets, fixed deposits, credit cards, and debts in one
              secure personal finance dashboard built for Asia/Colombo periods.
            </p>
          </div>

          <div className="space-y-4 max-w-md">
            {[
              {
                icon: TrendingUp,
                title: 'Accurate Spendable Balance',
                desc: 'Separates daily spendable money from locked savings & fixed deposits.',
              },
              {
                icon: ShieldCheck,
                title: 'Private Multi-User Security',
                desc: 'Hashed passwords, HttpOnly sessions, and strict per-user data isolation.',
              },
              {
                icon: WifiOff,
                title: 'Hybrid Cloud + Offline Ready',
                desc: 'UUID duplicate prevention & versioned records ready for offline sync.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/8 border border-white/10 backdrop-blur-sm"
              >
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(20, 184, 166, 0.22)', color: '#2DD4BF' }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Phase 1 · Login &amp; Home Dashboard · DECIMAL(14,2) MySQL Schema
        </p>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex-1 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo size="md" />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="surface-card p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--color-text)' }}>
                Welcome back
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
                Sign in to access your private financial dashboard.
              </p>
            </div>

            {error && (
              <div
                className="mb-4 p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--color-expense-soft)',
                  color: 'var(--color-expense)',
                  borderColor: 'var(--color-expense)',
                }}
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--color-text)' }}
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--color-text-muted)' }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                    }}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:ring-2"
                    style={{
                      backgroundColor: 'var(--color-card-subtle)',
                      borderColor: fieldErrors.email ? 'var(--color-expense)' : 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs mt-1 font-medium" style={{ color: 'var(--color-expense)' }}>
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--color-text)' }}
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--color-text-muted)' }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                    }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:ring-2"
                    style={{
                      backgroundColor: 'var(--color-card-subtle)',
                      borderColor: fieldErrors.password ? 'var(--color-expense)' : 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ color: 'var(--color-text-muted)' }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs mt-1 font-medium" style={{ color: 'var(--color-expense)' }}>
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#14B8A6]"
                  />
                  <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotStatus({ type: '', message: '' });
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--color-accent)' }}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition-all cursor-pointer disabled:opacity-60 shadow-sm hover:opacity-95"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />
              <span className="text-[11px] font-medium uppercase" style={{ color: 'var(--color-text-muted)' }}>
                or preview UI
              </span>
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />
            </div>

            <button
              type="button"
              onClick={handleSamplePreview}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-colors cursor-pointer hover:opacity-90"
              style={{
                borderColor: 'var(--color-accent)',
                color: 'var(--color-accent)',
                backgroundColor: 'var(--color-accent-soft)',
              }}
            >
              <PlayCircle className="h-4 w-4" />
              Explore Dashboard with Sample Data
            </button>

            <p className="text-xs text-center mt-5" style={{ color: 'var(--color-text-muted)' }}>
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold hover:underline"
                style={{ color: 'var(--color-primary)' }}
              >
                Create Account
              </Link>
            </p>
          </div>
        </div>

        <p className="text-xs text-center" style={{ color: 'var(--color-text-muted)' }}>
          Secured with bcrypt password hashing &amp; HttpOnly session cookies.
        </p>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setForgotOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm surface-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
                Reset your password
              </h3>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--color-card-subtle)', color: 'var(--color-text-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              Enter your registered email address and we&apos;ll record a password reset request.
            </p>

            {forgotStatus.message && (
              <div
                className="mb-3 p-3 rounded-xl text-xs flex items-start gap-2 border"
                style={{
                  backgroundColor:
                    forgotStatus.type === 'success'
                      ? 'var(--color-income-soft)'
                      : 'var(--color-expense-soft)',
                  color:
                    forgotStatus.type === 'success'
                      ? 'var(--color-income)'
                      : 'var(--color-expense)',
                  borderColor:
                    forgotStatus.type === 'success'
                      ? 'var(--color-income)'
                      : 'var(--color-expense)',
                }}
              >
                {forgotStatus.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{forgotStatus.message}</span>
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{
                  backgroundColor: 'var(--color-card-subtle)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
                required
              />
              <button
                type="submit"
                disabled={forgotSubmitting}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {forgotSubmitting ? 'Sending...' : 'Request Reset Link'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
