'use client';

import { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';

interface AdminAuthGateProps {
  mode: 'env' | 'claimed' | 'needs-setup';
  onAuthenticated: (token: string, username: string) => void;
}

export function AdminAuthGate({ mode, onAuthenticated }: AdminAuthGateProps) {
  const isSetup = mode === 'needs-setup';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isSetup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        username?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.username ?? username);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F3EF] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#141414]/10 bg-white p-8 shadow-[0_24px_60px_-28px_rgba(20,20,20,0.2)]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] text-[#F6F1EA]">
            {isSetup ? (
              <ShieldCheck className="h-5 w-5" strokeWidth={1.7} />
            ) : (
              <Lock className="h-5 w-5" strokeWidth={1.7} />
            )}
          </span>
          <div>
            <h1 className="font-serif text-xl font-semibold text-[#141414]">
              {isSetup ? 'Claim Admin Access' : 'Studio Console Sign In'}
            </h1>
            <p className="text-xs text-[#6B655E]">SBOutfit Hasilpur</p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#6B655E]">
          {isSetup
            ? 'No environment credentials are configured yet. Create your initial admin username and password once to lock and manage this console. Setting ADMIN_USERNAME and ADMIN_PASSWORD in environment variables always overrides this account.'
            : 'Sign in with your administrator credentials to manage products, offers, campaign banners, and Cash on Delivery orders.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-username" className="mb-1.5 block text-xs font-semibold text-[#141414]">
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              className="w-full rounded-xl border border-[#141414]/15 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#141414] outline-none focus:border-[#141414] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-[#141414]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? 'Minimum 6 characters' : 'Enter password'}
              className="w-full rounded-xl border border-[#141414]/15 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#141414] outline-none focus:border-[#141414] focus:bg-white"
            />
          </div>

          {isSetup && (
            <div>
              <label htmlFor="admin-confirm" className="mb-1.5 block text-xs font-semibold text-[#141414]">
                Confirm Password
              </label>
              <input
                id="admin-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-[#141414]/15 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#141414] outline-none focus:border-[#141414] focus:bg-white"
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-[#141414] px-4 py-3 text-sm font-semibold text-[#F6F1EA] transition-colors hover:bg-[#2a2725] disabled:opacity-60"
          >
            {loading
              ? 'Verifying...'
              : isSetup
                ? 'Initialize Admin Account'
                : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
