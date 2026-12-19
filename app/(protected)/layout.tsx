
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { ReactNode } from 'react';

const links: [string, string, string][] = [
  ['/dashboard', '▦', 'ড্যাশবোর্ড'],
  ['/students/new', '＋', 'শিক্ষার্থী যোগ'],
  ['/students', '♙', 'শিক্ষার্থী তালিকা'],
  ['/subjects', '∑', 'Honours Subject Management'],
  ['/payments', '৳', 'পেমেন্ট ও আয়'],
  ['/payment-list', '▤', 'Payment List'],
  ['/due/add', '＋', 'Add Due'],
  ['/dues', '!', 'বকেয়া তালিকা'],
  ['/sms', '✉', 'SMS পাঠান'],
  ['/bank/login', '🏦', 'Bank'],
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const path = usePathname();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [adminName, setAdminName] = useState('Admin');
  const [adminAvatar, setAdminAvatar] = useState('');

  const [greeting, setGreeting] = useState('Good Morning');
  const [greetingColor, setGreetingColor] = useState('#eab308');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // পেজ পরিবর্তন হলে Mobile Menu বন্ধ হবে
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [path]);

  // Mobile Menu খোলা থাকলে body scroll বন্ধ
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // সময় অনুযায়ী Greeting ও Color
  function updateGreeting() {
    const hour = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: 'numeric',
        hour12: false,
      }).format(new Date())
    );

    if (hour >= 5 && hour < 12) {
      setGreeting('Good Morning');
      setGreetingColor('#eab308');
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
  }

  // Admin Profile Load
  async function loadAdminProfile(userId: string, user: any) {
    const { data, error } = await supabase
      .from('admin_profiles')
      .select('full_name, avatar_url')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Admin profile error:', error);
      return;
    }

    if (data) {
      setAdminName(data.full_name || 'Admin');
      setAdminAvatar(data.avatar_url || '');
      return;
    }

    const name =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      'Admin';

    const { error: insertError } = await supabase
      .from('admin_profiles')
      .insert({
        id: userId,
        full_name: name,
      });

    if (insertError) {
      console.error('Profile create error:', insertError);
    }

    setAdminName(name);
  }

  // Session Verification
  useEffect(() => {
    let active = true;

    async function verifySession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setAuthorized(false);
        setChecking(false);
        window.location.replace('/login');
        return;
      }

      setAuthorized(true);

      await loadAdminProfile(
        data.session.user.id,
        data.session.user
      );

      if (!active) return;

      setChecking(false);
    }

    verifySession();

    function handlePageShow() {
      verifySession();
    }

    function handleProfileUpdate() {
      verifySession();
    }

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener(
      'admin-profile-updated',
      handleProfileUpdate
    );

    return () => {
      active = false;
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener(
        'admin-profile-updated',
        handleProfileUpdate
      );
    };
  }, []);

  // প্রতি মিনিটে Greeting Update
  useEffect(() => {
    updateGreeting();

    const timer = window.setInterval(() => {
      updateGreeting();
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  // Logout
  async function logout() {
    if (loggingOut) return;

    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('Logout হয়নি: ' + error.message);
      setLoggingOut(false);
      return;
    }

    window.location.replace('/login');
  }

  if (checking || !authorized) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        অপেক্ষা করুন...
      </div>
    );
  }

  return (
    <div className="shell">

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-overlay"
          aria-label="Close menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar ${
          mobileMenuOpen ? 'sidebar-open' : ''
        }`}
      >
        <div className="brand">
          <span>🎓 কোচিং ম্যানেজমেন্ট</span>

          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        <nav className="nav">
          {links.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              className={
                path === href || path.startsWith(href + '/')
                  ? 'active'
                  : ''
              }
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        <div
          style={{
            marginTop: 30,
            padding: '0 12px',
            fontSize: 12,
            color: '#aab9d2',
          }}
        >
          Mathematics • 1st Year • 2nd Year • Honours
        </div>
      </aside>

      {/* Main */}
      <div className="main">

        {/* Header */}
        <header className="topbar">

          <div className="header-left">

            {/* Mobile Hamburger */}
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              ☰
            </button>

            <strong
              className="greeting"
              style={{ color: greetingColor }}
            >
              {greeting}!
            </strong>
          </div>

          {/* Admin Profile */}
          <div className="header-right">

            <Link
              href="/profile"
              className="admin-profile"
            >
              {adminAvatar ? (
                <img
                  src={adminAvatar}
                  alt="Admin Profile"
                  className="admin-avatar"
                />
              ) : (
                <div className="admin-avatar-placeholder">
                  👤
                </div>
              )}

              <strong className="admin-name">
                {adminName}
              </strong>
            </Link>

            <button
              className="btn secondary logout-btn"
              onClick={logout}
              disabled={loggingOut}
            >
              {loggingOut ? 'অপেক্ষা করুন...' : 'লগআউট'}
            </button>

          </div>
        </header>

        {/* Page Content */}
        <div className="content">
          {children}
        </div>

      </div>
    </div>
  );
}
