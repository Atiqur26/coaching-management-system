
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

    const [bankRes, transactionRes] = await Promise.all([
      supabase
        .from('bank_accounts')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('bank_transactions')
        .select('id,bank_id,transaction_type,amount'),
    ]);

    if (bankRes.error || transactionRes.error) {
      setMsg(
        'তথ্য লোড হয়নি: ' +
        (bankRes.error?.message || transactionRes.error?.message)
      );
      setLoading(false);
      return;
    }

    setBanks(bankRes.data || []);
    setTransactions(transactionRes.data || []);
    setSelected([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBanks();
  }, [loadBanks]);

  const transactionCounts = useMemo(() => {
    const result: Record<string, number> = {};

    transactions.forEach((item) => {
      result[item.bank_id] = (result[item.bank_id] || 0) + 1;
    });

    return result;
  }, [transactions]);

  const balances = useMemo(() => {
    const result: Record<string, number> = {};

    banks.forEach((bank) => {
      result[bank.id] = Number(bank.opening_balance || 0);
    });

    transactions.forEach((item) => {
      if (result[item.bank_id] === undefined) return;

      const amount = Number(item.amount || 0);

      if (item.transaction_type === 'deposit') {
        result[item.bank_id] += amount;
      } else if (item.transaction_type === 'withdrawal') {
        result[item.bank_id] -= amount;
      }
    });

    return result;
  }, [banks, transactions]);

  const allSelected =
    banks.length > 0 && selected.length === banks.length;

  function toggleAll() {
    setSelected(allSelected ? [] : banks.map((bank) => bank.id));
  }

  function toggleOne(id: string) {
    setSelected((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  }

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

    if (!name) {
      setMsg('Bank Name লিখুন।');
      return;
    }

    if (!Number.isFinite(amount) || amount < 0) {
      setMsg('সঠিক Starting Amount লিখুন।');
      return;
    }

    // Existing transactions থাকলে Opening Balance পরিবর্তন নয়
    if (
      (transactionCounts[editing.id] || 0) > 0 &&
      amount !== Number(editing.opening_balance)
    ) {
      setMsg(
        'এই Bank-এ লেনদেন রয়েছে। Starting Amount পরিবর্তন করা যাবে না।'
      );
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from('bank_accounts')
      .update({
        bank_name: name,
        opening_balance: amount,
      })
      .eq('id', editing.id);

    if (error) {
      setMsg('Update হয়নি: ' + error.message);
    } else {
      setEditing(null);
      setMsg('Bank সফলভাবে Update হয়েছে।');
      await loadBanks();
    }

    setSaving(false);
  }

  async function deleteSelected() {
    if (saving || selected.length === 0) return;

    const blocked = selected.filter(
      (id) => (transactionCounts[id] || 0) > 0
    );

    if (blocked.length > 0) {
      setMsg(
        'নির্বাচিত Bank-এর মধ্যে লেনদেন রয়েছে। Statement নিরাপদ রাখতে সেগুলো Delete করা যাবে না।'
      );
      return;
    }

    const confirmed = window.confirm(
      `আপনি কি ${selected.length}টি Bank Account Delete করতে চান?`
    );

    if (!confirmed) return;

    setSaving(true);

    const { error } = await supabase
      .from('bank_accounts')
      .delete()
      .in('id', selected);

    if (error) {
      setMsg('Delete হয়নি: ' + error.message);
    } else {
      setMsg('নির্বাচিত Bank Account Delete হয়েছে।');
      await loadBanks();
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
            disabled={selected.length === 0 || saving}
            onClick={deleteSelected}
          >
            {saving ? 'অপেক্ষা করুন...' : `Delete Selected (${selected.length})`}
          </button>
        </div>

        {loading ? (
          <div className="empty">Loading Bank Accounts...</div>
        ) : banks.length === 0 ? (
          <div className="empty">
            কোনো Bank Account পাওয়া যায়নি।
          </div>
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
                onChange={toggleAll}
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
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {banks.map((bank, index) => (
                    <tr key={bank.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(bank.id)}
                          onChange={() => toggleOne(bank.id)}
                          style={{ width: 18, height: 18 }}
                        />
                      </td>

                      <td>{index + 1}</td>

                      <td>
                        <Link
                          href={`/bank/accounts/${bank.id}/deposit`}
                          style={{
                            color: '#2563eb',
                            fontWeight: 700,
                          }}
                        >
                          {bank.bank_name}
                        </Link>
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

                      <td>
                        <div className="actions">
                          <button
                            className="btn secondary"
                            onClick={() => openEdit(bank)}
                          >
                            ✎ Edit
                          </button>
                        </div>
                      </td>
                    </tr>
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
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Bank Name"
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
                onChange={(e) => setEditBalance(e.target.value)}
                placeholder="Starting Amount"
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
