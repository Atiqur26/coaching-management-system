'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankMoney, getBankBalance } from '@/lib/bank-utils';

export default function BankAccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [a, t] = await Promise.all([
        bankSupabase.from('bank_accounts').select('*').order('created_at', { ascending: false }),
        bankSupabase.from('bank_transactions').select('*').order('transaction_date', { ascending: false }).limit(2000),
      ]);
      if (!active) return;
      if (a.error || t.error) setMessage('তথ্য লোড হয়নি: ' + (a.error?.message || t.error?.message));
      else { setAccounts(a.data || []); setTransactions(t.data || []); }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><h1 className="bank-page-title">Bank List</h1><p className="bank-muted">আপনার তৈরি করা সকল Bank Account</p></div>
        <Link className="bank-button" href="/bank/accounts/new">＋ Add Bank</Link>
      </div>
      {message && <div className="bank-alert error">{message}</div>}
      <div className="bank-panel">
        {loading ? <p>লোড হচ্ছে...</p> : accounts.length === 0 ? <div className="bank-empty">কোনো Bank পাওয়া যায়নি। Add Bank দিয়ে নতুন Bank তৈরি করুন।</div> : (
          <div className="bank-table-wrap"><table className="bank-table"><thead><tr><th>ক্রমিক</th><th>Bank Name</th><th>Starting Amount</th><th>Current Balance</th><th>জমা / উত্তোলন / Statement</th></tr></thead><tbody>
            {accounts.map((account, index) => {
              const bankTransactions = transactions.filter(t => t.bank_id === account.id);
              const balance = getBankBalance(account.opening_balance, bankTransactions);
              return <tr key={account.id}><td>{index + 1}</td><td><strong>{account.bank_name}</strong></td><td>৳ {formatBankMoney(account.opening_balance)}</td><td className="bank-balance">৳ {formatBankMoney(balance)}</td><td><div className="bank-actions"><Link className="bank-button green" href={`/bank/accounts/${account.id}/deposit`}>জমা</Link><Link className="bank-button red" href={`/bank/accounts/${account.id}/withdraw`}>উত্তোলন</Link><Link className="bank-button secondary" href={`/bank/accounts/${account.id}/statement`}>Statement</Link></div></td></tr>;
            })}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
