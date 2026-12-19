
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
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

  // Last 6 months deposit and withdrawal calculation
  const monthlyData = useMemo(() => {
    const now = new Date();

    const months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - 5 + i,
        1
      );

      return {
        key: `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, '0')}`,
        label: date.toLocaleDateString('bn-BD', {
          month: 'short',
        }),
        deposit: 0,
        withdrawal: 0,
      };
    });

    transactions.forEach((t) => {
      if (!t.transaction_date) return;

      const date = new Date(t.transaction_date);
      if (isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;

      const month = months.find(m => m.key === key);
      if (!month) return;

      const amount = Number(t.amount || 0);

      if (t.transaction_type === 'deposit') {
        month.deposit += amount;
      } else if (t.transaction_type === 'withdrawal') {
        month.withdrawal += amount;
      }
    });

    return months;
  }, [transactions]);

  const maxAmount = Math.max(
    ...monthlyData.map(m =>
      Math.max(m.deposit, m.withdrawal)
    ),
    1
  );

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

        .bank-account-card-fixed:hover {
          transform: translateY(-5px) !important;
          box-shadow: 0 14px 28px rgba(15, 23, 42, 0.23) !important;
        }

        .bank-chart {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          padding: 22px;
          margin-top: 30px;
          box-shadow: 0 5px 18px rgba(15, 23, 42, 0.06);
        }

        .bank-chart-bars {
          height: 230px;
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 12px;
          align-items: end;
          padding: 15px 5px 0;
          border-bottom: 1px solid #cbd5e1;
          background: repeating-linear-gradient(
            to top,
            transparent 0,
            transparent 44px,
            #e9eef5 45px,
            transparent 46px
          );
        }

        .bank-chart-month {
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: center;
          min-width: 0;
        }

        .bank-chart-pair {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: end;
          justify-content: center;
          gap: 5px;
        }

        .bank-chart-bar {
          width: 24%;
          max-width: 35px;
          min-width: 8px;
          border-radius: 6px 6px 0 0;
          transition: height .3s ease;
        }

        .bank-chart-label {
          font-size: 12px;
          color: #475569;
          font-weight: 700;
          margin-top: 9px;
          white-space: nowrap;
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

          .bank-account-card-fixed {
            min-height: 145px !important;
            padding: 15px !important;
          }

          .bank-name-fixed {
            font-size: 15px !important;
          }

          .bank-balance-fixed {
            font-size: 19px !important;
          }

          .bank-chart {
            padding: 13px;
          }

          .bank-chart-bars {
            gap: 4px;
            height: 190px;
          }

          .bank-chart-pair {
            gap: 3px;
          }

          .bank-chart-label {
            font-size: 10px;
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
          <div style={{
            fontSize: '13px',
            fontWeight: 700,
            color: '#ffffff',
          }}>
            TOTAL ACCOUNT
          </div>

          <div style={{
            fontSize: '35px',
            fontWeight: 800,
            color: '#ffffff',
            marginTop: '7px',
          }}>
            {loading ? '...' : accounts.length}
          </div>
        </div>
      </div>

      {message && (
        <div style={{
          background: '#fee2e2',
          color: '#991b1b',
          padding: '13px 16px',
          borderRadius: '10px',
          marginBottom: '18px',
        }}>
          {message}
        </div>
      )}

      {/* Add Bank */}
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
        <div style={{
          padding: '35px',
          textAlign: 'center',
          color: '#64748b',
        }}>
          Bank Account লোড হচ্ছে...
        </div>
      ) : accounts.length === 0 ? (
        <div style={{
          padding: '40px 15px',
          textAlign: 'center',
          color: '#64748b',
          background: '#ffffff',
          borderRadius: '15px',
          marginTop: '25px',
        }}>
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
                <div style={{
                  position: 'absolute',
                  width: '145px',
                  height: '145px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.10)',
                  right: '-38px',
                  top: '-50px',
                  pointerEvents: 'none',
                }} />

                <div style={{
                  position: 'relative',
                  zIndex: 1,
                }}>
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

                <div style={{
                  position: 'relative',
                  zIndex: 1,
                  marginTop: '18px',
                }}>
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#ffffff',
                    opacity: 0.9,
                    letterSpacing: '0.8px',
                    marginBottom: '7px',
                  }}>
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

      {/* Monthly Deposit vs Withdrawal Graph */}
      <div className="bank-chart">

        <h2 style={{
          fontSize: '20px',
          fontWeight: 800,
          color: '#172554',
          margin: '0 0 8px',
        }}>
          Monthly Deposit vs Withdrawal
        </h2>

        <p style={{
          fontSize: '13px',
          color: '#64748b',
          margin: '0 0 18px',
        }}>
          গত ৬ মাসের জমা ও উত্তোলনের হিসাব
        </p>

        {/* Legend */}
        <div style={{
          display: 'flex',
          gap: '20px',
          flexWrap: 'wrap',
          marginBottom: '15px',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#334155',
          }}>
            <span style={{
              width: '12px',
              height: '12px',
              background: '#2563eb',
              borderRadius: '3px',
            }} />
            Deposit (জমা)
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#334155',
          }}>
            <span style={{
              width: '12px',
              height: '12px',
              background: '#ef4444',
              borderRadius: '3px',
            }} />
            Withdrawal (উত্তোলন)
          </div>
        </div>

        {/* Graph */}
        <div className="bank-chart-bars">
          {monthlyData.map((month) => {
            const depositHeight =
              (month.deposit / maxAmount) * 100;

            const withdrawalHeight =
              (month.withdrawal / maxAmount) * 100;

            return (
              <div
                key={month.key}
                className="bank-chart-month"
                title={
                  `${month.label}: জমা ৳${formatBankMoney(month.deposit)}, ` +
                  `উত্তোলন ৳${formatBankMoney(month.withdrawal)}`
                }
              >
                <div className="bank-chart-pair">

                  <div
                    className="bank-chart-bar"
                    style={{
                      height: `${depositHeight}%`,
                      background: '#2563eb',
                    }}
                  />

                  <div
                    className="bank-chart-bar"
                    style={{
                      height: `${withdrawalHeight}%`,
                      background: '#ef4444',
                    }}
                  />

                </div>

                <div className="bank-chart-label">
                  {month.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Monthly Summary */}
        <div style={{
          marginTop: '20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '12px',
        }}>
          <div style={{
            background: '#eff6ff',
            padding: '14px',
            borderRadius: '12px',
            borderLeft: '4px solid #2563eb',
          }}>
            <div style={{
              color: '#1d4ed8',
              fontSize: '12px',
              fontWeight: 700,
            }}>
              মোট জমা (৬ মাস)
            </div>

            <div style={{
              color: '#1e40af',
              fontSize: '17px',
              fontWeight: 800,
              marginTop: '5px',
              wordBreak: 'break-word',
            }}>
              ৳ {formatBankMoney(
                monthlyData.reduce((s, m) => s + m.deposit, 0)
              )}
            </div>
          </div>

          <div style={{
            background: '#fef2f2',
            padding: '14px',
            borderRadius: '12px',
            borderLeft: '4px solid #ef4444',
          }}>
            <div style={{
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: 700,
            }}>
              মোট উত্তোলন (৬ মাস)
            </div>

            <div style={{
              color: '#b91c1c',
              fontSize: '17px',
              fontWeight: 800,
              marginTop: '5px',
              wordBreak: 'break-word',
            }}>
              ৳ {formatBankMoney(
                monthlyData.reduce((s, m) => s + m.withdrawal, 0)
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
