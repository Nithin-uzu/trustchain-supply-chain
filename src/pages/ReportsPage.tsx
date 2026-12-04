import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean>>) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ReportsPage: React.FC = () => {
  const {
    suppliers,
    products,
    transactions,
    zkRecords,
    counterfeitAlerts,
    notify,
  } = useTrustChain();

  const [reportFilter, setReportFilter] = useState<'all' | 'verified' | 'flagged'>('all');

  const stats = useMemo(() => {
    const approvedSuppliers = suppliers.filter((s) => s.status === 'Approved').length;
    const verifiedProducts = products.filter((p) => p.status === 'Verified').length;
    const verifiedTx = transactions.filter((t) => t.status === 'Verified').length;
    const avgSupplierScore =
      suppliers.length > 0
        ? Math.round(
            suppliers.reduce((sum, s) => sum + s.complianceScore, 0) / suppliers.length
          )
        : 0;

    return {
      supplierRate: suppliers.length > 0 ? Math.round((approvedSuppliers / suppliers.length) * 100) : 0,
      productRate: products.length > 0 ? Math.round((verifiedProducts / products.length) * 100) : 0,
      txRate: transactions.length > 0 ? Math.round((verifiedTx / transactions.length) * 100) : 0,
      avgSupplierScore,
    };
  }, [suppliers, products, transactions]);

  const supplierChartData = useMemo(
    () =>
      suppliers.map((s) => ({
        id: s.id.replace('SUP-', ''),
        name: s.companyName,
        Score: s.complianceScore,
      })),
    [suppliers]
  );

  const filteredProducts = useMemo(() => {
    if (reportFilter === 'verified') {
      return products.filter((p) => p.status === 'Verified');
    }
    if (reportFilter === 'flagged') {
      return products.filter((p) => p.status !== 'Verified');
    }
    return products;
  }, [products, reportFilter]);

  const handleExportProducts = () => {
    const headers = [
      'Product ID',
      'Name',
      'Model Code',
      'Category',
      'Manufacturing Date',
      'Assembly Location',
      'Status',
      'Component Count',
      'Component IDs',
    ];
    const rows = filteredProducts.map((p) => [
      p.id,
      p.name,
      p.modelCode,
      p.category,
      p.manufacturingDate,
      p.assemblyLocation,
      p.status,
      p.components.length,
      p.components.map((c) => c.componentId).join(' | '),
    ]);
    downloadCsv('trustchain-products-compliance.csv', headers, rows);
    notify('success', 'CSV Exported', 'Downloaded trustchain-products-compliance.csv');
  };

  const handleExportSuppliers = () => {
    const headers = [
      'Supplier ID',
      'Company Name',
      'Category',
      'City',
      'Country',
      'Email',
      'Certificate Code',
      'Standard',
      'Expiry',
      'Status',
      'Compliance Score',
    ];
    const rows = suppliers.map((s) => [
      s.id,
      s.companyName,
      s.category,
      s.city,
      s.country,
      s.contactEmail,
      s.certificationCode,
      s.certificationStandard,
      s.certificationExpiry,
      s.status,
      s.complianceScore,
    ]);
    downloadCsv('trustchain-suppliers-audit.csv', headers, rows);
    notify('success', 'CSV Exported', 'Downloaded trustchain-suppliers-audit.csv');
  };

  const handleExportLedger = () => {
    const headers = [
      'Block Index',
      'Tx ID',
      'Product ID',
      'Supplier ID',
      'Component ID',
      'Action',
      'Location',
      'Timestamp',
      'Status',
      'Previous Hash',
      'SHA-256 Hash',
    ];
    const rows = transactions.map((t) => [
      t.index,
      t.id,
      t.productId,
      t.supplierId,
      t.componentId,
      t.action,
      t.location,
      t.timestamp,
      t.status,
      t.previousHash,
      t.hash,
    ]);
    downloadCsv('trustchain-provenance-ledger.csv', headers, rows);
    notify('success', 'CSV Exported', 'Downloaded trustchain-provenance-ledger.csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Compliance Reports & CSV Export
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Audit-ready supply chain metrics, supplier scores, and downloadable CSV datasets
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportProducts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Products CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportSuppliers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1B33] border border-slate-700/80 text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Suppliers CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportLedger}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1B33] border border-slate-700/80 text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Ledger CSV</span>
          </button>
        </div>
      </div>

      {/* Compliance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <p className="text-xs text-slate-400 font-medium">
            Product Verification Rate
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
            {stats.productRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {products.filter((p) => p.status === 'Verified').length} of{' '}
            {products.length} products
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <p className="text-xs text-slate-400 font-medium">
            Approved Supplier Ratio
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-cyan-400 tabular-nums">
            {stats.supplierRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Avg score {stats.avgSupplierScore}%
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <p className="text-xs text-slate-400 font-medium">
            Verified Ledger Events
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-100 tabular-nums">
            {stats.txRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {zkRecords.length} ZK simulation proofs logged
          </p>
        </div>

        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5">
          <p className="text-xs text-slate-400 font-medium">
            Open Counterfeit Alerts
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-red-400 tabular-nums">
            {counterfeitAlerts.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Requires remediation before release
          </p>
        </div>
      </div>

      {/* Supplier Compliance Chart */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Supplier Audit Score Comparison
        </h3>
        <p className="text-xs text-slate-400 mt-0.5 mb-5">
          Compliance audit index (0–100) across active and suspended vendors
        </p>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={supplierChartData}
              margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1E293B"
                vertical={false}
              />
              <XAxis
                dataKey="id"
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
              <Bar dataKey="Score" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Audit Summary Table */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Product Compliance Audit Summary
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Filter rows before exporting product CSV
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'verified', label: 'Verified Only' },
                { id: 'flagged', label: 'Pending / Flagged' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setReportFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  reportFilter === opt.id
                    ? 'bg-[#13223E] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#081020]">
                <th className="py-3 px-4">Product ID</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Mfg Date</th>
                <th className="py-3 px-4 text-right">Components</th>
                <th className="py-3 px-4">Compliance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filteredProducts.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-cyan-300 whitespace-nowrap">
                    {p.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-100">
                    {p.name}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{p.category}</td>
                  <td className="py-3 px-4 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                    {p.manufacturingDate}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-200 tabular-nums">
                    {p.components.length}
                  </td>
                  <td className="py-3 px-4">
                    <StatusLabel status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
