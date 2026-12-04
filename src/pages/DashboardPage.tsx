import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

const STATUS_COLORS: Record<string, string> = {
  Verified: '#10B981',
  Pending: '#F59E0B',
  Suspicious: '#EF4444',
  Rejected: '#F43F5E',
};

export const DashboardPage: React.FC = () => {
  const {
    suppliers,
    products,
    transactions,
    counterfeitAlerts,
    lastLedgerCheck,
    setActiveRoute,
    currentUser,
  } = useTrustChain();

  const [chartView, setChartView] = useState<'category' | 'suppliers'>('category');

  const verifiedProductsCount = useMemo(
    () => products.filter((p) => p.status === 'Verified').length,
    [products]
  );

  const pendingApprovalsCount = useMemo(
    () =>
      suppliers.filter((s) => s.status === 'Pending').length +
      products.filter((p) => p.status === 'Pending').length,
    [suppliers, products]
  );

  const suspiciousComponentsCount = useMemo(
    () => counterfeitAlerts.length,
    [counterfeitAlerts]
  );

  // Bar Chart Data
  const categoryChartData = useMemo(() => {
    const map = new Map<
      string,
      { name: string; Verified: number; Pending: number; Flagged: number }
    >();
    for (const p of products) {
      const entry = map.get(p.category) ?? {
        name: p.category.replace(' Electronics', '').replace(' Systems', ''),
        Verified: 0,
        Pending: 0,
        Flagged: 0,
      };
      if (p.status === 'Verified') entry.Verified += 1;
      else if (p.status === 'Pending') entry.Pending += 1;
      else entry.Flagged += 1;
      map.set(p.category, entry);
    }
    return Array.from(map.values());
  }, [products]);

  const supplierScoreData = useMemo(
    () =>
      suppliers.map((s) => ({
        name: s.id.replace('SUP-', ''),
        company: s.companyName,
        Score: s.complianceScore,
      })),
    [suppliers]
  );

  // Donut Chart Data
  const statusBreakdownData = useMemo(() => {
    const counts = { Verified: 0, Pending: 0, Suspicious: 0 };
    for (const p of products) {
      if (p.status === 'Verified') counts.Verified += 1;
      else if (p.status === 'Pending') counts.Pending += 1;
      else counts.Suspicious += 1;
    }
    return [
      { name: 'Verified', value: counts.Verified },
      { name: 'Pending', value: counts.Pending },
      { name: 'Suspicious', value: counts.Suspicious },
    ].filter((d) => d.value > 0);
  }, [products]);

  const recentTransactions = useMemo(
    () => [...transactions].reverse().slice(0, 6),
    [transactions]
  );

  const pendingSuppliers = useMemo(
    () => suppliers.filter((s) => s.status === 'Pending'),
    [suppliers]
  );

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Supply Chain Overview
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Signed in as {currentUser?.role} · {transactions.length} cryptographic
            ledger blocks ·{' '}
            {lastLedgerCheck?.valid ? (
              <span className="text-emerald-400">SHA-256 chain intact</span>
            ) : (
              <span className="text-red-400">Ledger tamper alert</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveRoute('ledger')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1B33] border border-slate-700/80 text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap"
          >
            Inspect Ledger
          </button>
          {currentUser?.role !== 'Supplier' && (
            <button
              type="button"
              onClick={() => setActiveRoute('counterfeit')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
            >
              Run Counterfeit Audit
            </button>
          )}
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Suppliers</span>
            <Building2 className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {suppliers.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {suppliers.filter((s) => s.status === 'Approved').length} approved
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Registered Products</span>
            <Boxes className="w-4 h-4 text-blue-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {products.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {products.reduce((acc, p) => acc + p.components.length, 0)} tracked parts
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Verified Products</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
            {verifiedProductsCount}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {products.length > 0
              ? Math.round((verifiedProductsCount / products.length) * 100)
              : 0}
            % compliance rate
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Pending Approvals</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-amber-400 tabular-nums">
            {pendingApprovalsCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {pendingSuppliers.length} suppliers awaiting review
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Suspicious Alerts</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-red-400 tabular-nums">
            {suspiciousComponentsCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Active counterfeit anomalies
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Bar Chart */}
        <div className="lg:col-span-8 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {chartView === 'category'
                  ? 'Product Compliance by Hardware Category'
                  : 'Supplier Compliance Index'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {chartView === 'category'
                  ? 'Distribution of verified, pending, and flagged products'
                  : 'Current compliance scores across registered tier-1 suppliers'}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setChartView('category')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'category'
                    ? 'bg-[#13223E] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                By Category
              </button>
              <button
                type="button"
                onClick={() => setChartView('suppliers')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chartView === 'suppliers'
                    ? 'bg-[#13223E] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Supplier Scores
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'category' ? (
                <BarChart
                  data={categoryChartData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1E293B"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={{ stroke: '#1E293B' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1B33',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <Bar
                    dataKey="Verified"
                    stackId="a"
                    fill="#10B981"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="Pending"
                    stackId="a"
                    fill="#F59E0B"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="Flagged"
                    stackId="a"
                    fill="#EF4444"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={supplierScoreData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1E293B"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={{ stroke: '#1E293B' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1B33',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <Bar dataKey="Score" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Breakdown Pie */}
        <div className="lg:col-span-4 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6 flex flex-col">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Verification Distribution
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Product compliance status ratio
          </p>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdownData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {statusBreakdownData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name] ?? '#06B6D4'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1B33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-800/80 space-y-2">
            {statusBreakdownData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: STATUS_COLORS[item.name] }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="font-mono text-slate-100 tabular-nums">
                  {item.value} products
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Tables: Recent Ledger & Active Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Recent Provenance Events
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest SHA-256 signed transactions
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('ledger')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                  <th className="py-2.5 pr-3">Tx</th>
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3">Checkpoint Action</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs">
                {recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                      {tx.id}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-cyan-300 whitespace-nowrap">
                      {tx.productId}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200 max-w-[220px] truncate">
                      {tx.action}
                    </td>
                    <td className="py-2.5 text-right">
                      <StatusLabel status={tx.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Compliance Action Queue
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Suspicious anomalies & pending supplier reviews
              </p>
            </div>
            {currentUser?.role !== 'Supplier' && (
              <button
                type="button"
                onClick={() => setActiveRoute('counterfeit')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                <span>Open Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {counterfeitAlerts.length === 0 && pendingSuppliers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              All suppliers approved and zero counterfeit alerts detected.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {counterfeitAlerts.slice(0, 4).map((alert) => (
                <div key={alert.id} className="py-3 flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-100 truncate">
                        {alert.type}
                      </p>
                      <span className="font-mono text-[11px] text-red-400 shrink-0">
                        {alert.productId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                      {alert.description}
                    </p>
                  </div>
                </div>
              ))}

              {pendingSuppliers.map((sup) => (
                <div key={sup.id} className="py-3 flex items-start gap-3">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-100 truncate">
                        {sup.companyName}
                      </p>
                      <span className="font-mono text-[11px] text-amber-400 shrink-0">
                        Pending
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {sup.category} · {sup.city}, {sup.country}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
