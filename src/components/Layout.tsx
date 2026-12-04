import React, { useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  Boxes,
  Building2,
  Eye,
  FileCheck2,
  GitBranch,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  QrCode,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PageRoute, UserRole } from '../types';
import { useTrustChain } from '../context/TrustChainContext';

interface NavItem {
  route: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

const ROUTE_TITLES: Record<PageRoute, string> = {
  auth: 'Sign In',
  dashboard: 'Operations Dashboard',
  suppliers: 'Supplier Management',
  products: 'Product Registration',
  tracking: 'Supply Chain Tracking',
  'zk-verification': 'Zero-Knowledge Verification',
  ledger: 'Digital Provenance Ledger',
  counterfeit: 'Counterfeit Detection',
  reports: 'Compliance Reports',
  'public-verify': 'Public Product Verification',
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    currentUser,
    activeRoute,
    setActiveRoute,
    logout,
    resetDemoData,
    counterfeitAlerts,
    suppliers,
  } = useTrustChain();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return <>{children}</>;
  }

  const pendingSuppliersCount = suppliers.filter(
    (s) => s.status === 'Pending'
  ).length;

  const navItems: NavItem[] = [
    {
      route: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
    {
      route: 'suppliers',
      label:
        currentUser.role === 'Manufacturer'
          ? 'Supplier Directory'
          : 'Suppliers',
      icon: Building2,
      roles: ['Admin', 'Manufacturer'],
      badge: pendingSuppliersCount > 0 ? pendingSuppliersCount : undefined,
    },
    {
      route: 'products',
      label: 'Products',
      icon: Boxes,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
    {
      route: 'tracking',
      label: 'Supply Chain',
      icon: GitBranch,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
    {
      route: 'zk-verification',
      label: 'ZK Verification',
      icon: Eye,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
    {
      route: 'ledger',
      label: 'Provenance Ledger',
      icon: Link2,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
    {
      route: 'counterfeit',
      label: 'Counterfeit Scan',
      icon: AlertOctagon,
      roles: ['Admin', 'Manufacturer'],
      badge: counterfeitAlerts.length > 0 ? counterfeitAlerts.length : undefined,
    },
    {
      route: 'reports',
      label: 'Compliance Reports',
      icon: BarChart3,
      roles: ['Admin', 'Manufacturer'],
    },
    {
      route: 'public-verify',
      label: 'Public Verification',
      icon: QrCode,
      roles: ['Admin', 'Supplier', 'Manufacturer'],
    },
  ];

  const visibleNav = navItems.filter((item) =>
    item.roles.includes(currentUser.role)
  );

  const handleNavigate = (route: PageRoute) => {
    setActiveRoute(route);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#091224] border-r border-slate-800/80">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <span className="font-display font-bold text-base tracking-tight text-slate-100 whitespace-nowrap">
          TrustChain
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNavigate(item.route)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                active
                  ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    item.route === 'counterfeit'
                      ? 'text-red-400 bg-red-500/10'
                      : 'text-amber-400 bg-amber-500/10'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-2 shrink-0">
        <div className="px-3 py-2.5 rounded-lg bg-[#0F1B33] border border-slate-800/80">
          <p className="text-sm font-medium text-slate-100 truncate">
            {currentUser.name}
          </p>
          <p className="text-xs text-slate-400 truncate mt-0.5">
            {currentUser.role} · {currentUser.company}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetDemoData}
            title="Restore preloaded demo dataset"
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/60 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Data</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/60 hover:bg-red-500/15 hover:text-red-300 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-1.5 text-slate-400 hover:text-slate-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-[#081020]/90 backdrop-blur-sm sticky top-0 z-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                TrustChain
              </span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-100 truncate">
                {ROUTE_TITLES[activeRoute]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('products')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span>Register Product</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
