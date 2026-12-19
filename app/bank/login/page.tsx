'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { bankSupabase } from '@/lib/bank-supabase';

export default function BankLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function checkSession() {
      const { data } = await bankSupabase.auth.getSession();
      if (!active || !data.session) return;
      const { data: admin } = await bankSupabase
        .from('admin_profiles')
        .select('id')
        .eq('id', data.session.user.id)
        .maybeSingle();
      if (active && admin) router.replace('/bank/dashboard');
    }
    checkSession();
    return () => { active = false; };
  }, [router]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    if (!email.trim() || !password) {
      setMessage('ইমেইল ও পাসওয়ার্ড লিখুন।');
      return;
    }
    setBusy(true);
    const { data, error } = await bankSupabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      setMessage('লগইন হয়নি: ' + (error?.message || 'ব্যবহারকারী যাচাই করা যায়নি।'));
      setBusy(false);
      return;
    }
    const { data: admin, error: adminError } = await bankSupabase
      .from('admin_profiles')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();
    if (adminError || !admin) {
      await bankSupabase.auth.signOut();
      setMessage('এই অ্যাকাউন্টের Bank Management ব্যবহারের অনুমতি নেই।');
      setBusy(false);
      return;
    }
    router.replace('/bank/dashboard');
    router.refresh();
  }

  return (
    <main className="bank-login-page">
      <form className="bank-login-card" onSubmit={handleLogin}>
        <div className="bank-login-icon">🏦</div>
        <h1>Bank Management</h1>
        <p>আপনার Admin Account দিয়ে প্রবেশ করুন</p>
        <label htmlFor="bank-email">ইমেইল</label>
        <input id="bank-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="Admin Email" required />
        <label htmlFor="bank-password">পাসওয়ার্ড</label>
        <input id="bank-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
        {message && <div className="bank-alert">{message}</div>}
        <button className="bank-primary-button" disabled={busy} type="submit">{busy ? 'লগইন হচ্ছে...' : 'Login'}</button>
        <a className="bank-back-link" href="/login">মূল Coaching System-এ ফিরে যান</a>
      </form>
      <style jsx>{`
        .bank-login-page{min-height:100vh;display:grid;place-items:center;padding:20px;background:linear-gradient(135deg,#14213d,#2455a5);font-family:'Hind Siliguri',sans-serif}
        .bank-login-card{width:min(430px,100%);background:#fff;border-radius:18px;padding:32px;box-shadow:0 20px 60px #0003;display:flex;flex-direction:column;gap:12px}
        .bank-login-icon{text-align:center;font-size:42px}.bank-login-card h1{text-align:center;margin:0;color:#14213d}.bank-login-card p{text-align:center;color:#718096;margin:0 0 12px}
        .bank-login-card label{font-weight:600;color:#172033}.bank-login-card input{width:100%;padding:12px;border:1px solid #d9e1ec;border-radius:9px;outline:none}.bank-login-card input:focus{border-color:#2563eb}
        .bank-primary-button{border:0;border-radius:9px;background:#2563eb;color:#fff;padding:12px;font-weight:700;cursor:pointer}.bank-primary-button:disabled{opacity:.6;cursor:wait}
        .bank-alert{background:#fff1f2;color:#be123c;padding:10px;border-radius:8px;font-size:14px}.bank-back-link{text-align:center;color:#2563eb;font-size:14px;margin-top:8px}
      `}</style>
    </main>
  );
}
