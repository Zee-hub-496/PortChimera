import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../auth/AuthContext.jsx';
import PasswordField, { INPUT_CLASS } from '../components/PasswordField.jsx';
import { Button } from '../components/ui.jsx';
import AuthSplit from '../layouts/AuthSplit.jsx';

// Shared public account for judges and the demo video. It holds only synthetic data. Anyone can
// use it, so never put real data in it. See docs/DEMO.md.
const JUDGE_ACCOUNT = { email: 'user@example.com', password: 'user1234' };
import { supabase } from '../lib/supabase.js';

export default function Login() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const target = location.state?.from ?? '/dashboard';

  if (session) return <Navigate to={target} replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
    } else {
      toast.success('Signed in');
      navigate(target, { replace: true });
    }
  }

  return (
    <AuthSplit
      title="Log in"
      subtitle="Welcome back. Sign in to see your shipments."
      footer={
        <p>
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent underline">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor="login-email" className="font-semibold text-fg">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Log in'}
        </Button>
      </form>
      <section
        aria-labelledby="judge-account"
        className="mt-6 rounded-xl border border-line bg-surface-2 p-4 text-sm"
      >
        <h2 id="judge-account" className="font-semibold text-fg">
          For judges: test account
        </h2>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted">Email</dt>
          <dd className="font-mono text-fg">{JUDGE_ACCOUNT.email}</dd>
          <dt className="text-muted">Password</dt>
          <dd className="font-mono text-fg">{JUDGE_ACCOUNT.password}</dd>
        </dl>
        <Button
          variant="secondary"
          className="mt-3"
          onClick={() => {
            setEmail(JUDGE_ACCOUNT.email);
            setPassword(JUDGE_ACCOUNT.password);
          }}
        >
          Fill in the test account
        </Button>
        <p className="mt-2 text-xs text-muted">
          Shared account with synthetic data only. Please do not upload real documents. The first
          sign-in can take up to a minute while the server wakes up.
        </p>
      </section>
    </AuthSplit>
  );
}
