
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { bankSupabase } from '@/lib/bank-supabase';

export default function BankProfilePage() {
  const [loading, setLoading] = useState(true);

  const [adminName, setAdminName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data: userData, error: userError } =
        await bankSupabase.auth.getUser();

      if (userError || !userData.user) {
        setLoading(false);
        return;
      }

      setAdminEmail(userData.user.email || '');

      const { data: profile, error } = await bankSupabase
        .from('admin_profiles')
        .select('full_name, avatar_url')
        .eq('id', userData.user.id)
        .maybeSingle();

      if (!error && profile) {
        setAdminName(profile.full_name || 'Admin');
        setAvatar(profile.avatar_url || '');
      }

      setLoading(false);
    }

    loadProfile();
  }, []);

  async function updateEmail() {
    setEmailMessage('');

    const email = newEmail.trim().toLowerCase();

    if (!email || !emailPassword) {
      setEmailMessage('সবগুলো ঘর পূরণ করুন।');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailMessage('সঠিক Email Address লিখুন।');
      return;
    }

    if (email === adminEmail.toLowerCase()) {
      setEmailMessage('নতুন Email আগের Email থেকে আলাদা হতে হবে।');
      return;
    }

    setEmailLoading(true);

    try {
      const { data, error } = await bankSupabase.auth.getUser();

      if (error || !data.user?.email) {
        throw new Error('Admin Account যাচাই করা যায়নি।');
      }

      const { error: loginError } =
        await bankSupabase.auth.signInWithPassword({
          email: data.user.email,
          password: emailPassword,
        });

      if (loginError) {
        throw new Error('বর্তমান Password সঠিক নয়।');
      }

      const { error: updateError } =
        await bankSupabase.auth.updateUser({
          email,
        });

      if (updateError) {
        throw new Error(updateError.message);
      }

      setEmailMessage(
        'নতুন Email-এ Confirmation Link পাঠানো হয়েছে। Link অনুসরণ করে পরিবর্তন নিশ্চিত করুন।'
      );

      setNewEmail('');
      setEmailPassword('');

    } catch (error: any) {
      setEmailMessage(error.message || 'Email পরিবর্তন করা যায়নি।');
    } finally {
      setEmailLoading(false);
    }
  }

  async function updatePassword() {
    setPasswordMessage('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage('সবগুলো ঘর পূরণ করুন।');
      return;
    }

    const strong =
      newPassword.length >= 8 &&
      /[A-Z]/.test(newPassword) &&
      /[a-z]/.test(newPassword) &&
      /[0-9]/.test(newPassword) &&
      /[^A-Za-z0-9]/.test(newPassword);

    if (!strong) {
      setPasswordMessage(
        'Strong Password দিন: ৮ অক্ষর, বড় ও ছোট হাতের অক্ষর, সংখ্যা এবং Special Character।'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage('নতুন Password দুটি মিলছে না।');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage('নতুন Password আগের Password থেকে আলাদা হতে হবে।');
      return;
    }

    setPasswordLoading(true);

    try {
      const { data, error } = await bankSupabase.auth.getUser();

      if (error || !data.user?.email) {
        throw new Error('Admin Account যাচাই করা যায়নি।');
      }

      const { error: loginError } =
        await bankSupabase.auth.signInWithPassword({
          email: data.user.email,
          password: currentPassword,
        });

      if (loginError) {
        throw new Error('বর্তমান Password সঠিক নয়।');
      }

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

  const passwordStrength = (() => {
    if (!newPassword) return 'none';

    const score = [
      newPassword.length >= 8,
      /[A-Z]/.test(newPassword),
      /[a-z]/.test(newPassword),
      /[0-9]/.test(newPassword),
      /[^A-Za-z0-9]/.test(newPassword),
    ].filter(Boolean).length;

    if (score === 5) return 'STRONG';
    if (score >= 3) return 'MEDIUM';
    return 'LOW';
  })();

  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px 14px',
    border: '1px solid #d9e1ec',
    borderRadius: '9px',
    fontSize: '14px',
    outline: 'none',
    background: '#fff',
  };

  const buttonStyle: React.CSSProperties = {
    border: 'none',
    borderRadius: '9px',
    padding: '12px 20px',
    background: '#2563eb',
    color: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
    fontSize: '14px',
  };

  if (loading) {
    return (
      <div className="bank-loading">
        Profile লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '25px',
      }}>
        <div>
          <h1 style={{
            fontSize: '26px',
            fontWeight: 800,
            color: '#172554',
            margin: 0,
          }}>
            Bank Profile Management
          </h1>

          <p style={{
            color: '#718096',
            margin: '6px 0 0',
          }}>
            Admin-এর Account Security এবং Profile Information
          </p>
        </div>

        <Link
          href="/bank/dashboard"
          style={{
            textDecoration: 'none',
            background: '#eaf0fb',
            color: '#203657',
            padding: '11px 17px',
            borderRadius: '9px',
            fontWeight: 600,
          }}
        >
          ← Dashboard
        </Link>
      </div>

      {/* Existing Admin Profile */}
      <section style={panelStyle}>
        <h2 style={headingStyle}>Admin Profile</h2>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}>
          {avatar ? (
            <img
              src={avatar}
              alt="Admin Profile"
              style={{
                width: '95px',
                height: '95px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #e2e8f0',
              }}
            />
          ) : (
            <div style={{
              width: '95px',
              height: '95px',
              borderRadius: '50%',
              background: '#e2e8f0',
              display: 'grid',
              placeItems: 'center',
              fontSize: '40px',
            }}>
              👤
            </div>
          )}

          <div>
            <div style={{ color: '#64748b', fontSize: '13px' }}>
              Admin Name
            </div>

            <div style={{
              fontSize: '21px',
              fontWeight: 800,
              color: '#172554',
              marginTop: '5px',
            }}>
              {adminName}
            </div>

            <div style={{
              color: '#64748b',
              fontSize: '13px',
              marginTop: '7px',
            }}>
              Existing Admin Account
            </div>
          </div>
        </div>

        <div style={{
          background: '#eff6ff',
          padding: '13px',
          borderRadius: '9px',
          color: '#1e40af',
          fontSize: '13px',
        }}>
          এই পেজে আগের Admin Profile ব্যবহার করা হচ্ছে।
          নতুন কোনো Profile তৈরি করা হচ্ছে না।
        </div>
      </section>

      {/* Change Email */}
      <section style={panelStyle}>
        <h2 style={headingStyle}>Login Email পরিবর্তন</h2>

        <div style={{
          background: '#eff6ff',
          color: '#1e40af',
          padding: '13px',
          borderRadius: '9px',
          marginBottom: '18px',
          fontSize: '14px',
          wordBreak: 'break-word',
        }}>
          <strong>বর্তমান Email:</strong>
          <div style={{ marginTop: '5px' }}>
            {adminEmail || 'Email পাওয়া যায়নি'}
          </div>
        </div>

        <div style={fieldStyle}>
          <label>নতুন Email Address</label>
          <input
            type="email"
            value={newEmail}
            onChange={e => setNewEmail(e.target.value)}
            placeholder="Enter new email"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>বর্তমান Password</label>
          <input
            type="password"
            value={emailPassword}
            onChange={e => setEmailPassword(e.target.value)}
            placeholder="Enter current password"
            autoComplete="current-password"
            style={inputStyle}
          />
        </div>

        {emailMessage && (
          <div style={{
            ...messageStyle,
            background: emailMessage.includes('Confirmation Link')
              ? '#dcfce7'
              : '#fee2e2',
            color: emailMessage.includes('Confirmation Link')
              ? '#166534'
              : '#991b1b',
          }}>
            {emailMessage}
          </div>
        )}

        <button
          onClick={updateEmail}
          disabled={emailLoading}
          style={{
            ...buttonStyle,
            opacity: emailLoading ? 0.6 : 1,
          }}
        >
          {emailLoading ? 'Updating...' : 'Update Email'}
        </button>
      </section>

      {/* Change Password */}
      <section style={panelStyle}>
        <h2 style={headingStyle}>Login Password পরিবর্তন</h2>

        <div style={fieldStyle}>
          <label>বর্তমান Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            autoComplete="current-password"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>নতুন Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder="New Password"
            autoComplete="new-password"
            style={inputStyle}
          />
        </div>

        {newPassword && (
          <div style={{
            fontWeight: 800,
            fontSize: '13px',
            marginBottom: '15px',
            color: passwordStrength === 'STRONG'
              ? '#15803d'
              : passwordStrength === 'MEDIUM'
              ? '#d97706'
              : '#dc2626',
          }}>
            Password Strength: {passwordStrength}
          </div>
        )}

        <div style={fieldStyle}>
          <label>নতুন Password নিশ্চিত করুন</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Confirm New Password"
            autoComplete="new-password"
            style={inputStyle}
          />
        </div>

        {passwordMessage && (
          <div style={{
            ...messageStyle,
            background: passwordMessage.includes('সফলভাবে')
              ? '#dcfce7'
              : '#fee2e2',
            color: passwordMessage.includes('সফলভাবে')
              ? '#166534'
              : '#991b1b',
          }}>
            {passwordMessage}
          </div>
        )}

        <button
          onClick={updatePassword}
          disabled={
            passwordLoading ||
            passwordStrength !== 'STRONG'
          }
          style={{
            ...buttonStyle,
            background: passwordStrength === 'STRONG'
              ? '#15803d'
              : '#94a3b8',
            opacity: passwordLoading ? 0.6 : 1,
          }}
        >
          {passwordLoading ? 'Updating...' : 'Update Password'}
        </button>
      </section>

    </div>
  );
}

const panelStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e8edf4',
  borderRadius: '15px',
  padding: '22px',
  marginBottom: '22px',
  boxShadow: '0 3px 14px rgba(28,49,80,0.04)',
};

const headingStyle: React.CSSProperties = {
  fontSize: '19px',
  fontWeight: 800,
  color: '#172033',
  margin: '0 0 20px',
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '7px',
  marginBottom: '17px',
  fontSize: '14px',
  fontWeight: 700,
  color: '#334155',
};

const messageStyle: React.CSSProperties = {
  padding: '12px',
  borderRadius: '9px',
  marginBottom: '15px',
  fontSize: '13px',
  fontWeight: 700,
};
