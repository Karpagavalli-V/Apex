import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  KeyRound,
  Lock,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Save,
  Eye,
  EyeOff,
  Shield,
  CreditCard,
  Building,
  Mail,
  Phone,
  Calendar,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';
import { formatPaiseToINR, formatDate, maskAccountNumber } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

export const ProfilePage = () => {
  const { user, updateUser, logout } = useAuth();
  const { accounts } = useOutletContext() || { accounts: [] };

  const [activeTab, setActiveTab] = useState('personal'); // 'personal' | 'security' | 'pin' | 'accounts'

  // Personal Details Form State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || user?.phone || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // Password Change Form State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  // UPI Transaction PIN State
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinSaving, setPinSaving] = useState(false);
  const [pinMessage, setPinMessage] = useState(null);
  const [pinError, setPinError] = useState(null);

  // Copy Feedback
  const [copiedField, setCopiedField] = useState(null);

  // Sync state when user changes
  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhoneNumber(user.phone_number || user.phone || '');
    }
  }, [user]);

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  // Password Validation Rules
  const passwordCriteria = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    special: /[@$!%*#?&]/.test(newPassword),
  };
  const isPasswordValid = Object.values(passwordCriteria).every(Boolean) && newPassword === confirmPassword;

  // Personal Details Submit
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setProfileError('Full name cannot be empty.');
      return;
    }

    try {
      setProfileSaving(true);
      setProfileError(null);
      setProfileMessage(null);

      const res = await authService.updateProfile({
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
      });

      const updatedUser = res?.data?.user || res?.user || {
        ...user,
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
      };

      updateUser(updatedUser);
      setProfileMessage('Profile details updated successfully!');
      setTimeout(() => setProfileMessage(null), 4000);
    } catch (err) {
      console.error('Update profile error:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to update profile details.';
      setProfileError(errMsg);
    } finally {
      setProfileSaving(false);
    }
  };

  // Password Change Submit
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!isPasswordValid) {
      setPasswordError('Please meet all password security requirements and confirm accurately.');
      return;
    }

    try {
      setPasswordSaving(true);
      setPasswordError(null);
      setPasswordMessage(null);

      const res = await authService.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
      });

      setPasswordMessage(res?.message || 'Password updated successfully! Please use your new password next time.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordMessage(null), 5000);
    } catch (err) {
      console.error('Change password error:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to update password. Please check your current password.';
      setPasswordError(errMsg);
    } finally {
      setPasswordSaving(false);
    }
  };

  // UPI PIN Submit
  const handleSetTransactionPin = async (e) => {
    e.preventDefault();
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setPinError('Transaction PIN must be exactly 4 numeric digits.');
      return;
    }
    if (pin !== confirmPin) {
      setPinError('PIN and confirmation PIN do not match.');
      return;
    }

    try {
      setPinSaving(true);
      setPinError(null);
      setPinMessage(null);

      const res = await authService.setTransactionPin({
        pin,
        confirm_pin: confirmPin,
      });

      setPinMessage(res?.message || '4-Digit UPI Transaction PIN updated successfully!');
      setPin('');
      setConfirmPin('');
      setTimeout(() => setPinMessage(null), 4000);
    } catch (err) {
      console.error('Set PIN error:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to configure transaction PIN.';
      setPinError(errMsg);
    } finally {
      setPinSaving(false);
    }
  };

  const apexPayId = user?.apex_pay_id || (user?.username ? `${user.username.toLowerCase()}@apex` : '');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Link to="/dashboard" className="hover:text-brand-600 transition-colors">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-slate-800">Profile & Security</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Account & Security Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage your personal banking profile, credentials, UPI Transaction PIN, and active security protocols.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/ai-assistant"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-semibold hover:bg-violet-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-600" />
            Ask Financial Assistant
          </Link>
        </div>
      </div>

      {/* Hero Profile Identity Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-[#0e1e38] to-brand-950 border border-white/10 shadow-xl p-6 sm:p-8 text-white">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Avatar and Primary Identity */}
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-brand-400 via-brand-600 to-indigo-700 p-1 shadow-2xl shadow-brand-500/30">
                <div className="w-full h-full rounded-[14px] bg-slate-900/90 flex items-center justify-center text-3xl sm:text-4xl font-black text-white tracking-wider">
                  {user?.full_name?.charAt(0).toUpperCase() || user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-white shadow-sm">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {user?.full_name || user?.username || 'Apex Customer'}
                </h2>
                <Badge variant={user?.role === 'admin' ? 'admin' : 'customer'} size="sm">
                  {user?.role === 'admin' ? 'Bank Administrator' : 'Verified Customer'}
                </Badge>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" />
                  Tier 1 KYC Verified
                </span>
              </div>

              <p className="text-xs text-slate-300 font-mono flex items-center gap-2">
                <span>@{user?.username}</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-400">Customer ID:</span>
                <span className="text-brand-300 font-bold">{user?.user_id?.slice(0, 12) || 'APEX-USER'}</span>
              </p>

              {/* UPI and Phone Quick Chips */}
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => handleCopy(apexPayId, 'apex_pay_id')}
                  className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-2.5 py-1 text-xs font-mono text-brand-200 transition-all"
                  title="Click to copy Apex Pay ID"
                >
                  <Sparkles className="w-3 h-3 text-brand-400" />
                  <span>{apexPayId}</span>
                  {copiedField === 'apex_pay_id' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>

                <div className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-300">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>{user?.email}</span>
                </div>

                {user?.phone_number && (
                  <div className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-300">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{user.phone_number}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Pill */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 md:min-w-[220px] backdrop-blur-sm">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-2">
              Security Overview
            </div>
            <div className="space-y-1.5 text-xs text-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">2FA / UPI PIN:</span>
                <span className="font-semibold text-emerald-400">Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Active Accounts:</span>
                <span className="font-semibold text-brand-300">{accounts?.length || 1} Linked</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Session Guard:</span>
                <span className="font-semibold text-emerald-400">Protected</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation Navigation Bar */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-1" aria-label="Tabs">
          {[
            { id: 'personal', name: 'Personal Details', icon: User },
            { id: 'security', name: 'Security & Password', icon: KeyRound },
            { id: 'pin', name: 'UPI Transaction PIN', icon: Smartphone },
            { id: 'accounts', name: 'Linked Accounts & Audit', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-brand-50 text-brand-700 shadow-sm border border-brand-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: Personal Details */}
      {activeTab === 'personal' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
            <p className="text-xs text-slate-500 mt-1">
              Update your personal identity information. Core credentials like email and username are protected and linked to your KYC record.
            </p>
          </div>

          {profileMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{profileMessage}</span>
            </div>
          )}

          {profileError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full legal name"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-medium"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Matches your official government identification documents.
                </p>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-medium"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Used for transaction alerts and SMS verification notices.
                </p>
              </div>

              {/* Email Address (Immutable) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Email Address
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Verified
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-100 border border-slate-200/80 rounded-xl text-slate-500 cursor-not-allowed font-medium"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Primary banking email cannot be altered directly for KYC security.
                </p>
              </div>

              {/* Username (Immutable) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Username
                  </label>
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    Permanent
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <span className="text-sm font-bold">@</span>
                  </div>
                  <input
                    type="text"
                    disabled
                    value={user?.username || ''}
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-100 border border-slate-200/80 rounded-xl text-slate-500 cursor-not-allowed font-mono font-medium"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Assigned username used for sign in and internal banking ledger identity.
                </p>
              </div>

              {/* Apex Pay ID */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Apex Pay Virtual ID (VPA)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-500">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      readOnly
                      value={apexPayId}
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-brand-50/50 border border-brand-200 rounded-xl text-brand-800 font-mono font-semibold"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(apexPayId, 'apex_vpa')}
                    className="px-3 py-2.5 text-xs"
                  >
                    {copiedField === 'apex_vpa' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-600" />
                    )}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Share this virtual payment address to receive instant funds from other Apex users.
                </p>
              </div>

              {/* Account Role & Tier */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Account Classification
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled
                    value={`${user?.role === 'admin' ? 'Administrator' : 'Standard Customer'} • Tier 1 KYC Approved`}
                    className="w-full px-4 py-2.5 text-sm bg-slate-100 border border-slate-200/80 rounded-xl text-slate-700 font-medium cursor-not-allowed"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Full permissions enabled: Instant UPI transfers, Fixed Deposits, Cash withdrawals.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <Button
                type="submit"
                variant="primary"
                disabled={profileSaving}
                icon={Save}
                className="w-full sm:w-auto px-6 py-2.5"
              >
                {profileSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Security & Password */}
      {activeTab === 'security' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900">Password & Authentication</h3>
            <p className="text-xs text-slate-500 mt-1">
              Ensure your banking account is protected by updating your secret password periodically.
            </p>
          </div>

          {passwordMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{passwordMessage}</span>
            </div>
          )}

          {passwordError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-6 max-w-2xl">
            {/* Current Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Current Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showOldPassword ? 'text' : 'password'}
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter your existing password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showOldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password to verify"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-mono"
                />
              </div>
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Passwords do not match.
                </p>
              )}
            </div>

            {/* Password Security Criteria List */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Password Security Checklist:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className={`flex items-center gap-1.5 ${passwordCriteria.length ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                  {passwordCriteria.length ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full border border-slate-300" />}
                  <span>At least 8 characters</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordCriteria.upper ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                  {passwordCriteria.upper ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full border border-slate-300" />}
                  <span>1 uppercase letter (A-Z)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordCriteria.lower ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                  {passwordCriteria.lower ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full border border-slate-300" />}
                  <span>1 lowercase letter (a-z)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordCriteria.number ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                  {passwordCriteria.number ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full border border-slate-300" />}
                  <span>1 numeric digit (0-9)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordCriteria.special ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                  {passwordCriteria.special ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full border border-slate-300" />}
                  <span>1 special symbol (@$!%*#?&)</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                disabled={passwordSaving || !isPasswordValid}
                icon={KeyRound}
                className="w-full sm:w-auto px-6 py-2.5"
              >
                {passwordSaving ? 'Updating Password...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: UPI Transaction PIN */}
      {activeTab === 'pin' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900">4-Digit UPI Transaction PIN</h3>
            <p className="text-xs text-slate-500 mt-1">
              Your 4-digit UPI PIN is required to authorize instant inter-bank transfers and banking operations. Never share your PIN with anyone.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200/80 text-brand-900 text-xs flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Banking Grade Cryptographic Protection</p>
              <p className="mt-0.5 text-brand-700 leading-relaxed">
                Apex Bank hashes all UPI PINs using isolated salted PBKDF2/Bcrypt digests. Bank employees and automated systems never have visibility into your plain PIN.
              </p>
            </div>
          </div>

          {pinMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{pinMessage}</span>
            </div>
          )}

          {pinError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{pinError}</span>
            </div>
          )}

          <form onSubmit={handleSetTransactionPin} className="space-y-6 max-w-lg">
            {/* New 4-digit PIN */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                New 4-Digit UPI PIN <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  required
                  maxLength={4}
                  pattern="\d{4}"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setPin(val);
                  }}
                  placeholder="••••"
                  className="w-full text-center tracking-[1em] text-2xl font-bold py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 font-mono transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center mt-1.5">
                Enter a 4-digit numeric code. Avoid common sequences like 1234 or 0000.
              </p>
            </div>

            {/* Confirm 4-digit PIN */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Confirm 4-Digit UPI PIN <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPin ? 'text' : 'password'}
                required
                maxLength={4}
                pattern="\d{4}"
                inputMode="numeric"
                value={confirmPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setConfirmPin(val);
                }}
                placeholder="••••"
                className="w-full text-center tracking-[1em] text-2xl font-bold py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 font-mono transition-all"
              />
              {confirmPin && pin !== confirmPin && (
                <p className="text-[11px] text-rose-600 text-center mt-1.5 font-semibold">
                  PIN codes do not match.
                </p>
              )}
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                disabled={pinSaving || pin.length !== 4 || pin !== confirmPin}
                icon={Smartphone}
                className="w-full py-3"
              >
                {pinSaving ? 'Configuring PIN...' : 'Save & Activate UPI PIN'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: Linked Accounts & Security Audit */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          {/* Linked Bank Accounts Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Linked Bank Accounts</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Active checking, savings, and investment accounts tied to your customer ID.
                </p>
              </div>
              <Link
                to="/accounts"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
              >
                Manage Accounts <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts && accounts.length > 0 ? (
                accounts.map((acct) => (
                  <div
                    key={acct.account_number}
                    className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200/80 flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-700">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            {acct.account_type || 'Savings'} Account
                          </p>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">
                            {acct.account_number}
                          </p>
                        </div>
                      </div>
                      <Badge variant="active" size="sm">
                        Active
                      </Badge>
                    </div>

                    <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Available Balance</span>
                        <p className="text-base font-extrabold text-slate-900">
                          {formatPaiseToINR(acct.balance_paise)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">IFSC Code</span>
                        <p className="text-xs font-mono font-semibold text-slate-700">
                          {acct.ifsc_code || 'APEX0001001'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-8 text-slate-400 text-sm">
                  No accounts linked yet. Click "Manage Accounts" to open your primary checking or savings account.
                </div>
              )}
            </div>
          </div>

          {/* Security & Audit Information */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">Security & Session Audit</h3>
              <p className="text-xs text-slate-500 mt-1">
                Real-time snapshot of the cryptographic controls governing your current online session.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Session Token
                </span>
                <p className="text-sm font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-brand-600" />
                  JWT Bearer (Signed)
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Encrypted using SHA-256 HMAC secret with automatic session invalidation.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Database Protection
                </span>
                <p className="text-sm font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-emerald-600" />
                  MongoDB Atlas Replica
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Encrypted at rest with TLS v1.3 in-transit network enforcement.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Credentials Encryption
                </span>
                <p className="text-sm font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-violet-600" />
                  Bcrypt Salted Hash
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  12-round salted key derivation preventing rainbow-table attacks.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                Need to end all sessions? Signing out clears your local tokens immediately.
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={logout}
                className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                Sign Out Everywhere
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
