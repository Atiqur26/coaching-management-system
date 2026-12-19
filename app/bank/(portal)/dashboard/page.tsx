
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bankSupabase } from '@/lib/bank-supabase';
import { formatBankMoney, getBankBalance } from '@/lib/bank-utils';

const gradients = [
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

  const cardStyle: React.CSSProperties = {
    minHeight: '165px',
    boxSizing: 'border-box',
    borderRadius: '18px',
    padding: '22px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    textDecoration: 'none',
    color: '#ffffff',
    position: 'relative',
    overflow: 'hidden',
    boxShadow: '0 8px 22px rgba(15, 23, 42, 0.16)',
    transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    width: '100%',
  };

  return (
    <div style={{ width: '100%', boxSizing: 'border-box' }}>

      <style jsx>{`
        .bank-dashboard-grid-fixed {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          width: 100%;
          margin-top: 28px;
        }

        @media (max-width: 1050px) {
          .bank-dashboard-grid-fixed {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .bank-dashboard-grid-fixed {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
        }

        .bank-account-card-fixed:hover {
          transform: translateY(-5px) !important;
          box-shadow: 0 14px 28px rgba(15, 23, 42, 0.23) !important;
        }

        @media (max-width: 650px) {
          .bank-account-card-fixed {
            min-height: 145px !important;
            padding: 15px !important;
            border-radius: 14px !important;
          }

          .bank-name-fixed {
            font-size: 15px !important;
          }

          .bank-balance-fixed {
            font-size: 19px !important;
          }
        }
      `}</style>

      {/* Dashboard Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '18px',
          flexWrap: 'wrap',
          marginBottom: '28px',
        }}
      >
        <h1
          style={{
            fontSize: '27px',
            fontWeight: 800,
            color: '#172554',
            margin: 0,
          }}
        >
          Bank Dashboard
        </h1>

        {/* Total Account */}
        <div
          style={{
            background: 'linear-gradient(135deg, #047857, #059669)',
            color: '#ffffff',
            padding: '20px 25px',
            borderRadius: '18px',
            minWidth: '190px',
            boxSizing: 'border-box',
            boxShadow: '0 8px 22px rgba(5, 150, 105, 0.2)',
          }}
        >
          <div
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '0.5px',
            }}
          >
            TOTAL ACCOUNT
          </div>

          <div
            style={{
              fontSize: '35px',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '7px',
            }}
          >
            {loading ? '...' : accounts.length}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {message && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '13px 16px',
            borderRadius: '10px',
            marginBottom: '18px',
          }}
        >
          {message}
        </div>
      )}

      {/* Add Bank Button */}
      <Link
        href="/bank/accounts/new"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
          color: '#ffffff',
          textDecoration: 'none',
          padding: '13px 24px',
          borderRadius: '12px',
          fontSize: '15px',
          fontWeight: 700,
          boxShadow: '0 5px 15px rgba(37, 99, 235, 0.25)',
        }}
      >
        ＋ Add Bank
      </Link>

      {/* Bank Cards */}
      {loading ? (
        <div
          style={{
            padding: '35px',
            textAlign: 'center',
            color: '#64748b',
          }}
        >
          Bank Account লোড হচ্ছে...
        </div>
      ) : accounts.length === 0 ? (
        <div
          style={{
            padding: '40px 15px',
            textAlign: 'center',
            color: '#64748b',
            background: '#ffffff',
            borderRadius: '15px',
            marginTop: '25px',
          }}
        >
          এখনো কোনো Bank Account তৈরি করা হয়নি।
        </div>
      ) : (
        <div className="bank-dashboard-grid-fixed">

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
                key={account.id}
                href={`/bank/accounts/${account.id}/statement`}
                className="bank-account-card-fixed"
                style={{
                  ...cardStyle,
                  background: gradients[index % gradients.length],
                }}
              >
                {/* Decorative Circle */}
                <div
                  style={{
                    position: 'absolute',
                    width: '145px',
                    height: '145px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.10)',
                    right: '-38px',
                    top: '-50px',
                    pointerEvents: 'none',
                  }}
                />

                <div
                  style={{
                    position: 'absolute',
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.08)',
                    right: '35px',
                    bottom: '-65px',
                    pointerEvents: 'none',
                  }}
                />

                {/* Bank Name */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  <div
                    className="bank-name-fixed"
                    style={{
                      fontSize: '19px',
                      fontWeight: 800,
                      lineHeight: 1.4,
                      color: '#ffffff',
                      wordBreak: 'break-word',
                      textShadow: '0 1px 3px rgba(0,0,0,0.15)',
                    }}
                  >
                    {account.bank_name}
                  </div>
                </div>

                {/* Balance */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    marginTop: '18px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'rgba(255,255,255,0.85)',
                      letterSpacing: '0.8px',
                      marginBottom: '7px',
                    }}
                  >
                    CURRENT BALANCE
                  </div>

                  <div
                    className="bank-balance-fixed"
                    style={{
                      fontSize: '25px',
                      fontWeight: 800,
                      color: '#ffffff',
                      lineHeight: 1.3,
                      wordBreak: 'break-word',
                      textShadow: '0 1px 3px rgba(0,0,0,0.15)',
                    }}
                  >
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
