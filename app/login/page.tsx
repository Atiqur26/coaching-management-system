
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkLogin() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setError(error.message);
        setChecking(false);
        return;
      }

      if (data.session) {
        window.location.replace('/dashboard');
      } else {
        setChecking(false);
      }
    }

    checkLogin();

    return () => {
      active = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }

      window.location.replace('/dashboard');

    } catch (err: any) {
      setError(err?.message || 'লগইন করতে সমস্যা হয়েছে।');
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setSuccess('');

    if (!email.trim()) {
      setError('প্রথমে আপনার ইমেইল ঠিকানা লিখুন।');
      return;
    }

    setResetBusy(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo:
            'https://coaching-management-system-hazel.vercel.app/update-password'
        }
      );

      if (error) {
        if (error.message.toLowerCase().includes('rate limit')) {
          setError(
            'অনেকবার Recovery Email পাঠানোর চেষ্টা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।'
          );
        } else {
          setError(error.message);
        }

        setResetBusy(false);
        return;
      }

      setSuccess(
        'Password Reset Link আপনার ইমেইলে পাঠানো হয়েছে। ইমেইলের Inbox ও Spam ফোল্ডার দেখুন।'
      );

    } catch (err: any) {
      setError(err?.message || 'Recovery Email পাঠানো যায়নি।');
    }

    setResetBusy(false);
  }

  if (checking) {
    return (
      <main className="loginbg">
        <div className="loginbox">
          <p>অপেক্ষা করুন...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="loginbg">
      <form className="loginbox" onSubmit={submit}>
        <div style={{ fontSize: 34 }}>🎓</div>

        <h1>কোচিং ম্যানেজমেন্ট</h1>

        <p className="muted">অ্যাডমিন লগইন</p>

        {error && (
          <div className="notice">{error}</div>
        )}

        {success && (
          <div
            style={{
              background: '#f0fdf4',
              color: '#15803d',
              border: '1px solid #bbf7d0',
              padding: 12,
              borderRadius: 8,
              fontSize: 14,
              marginTop: 12
            }}
          >
            {success}
          </div>
        )}

        <div className="field" style={{ marginTop: 20 }}>
          <label>ইমেইল</label>

          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="admin@example.com"
          />
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          <label>পাসওয়ার্ড</label>

          <input
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="পাসওয়ার্ড"
          />
        </div>

        <div style={{ textAlign: 'right', marginTop: 10 }}>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={resetBusy}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#2563eb',
              cursor: resetBusy ? 'not-allowed' : 'pointer',
              fontSize: 13,
              fontWeight: 600,
              padding: 0
            }}
          >
            {resetBusy
              ? 'Recovery Email পাঠানো হচ্ছে...'
              : 'পাসওয়ার্ড ভুলে গেছেন?'}
          </button>
        </div>

        <button
          className="btn"
          type="submit"
          disabled={busy}
          style={{
            width: '100%',
            justifyContent: 'center',
            marginTop: 22
          }}
        >
          {busy ? 'অপেক্ষা করুন...' : 'লগইন করুন'}
        </button>

        <p className="muted" style={{ fontSize: 12, marginTop: 18 }}>
          Made By Atiqur Rahman
        </p>
      </form>
    </main>
  );
}
