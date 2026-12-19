'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankDate, formatBankMoney, getDhakaDate } from '@/lib/bank-utils';

function firstDayOfMonth(date: string) { return date ? `${date.slice(0, 7)}-01` : ''; }

export default function BankStatementPage() {
  const params = useParams<{ id: string }>();
  const bankId = String(params.id || '');
  const today = getDhakaDate();
  const [bank, setBank] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [fromDate, setFromDate] = useState(firstDayOfMonth(today));
  const [toDate, setToDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [bankRes, txRes] = await Promise.all([
        bankSupabase.from('bank_accounts').select('*').eq('id', bankId).maybeSingle(),
        bankSupabase.from('bank_transactions').select('*').eq('bank_id', bankId).order('transaction_date', { ascending: true }).order('created_at', { ascending: true }),
      ]);
      if (!active) return;
      if (bankRes.error || txRes.error || !bankRes.data) setMessage('Statement লোড হয়নি: ' + (bankRes.error?.message || txRes.error?.message || 'Bank পাওয়া যায়নি।'));
      else { setBank(bankRes.data); setTransactions(txRes.data || []); }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [bankId]);

  const statement = useMemo(() => {
    if (!bank) return { opening: 0, closing: 0, rows: [], deposits: 0, withdrawals: 0 };
    let balance = Number(bank.opening_balance || 0);
    let opening = balance;
    let deposits = 0;
    let withdrawals = 0;
    const rows: any[] = [];
    for (const tx of transactions) {
      const amount = Number(tx.amount || 0);
      const isDeposit = tx.transaction_type === 'deposit';
      if (tx.transaction_date < fromDate) {
        balance += isDeposit ? amount : -amount;
        opening = balance;
        continue;
      }
      if (tx.transaction_date > toDate) continue;
      balance += isDeposit ? amount : -amount;
      if (isDeposit) deposits += amount; else withdrawals += amount;
      rows.push({ ...tx, balanceAfter: balance });
    }
    return { opening, closing: balance, rows, deposits, withdrawals };
  }, [bank, transactions, fromDate, toDate]);

  return (
    <div>
      <div className="bank-no-print"><h1 className="bank-page-title">Bank Statement</h1><p className="bank-muted">{bank?.bank_name || 'Bank Account'}-এর লেনদেন বিবরণী</p>
        <div className="bank-panel"><div className="bank-form-grid"><div className="bank-field"><label>শুরুর তারিখ</label><input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} /></div><div className="bank-field"><label>শেষ তারিখ</label><input type="date" value={toDate} onChange={e => setToDate(e.target.value)} /></div></div><div className="bank-actions"><button className="bank-button" onClick={() => window.print()}>Statement PDF / Print</button></div></div>
      </div>
      {message && <div className="bank-alert error">{message}</div>}
      {loading ? <p>লোড হচ্ছে...</p> : bank && (
        <div className="bank-panel bank-print-area">
          <div style={{ textAlign: 'center', marginBottom: 18 }}><h2 style={{ margin: 0 }}>MATHEMATICS COACHING</h2><h3 style={{ margin: '5px 0' }}>BANK STATEMENT</h3><strong>{bank.bank_name}</strong><p style={{ margin: 4 }}>{formatBankDate(fromDate)} — {formatBankDate(toDate)}</p></div>
          <div className="bank-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
            <div className="bank-card"><div className="bank-stat-label">Opening Balance</div><div className="bank-stat-value">৳ {formatBankMoney(statement.opening)}</div></div>
            <div className="bank-card"><div className="bank-stat-label">Closing Balance</div><div className="bank-stat-value bank-balance">৳ {formatBankMoney(statement.closing)}</div></div>
            <div className="bank-card"><div className="bank-stat-label">মোট জমা</div><div className="bank-stat-value" style={{ color: '#15803d' }}>৳ {formatBankMoney(statement.deposits)}</div></div>
            <div className="bank-card"><div className="bank-stat-label">মোট উত্তোলন</div><div className="bank-stat-value" style={{ color: '#dc2626' }}>৳ {formatBankMoney(statement.withdrawals)}</div></div>
          </div>
          <div className="bank-table-wrap" style={{ marginTop: 20 }}><table className="bank-table"><thead><tr><th>তারিখ</th><th>বিবরণ</th><th>জমা</th><th>উত্তোলন</th><th>Balance</th></tr></thead><tbody>
            {statement.rows.map((tx: any) => <tr key={tx.id}><td>{formatBankDate(tx.transaction_date)}</td><td>{tx.note || (tx.transaction_type === 'deposit' ? 'জমা' : 'উত্তোলন')}</td><td style={{ color: '#15803d' }}>{tx.transaction_type === 'deposit' ? `৳ ${formatBankMoney(tx.amount)}` : '—'}</td><td style={{ color: '#dc2626' }}>{tx.transaction_type === 'withdrawal' ? `৳ ${formatBankMoney(tx.amount)}` : '—'}</td><td><strong>৳ {formatBankMoney(tx.balanceAfter)}</strong></td></tr>)}
            {statement.rows.length === 0 && <tr><td colSpan={5} className="bank-empty">এই সময়ের মধ্যে কোনো লেনদেন নেই।</td></tr>}
          </tbody></table></div>
          <p style={{ textAlign: 'right', marginTop: 18 }}><strong>Closing Balance: ৳ {formatBankMoney(statement.closing)}</strong></p>
        </div>
      )}
    </div>
  );
}
