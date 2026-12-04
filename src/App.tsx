/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TrustChainProvider, useTrustChain } from './context/TrustChainContext';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { ProductsPage } from './pages/ProductsPage';
import { TrackingPage } from './pages/TrackingPage';
import { ZkVerificationPage } from './pages/ZkVerificationPage';
import { LedgerPage } from './pages/LedgerPage';
import { CounterfeitPage } from './pages/CounterfeitPage';
import { ReportsPage } from './pages/ReportsPage';
import { PublicVerifyPage } from './pages/PublicVerifyPage';

const AppRouter: React.FC = () => {
  const { ready, currentUser, activeRoute } = useTrustChain();

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#060D1A] flex items-center justify-center text-sm text-slate-400">
        Initializing TrustChain SHA-256 ledger…
      </div>
    );
  }

  // Public verification works even without logging in
  if (!currentUser && activeRoute === 'public-verify') {
    return <PublicVerifyPage />;
  }

  if (!currentUser || activeRoute === 'auth') {
    return <AuthPage />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'products':
        return <ProductsPage />;
      case 'tracking':
        return <TrackingPage />;
      case 'zk-verification':
        return <ZkVerificationPage />;
      case 'ledger':
        return <LedgerPage />;
      case 'counterfeit':
        return <CounterfeitPage />;
      case 'reports':
        return <ReportsPage />;
      case 'public-verify':
        return <PublicVerifyPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
};

export default function App() {
  return (
    <TrustChainProvider>
      <AppRouter />
      <ToastContainer />
    </TrustChainProvider>
  );
}
