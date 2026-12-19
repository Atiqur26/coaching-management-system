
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

  // Profile and Password
  const [profileOpen, setProfileOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');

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

  // Load Admin Email
  useEffect(() => {
    async function loadProfile() {
      const { data } = await bankSupabase.auth.getUser();
      setAdminEmail(data.user?.email || '');
    }

    loadProfile();
  }, []);

  // Password Strength
  const passwordStrength = useMemo(() => {
    if (!newPassword) return 'none';

    const checks = [
      newPassword.length >= 8,
      /[A-Z]/.test(newPassword),
      /[a-z]/.test(newPassword),
      /[0-9]/.test(newPassword),
      /[^A-Za-z0-9]/.test(newPassword),
    ];

    const score = checks.filter(Boolean).length;

    if (score === 5) return 'strong';
    if (score >= 3) return 'medium';

    return 'low';
  }, [newPassword]);

  // Update Password
  async function updateBankPassword() {
    setPasswordMessage('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage('সবগুলো ঘর পূরণ করুন।');
      return;
    }

    if (passwordStrength !== 'strong') {
      setPasswordMessage('Strong Password ব্যবহার করুন।');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage('নতুন Password দুটি মিলছে না।');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage(
        'নতুন Password আগের Password থেকে আলাদা হতে হবে।'
      );
      return;
    }

    setPasswordLoading(true);

    try {
      const { data: userData, error: userError } =
        await bankSupabase.auth.getUser();

      if (userError || !userData.user?.email) {
        throw new Error('Admin Account যাচাই করা যায়নি।');
      }

      // Verify Current Password
      const { error: loginError } =
        await bankSupabase.auth.signInWithPassword({
          email: userData.user.email,
          password: currentPassword,
        });

      if (loginError) {
        throw new Error('বর্তমান Password সঠিক নয়।');
      }

      // Update New Password
      const { error: updateError } =
        await bankSupabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        throw new Error(updateError.message);
      }

      setPasswordMessage('Password সফলভাবে পরিবর্তন হয়েছে।');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

    } catch (error: any) {
      setPasswordMessage(
        error.message || 'Password পরিবর্তন করা যায়নি।'
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  // Last 6 Months Deposit and Withdrawal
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

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}>
          <button
            onClick={() => {
              setProfileOpen(true);
              setPasswordMessage('');
            }}
            style={{
              background: '#ffffff',
              color: '#1e40af',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '13px 20px',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '15px',
            }}
          >
            👤 Profile
          </button>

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

      {/* Profile Password Modal */}
      {profileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setProfileOpen(false);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '15px',
            zIndex: 9999,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '430px',
              background: '#ffffff',
              borderRadius: '18px',
              padding: '25px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
              boxSizing: 'border-box',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}>
              <h2 style={{
                margin: 0,
                color: '#172554',
                fontSize: '21px',
                fontWeight: 800,
              }}>
                👤 Profile Settings
              </h2>

              <button
                onClick={() => setProfileOpen(false)}
                style={{
                  border: 'none',
                  background: '#fee2e2',
                  color: '#b91c1c',
                  borderRadius: '8px',
                  padding: '7px 12px',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{
              background: '#eff6ff',
              padding: '13px',
              borderRadius: '10px',
              marginBottom: '20px',
              color: '#1e40af',
              fontSize: '13px',
              wordBreak: 'break-word',
            }}>
              <strong>Admin Email:</strong>
              <div style={{ marginTop: '5px' }}>
                {adminEmail || 'লোড হচ্ছে...'}
              </div>
            </div>

            <h3 style={{
              color: '#334155',
              fontSize: '16px',
              marginBottom: '15px',
            }}>
              Change Password
            </h3>

            {[
              {
                label: 'Current Password',
                value: currentPassword,
                setter: setCurrentPassword,
              },
              {
                label: 'New Password',
                value: newPassword,
                setter: setNewPassword,
              },
              {
                label: 'Confirm New Password',
                value: confirmPassword,
                setter: setConfirmPassword,
              },
            ].map((field) => (
              <div key={field.label} style={{ marginBottom: '15px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '7px',
                }}>
                  {field.label}
                </label>

                <input
                  type="password"
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  autoComplete="new-password"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '12px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '9px',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
              </div>
            ))}

            {/* Password Strength */}
            {newPassword && (
              <div style={{ marginBottom: '17px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '8px',
                }}>
                  <span style={{ color: '#475569' }}>
                    Password Strength
                  </span>

                  <span style={{
                    color:
                      passwordStrength === 'strong'
                        ? '#15803d'
                        : passwordStrength === 'medium'
                        ? '#d97706'
                        : '#dc2626',
                  }}>
                    {passwordStrength === 'strong'
                      ? 'STRONG'
                      : passwordStrength === 'medium'
                      ? 'MEDIUM'
                      : 'LOW'}
                  </span>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '5px',
                }}>
                  {['low', 'medium', 'strong'].map((level, index) => {
                    const active =
                      ['low', 'medium', 'strong'].indexOf(passwordStrength) >= index;

                    return (
                      <div
                        key={level}
                        style={{
                          height: '7px',
                          flex: 1,
                          borderRadius: '10px',
                          background: active
                            ? index === 0
                              ? '#ef4444'
                              : index === 1
                              ? '#f59e0b'
                              : '#16a34a'
                            : '#e2e8f0',
                        }}
                      />
                    );
                  })}
                </div>

                <p style={{
                  fontSize: '11px',
                  color: '#64748b',
                  marginTop: '8px',
                  lineHeight: 1.6,
                }}>
                  Strong Password-এর জন্য কমপক্ষে ৮ অক্ষর,
                  বড় ও ছোট হাতের অক্ষর, সংখ্যা এবং Special Character
                  ব্যবহার করুন।
                </p>
              </div>
            )}

            {/* Password Message */}
            {passwordMessage && (
              <div style={{
                padding: '11px',
                borderRadius: '9px',
                marginBottom: '15px',
                background: passwordMessage.includes('সফলভাবে')
                  ? '#dcfce7'
                  : '#fee2e2',
                color: passwordMessage.includes('সফলভাবে')
                  ? '#166534'
                  : '#991b1b',
                fontSize: '13px',
                fontWeight: 700,
              }}>
                {passwordMessage}
              </div>
            )}

            {/* Update Button */}
            <button
              onClick={updateBankPassword}
              disabled={
                passwordLoading ||
                passwordStrength !== 'strong' ||
                !currentPassword ||
                !confirmPassword
              }
              style={{
                width: '100%',
                padding: '13px',
                border: 'none',
                borderRadius: '10px',
                background:
                  passwordStrength === 'strong' &&
                  currentPassword &&
                  confirmPassword
                    ? 'linear-gradient(135deg,#047857,#059669)'
                    : '#94a3b8',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '15px',
                cursor:
                  passwordLoading ||
                  passwordStrength !== 'strong' ||
                  !currentPassword ||
                  !confirmPassword
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >
              {passwordLoading
                ? 'Updating...'
                : 'Update Password'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
