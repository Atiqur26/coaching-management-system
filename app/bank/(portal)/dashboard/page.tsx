'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankMoney, getBankBalance } from '@/lib/bank-utils';

export default function BankDashboardPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [accountsRes, transactionsRes] = await Promise.all([
        bankSupabase.from('bank_accounts').select('*').order('created_at', { ascending: false }),
        bankSupabase.from('bank_transactions').select('*').order('transaction_date', { ascending: false }).limit(500),
      ]);
      if (!active) return;
      if (accountsRes.error || transactionsRes.error) {
        setMessage('তথ্য লোড হয়নি: ' + (accountsRes.error?.message || transactionsRes.error?.message));
      } else {
        setAccounts(accountsRes.data || []);
        setTransactions(transactionsRes.data || []);
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const totalBalance = accounts.reduce((sum, account) => sum + getBankBalance(account.opening_balance, transactions.filter(t => t.bank_id === account.id)), 0);
  const totalDeposit = transactions.filter(t => t.transaction_type === 'deposit').reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalWithdrawal = transactions.filter(t => t.transaction_type === 'withdrawal').reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return (
    <div>
      <h1 className="bank-page-title">Bank Dashboard</h1>
      <p className="bank-muted">আপনার সকল Bank Account-এর সারসংক্ষেপ</p>
      {message && <div className="bank-alert error">{message}</div>}
      <div className="bank-grid">
        <div className="bank-card"><div className="bank-stat-label">মোট Bank Account</div><div className="bank-stat-value">{loading ? '...' : accounts.length}</div></div>
        <div className="bank-card"><div className="bank-stat-label">সর্বমোট বর্তমান Balance</div><div className="bank-stat-value bank-balance">৳ {formatBankMoney(totalBalance)}</div></div>
        <div className="bank-card"><div className="bank-stat-label">মোট জমা</div><div className="bank-stat-value" style={{ color: '#15803d' }}>৳ {formatBankMoney(totalDeposit)}</div></div>
        <div className="bank-card"><div className="bank-stat-label">মোট উত্তোলন</div><div className="bank-stat-value" style={{ color: '#dc2626' }}>৳ {formatBankMoney(totalWithdrawal)}</div></div>
      </div>
      <div className="bank-panel">
        <h2 style={{ marginTop: 0 }}>Bank Management</h2>
        <p className="bank-muted">নতুন Bank তৈরি করুন অথবা Bank List থেকে জমা, উত্তোলন ও Statement দেখুন।</p>
        <Link className="bank-button" href="/bank/accounts/new">＋ Add Bank</Link>
        <Link className="bank-button secondary" style={{ marginLeft: 8 }} href="/bank/accounts">Bank List</Link>
      </div>
      <div className="bank-panel">
        <h2 style={{ marginTop: 0 }}>Bank Account List</h2>
        {loading ? <p>লোড হচ্ছে...</p> : accounts.length === 0 ? <div className="bank-empty">এখনো কোনো Bank তৈরি করা হয়নি।</div> : (
          <div className="bank-table-wrap"><table className="bank-table"><thead><tr><th>Bank Name</th><th>Starting Amount</th><th>Current Balance</th><th>কাজ</th></tr></thead><tbody>
            {accounts.map(account => {
              const balance = getBankBalance(account.opening_balance, transactions.filter(t => t.bank_id === account.id));
              return <tr key={account.id}><td><strong>{account.bank_name}</strong></td><td>৳ {formatBankMoney(account.opening_balance)}</td><td className="bank-balance">৳ {formatBankMoney(balance)}</td><td><Link className="bank-button secondary" href={`/bank/accounts/${account.id}/statement`}>Statement</Link></td></tr>;
            })}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
