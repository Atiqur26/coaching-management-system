
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { bankSupabase } from '@/lib/bank-supabase';
import {
  formatBankDate,
  formatBankMoney,
  getDhakaDate,
} from '@/lib/bank-utils';

type Props = {
  transactionType: 'deposit' | 'withdrawal';
};

export default function TransactionList({ transactionType }: Props) {
  const params = useParams<{ id: string }>();
  const bankId = String(params.id || '');
  const isDeposit = transactionType === 'deposit';

  const [bank, setBank] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [fromDate, setFromDate] = useState(
    `${getDhakaDate().slice(0, 7)}-01`
  );
  const [toDate, setToDate] = useState(getDhakaDate());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadTransactions() {
    const [bankRes, txRes] = await Promise.all([
      bankSupabase
        .from('bank_accounts')
        .select('*')
        .eq('id', bankId)
        .maybeSingle(),

      bankSupabase
        .from('bank_transactions')
        .select('*')
        .eq('bank_id', bankId)
        .eq('transaction_type', transactionType)
        .order('transaction_date', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    if (bankRes.error || txRes.error || !bankRes.data) {
      setMessage(
        'তথ্য পাওয়া যায়নি: ' +
          (bankRes.error?.message ||
            txRes.error?.message ||
            'Bank পাওয়া যায়নি')
      );
      return false;
    }

    setBank(bankRes.data);
    setRows(txRes.data || []);
    setSelected([]);

    return true;
  }

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);

      const [bankRes, txRes] = await Promise.all([
        bankSupabase
          .from('bank_accounts')
          .select('*')
          .eq('id', bankId)
          .maybeSingle(),

        bankSupabase
          .from('bank_transactions')
          .select('*')
          .eq('bank_id', bankId)
          .eq('transaction_type', transactionType)
          .order('transaction_date', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);

      if (!active) return;

      if (bankRes.error || txRes.error || !bankRes.data) {
        setMessage(
          'তথ্য পাওয়া যায়নি: ' +
            (bankRes.error?.message ||
              txRes.error?.message ||
              'Bank পাওয়া যায়নি')
        );
      } else {
        setBank(bankRes.data);
        setRows(txRes.data || []);
      }

      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, [bankId, transactionType]);

  const filtered = useMemo(
    () =>
      rows.filter(
        row =>
          (!fromDate || row.transaction_date >= fromDate) &&
          (!toDate || row.transaction_date <= toDate)
      ),
    [rows, fromDate, toDate]
  );

  const total = filtered.reduce(
    (sum, row) => sum + Number(row.amount || 0),
    0
  );

  const allSelected =
    filtered.length > 0 &&
    filtered.every(row => selected.includes(row.id));

  function toggleSelect(id: string) {
    setSelected(old =>
      old.includes(id)
        ? old.filter(item => item !== id)
        : [...old, id]
    );
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(old =>
        old.filter(id => !filtered.some(row => row.id === id))
      );
    } else {
      setSelected(old => [
        ...new Set([...old, ...filtered.map(row => row.id)]),
      ]);
    }
  }

  async function deleteSelected() {
    if (saving || selected.length === 0) return;

    const confirmDelete = window.confirm(
      `আপনি কি নির্বাচিত ${selected.length}টি ${
        isDeposit ? 'জমা' : 'উত্তোলন'
      } রেকর্ড Delete করতে চান?\n\nএই কাজটি আর ফিরিয়ে আনা যাবে না।`
    );

    if (!confirmDelete) return;

    setSaving(true);
    setMessage('');

    const { error } = await bankSupabase
      .from('bank_transactions')
      .delete()
      .eq('bank_id', bankId)
      .eq('transaction_type', transactionType)
      .in('id', selected);

    if (error) {
      setMessage('Delete হয়নি: ' + error.message);
    } else {
      setSelected([]);
      const success = await loadTransactions();

      if (success) {
        setMessage(
          `নির্বাচিত ${selected.length}টি রেকর্ড সফলভাবে Delete হয়েছে।`
        );
      }
    }

    setSaving(false);
  }

  return (
    <div>
      <div className="bank-no-print">
        <h1 className="bank-page-title">
          {isDeposit ? 'জমার তালিকা' : 'উত্তোলনের তালিকা'}
        </h1>

        <p className="bank-muted">
          {bank?.bank_name || 'Bank Account'}
        </p>

        <div className="bank-panel">
          <div className="bank-form-grid">
            <div className="bank-field">
              <label>শুরুর তারিখ</label>
              <input
                type="date"
                value={fromDate}
                onChange={e => {
                  setFromDate(e.target.value);
                  setSelected([]);
                }}
              />
            </div>

            <div className="bank-field">
              <label>শেষ তারিখ</label>
              <input
                type="date"
                value={toDate}
                onChange={e => {
                  setToDate(e.target.value);
                  setSelected([]);
                }}
              />
            </div>
          </div>

          <div className="bank-actions">
            <button
              className="bank-button"
              onClick={() => window.print()}
            >
              {isDeposit ? 'জমার তালিকা PDF' : 'উত্তোলনের তালিকা PDF'}
            </button>

            <button
              className="bank-button secondary"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSelected([]);
              }}
            >
              সব তারিখ
            </button>
          </div>
        </div>

        {filtered.length > 0 && (
          <div
            className="bank-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginTop: 14,
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                fontWeight: 700,
              }}
            >
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                style={{ width: 18, height: 18 }}
              />
              Select All ({filtered.length})
            </label>

            <button
              className="bank-button"
              onClick={deleteSelected}
              disabled={!selected.length || saving}
              style={{
                background: '#dc2626',
                color: '#fff',
                opacity: !selected.length || saving ? 0.5 : 1,
              }}
            >
              {saving
                ? 'Delete হচ্ছে...'
                : `Delete Selected (${selected.length})`}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div
          className="bank-alert"
          style={{ marginBottom: 14 }}
        >
          {message}
        </div>
      )}

      {loading ? (
        <p>লোড হচ্ছে...</p>
      ) : (
        bank && (
          <div className="bank-panel bank-print-area">
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <h2 style={{ margin: 0 }}>
                MATHEMATICS COACHING
              </h2>

              <h3 style={{ margin: '5px 0' }}>
                {isDeposit
                  ? 'BANK DEPOSIT LIST'
                  : 'BANK WITHDRAWAL LIST'}
              </h3>

              <strong>{bank.bank_name}</strong>

              <p style={{ margin: 4 }}>
                {fromDate ? formatBankDate(fromDate) : 'শুরু থেকে'} —{' '}
                {toDate ? formatBankDate(toDate) : 'বর্তমান'}
              </p>
            </div>

            <div
              className="bank-grid"
              style={{ gridTemplateColumns: '1fr' }}
            >
              <div className="bank-card">
                <div className="bank-stat-label">
                  {isDeposit ? 'মোট জমা' : 'মোট উত্তোলন'}
                </div>

                <div
                  className="bank-stat-value"
                  style={{
                    color: isDeposit ? '#15803d' : '#dc2626',
                  }}
                >
                  ৳ {formatBankMoney(total)}
                </div>
              </div>
            </div>

            <div
              className="bank-table-wrap"
              style={{ marginTop: 20 }}
            >
              <table className="bank-table">
                <thead>
                  <tr>
                    <th className="bank-no-print">
                      Select
                    </th>
                    <th>ক্রমিক</th>
                    <th>তারিখ</th>
                    <th>বিবরণ</th>
                    <th>
                      {isDeposit
                        ? 'জমার পরিমাণ'
                        : 'উত্তোলনের পরিমাণ'}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((row, index) => (
                    <tr key={row.id}>
                      <td className="bank-no-print">
                        <input
                          type="checkbox"
                          checked={selected.includes(row.id)}
                          onChange={() => toggleSelect(row.id)}
                          style={{ width: 18, height: 18 }}
                        />
                      </td>

                      <td>{index + 1}</td>

                      <td>
                        {formatBankDate(row.transaction_date)}
                      </td>

                      <td>
                        {row.note ||
                          (isDeposit ? 'জমা' : 'উত্তোলন')}
                      </td>

                      <td
                        style={{
                          color: isDeposit ? '#15803d' : '#dc2626',
                          fontWeight: 700,
                        }}
                      >
                        ৳ {formatBankMoney(row.amount)}
                      </td>
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="bank-empty">
                        এই সময়ে কোনো লেনদেন নেই।
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p style={{ textAlign: 'right', marginTop: 16 }}>
              <strong>
                মোট {isDeposit ? 'জমা' : 'উত্তোলন'}: ৳{' '}
                {formatBankMoney(total)}
              </strong>
            </p>
          </div>
        )
      )}
    </div>
  );
}
