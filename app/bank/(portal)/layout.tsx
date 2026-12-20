
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { bankSupabase } from '@/lib/bank-supabase';

export default function BankPortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [adminName, setAdminName] = useState('Admin');
  const [avatar, setAvatar] = useState('');
  const [greeting, setGreeting] = useState('Good Evening');
  const [greetingColor, setGreetingColor] = useState('#2563eb');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const updateGreeting = useCallback(() => {
    const hour = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: 'numeric',
        hour12: false,
      }).format(new Date())
    );

    if (hour >= 5 && hour < 12) {
      setGreeting('Good Morning');
      setGreetingColor('#ca8a04');
    } else if (hour >= 12 && hour < 17) {
      setGreeting('Good Afternoon');
      setGreetingColor('#16a34a');
    } else if (hour >= 17) {
      setGreeting('Good Evening');
      setGreetingColor('#2563eb');
    } else {
      setGreeting('Good Night');
      setGreetingColor('#9333ea');
    }
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;

    async function verify() {
      try {
        const {
          data: sessionData,
          error: sessionError,
        } = await bankSupabase.auth.getSession();

        if (!active) return;

        if (sessionError || !sessionData.session) {
          router.replace('/bank/login');
          return;
        }

        const { data: profile, error } = await bankSupabase
          .from('admin_profiles')
          .select('full_name, avatar_url')
          .eq('id', sessionData.session.user.id)
          .maybeSingle();

        if (!active) return;

        if (error || !profile) {
          await bankSupabase.auth.signOut();

          if (active) {
            router.replace('/bank/login');
          }

          return;
        }

        setAdminName(profile.full_name || 'Admin');
        setAvatar(profile.avatar_url || '');
        setChecking(false);
      } catch (error) {
        console.error('Bank session verification error:', error);

        if (active) {
          router.replace('/bank/login');
        }
      }
    }

    verify();
    updateGreeting();

    const timer = window.setInterval(updateGreeting, 60000);

    const { data: listener } = bankSupabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!session && active) {
          router.replace('/bank/login');
        }
      }
    );

    return () => {
      active = false;
      window.clearInterval(timer);
      listener.subscription.unsubscribe();
    };
  }, [router, updateGreeting]);

  async function logout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await bankSupabase.auth.signOut();

      if (error) {
        alert('Logout হয়নি: ' + error.message);
        setLoggingOut(false);
        return;
      }

      window.location.replace('/dashboard');
    } catch (error) {
      console.error('Bank logout error:', error);
      alert('Logout করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      setLoggingOut(false);
    }
  }

  if (checking) {
    return <div className="bank-loading">অপেক্ষা করুন...</div>;
  }

  const nav = [
    ['/bank/dashboard', '▦', 'Dashboard'],
    ['/bank/accounts', '🏦', 'Bank List / Add Bank'],
  ];

  return (
    <div className="bank-shell">

      {menuOpen && (
        <button
          className="bank-overlay"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`bank-sidebar ${menuOpen ? 'bank-sidebar-open' : ''}`}>

        <div className="bank-brand">
          <span>🏦 Bank Management</span>

          <button
            className="bank-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        <nav className="bank-nav">
          {nav.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              className={
                pathname === href ||
                (href !== '/bank/dashboard' && pathname.startsWith(href))
                  ? 'active'
                  : ''
              }
            >
              <span>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        <div className="bank-sidebar-note">
          আমানত • জমা • উত্তোলন • বিবরণী
        </div>

      </aside>

      <section className="bank-main">

        <header className="bank-topbar">

          <div className="bank-header-left">
            <button
              className="bank-menu-toggle"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              ☰
            </button>

            <strong style={{ color: greetingColor }}>
              {greeting}!
            </strong>
          </div>

          <div className="bank-header-right">

            <Link href="/bank/profile" className="bank-admin-link">
              {avatar ? (
                <img src={avatar} alt="Admin" />
              ) : (
                <span className="bank-avatar-fallback">👤</span>
              )}

              <strong>{adminName}</strong>
            </Link>

            <button
              className="bank-logout"
              onClick={logout}
              disabled={loggingOut}
            >
              {loggingOut ? 'অপেক্ষা করুন...' : 'লগআউট'}
            </button>

          </div>

        </header>

        <main className="bank-content">
          {children}
        </main>

      </section>

      <style jsx global>{`
        .bank-shell {
          display: flex;
          min-height: 100vh;
          background: #f4f7fb;
          color: #172033;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bank-sidebar {
          width: 250px;
          flex-shrink: 0;
          position: sticky;
          top: 0;
          height: 100vh;
          overflow-y: auto;
          background: #14213d;
          color: #fff;
          padding: 24px 16px;
          z-index: 300;
        }

        .bank-brand {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 20px;
          font-weight: 700;
          padding: 0 8px 25px;
        }

        .bank-nav {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .bank-nav a {
          display: flex;
          gap: 12px;
          align-items: center;
          padding: 12px 14px;
          border-radius: 10px;
          color: #d9e2f3;
          text-decoration: none;
        }

        .bank-nav a:hover,
        .bank-nav a.active {
          background: #263a61;
          color: #fff;
        }

        .bank-sidebar-note {
          font-size: 12px;
          color: #aab9d2;
          margin: 28px 10px;
        }

        .bank-main {
          flex: 1;
          min-width: 0;
        }

        .bank-topbar {
          height: 70px;
          background: #fff;
          border-bottom: 1px solid #e8edf4;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .bank-header-left,
        .bank-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .bank-header-left strong {
          font-size: 19px;
        }

        .bank-admin-link {
          display: flex;
          align-items: center;
          gap: 8px;
          color: inherit;
          text-decoration: none;
          font-size: 14px;
        }

        .bank-admin-link img,
        .bank-avatar-fallback {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid #2563eb;
        }

        .bank-avatar-fallback {
          display: grid;
          place-items: center;
          background: #e2e8f0;
          font-size: 20px;
        }

        .bank-logout,
        .bank-menu-toggle,
        .bank-close {
          border: 0;
          border-radius: 8px;
          padding: 9px 13px;
          cursor: pointer;
        }

        .bank-logout {
          background: #eaf0fb;
          color: #203657;
        }

        .bank-logout:disabled {
          opacity: .6;
          cursor: wait;
        }

        .bank-menu-toggle,
        .bank-close,
        .bank-overlay {
          display: none;
        }

        .bank-content {
          max-width: 1400px;
          margin: auto;
          padding: 28px;
          min-width: 0;
        }

        .bank-loading {
          min-height: 100vh;
          display: grid;
          place-items: center;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bank-page-title {
          margin: 0 0 5px;
          font-size: 26px;
        }

        .bank-muted {
          color: #718096;
          margin: 0 0 22px;
        }

        .bank-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .bank-card,
        .bank-panel {
          background: #fff;
          border: 1px solid #e8edf4;
          border-radius: 15px;
          padding: 20px;
          box-shadow: 0 3px 14px #1c31500a;
          min-width: 0;
        }

        .bank-stat-label {
          color: #718096;
          font-size: 14px;
        }

        .bank-stat-value {
          font-size: 27px;
          font-weight: 700;
          margin-top: 7px;
        }

        .bank-panel {
          margin-top: 20px;
        }

        .bank-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 14px;
        }

        .bank-button {
          border: 0;
          border-radius: 8px;
          padding: 10px 15px;
          background: #2563eb;
          color: #fff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          text-decoration: none;
          font: inherit;
        }

        .bank-button.secondary {
          background: #eaf0fb;
          color: #203657;
        }

        .bank-button.green {
          background: #15803d;
        }

        .bank-button.red {
          background: #dc2626;
        }

        .bank-button:disabled {
          opacity: .6;
          cursor: wait;
        }

        .bank-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .bank-field label {
          display: block;
          font-weight: 600;
          margin-bottom: 6px;
        }

        .bank-field input,
        .bank-field select,
        .bank-field textarea {
          width: 100%;
          padding: 11px;
          border: 1px solid #d9e1ec;
          border-radius: 9px;
          background: #fff;
          font: inherit;
          min-width: 0;
        }

        .bank-alert {
          padding: 11px 14px;
          background: #eff6ff;
          color: #1d4ed8;
          border-radius: 9px;
          margin: 12px 0;
        }

        .bank-alert.error {
          background: #fff1f2;
          color: #be123c;
        }

        .bank-table-wrap {
          overflow-x: auto;
          width: 100%;
          -webkit-overflow-scrolling: touch;
        }

        .bank-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .bank-table th,
        .bank-table td {
          padding: 12px;
          border-bottom: 1px solid #edf1f6;
          text-align: left;
        }

        .bank-table th {
          background: #fafbfd;
          color: #65748b;
        }

        .bank-empty {
          text-align: center;
          color: #718096;
          padding: 25px;
        }

        .bank-balance {
          color: #15803d;
          font-weight: 700;
        }

        .bank-receipt {
          background: #fff;
          border: 1px solid #d9e1ec;
          padding: 24px;
          border-radius: 12px;
          max-width: 760px;
          margin: 20px auto;
        }

        .bank-receipt h2,
        .bank-receipt h3 {
          text-align: center;
          margin: 4px;
        }

        .bank-receipt p {
          margin: 8px 0;
        }

        .bank-receipt-total {
          font-weight: 800;
          font-size: 20px;
          text-align: center;
          margin: 20px 0;
        }

        @media(max-width:900px) {
          .bank-sidebar {
            width: 215px;
          }

          .bank-content {
            padding: 20px;
          }

          .bank-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media(max-width:620px) {
          .bank-shell {
            display: block;
          }

          .bank-sidebar {
            position: fixed;
            top: 0;
            left: 0;
            width: min(280px, 85vw);
            height: 100vh;
            height: 100dvh;
            transform: translateX(-105%);
            visibility: hidden;
            transition: transform .25s ease, visibility .25s ease;
            padding: 20px 15px;
          }

          .bank-sidebar.bank-sidebar-open {
            transform: translateX(0);
            visibility: visible;
            box-shadow: 8px 0 30px #0003;
          }

          .bank-brand {
            font-size: 18px;
            padding-bottom: 20px;
          }

          .bank-close {
            display: block;
            background: #263a61;
            color: #fff;
          }

          .bank-overlay {
            display: block;
            position: fixed;
            inset: 0;
            width: 100%;
            height: 100%;
            background: #0007;
            border: 0;
            z-index: 250;
          }

          .bank-menu-toggle {
            display: block;
            background: #14213d;
            color: #fff;
            font-size: 21px;
            width: 38px;
            height: 38px;
            padding: 0;
          }

          .bank-topbar {
            height: 62px;
            padding: 0 10px;
            gap: 7px;
          }

          .bank-header-left,
          .bank-header-right {
            gap: 7px;
          }

          .bank-header-left strong {
            font-size: 14px;
          }

          .bank-admin-link {
            gap: 5px;
          }

          .bank-admin-link img,
          .bank-avatar-fallback {
            width: 33px;
            height: 33px;
          }

          .bank-admin-link strong {
            font-size: 12px;
            max-width: 65px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .bank-logout {
            font-size: 12px;
            padding: 7px 8px;
          }

          .bank-content {
            padding: 15px;
          }

          .bank-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .bank-card,
          .bank-panel {
            padding: 14px;
          }

          .bank-stat-value {
            font-size: 21px;
          }

          .bank-form-grid {
            grid-template-columns: 1fr;
          }

          .bank-page-title {
            font-size: 22px;
          }
        }

        @media(max-width:380px) {
          .bank-admin-link strong {
            display: none;
          }

          .bank-content {
            padding: 12px;
          }

          .bank-stat-value {
            font-size: 18px;
          }
        }

        @media print {
          body * {
            visibility: hidden !important;
          }

          .bank-print-area,
          .bank-print-area * {
            visibility: visible !important;
          }

          .bank-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            border: 0 !important;
            box-shadow: none !important;
          }

          .bank-no-print {
            display: none !important;
          }
        }
      `}</style>

    </div>
  );
}
