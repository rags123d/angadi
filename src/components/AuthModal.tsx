import { useState } from 'react';
import { LogOut, Package, Sparkles, User as UserIcon, X } from 'lucide-react';
import type { User } from '../types';
import { api, setStoredToken } from '../api';
import { useI18n } from '../i18n';

interface AuthModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onAuthChange: (user: User | null) => void;
  onViewOrders: () => void;
}

export function AuthModal({ open, user, onClose, onAuthChange, onViewOrders }: AuthModalProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [street, setStreet] = useState(user?.savedAddress?.street || '');
  const [city, setCity] = useState(user?.savedAddress?.city || '');
  const [stateVal, setStateVal] = useState(user?.savedAddress?.state || '');
  const [postalCode, setPostalCode] = useState(user?.savedAddress?.postalCode || '');
  const [phone, setPhone] = useState(user?.savedAddress?.phone || '');
  const [savedMsg, setSavedMsg] = useState('');

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password);
      setStoredToken(res.token);
      onAuthChange(res.user);
      setProfileName(res.user.name);
      setStreet(res.user.savedAddress?.street || '');
      setCity(res.user.savedAddress?.city || '');
      setStateVal(res.user.savedAddress?.state || '');
      setPostalCode(res.user.savedAddress?.postalCode || '');
      setPhone(res.user.savedAddress?.phone || '');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setLoading(true);
    try {
      const res = await api.login('demo@angadi.in', 'demo1234');
      setStoredToken(res.token);
      onAuthChange(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg('');
    setLoading(true);
    try {
      const res = await api.updateProfile({
        name: profileName,
        savedAddress: {
          fullName: profileName,
          phone,
          street,
          city,
          state: stateVal,
          postalCode,
          country: user?.savedAddress?.country || 'India',
        },
      });
      onAuthChange(res.user);
      setSavedMsg('Profile & saved address updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setStoredToken(null);
    onAuthChange(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-[#FAF9F6] p-6 sm:p-8 shadow-2xl animate-slide-up"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#66615A] hover:bg-[#F3F1EC] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {user ? (
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1E3A2F] text-[#FAF9F6]">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">{user.name}</h2>
                <p className="text-[13px] text-[#66615A]">{user.email}</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#8B857B]">
                {t.savedShippingAddress}
              </p>
              <input
                type="text"
                value={profileName || user.name}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
              />
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Street address / House No."
                className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-[#E6E2DA] bg-white px-3 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                />
                <input
                  type="text"
                  value={stateVal}
                  onChange={(e) => setStateVal(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-[#E6E2DA] bg-white px-3 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                />
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="PIN"
                  className="rounded-xl border border-[#E6E2DA] bg-white px-3 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                />
              </div>

              {savedMsg && <p className="text-[12px] text-[#1E3A2F]">{savedMsg}</p>}
              {error && <p className="text-[12px] text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#1E3A2F] py-2.5 text-[13px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
              >
                {t.saveChanges}
              </button>
            </form>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E6E2DA] pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white py-2.5 text-[13px] font-medium text-[#1A1918] hover:border-[#1A1918] cursor-pointer"
              >
                <Package className="h-4 w-4" />
                {t.myOrders}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white py-2.5 text-[13px] font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                {t.signOut}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
              {mode === 'login' ? t.welcomeBack : t.createAccount}
            </h2>
            <p className="mt-1 text-[13px] text-[#66615A]">
              {mode === 'login' ? t.loginSub : t.registerSub}
            </p>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E3A2F]/25 bg-[#1E3A2F]/5 px-4 py-2.5 text-[13px] font-medium text-[#1E3A2F] transition-colors hover:bg-[#1E3A2F]/10 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              {t.continueDemo}
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#8B857B]">
              <span className="h-px flex-1 bg-[#E6E2DA]" />
              {t.or}
              <span className="h-px flex-1 bg-[#E6E2DA]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priya Kulkarni"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">{t.email}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                  {t.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                />
              </div>

              {error && <p className="text-[12px] text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#1E3A2F] py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#152B22] disabled:opacity-50 cursor-pointer"
              >
                {loading
                  ? '...'
                  : mode === 'login'
                    ? t.signIn
                    : t.createAccount}
              </button>
            </form>

            <p className="mt-4 text-center text-[13px] text-[#66615A]">
              {mode === 'login' ? `${t.noAccount} ` : `${t.haveAccount} `}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="font-semibold text-[#1E3A2F] hover:underline cursor-pointer"
              >
                {mode === 'login' ? t.signUp : t.signIn}
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
