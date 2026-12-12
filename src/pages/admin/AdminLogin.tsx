import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { apiRequest, setAdminToken } from '../../lib/api';

interface AdminLoginProps {
  onSuccess: (admin: { id: number; email: string; name: string; role: string }) => void;
}

export default function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('admin@naidugari.in');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        admin: { id: number; email: string; name: string; role: string };
        token: string;
      }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAdminToken(res.token);
      onSuccess(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#24150E] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#FFC857]/30 bg-[#FFFDF8] p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E87524] to-[#C95719] text-white shadow-lg">
            <UtensilsCrossed className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#33251D]">
            Owner Admin Portal
          </h1>
          <p className="text-xs text-[#6B5446]">
            Naidu Gari Family Restaurant • Rajahmundry
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#33251D] mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#33251D] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-3 text-sm font-bold text-white shadow-md hover:brightness-105 disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="rounded-xl bg-[#FFF8ED] border border-[#E87524]/20 p-3 text-[11px] text-[#6B5446]">
          <p className="font-bold text-[#33251D]">Default Development Credentials:</p>
          <p>Email: admin@naidugari.in</p>
          <p>Password: NaiduGari@2026! (change immediately in Settings)</p>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs font-semibold text-[#C95719] hover:underline">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
