
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankMoney, getBankBalance } from '@/lib/bank-utils';

const cardColors = [
  'linear-gradient(135deg, #123c69 0%, #2563a6 100%)',
  'linear-gradient(135deg, #064e3b 0%, #059669 100%)',
  'linear-gradient(135deg, #581c87 0%, #9333ea 100%)',
  'linear-gradient(135deg, #7c2d12 0%, #ea580c 100%)',
  'linear-gradient(135deg, #164e63 0%, #0891b2 100%)',
  'linear-gradient(135deg, #312e81 0%, #6366f1 100%)',
];

export default function BankDashboardPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      const [accountsRes, transactionsRes] = await Promise.all([
        bankSupabase
          .from('bank_accounts')
          .select('*')
          .order('created_at', { ascending: false }),

        bankSupabase
          .from('bank_transactions')
          .select('*')
          .order('transaction_date', { ascending: false })
          .limit(500),
      ]);

      if (!active) return;

      if (accountsRes.error || transactionsRes.error) {
        setMessage(
          'তথ্য লোড হয়নি: ' +
          (accountsRes.error?.message ||
            transactionsRes.error?.message)
        );
      } else {
        setAccounts(accountsRes.data || []);
        setTransactions(transactionsRes.data || []);
      }

      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bank-dashboard">

      <style jsx>{`
        .bank-dashboard {
          width: 100%;
        }

        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 25px;
        }

        .dashboard-title {
          font-size: 27px;
          font-weight: 800;
          color: #172554;
          margin: 0 0 7px;
        }

        .dashboard-count {
          background: linear-gradient(135deg, #0f766e, #059669);
          color: white;
          border-radius: 18px;
          padding: 20px 25px;
          min-width: 190px;
          box-shadow: 0 8px 22px rgba(5, 150, 105, 0.18);
        }

        .count-label {
          font-size: 14px;
          font-weight: 600;
          opacity: .9;
        }

        .count-number {
          font-size: 34px;
          font-weight: 800;
          margin-top: 5px;
        }

        .add-bank-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 22px;
          border-radius: 12px;
          color: white;
          text-decoration: none;
          font-size: 15px;
          font-weight: 700;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          box-shadow: 0 5px 15px rgba(37, 99, 235, .22);
          transition: .25s;
        }

        .add-bank-btn:hover {
          transform: translateY(-3px);
          box-shadow: 0 9px 20px rgba(37, 99, 235, .3);
        }

        .bank-card-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          margin-top: 25px;
        }

        .bank-account-card {
          min-height: 155px;
          padding: 23px;
          border-radius: 18px;
          color: white;
          text-decoration: none;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 9px 22px rgba(15, 23, 42, .13);
          transition: transform .25s, box-shadow .25s;
        }

        .bank-account-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 15px 28px rgba(15, 23, 42, .2);
        }

        .bank-account-card::before {
          content: '';
          position: absolute;
          width: 140px;
          height: 140px;
          border-radius: 50%;
          background: rgba(255,255,255,.09);
          right: -35px;
          top: -45px;
        }

        .bank-account-card::after {
          content: '';
          position: absolute;
          width: 100px;
          height: 100px;
          border-radius: 50%;
          background: rgba(255,255,255,.07);
          right: 35px;
          bottom: -65px;
        }

        .bank-card-top,
        .bank-card-bottom {
          position: relative;
          z-index: 1;
        }

        .bank-card-name {
          font-size: 19px;
          font-weight: 800;
          line-height: 1.4;
          word-break: break-word;
        }

        .bank-card-label {
          font-size: 12px;
          opacity: .8;
          margin-bottom: 5px;
          letter-spacing: .5px;
        }

        .bank-card-balance {
          font-size: 25px;
          font-weight: 800;
          letter-spacing: .2px;
          word-break: break-word;
        }

        .bank-error {
          background: #fee2e2;
          color: #991b1b;
          padding: 13px 16px;
          border-radius: 10px;
          margin: 15px 0;
          font-size: 14px;
        }

        .bank-empty {
          text-align: center;
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          border-radius: 15px;
          padding: 40px 15px;
          color: #64748b;
          margin-top: 25px;
        }

        @media (max-width: 1100px) {
          .bank-card-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .bank-card-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }

          .dashboard-header {
            align-items: stretch;
          }

          .dashboard-count {
            width: 100%;
          }

          .add-bank-btn {
            width: 100%;
          }

          .bank-account-card {
            min-height: 135px;
            padding: 15px;
            border-radius: 14px;
          }

          .bank-card-name {
            font-size: 15px;
          }

          .bank-card-balance {
            font-size: 18px;
          }

          .dashboard-title {
            font-size: 23px;
          }
        }
      `}</style>

      <div className="dashboard-header">

        <div>
          <h1 className="dashboard-title">
            Bank Dashboard
          </h1>
        </div>

        <div className="dashboard-count">
          <div className="count-label">
            TOTAL ACCOUNT
          </div>

          <div className="count-number">
            {loading ? '...' : accounts.length}
          </div>
        </div>

      </div>

      {message && (
        <div className="bank-error">
          {message}
        </div>
      )}

      <Link
        href="/bank/accounts/new"
        className="add-bank-btn"
      >
        ＋ Add Bank
      </Link>

      {loading ? (
        <div className="bank-empty">
          Bank Account লোড হচ্ছে...
        </div>
      ) : accounts.length === 0 ? (
        <div className="bank-empty">
          এখনো কোনো Bank Account তৈরি করা হয়নি।
        </div>
      ) : (
        <div className="bank-card-grid">

          {accounts.map((account, index) => {
            const bankTransactions = transactions.filter(
              t => t.bank_id === account.id
            );

            const balance = getBankBalance(
              account.opening_balance,
              bankTransactions
            );

            return (
              <Link
                href={`/bank/accounts/${account.id}/statement`}
                key={account.id}
                className="bank-account-card"
                style={{
                  background:
                    cardColors[index % cardColors.length],
                }}
              >
                <div className="bank-card-top">
                  <div className="bank-card-name">
                    {account.bank_name}
                  </div>
                </div>

                <div className="bank-card-bottom">
                  <div className="bank-card-label">
                    CURRENT BALANCE
                  </div>

                  <div className="bank-card-balance">
                    ৳ {formatBankMoney(balance)}
                  </div>
                </div>

              </Link>
            );
          })}

        </div>
      )}

    </div>
  );
}
