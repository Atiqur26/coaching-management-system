
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function UpdatePasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [validSession, setValidSession] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setError('Password Reset Link মেয়াদোত্তীর্ণ অথবা Invalid। নতুন Recovery Link নিন।');
        setChecking(false);
        return;
      }

      setValidSession(true);
      setChecking(false);
    }

    verifySession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === 'PASSWORD_RECOVERY' && session) {
          setValidSession(true);
          setError('');
          setChecking(false);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const strength = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const strengthText =
    password.length < 8 ? 'LOW' :
    strength <= 2 ? 'LOW' :
    strength <= 4 ? 'MEDIUM' : 'STRONG';

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password.length < 8) {
      setError('Password কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }

    if (password !== confirmPassword) {
      setError('দুটি Password মিলছে না।');
      return;
    }

    setLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setMessage('Password সফলভাবে পরিবর্তন হয়েছে। এখন Login করুন।');
    setPassword('');
    setConfirmPassword('');
    setLoading(false);

    await supabase.auth.signOut();

    setTimeout(() => {
      router.replace('/login');
    }, 1800);
  }

  if (checking) {
    return (
      <div style={styles.center}>
        Password Reset যাচাই হচ্ছে...
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.icon}>🔐</div>

        <h1 style={styles.title}>Reset Password</h1>
        <p style={styles.subtitle}>
          আপনার নতুন Password সেট করুন
        </p>

        {!validSession ? (
          <>
            <div style={styles.error}>{error}</div>
            <a href="/login" style={styles.link}>
              Login Page-এ ফিরে যান
            </a>
          </>
        ) : (
          <form onSubmit={handleUpdate}>
            <label style={styles.label}>নতুন Password</label>

            <div style={styles.passwordBox}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৮ অক্ষর"
                required
                minLength={8}
                style={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={styles.eye}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>

            {password && (
              <div style={{ marginBottom: 18 }}>
                <div style={styles.strengthBar}>
                  <div
                    style={{
                      ...styles.strengthFill,
                      width: `${(strength / 5) * 100}%`,
                      background:
                        strength <= 2 ? '#dc2626' :
                        strength <= 4 ? '#eab308' : '#16a34a',
                    }}
                  />
                </div>
                <small style={{ color: '#64748b' }}>
                  Password Strength: {strengthText}
                </small>
              </div>
            )}

            <label style={styles.label}>নতুন Password নিশ্চিত করুন</label>

            <div style={styles.passwordBox}>
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="আবার Password লিখুন"
                required
                style={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                style={styles.eye}
              >
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>

            {error && <div style={styles.error}>{error}</div>}
            {message && <div style={styles.success}>{message}</div>}

            <button
              type="submit"
              disabled={loading || strength < 5}
              style={{
                ...styles.submit,
                opacity: loading || strength < 5 ? 0.6 : 1,
              }}
            >
              {loading ? 'আপডেট হচ্ছে...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    padding: 20,
    background: '#f1f5f9',
    fontFamily: 'Arial, sans-serif',
  },
  center: {
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    fontFamily: 'Arial, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: 430,
    background: '#fff',
    padding: 30,
    borderRadius: 16,
    boxShadow: '0 10px 35px #00000012',
  },
  icon: { textAlign: 'center', fontSize: 42 },
  title: {
    textAlign: 'center',
    color: '#172554',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    color: '#64748b',
    marginBottom: 28,
  },
  label: {
    display: 'block',
    fontWeight: 600,
    marginBottom: 8,
    color: '#334155',
  },
  passwordBox: {
    display: 'flex',
    border: '1px solid #cbd5e1',
    borderRadius: 9,
    marginBottom: 18,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: 13,
    border: 0,
    outline: 'none',
    fontSize: 15,
  },
  eye: {
    border: 0,
    background: '#fff',
    padding: '0 12px',
    cursor: 'pointer',
    fontSize: 18,
  },
  strengthBar: {
    height: 6,
    background: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 6,
  },
  strengthFill: {
    height: '100%',
    transition: 'width .2s',
  },
  submit: {
    width: '100%',
    padding: 14,
    border: 0,
    borderRadius: 9,
    background: '#2563eb',
    color: '#fff',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 10,
  },
  error: {
    background: '#fef2f2',
    color: '#b91c1c',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 14,
  },
  success: {
    background: '#f0fdf4',
    color: '#15803d',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  link: {
    display: 'block',
    textAlign: 'center',
    color: '#2563eb',
    marginTop: 18,
  },
};
