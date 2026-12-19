'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { bankSupabase } from '@/lib/bank-supabase';

export default function AddBankPage() {
  const router = useRouter();
  const [bankName, setBankName] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function saveBank(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    const amount = Number(openingBalance);
    if (!bankName.trim()) { setMessage('Bank Name লিখুন।'); return; }
    if (!Number.isFinite(amount) || amount < 0) { setMessage('সঠিক Starting Amount লিখুন।'); return; }
    setBusy(true);
    const { data: sessionData } = await bankSupabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) { setMessage('Session পাওয়া যায়নি। আবার লগইন করুন।'); setBusy(false); return; }
    const { error } = await bankSupabase.from('bank_accounts').insert({
      bank_name: bankName.trim(),
      opening_balance: amount,
      created_by: user.id,
    });
    if (error) { setMessage('Bank তৈরি হয়নি: ' + error.message); setBusy(false); return; }
    router.push('/bank/accounts');
    router.refresh();
  }

  return (
    <div>
      <h1 className="bank-page-title">Add Bank</h1>
      <p className="bank-muted">নতুন Bank Account তৈরি করুন</p>
      <div className="bank-panel" style={{ maxWidth: 680 }}>
        <form onSubmit={saveBank}>
          <div className="bank-form-grid">
            <div className="bank-field"><label htmlFor="bank-name">Bank Name</label><input id="bank-name" value={bankName} onChange={e => setBankName(e.target.value)} placeholder="যেমন: Sonali Bank" required /></div>
            <div className="bank-field"><label htmlFor="opening-balance">Starting Amount (৳)</label><input id="opening-balance" type="number" min="0" step="0.01" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} required /></div>
          </div>
          {message && <div className="bank-alert error">{message}</div>}
          <div className="bank-actions"><button className="bank-button" type="submit" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে...' : 'Bank Create করুন'}</button><Link className="bank-button secondary" href="/bank/accounts">ফিরে যান</Link></div>
        </form>
      </div>
    </div>
  );
}
