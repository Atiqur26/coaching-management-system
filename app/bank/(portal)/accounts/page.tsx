
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Bank = {
  id: string;
  bank_name: string;
  opening_balance: number;
  created_at?: string;
};

export default function BankAccountsPage() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState<Bank | null>(null);
  const [editName, setEditName] = useState('');
  const [editBalance, setEditBalance] = useState('');

  const money = (value: number) =>
    new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 2,
    }).format(value || 0);

  const loadBanks = useCallback(async () => {
    setLoading(true);
    setMsg('');

    const [bankRes, txRes] = await Promise.all([
      supabase.from('bank_accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('bank_transactions').select('id,bank_id,transaction_type,amount'),
    ]);

    if (bankRes.error || txRes.error) {
      setMsg('তথ্য লোড হয়নি: ' + (bankRes.error?.message || txRes.error?.message));
      setLoading(false);
      return;
    }

    setBanks(bankRes.data || []);
    setTransactions(txRes.data || []);
    setSelected([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBanks();
  }, [loadBanks]);

  const transactionCounts = useMemo(() => {
    const result: Record<string, number> = {};
    transactions.forEach(t => {
      result[t.bank_id] = (result[t.bank_id] || 0) + 1;
    });
    return result;
  }, [transactions]);

  const balances = useMemo(() => {
    const result: Record<string, number> = {};

    banks.forEach(b => {
      result[b.id] = Number(b.opening_balance || 0);
    });

    transactions.forEach(t => {
      if (result[t.bank_id] === undefined) return;

      const amount = Number(t.amount || 0);

      if (t.transaction_type === 'deposit') result[t.bank_id] += amount;
      if (t.transaction_type === 'withdrawal') result[t.bank_id] -= amount;
    });

    return result;
  }, [banks, transactions]);

  const allSelected = banks.length > 0 && selected.length === banks.length;

  function openEdit(bank: Bank) {
    setEditing(bank);
    setEditName(bank.bank_name);
    setEditBalance(String(bank.opening_balance));
    setMsg('');
  }

  async function saveEdit() {
    if (!editing || saving) return;

    const name = editName.trim();
    const amount = Number(editBalance);

    if (!name) return setMsg('Bank Name লিখুন।');
    if (!Number.isFinite(amount) || amount < 0) {
      return setMsg('সঠিক Starting Amount লিখুন।');
    }

    if (
      (transactionCounts[editing.id] || 0) > 0 &&
      amount !== Number(editing.opening_balance)
    ) {
      return setMsg('লেনদেন থাকায় Starting Amount পরিবর্তন করা যাবে না।');
    }

    setSaving(true);

    const { error } = await supabase
      .from('bank_accounts')
      .update({ bank_name: name, opening_balance: amount })
      .eq('id', editing.id);

    if (error) {
      setMsg('Update হয়নি: ' + error.message);
    } else {
      setEditing(null);
      await loadBanks();
      setMsg('Bank সফলভাবে Update হয়েছে।');
    }

    setSaving(false);
  }

  async function deleteSelected() {
    if (saving || !selected.length) return;

    const blocked = selected.filter(id => (transactionCounts[id] || 0) > 0);

    if (blocked.length) {
      setMsg('লেনদেন রয়েছে এমন Bank Delete করা যাবে না।');
      return;
    }

    if (!window.confirm(`${selected.length}টি Bank Account Delete করবেন?`)) return;

    setSaving(true);

    const { error } = await supabase
      .from('bank_accounts')
      .delete()
      .in('id', selected);

    if (error) {
      setMsg('Delete হয়নি: ' + error.message);
    } else {
      await loadBanks();
      setMsg('নির্বাচিত Bank Account Delete হয়েছে।');
    }

    setSaving(false);
  }

  return (
    <div style={{ padding: 20 }}>
      <div className="pagehead">
        <div>
          <h1>Bank List</h1>
          <p className="muted">Manage Your Bank Accounts</p>
        </div>

        <Link href="/bank/accounts/new" className="btn">
          + Add Bank
        </Link>
      </div>

      {msg && (
        <div className="notice" style={{ marginBottom: 16 }}>
          {msg}
        </div>
      )}

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <strong>Total Bank: {banks.length}</strong>

          <button
            className="btn danger"
            disabled={!selected.length || saving}
            onClick={deleteSelected}
          >
            {saving ? 'অপেক্ষা করুন...' : `Delete Selected (${selected.length})`}
          </button>
        </div>

        {loading ? (
          <div className="empty">Loading Bank Accounts...</div>
        ) : banks.length === 0 ? (
          <div className="empty">কোনো Bank Account পাওয়া যায়নি।</div>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() =>
                  setSelected(allSelected ? [] : banks.map(b => b.id))
                }
                style={{ width: 18, height: 18 }}
              />
              <strong>Select All</strong>
            </div>

            <div className="tablewrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>ক্রমিক</th>
                    <th>Bank Name</th>
                    <th>Starting Amount</th>
                    <th>Current Balance</th>
                  </tr>
                </thead>

                <tbody>
                  {banks.map((bank, index) => (
                    <>
                      <tr key={bank.id}>
                        <td>
                          <input
                            type="checkbox"
                            checked={selected.includes(bank.id)}
                            onChange={() =>
                              setSelected(old =>
                                old.includes(bank.id)
                                  ? old.filter(x => x !== bank.id)
                                  : [...old, bank.id]
                              )
                            }
                            style={{ width: 18, height: 18 }}
                          />
                        </td>

                        <td>{index + 1}</td>

                        <td>
                          <strong>{bank.bank_name}</strong>
                        </td>

                        <td>{money(Number(bank.opening_balance))}</td>

                        <td
                          style={{
                            color: '#15803d',
                            fontWeight: 800,
                          }}
                        >
                          {money(balances[bank.id] || 0)}
                        </td>
                      </tr>

                      <tr key={`${bank.id}-actions`}>
                        <td colSpan={5} style={{ padding: '8px 10px 14px' }}>
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'row',
                              flexWrap: 'nowrap',
                              alignItems: 'center',
                              gap: 8,
                              overflowX: 'auto',
                              paddingBottom: 4,
                              width: '100%',
                            }}
                          >
                            <Link
                              className="btn"
                              href={`/bank/accounts/${bank.id}/deposit`}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              ＋ জমা
                            </Link>

                            <Link
                              className="btn danger"
                              href={`/bank/accounts/${bank.id}/withdraw`}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              − উত্তোলন
                            </Link>

                            <Link
                              className="btn secondary"
                              href={`/bank/accounts/${bank.id}/deposits`}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              জমার তালিকা
                            </Link>

                            <Link
                              className="btn secondary"
                              href={`/bank/accounts/${bank.id}/withdrawals`}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              উত্তোলনের তালিকা
                            </Link>

                            <Link
                              className="btn secondary"
                              href={`/bank/accounts/${bank.id}/statement`}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              Statement
                            </Link>

                            <button
                              className="btn secondary"
                              onClick={() => openEdit(bank)}
                              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              ✎ Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {editing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#0008',
            zIndex: 999,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            className="panel"
            style={{
              width: 'min(450px, 100%)',
              boxShadow: '0 20px 60px #0004',
            }}
          >
            <h2 style={{ marginTop: 0 }}>Edit Bank</h2>

            <div className="field" style={{ marginBottom: 15 }}>
              <label>Bank Name</label>
              <input
                value={editName}
                onChange={e => setEditName(e.target.value)}
              />
            </div>

            <div className="field" style={{ marginBottom: 20 }}>
              <label>Starting Amount</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={editBalance}
                disabled={(transactionCounts[editing.id] || 0) > 0}
                onChange={e => setEditBalance(e.target.value)}
              />

              {(transactionCounts[editing.id] || 0) > 0 && (
                <small className="muted">
                  লেনদেন থাকায় Starting Amount পরিবর্তন বন্ধ।
                </small>
              )}
            </div>

            <div className="actions">
              <button
                className="btn"
                onClick={saveEdit}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                className="btn secondary"
                onClick={() => setEditing(null)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
