import { DISPLAY_TIME_ZONE } from '../lib/timeZone.js';
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import {
  apiRequest, get2faStatus, setup2fa, verify2faSetup, remove2faDevice,
  disable2fa, regenerateBackupCodes, resetUser2fa,
} from '../lib/api';
import {
  UserCog, Shield, Save, Eye, EyeOff, Plus, Trash2,
  CheckCircle, AlertCircle, RefreshCw, Crown, User, Lock, Edit, X,
  ShieldCheck, ShieldAlert, Smartphone, KeyRound, Copy, Check, Camera, Mail, Download,
} from 'lucide-react';

const ROLE_META = {
  SUPERADMIN: { label: 'Super Admin', color: 'text-rose-500', bg: 'bg-rose-50 border-rose-200', icon: Crown },
  ADMIN: { label: 'Admin', color: 'text-sky-500', bg: 'bg-sky-50 border-sky-200', icon: Shield },
  VIEWER: { label: 'Viewer', color: 'text-slate-500', bg: 'bg-slate-50 border-slate-200', icon: User },
};

const AVAILABLE_PAGES = [
  { id: '/', label: 'Executive' },
  { id: '/audience', label: 'Audience' },
  { id: '/google-analytics', label: 'Google Analytics' },
  { id: '/funnel', label: 'Configurators' },
  { id: '/conversion', label: 'Conversions' },
  { id: '/journey', label: 'Customer Journey' },
  { id: '/marketing', label: 'Marketing Intel' },
  { id: '/visitors', label: 'Visitor Data' },
  { id: '/settings', label: 'Settings (User Management)' },
];

function Alert({ type, message }) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-semibold animate-fade-in ${isError ? 'bg-red-50 border-red-200 text-red-600' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
      {isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle className="w-4 h-4 shrink-0" />}
      {message}
    </div>
  );
}

// ── Shared UI ───────────────────────────────────────────────────────────────
const inputCls = 'w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium outline-none placeholder-slate-300 focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10 transition-all';

function SectionCard({ icon: Icon, tint = 'sky', title, subtitle, children, action }) {
  const tints = {
    sky: 'from-sky-500 to-blue-600 shadow-sky-500/25',
    violet: 'from-violet-500 to-purple-600 shadow-violet-500/25',
    emerald: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
    amber: 'from-amber-500 to-orange-500 shadow-amber-500/25',
  };
  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] overflow-hidden">
      <header className="flex items-start justify-between gap-4 px-6 pt-6">
        <div className="flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tints[tint]} text-white flex items-center justify-center shadow-lg shrink-0`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className="px-6 pb-6 pt-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label className="text-xs font-bold text-slate-600">{label}</label>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function PasswordField({ value, onChange, placeholder = '••••••••', autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} autoComplete={autoComplete} className={`${inputCls} pr-12`} />
      <button type="button" onClick={() => setShow(v => !v)} tabIndex={-1}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function passwordStrength(pw) {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return { label: 'Weak', bars: 1, color: 'bg-rose-500', text: 'text-rose-600' };
  if (score <= 3) return { label: 'Fair', bars: 2, color: 'bg-amber-500', text: 'text-amber-600' };
  if (score === 4) return { label: 'Good', bars: 3, color: 'bg-sky-500', text: 'text-sky-600' };
  return { label: 'Strong', bars: 4, color: 'bg-emerald-500', text: 'text-emerald-600' };
}

function Modal({ open, onClose, title, icon: Icon = ShieldCheck, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in" onMouseDown={onClose}>
      <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-md'} rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden`} onMouseDown={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Icon className="w-5 h-5 text-sky-600" />
            <h3 className="font-bold text-slate-800">{title}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function ErrorLine({ message }) {
  if (!message) return null;
  return <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{message}</p>;
}

// ── Profile Tab ─────────────────────────────────────────────────────────────
function ProfileTab({ onOpenSecurity }) {
  const { admin, updateAdmin } = useAuth();
  const [displayName, setDisplayName] = useState(admin?.displayName || '');
  const [profilePhoto, setProfilePhoto] = useState(admin?.profilePhoto || null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const fileInputRef = useRef(null);

  const roleMeta = ROLE_META[admin?.role] || ROLE_META.ADMIN;
  const RoleIcon = roleMeta.icon;
  const strength = passwordStrength(newPassword);
  const mismatch = !!confirmPassword && newPassword !== confirmPassword;
  const dirty = displayName !== (admin?.displayName || '') || profilePhoto !== (admin?.profilePhoto || null) || !!newPassword;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAlert({ type: 'error', message: 'Image must be less than 2MB' });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setProfilePhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (newPassword && newPassword !== confirmPassword) {
      setAlert({ type: 'error', message: 'New passwords do not match' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const body = { displayName, profilePhoto };
      if (newPassword) { body.currentPassword = currentPassword; body.newPassword = newPassword; }
      const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: JSON.stringify(body) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      const { token, admin: updated } = await res.json();
      localStorage.setItem('adminToken', token);
      updateAdmin(updated);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setAlert({ type: 'success', message: 'Profile updated successfully' });
    } catch (err) {
      setAlert({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  const initials = (admin?.displayName || admin?.email || 'A').substring(0, 2).toUpperCase();

  return (
    <div className="max-w-5xl w-full min-w-0 space-y-6">
      {alert && <Alert type={alert.type} message={alert.message} />}

      {/* Identity hero */}
      <section className="relative rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] overflow-hidden">
        <div className="h-24 sm:h-28 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 relative">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,.6) 0, transparent 40%), radial-gradient(circle at 80% 0%, rgba(255,255,255,.4) 0, transparent 35%)' }} />
        </div>
        <div className="px-4 sm:px-6 pb-5 sm:pb-6">
          {/* Only the avatar overlaps the banner; name, email and badges sit below it so nothing is hidden. */}
          <div className="flex items-end justify-between gap-3 -mt-10 sm:-mt-12">
            <div className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 shrink-0">
              <div className="w-full h-full rounded-2xl ring-4 ring-white shadow-xl overflow-hidden bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center text-2xl sm:text-3xl font-extrabold">
                {profilePhoto ? <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" /> : initials}
              </div>
              <button onClick={() => fileInputRef.current?.click()} title="Change photo"
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors">
                <Camera className="w-4 h-4" />
              </button>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="btn-ghost text-xs py-2 px-3 sm:px-4 rounded-xl whitespace-nowrap">Upload photo</button>
              {profilePhoto && (
                <button onClick={() => setProfilePhoto(null)} className="text-xs py-2 px-3 rounded-xl font-bold text-rose-600 hover:bg-rose-50">Remove</button>
              )}
            </div>
          </div>
          <div className="mt-4 min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 truncate">{displayName || admin?.displayName || 'Admin'}</h2>
            <p className="mt-0.5 text-sm text-slate-500 flex items-center gap-1.5 min-w-0">
              <Mail className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{admin?.email}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${roleMeta.bg} ${roleMeta.color}`}>
                <RoleIcon className="w-3.5 h-3.5" />{roleMeta.label}
              </span>
              <button onClick={onOpenSecurity}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${admin?.twoFactorEnabled ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100' : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'}`}>
                {admin?.twoFactorEnabled ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                {admin?.twoFactorEnabled ? '2FA enabled' : '2FA off · Set up'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <SectionCard icon={UserCog} tint="sky" title="Personal info" subtitle="How your name appears across the dashboard">
          <div className="space-y-4">
            <Field label="Display name">
              <input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your display name" className={inputCls} />
            </Field>
            <Field label="Email" hint="Cannot be changed">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input value={admin?.email || ''} disabled className={`${inputCls} pl-11 bg-slate-50 text-slate-500 cursor-not-allowed`} />
              </div>
            </Field>
            <p className="text-[11px] text-slate-400">Profile photo: JPG, PNG or WebP, up to 2MB.</p>
          </div>
        </SectionCard>

        <SectionCard icon={Lock} tint="violet" title="Change password" subtitle="Leave blank to keep your current password">
          <div className="space-y-4">
            <Field label="Current password">
              <PasswordField value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
            </Field>
            <Field label="New password">
              <PasswordField value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
              {strength && (
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map(i => <div key={i} className={`h-1.5 rounded-full ${i <= strength.bars ? strength.color : 'bg-slate-200'}`} />)}
                  </div>
                  <span className={`text-[11px] font-bold ${strength.text}`}>{strength.label}</span>
                </div>
              )}
            </Field>
            <Field label="Confirm new password">
              <PasswordField value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
              {mismatch && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">Passwords do not match</p>}
            </Field>
          </div>
        </SectionCard>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 rounded-2xl bg-white border border-slate-200/80 px-4 sm:px-5 py-3.5 shadow-sm">
        <span className={`sm:mr-auto text-center sm:text-left text-xs font-semibold ${dirty ? 'text-amber-600' : 'text-slate-400'}`}>
          {dirty ? 'You have unsaved changes' : 'All changes saved'}
        </span>
        <button onClick={handleSave} disabled={loading || !dirty || mismatch}
          className="btn-primary flex items-center justify-center gap-2 text-sm py-2.5 px-6 w-full sm:w-auto disabled:opacity-50 disabled:pointer-events-none">
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {loading ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}

// ── Security Tab (2FA) ──────────────────────────────────────────────────────
function BackupCodesList({ codes }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([`Student Life Tracking backup codes\n\n${text}\n\nEach code works once.\n`], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'studentlife-tracking-backup-codes.txt'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-3">
      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 flex gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        Save these codes somewhere safe. Each code works once, and they will not be shown again.
      </div>
      <div className="grid grid-cols-2 gap-2 p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm text-slate-800">
        {codes.map(c => <span key={c} className="text-center py-1">{c}</span>)}
      </div>
      <div className="flex gap-2">
        <button onClick={copy} className="btn-ghost flex-1 flex items-center justify-center gap-2 text-xs py-2 rounded-xl">
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}
        </button>
        <button onClick={download} className="btn-ghost flex-1 flex items-center justify-center gap-2 text-xs py-2 rounded-xl">
          <Download className="w-4 h-4" />Download
        </button>
      </div>
    </div>
  );
}

function SecurityTab() {
  const { admin, updateAdmin } = useAuth();
  const [status, setStatus] = useState({ enabled: false, authenticators: [], backupCodesRemaining: 0 });
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // Setup flow: 1 = name, 2 = scan + code, 3 = backup codes
  const [setupOpen, setSetupOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [deviceName, setDeviceName] = useState('');
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState('');
  const [newCodes, setNewCodes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);

  const [removeModal, setRemoveModal] = useState(null); // device
  const [disableOpen, setDisableOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [disableCode, setDisableCode] = useState('');

  const load = async () => {
    try {
      const st = await get2faStatus();
      setStatus(st);
      if (admin && !!admin.twoFactorEnabled !== st.enabled) updateAdmin({ ...admin, twoFactorEnabled: st.enabled });
    } catch (e) {
      setAlert({ type: 'error', message: e.message });
    } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const resetModals = () => {
    setSetupOpen(false); setStep(1); setDeviceName(''); setSetupData(null); setCode(''); setNewCodes(null);
    setRemoveModal(null); setDisableOpen(false); setBackupOpen(false);
    setPassword(''); setDisableCode(''); setModalError(''); setBusy(false);
  };

  const run = async (fn) => {
    setBusy(true); setModalError('');
    try { await fn(); } catch (e) { setModalError(e.message); } finally { setBusy(false); }
  };

  const startSetup = () => run(async () => {
    const data = await setup2fa(deviceName || 'Authenticator');
    setSetupData(data); setStep(2);
  });

  const confirmSetup = () => run(async () => {
    const res = await verify2faSetup(setupData.id, code);
    await load();
    if (res.backupCodes) { setNewCodes(res.backupCodes); setStep(3); }
    else { resetModals(); setAlert({ type: 'success', message: 'Authenticator added' }); }
  });

  const confirmRemove = () => run(async () => {
    await remove2faDevice(removeModal.id, password);
    resetModals(); await load();
    setAlert({ type: 'success', message: 'Device removed' });
  });

  const confirmDisable = () => run(async () => {
    await disable2fa(password, disableCode);
    resetModals(); await load();
    setAlert({ type: 'success', message: 'Two-factor authentication turned off' });
  });

  const confirmBackup = () => run(async () => {
    const res = await regenerateBackupCodes(password);
    setPassword(''); setNewCodes(res.backupCodes); await load();
  });

  const copyKey = async () => {
    try { await navigator.clipboard.writeText(setupData.secret); setCopiedKey(true); setTimeout(() => setCopiedKey(false), 1500); } catch { /* blocked */ }
  };

  const fmt = d => d ? new Date(d).toLocaleString('da-DK', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: DISPLAY_TIME_ZONE }) : 'never';

  if (loading) return <div className="max-w-5xl space-y-4">{[1, 2].map(i => <div key={i} className="h-40 rounded-2xl bg-slate-100 animate-pulse" />)}</div>;

  return (
    <div className="max-w-5xl w-full min-w-0 space-y-6">
      {alert && <Alert type={alert.type} message={alert.message} />}

      {/* Status hero */}
      <section className={`rounded-2xl p-6 border shadow-sm flex flex-col sm:flex-row sm:items-center gap-5 ${status.enabled ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200'}`}>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0 bg-gradient-to-br ${status.enabled ? 'from-emerald-500 to-teal-600 shadow-emerald-500/30' : 'from-amber-500 to-orange-500 shadow-amber-500/30'}`}>
          {status.enabled ? <ShieldCheck className="w-7 h-7" /> : <ShieldAlert className="w-7 h-7" />}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-slate-800">
            Two-factor authentication is {status.enabled ? 'on' : 'off'}
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            {status.enabled
              ? 'Signing in needs your password and a code from your authenticator app.'
              : 'Protect this account: after your password, sign-in will also ask for a code from your phone.'}
          </p>
        </div>
        {status.enabled ? (
          <button onClick={() => { resetModals(); setDisableOpen(true); }} className="text-sm font-bold text-rose-600 hover:bg-rose-100/60 px-4 py-2.5 rounded-xl">Turn off</button>
        ) : (
          <button onClick={() => { resetModals(); setSetupOpen(true); }} className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5">
            <ShieldCheck className="w-4 h-4" />Set up 2FA
          </button>
        )}
      </section>

      {status.enabled && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <SectionCard icon={Smartphone} tint="sky" title="Authenticator apps" subtitle="Google Authenticator, Microsoft Authenticator, Authy or 1Password"
            action={<button onClick={() => { resetModals(); setSetupOpen(true); }} className="btn-ghost flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl"><Plus className="w-3.5 h-3.5" />Add</button>}>
            <ul className="divide-y divide-slate-100 -my-2">
              {status.authenticators.map(d => (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center"><Smartphone className="w-4 h-4" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{d.name}</p>
                    <p className="text-[11px] text-slate-500">Added {fmt(d.createdAt)} · Last used {fmt(d.lastUsedAt)}</p>
                  </div>
                  <button onClick={() => { resetModals(); setRemoveModal(d); }} title="Remove"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard icon={KeyRound} tint="amber" title="Backup codes" subtitle="Use one if you lose your phone">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-3xl font-extrabold text-slate-800">{status.backupCodesRemaining}<span className="text-base text-slate-400 font-bold"> / 8</span></p>
                <p className="text-xs text-slate-500 mt-0.5">codes left</p>
              </div>
              <button onClick={() => { resetModals(); setBackupOpen(true); }} className="btn-ghost flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl">
                <RefreshCw className="w-3.5 h-3.5" />New codes
              </button>
            </div>
            {status.backupCodesRemaining <= 2 && (
              <p className="mt-4 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Few codes left. Create new ones.</p>
            )}
          </SectionCard>
        </div>
      )}

      {/* Setup */}
      <Modal open={setupOpen} onClose={resetModals} title={step === 3 ? 'Save your backup codes' : 'Set up authenticator'} wide>
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Give this device a name so you can recognise it later.</p>
            <Field label="Device name">
              <input autoFocus value={deviceName} onChange={e => setDeviceName(e.target.value)} placeholder="e.g. iPhone" className={inputCls} />
            </Field>
            <ErrorLine message={modalError} />
            <button onClick={startSetup} disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3">
              {busy && <RefreshCw className="w-4 h-4 animate-spin" />}Continue
            </button>
          </div>
        )}
        {step === 2 && setupData && (
          <div className="space-y-4">
            <ol className="text-sm text-slate-600 space-y-1 list-decimal list-inside">
              <li>Open your authenticator app and scan this QR code.</li>
              <li>Enter the 6-digit code the app shows.</li>
            </ol>
            <div className="flex justify-center">
              <img src={setupData.qrDataUrl} alt="2FA QR code" className="w-48 h-48 rounded-xl border border-slate-200 p-2 bg-white" />
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <code className="flex-1 text-xs font-mono text-slate-700 break-all">{setupData.secret}</code>
              <button onClick={copyKey} className="p-1.5 rounded-lg text-slate-500 hover:bg-white" title="Copy key">
                {copiedKey ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 -mt-2">Can't scan? Enter this key in the app manually.</p>
            <input autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code"
              placeholder="000000" className={`${inputCls} text-center font-mono text-lg tracking-[0.4em]`} />
            <ErrorLine message={modalError} />
            <button onClick={confirmSetup} disabled={busy || code.length !== 6} className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3 disabled:opacity-50">
              {busy && <RefreshCw className="w-4 h-4 animate-spin" />}Verify & turn on
            </button>
          </div>
        )}
        {step === 3 && newCodes && (
          <div className="space-y-4">
            <BackupCodesList codes={newCodes} />
            <button onClick={() => { resetModals(); setAlert({ type: 'success', message: 'Two-factor authentication is on' }); }} className="btn-primary w-full text-sm py-3">
              I have saved my codes
            </button>
          </div>
        )}
      </Modal>

      {/* Remove device */}
      <Modal open={!!removeModal} onClose={resetModals} title="Remove device" icon={Trash2}>
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Remove <b>{removeModal?.name}</b>? {status.authenticators.length === 1 && 'This is your only device, so 2FA will be turned off.'}
          </p>
          <Field label="Your password"><PasswordField value={password} onChange={setPassword} autoComplete="current-password" /></Field>
          <ErrorLine message={modalError} />
          <button onClick={confirmRemove} disabled={busy || !password} className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50">Remove device</button>
        </div>
      </Modal>

      {/* Disable */}
      <Modal open={disableOpen} onClose={resetModals} title="Turn off 2FA" icon={ShieldAlert}>
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Your account will be protected by your password only.</p>
          <Field label="Your password"><PasswordField value={password} onChange={setPassword} autoComplete="current-password" /></Field>
          <Field label="Authenticator code or backup code">
            <input value={disableCode} onChange={e => setDisableCode(e.target.value.toUpperCase())} placeholder="000000" className={`${inputCls} font-mono tracking-widest`} />
          </Field>
          <ErrorLine message={modalError} />
          <button onClick={confirmDisable} disabled={busy || !password || !disableCode} className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50">Turn off 2FA</button>
        </div>
      </Modal>

      {/* New backup codes */}
      <Modal open={backupOpen} onClose={resetModals} title="New backup codes" icon={KeyRound}>
        {newCodes ? (
          <div className="space-y-4">
            <BackupCodesList codes={newCodes} />
            <button onClick={resetModals} className="btn-primary w-full text-sm py-3">Done</button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Your old backup codes will stop working.</p>
            <Field label="Your password"><PasswordField value={password} onChange={setPassword} autoComplete="current-password" /></Field>
            <ErrorLine message={modalError} />
            <button onClick={confirmBackup} disabled={busy || !password} className="btn-primary w-full text-sm py-3 disabled:opacity-50">Create new codes</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ── Users & Permissions Tab ──────────────────────────────────────────────────
function UsersTab() {
  const { admin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [editMode, setEditMode] = useState(null); // 'add' or userId
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('VIEWER');
  const [pageAccess, setPageAccess] = useState([]);
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/users');
      if (res.ok) setUsers(await res.json());
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openAdd = () => {
    setEditMode('add');
    setEmail(''); setPassword(''); setDisplayName(''); setRole('VIEWER'); setPageAccess([]);
  };

  const openEdit = (user) => {
    setEditMode(user.id);
    setEmail(user.email); setDisplayName(user.displayName || ''); setRole(user.role); setPageAccess(user.pageAccess || []);
  };

  const closeForm = () => {
    setEditMode(null);
    setAlert(null);
  };

  const handleTogglePage = (pageId) => {
    setPageAccess(prev => prev.includes(pageId) ? prev.filter(p => p !== pageId) : [...prev, pageId]);
  };

  const handleSaveUser = async () => {
    setSaving(true); setAlert(null);
    try {
      if (editMode === 'add') {
        const res = await apiRequest('/api/users', { 
          method: 'POST', 
          body: JSON.stringify({ email, password, displayName, role, pageAccess }) 
        });
        if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
        const created = await res.json();
        setUsers(u => [...u, created]);
        setAlert({ type: 'success', message: `User ${created.email} added successfully!` });
      } else {
        const res = await apiRequest(`/api/users/${editMode}/access`, { 
          method: 'PUT', 
          body: JSON.stringify({ role, pageAccess }) 
        });
        if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
        const updated = await res.json();
        setUsers(u => u.map(user => user.id === editMode ? { ...user, role: updated.role, pageAccess: updated.pageAccess } : user));
        setAlert({ type: 'success', message: 'User updated successfully' });
      }
      setEditMode(null);
    } catch (err) {
      setAlert({ type: 'error', message: err.message });
    } finally { setSaving(false); }
  };

  const handleReset2fa = async (user) => {
    if (!confirm(`Reset 2FA for "${user.email}"? They can sign in with only their password until they set it up again.`)) return;
    setAlert(null);
    try {
      const res = await resetUser2fa(user.id);
      setUsers(u => u.map(x => x.id === user.id ? { ...x, twoFactorEnabled: false } : x));
      setAlert({ type: 'success', message: res.message });
    } catch (err) {
      setAlert({ type: 'error', message: err.message });
    }
  };

  const handleDelete = async (userId, userEmail) => {
    if (!confirm(`Delete user "${userEmail}"? This cannot be undone.`)) return;
    setAlert(null);
    try {
      const res = await apiRequest(`/api/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setUsers(u => u.filter(user => user.id !== userId));
      setAlert({ type: 'success', message: 'User deleted successfully' });
    } catch (err) {
      setAlert({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {alert && <Alert type={alert.type} message={alert.message} />}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-800 brand-text">Team Members</h3>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} users total</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Edit / Add User Form */}
      {editMode && (
        <div className="card border-2 border-sky-200 space-y-4 animate-fade-in relative shadow-lg">
          <button onClick={closeForm} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
          <h4 className="font-bold text-slate-800 text-base">{editMode === 'add' ? 'New User Details' : 'Edit User Access'}</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} disabled={editMode !== 'add'}
                placeholder="user@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm outline-none focus:border-sky-400 disabled:opacity-50" />
            </div>
            {editMode === 'add' && (
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm outline-none focus:border-sky-400" />
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Display Name</label>
              <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} disabled={editMode !== 'add'}
                placeholder="Optional"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm outline-none focus:border-sky-400 disabled:opacity-50" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Role</label>
              <select value={role} onChange={e => setRole(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm outline-none focus:border-sky-400">
                <option value="VIEWER">Viewer (Read-only)</option>
                <option value="ADMIN">Admin</option>
                <option value="SUPERADMIN">Super Admin (All Access)</option>
              </select>
            </div>
          </div>

          {/* Page Permissions Checklist */}
          {role !== 'SUPERADMIN' && (
            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Sidebar Page Access</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {AVAILABLE_PAGES.map(page => {
                  const hasAccess = pageAccess.includes(page.id);
                  return (
                    <label key={page.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${hasAccess ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                      <input type="checkbox" className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
                        checked={hasAccess} onChange={() => handleTogglePage(page.id)} />
                      <span className={`text-sm font-semibold ${hasAccess ? 'text-sky-700' : 'text-slate-600'}`}>{page.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button onClick={handleSaveUser} disabled={saving} className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5">
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : 'Save User'}
            </button>
            <button onClick={closeForm} className="btn-ghost text-sm py-2.5 px-5">Cancel</button>
          </div>
        </div>
      )}

      {/* Users List */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {users.map(user => {
            const roleMeta = ROLE_META[user.role] || ROLE_META.VIEWER;
            const RoleIcon = roleMeta.icon;
            const isSelf = user.id === admin?.id;
            return (
              <div key={user.id} className={`card flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${editMode === user.id ? 'border-sky-400 ring-4 ring-sky-50' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden bg-sky-500 shadow-sm">
                    {user.profilePhoto ? (
                      <img src={user.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      (user.displayName || user.email).substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">
                      {user.displayName || 'No Name'}
                      {isSelf && <span className="ml-2 text-xs text-sky-500 font-bold">(You)</span>}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      {user.email}
                      {user.twoFactorEnabled
                        ? <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"><ShieldCheck className="w-3 h-3" />2FA</span>
                        : <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">No 2FA</span>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${roleMeta.bg} ${roleMeta.color}`}>
                    <RoleIcon className="w-3.5 h-3.5" />
                    {roleMeta.label}
                  </div>
                  {!isSelf && (
                    <>
                      {admin?.role === 'SUPERADMIN' && user.twoFactorEnabled && (
                        <button onClick={() => handleReset2fa(user)} title="Reset 2FA (lost phone)"
                          className="p-2 rounded-xl text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors">
                          <ShieldAlert className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => openEdit(user)} title="Edit Access"
                        className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-sky-600 transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(user.id, user.email)} title="Delete User"
                        className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Settings Page ────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserCog },
    { id: 'security', label: 'Security', icon: ShieldCheck },
    { id: 'users', label: 'Users & Permissions', icon: Shield },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader title="Settings" description="Manage your profile, security and team access" hideDateFilter />

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl w-full sm:w-fit max-w-full overflow-x-auto shadow-inner">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSearchParams({ tab: id })}
            className={`flex flex-1 sm:flex-none items-center justify-center gap-2 sm:gap-2.5 px-3 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === id
                ? 'bg-white text-sky-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && <ProfileTab onOpenSecurity={() => setSearchParams({ tab: 'security' })} />}
      {activeTab === 'security' && <SecurityTab />}
      {activeTab === 'users' && <UsersTab />}
    </div>
  );
}
