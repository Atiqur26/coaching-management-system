
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function AdminProfile() {
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');

  const [newEmail, setNewEmail] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] =
    useState<'success' | 'error'>('success');

  function showMessage(
    text: string,
    type: 'success' | 'error'
  ) {
    setMessage(text);
    setMessageType(type);
  }

  // Load profile
  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
          window.location.replace('/login');
          return;
        }

        setUserId(user.id);
        setEmail(user.email || '');

        const { data, error } = await supabase
          .from('admin_profiles')
          .select('full_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setName(data.full_name || '');
          setAvatar(data.avatar_url || '');
        } else {
          const defaultName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            'Admin';

          setName(defaultName);

          const { error: insertError } = await supabase
            .from('admin_profiles')
            .insert({
              id: user.id,
              full_name: defaultName,
            });

          if (insertError) throw insertError;
        }
      } catch (error: any) {
        showMessage(
          error.message || 'Profile লোড করা যায়নি।',
          'error'
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  // Selected image preview
  useEffect(() => {
    if (!selectedFile) {
      setPreview('');
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  // Password strength
  const strength = [
    newPassword.length >= 8,
    /[A-Z]/.test(newPassword),
    /[a-z]/.test(newPassword),
    /[0-9]/.test(newPassword),
    /[^A-Za-z0-9]/.test(newPassword),
  ].filter(Boolean).length;

  const strengthText =
    newPassword.length < 8 || strength <= 2
      ? 'LOW'
      : strength <= 4
        ? 'MEDIUM'
        : 'STRONG';

  const strengthColor =
    strengthText === 'LOW'
      ? '#dc2626'
      : strengthText === 'MEDIUM'
        ? '#eab308'
        : '#16a34a';

  // Save profile and picture
  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId) return;

    if (!name.trim()) {
      showMessage('Admin-এর নাম লিখুন।', 'error');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let avatarUrl = avatar;

      if (selectedFile) {
        if (!selectedFile.type.startsWith('image/')) {
          throw new Error('শুধু Image ফাইল Upload করা যাবে।');
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
          throw new Error('ছবির সাইজ সর্বোচ্চ 5 MB হতে পারবে।');
        }

        const extension =
          selectedFile.name.split('.').pop()?.toLowerCase() || 'jpg';

        const filePath = `${userId}/${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from('admin-avatars')
          .upload(filePath, selectedFile, {
            upsert: true,
            contentType: selectedFile.type,
          });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from('admin-avatars')
          .getPublicUrl(filePath);

        avatarUrl = publicData.publicUrl;
      }

      const { error } = await supabase
        .from('admin_profiles')
        .upsert({
          id: userId,
          full_name: name.trim(),
          avatar_url: avatarUrl || null,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      setAvatar(avatarUrl);
      setSelectedFile(null);

      window.dispatchEvent(
        new Event('admin-profile-updated')
      );

      showMessage('Admin Profile সফলভাবে আপডেট হয়েছে।', 'success');
    } catch (error: any) {
      showMessage(
        error.message || 'Profile আপডেট করা যায়নি।',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  // Update email without OTP
  async function updateEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const cleanEmail = newEmail.trim().toLowerCase();

    if (!cleanEmail) {
      showMessage('নতুন Email লিখুন।', 'error');
      return;
    }

    if (cleanEmail === email.toLowerCase()) {
      showMessage('নতুন Email বর্তমান Email-এর মতোই।', 'error');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const { error } = await supabase.auth.updateUser({
        email: cleanEmail,
      });

      if (error) throw error;

      setNewEmail('');

      showMessage(
        'Email পরিবর্তনের অনুরোধ গ্রহণ করা হয়েছে। Supabase Email Confirmation চালু থাকলে নতুন Email-এর Confirmation Link ব্যবহার করতে হবে।',
        'success'
      );
    } catch (error: any) {
      showMessage(
        error.message || 'Email পরিবর্তন করা যায়নি।',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  // Change password without OTP
  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!currentPassword) {
      showMessage('বর্তমান Password লিখুন।', 'error');
      return;
    }

    if (newPassword.length < 8) {
      showMessage('নতুন Password কমপক্ষে ৮ অক্ষরের হতে হবে।', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage('নতুন Password ও Confirm Password মিলছে না।', 'error');
      return;
    }

    if (currentPassword === newPassword) {
      showMessage('নতুন Password বর্তমান Password-এর মতো হতে পারবে না।', 'error');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      // Verify current password
      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email,
          password: currentPassword,
        });

      if (verifyError) {
        throw new Error('বর্তমান Password সঠিক নয়।');
      }

      // Update password
      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) throw updateError;

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);

      showMessage('Password সফলভাবে পরিবর্তন হয়েছে।', 'success');
    } catch (error: any) {
      showMessage(
        error.message || 'Password পরিবর্তন করা যায়নি।',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        Profile লোড হচ্ছে...
      </div>
    );
  }

  const passwordInputStyle = {
    width: '100%',
    boxSizing: 'border-box' as const,
    padding: '12px',
    paddingRight: '48px',
  };

  function passwordField(
    label: string,
    value: string,
    setValue: (value: string) => void,
    visible: boolean,
    setVisible: (value: boolean) => void,
    placeholder: string
  ) {
    return (
      <div className="field" style={{ marginTop: 15 }}>
        <label>{label}</label>
        <div style={{ position: 'relative' }}>
          <input
            type={visible ? 'text' : 'password'}
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={placeholder}
            style={passwordInputStyle}
            required
            minLength={label === 'বর্তমান Password' ? undefined : 8}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            style={{
              position: 'absolute',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              border: 0,
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 18,
            }}
          >
            {visible ? '🙈' : '👁️'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="pagehead">
        <div>
          <h1>Admin Profile Management</h1>
          <div className="muted">
            Admin-এর ব্যক্তিগত তথ্য ও Account Security
          </div>
        </div>

        <Link href="/dashboard" className="btn secondary">
          ← Dashboard
        </Link>
      </div>

      {message && (
        <div
          className="notice"
          style={{
            marginBottom: 18,
            padding: 12,
            borderRadius: 8,
            background:
              messageType === 'success' ? '#dcfce7' : '#fee2e2',
            color:
              messageType === 'success' ? '#166534' : '#991b1b',
          }}
        >
          {message}
        </div>
      )}

      {/* Profile Information */}
      <form className="panel section" onSubmit={saveProfile}>
        <h2 style={{ fontSize: 20, marginTop: 0 }}>
          Admin Profile
        </h2>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            marginBottom: 20,
          }}
        >
          {preview || avatar ? (
            <img
              src={preview || avatar}
              alt="Admin Profile"
              style={{
                width: 100,
                height: 100,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: '50%',
                background: '#e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 42,
              }}
            >
              👤
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: 8 }}>
              Profile Picture
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={e =>
                setSelectedFile(e.target.files?.[0] || null)
              }
            />

            <p className="muted" style={{ fontSize: 12 }}>
              সর্বোচ্চ 5 MB Image Upload করতে পারবেন।
            </p>
          </div>
        </div>

        <div className="field">
          <label>Admin Name</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Admin-এর নাম"
            required
          />
        </div>

        <button
          type="submit"
          className="btn"
          disabled={saving}
          style={{ marginTop: 18 }}
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Email Change */}
      <div className="panel section">
        <h2 style={{ fontSize: 20, marginTop: 0 }}>
          Login Email পরিবর্তন
        </h2>

        <form onSubmit={updateEmail}>
          <div className="field">
            <label>বর্তমান Login Email</label>
            <input type="email" value={email} readOnly />
          </div>

          <div className="field" style={{ marginTop: 15 }}>
            <label>নতুন Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              placeholder="নতুন Email লিখুন"
              required
            />
          </div>

          <button
            type="submit"
            className="btn"
            disabled={saving}
            style={{ marginTop: 15 }}
          >
            {saving ? 'Updating...' : 'Update Email'}
          </button>
        </form>
      </div>

      {/* Password Change */}
      <div className="panel section">
        <h2 style={{ fontSize: 20, marginTop: 0 }}>
          Password পরিবর্তন
        </h2>

        {passwordField(
          'বর্তমান Password',
          currentPassword,
          setCurrentPassword,
          showCurrent,
          setShowCurrent,
          'বর্তমান Password লিখুন'
        )}

        {passwordField(
          'নতুন Password',
          newPassword,
          setNewPassword,
          showNew,
          setShowNew,
          'কমপক্ষে ৮ অক্ষর'
        )}

        {newPassword && (
          <div style={{ marginTop: 12 }}>
            <div
              style={{
                height: 7,
                background: '#e2e8f0',
                borderRadius: 10,
                overflow: 'hidden',
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${(strength / 5) * 100}%`,
                  background: strengthColor,
                  transition: 'width .2s',
                }}
              />
            </div>

            <small style={{ color: strengthColor, fontWeight: 700 }}>
              Password Strength: {strengthText}
            </small>
          </div>
        )}

        {passwordField(
          'নতুন Password নিশ্চিত করুন',
          confirmPassword,
          setConfirmPassword,
          showConfirm,
          setShowConfirm,
          'নতুন Password আবার লিখুন'
        )}

        <button
          type="button"
          className="btn"
          disabled={saving}
          onClick={changePassword as any}
          style={{ marginTop: 18 }}
        >
          {saving ? 'পরিবর্তন হচ্ছে...' : 'Update Password'}
        </button>
      </div>
    </div>
  );
}
