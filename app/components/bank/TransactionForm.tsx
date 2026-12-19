'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankDate, formatBankMoney, getDhakaDate } from '@/lib/bank-utils';

type Props = { transactionType: 'deposit' | 'withdrawal' };

export default function TransactionForm({ transactionType }: Props) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bankId = String(params.id || '');
  const isDeposit = transactionType === 'deposit';
  const [bank, setBank] = useState<any>(null);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [date, setDate] = useState(getDhakaDate());
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState<any>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [bankRes, txRes] = await Promise.all([
        bankSupabase.from('bank_accounts').select('*').eq('id', bankId).maybeSingle(),
        bankSupabase.from('bank_transactions').select('transaction_type, amount').eq('bank_id', bankId),
      ]);
      if (!active) return;
      if (bankRes.error || txRes.error || !bankRes.data) {
        setMessage('Bank-এর তথ্য পাওয়া যায়নি: ' + (bankRes.error?.message || txRes.error?.message || 'Bank not found'));
        return;
      }
      const balance = (txRes.data || []).reduce((sum, t) => sum + (t.transaction_type === 'deposit' ? Number(t.amount) : -Number(t.amount)), Number(bankRes.data.opening_balance || 0));
      setBank(bankRes.data);
      setCurrentBalance(balance);
    }
    load();
    return () => { active = false; };
  }, [bankId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) { setMessage('সঠিক টাকার পরিমাণ লিখুন।'); return; }
    if (!date) { setMessage('তারিখ নির্বাচন করুন।'); return; }
    if (!isDeposit && value > currentBalance) { setMessage('Bank-এ পর্যাপ্ত Balance নেই।'); return; }
    setBusy(true);
    const { data, error } = await bankSupabase.rpc('create_bank_transaction', {
      p_bank_id: bankId,
      p_transaction_type: transactionType,
      p_amount: value,
      p_transaction_date: date,
      p_note: note.trim() || null,
    });
    if (error) {
      setMessage('লেনদেন সংরক্ষণ হয়নি: ' + (error.message.includes('Insufficient bank balance') ? 'Bank-এ পর্যাপ্ত Balance নেই।' : error.message));
      setBusy(false);
      return;
    }
    setReceipt({ id: data, amount: value, date, note, type: transactionType, bankName: bank?.bank_name, balanceAfter: isDeposit ? currentBalance + value : currentBalance - value });
    setCurrentBalance(isDeposit ? currentBalance + value : currentBalance - value);
    setAmount('');
    setNote('');
    setBusy(false);
  }

  return (
    <div>
      <h1 className="bank-page-title">{isDeposit ? 'Bank জমা' : 'Bank উত্তোলন'}</h1>
      <p className="bank-muted">{bank?.bank_name || 'Bank Account'}</p>
      <div className="bank-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
        <div className="bank-card"><div className="bank-stat-label">বর্তমান Balance</div><div className="bank-stat-value bank-balance">৳ {formatBankMoney(currentBalance)}</div></div>
        <div className="bank-card"><div className="bank-stat-label">লেনদেনের ধরন</div><div className="bank-stat-value" style={{ color: isDeposit ? '#15803d' : '#dc2626' }}>{isDeposit ? 'জমা' : 'উত্তোলন'}</div></div>
      </div>
      <div className="bank-panel" style={{ maxWidth: 760 }}>
        <form onSubmit={submit}>
          <div className="bank-form-grid">
            <div className="bank-field"><label htmlFor="transaction-date">তারিখ</label><input id="transaction-date" type="date" value={date} onChange={e => setDate(e.target.value)} required /></div>
            <div className="bank-field"><label htmlFor="transaction-amount">টাকার পরিমাণ (৳)</label><input id="transaction-amount" type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="টাকার পরিমাণ লিখুন" required /></div>
            <div className="bank-field" style={{ gridColumn: '1 / -1' }}><label htmlFor="transaction-note">বিবরণ / নোট</label><textarea id="transaction-note" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="লেনদেনের বিবরণ (ঐচ্ছিক)" /></div>
          </div>
          {message && <div className="bank-alert error">{message}</div>}
          <div className="bank-actions"><button className={`bank-button ${isDeposit ? 'green' : 'red'}`} type="submit" disabled={busy || !bank}>{busy ? 'সংরক্ষণ হচ্ছে...' : isDeposit ? 'জমা সংরক্ষণ করুন' : 'উত্তোলন সংরক্ষণ করুন'}</button><Link className="bank-button secondary" href="/bank/accounts">Bank List</Link></div>
        </form>
      </div>
      {receipt && (
        <div className="bank-receipt-area">
          <div className="bank-receipt bank-print-area">
            <h2>MATHEMATICS COACHING</h2>
            <h3>{receipt.type === 'deposit' ? 'BANK DEPOSIT RECEIPT' : 'BANK WITHDRAWAL RECEIPT'}</h3>
            <hr />
            <p><strong>Bank Name:</strong> {receipt.bankName}</p>
            <p><strong>Receipt ID:</strong> {receipt.id}</p>
            <p><strong>Date:</strong> {formatBankDate(receipt.date)}</p>
            <p><strong>বিবরণ:</strong> {receipt.note || '—'}</p>
            <div className="bank-receipt-total" style={{ color: receipt.type === 'deposit' ? '#15803d' : '#dc2626' }}>{receipt.type === 'deposit' ? 'জমার পরিমাণ' : 'উত্তোলনের পরিমাণ'}: ৳ {formatBankMoney(receipt.amount)}</div>
            <p><strong>লেনদেনের পর Balance:</strong> ৳ {formatBankMoney(receipt.balanceAfter)}</p>
            <div style={{ textAlign: 'right', marginTop: 45 }}>____________________<br />কর্তৃপক্ষের স্বাক্ষর</div>
          </div>
          <div className="bank-actions bank-no-print" style={{ justifyContent: 'center' }}><button className="bank-button" onClick={() => window.print()}>PDF / Print Download</button><button className="bank-button secondary" onClick={() => router.push(`/bank/accounts/${bankId}/statement`)}>Bank Statement</button></div>
        </div>
      )}
    </div>
  );
}
