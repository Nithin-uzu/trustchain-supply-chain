import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Factory,
  Lock,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { UserRole } from '../types';
import { useTrustChain } from '../context/TrustChainContext';

export const AuthPage: React.FC = () => {
  const { login, loginAsDemoRole, registerAccount, openPublicVerify } =
    useTrustChain();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('admin@trustchain.io');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [loginError, setLoginError] = useState('');

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('Supplier');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim());
    if (!emailValid) {
      setLoginError('Enter a valid email address.');
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError('Password must be at least 6 characters.');
      return;
    }
    const ok = login(loginEmail, loginPassword);
    if (!ok) {
      setLoginError('Invalid credentials. Use a demo role below or register.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (regName.trim().length < 2) {
      setRegError('Full name must be at least 2 characters.');
      return;
    }
    if (regCompany.trim().length < 2) {
      setRegError('Company or organization name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegError('Enter a valid business email address.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }
    registerAccount({
      name: regName,
      email: regEmail,
      password: regPassword,
      role: regRole,
      company: regCompany,
    });
  };

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-6 lg:px-12 border-b border-slate-800/80 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-slate-100">
            TrustChain
          </span>
        </div>

        <button
          type="button"
          onClick={() => openPublicVerify('PRD-2026-101')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 hover:bg-cyan-500/20 transition-colors whitespace-nowrap shrink-0"
        >
          <QrCode className="w-3.5 h-3.5 shrink-0" />
          <span>Public Product Lookup</span>
        </button>
      </header>

      {/* Main Split Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Value Proposition */}
        <section className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium tracking-wide text-cyan-400">
            Electronics Supply Chain Provenance · SHA-256 Ledger
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-50 leading-tight [text-wrap:balance]">
            Verifiable compliance from silicon wafer to final assembly.
          </h1>
          <p className="text-base text-slate-400 leading-relaxed max-w-xl">
            Audit tier-1 suppliers, register hardware bills of materials, detect
            counterfeit component IDs, and verify product authenticity using
            cryptographic SHA-256 hash chains and QR certificates.
          </p>

          <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                8
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Preloaded Tier-1 Suppliers
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                12
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Electronics Products Tracked
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                SHA-256
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Web Crypto Chain Verification
              </p>
            </div>
          </div>

          {/* One-Click Demo Roles */}
          <div className="pt-4 space-y-3">
            <p className="text-xs font-medium text-slate-400">
              Quick Demo Role Access
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => loginAsDemoRole('Admin')}
                className="flex flex-col items-start gap-1 p-3.5 rounded-lg bg-[#0F1B33] border border-slate-800 hover:border-cyan-500/40 hover:bg-[#13223E] transition-colors text-left"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                  <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Admin</span>
                </span>
                <span className="text-xs text-slate-400">
                  Full audit & approval control
                </span>
              </button>

              <button
                type="button"
                onClick={() => loginAsDemoRole('Supplier')}
                className="flex flex-col items-start gap-1 p-3.5 rounded-lg bg-[#0F1B33] border border-slate-800 hover:border-cyan-500/40 hover:bg-[#13223E] transition-colors text-left"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                  <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Supplier</span>
                </span>
                <span className="text-xs text-slate-400">
                  ZK proofs & component chain
                </span>
              </button>

              <button
                type="button"
                onClick={() => loginAsDemoRole('Manufacturer')}
                className="flex flex-col items-start gap-1 p-3.5 rounded-lg bg-[#0F1B33] border border-slate-800 hover:border-cyan-500/40 hover:bg-[#13223E] transition-colors text-left"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                  <Factory className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Manufacturer</span>
                </span>
                <span className="text-xs text-slate-400">
                  Assembly, QR & counterfeit
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-6">
          <div className="bg-[#0B1426] border border-slate-800 rounded-xl p-6 sm:p-8 shadow-2xl">
            {/* Segmented Mode Toggle */}
            <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setLoginError('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-[#13223E] text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setRegError('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-[#13223E] text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Register Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Work Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@trustchain.io"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                {loginError && (
                  <p className="text-xs text-red-400" role="alert">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Sign In to Workspace</span>
                </button>

                <div className="pt-3 border-t border-slate-800/80 text-xs text-slate-400 space-y-1">
                  <p>Demo accounts (password: <code className="text-slate-300">password123</code>):</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    admin@trustchain.io · supplier@trustchain.io · manufacturer@trustchain.io
                  </p>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleRegisterSubmit}
                className="space-y-4"
                noValidate
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-role"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Account Role
                    </label>
                    <select
                      id="reg-role"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as UserRole)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Supplier">Supplier</option>
                      <option value="Manufacturer">Manufacturer</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-company"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Company / Facility Name
                  </label>
                  <input
                    id="reg-company"
                    type="text"
                    value={regCompany}
                    onChange={(e) => setRegCompany(e.target.value)}
                    placeholder="VoltCell Energy Systems"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Work Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Password (min 6 characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                {regError && (
                  <p className="text-xs text-red-400" role="alert">
                    {regError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Create Account & Enter</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
