import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ExternalLink,
  Link2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CounterfeitAlert } from '../types';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

export const CounterfeitPage: React.FC = () => {
  const {
    counterfeitAlerts,
    products,
    suppliers,
    refreshCounterfeitAudit,
    updateProductStatus,
    openPublicVerify,
    setActiveRoute,
  } = useTrustChain();

  const [typeFilter, setTypeFilter] = useState<'All' | CounterfeitAlert['type']>(
    'All'
  );
  const [search, setSearch] = useState('');
  const [scanning, setScanning] = useState(false);

  // Manual component / serial lookup
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    searched: string;
    matches: Array<{
      productId: string;
      productName: string;
      componentId: string;
      componentName: string;
      supplierName: string;
      supplierStatus: string;
      certificateId: string;
      duplicateCount: number;
    }>;
  } | null>(null);

  const counts = useMemo(() => {
    return {
      duplicate: counterfeitAlerts.filter(
        (a) => a.type === 'Duplicate Component ID'
      ).length,
      unapproved: counterfeitAlerts.filter(
        (a) => a.type === 'Unapproved Supplier'
      ).length,
      invalidCert: counterfeitAlerts.filter(
        (a) => a.type === 'Invalid Certificate'
      ).length,
      modifiedLedger: counterfeitAlerts.filter(
        (a) => a.type === 'Modified Ledger Record'
      ).length,
    };
  }, [counterfeitAlerts]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return counterfeitAlerts.filter((a) => {
      if (typeFilter !== 'All' && a.type !== typeFilter) return false;
      if (!q) return true;
      return (
        a.productId.toLowerCase().includes(q) ||
        (a.componentId?.toLowerCase().includes(q) ?? false) ||
        (a.supplierId?.toLowerCase().includes(q) ?? false) ||
        a.description.toLowerCase().includes(q)
      );
    });
  }, [counterfeitAlerts, typeFilter, search]);

  const handleScan = async () => {
    setScanning(true);
    await refreshCounterfeitAudit();
    setScanning(false);
  };

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupQuery.trim().toUpperCase();
    if (!q) return;

    const supplierMap = new Map(suppliers.map((s) => [s.id, s]));
    const allCompIds = products.flatMap((p) =>
      p.components.map((c) => c.componentId.toUpperCase())
    );

    const matches: NonNullable<typeof lookupResult>['matches'] = [];
    for (const p of products) {
      for (const c of p.components) {
        if (
          c.componentId.toUpperCase().includes(q) ||
          p.id.toUpperCase().includes(q)
        ) {
          const sup = supplierMap.get(c.supplierId);
          const duplicateCount = allCompIds.filter(
            (id) => id === c.componentId.toUpperCase()
          ).length;
          matches.push({
            productId: p.id,
            productName: p.name,
            componentId: c.componentId,
            componentName: c.name,
            supplierName: sup?.companyName ?? c.supplierId,
            supplierStatus: sup?.status ?? 'Unknown',
            certificateId: c.certificateId,
            duplicateCount,
          });
        }
      }
    }

    setLookupResult({ searched: q, matches });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Counterfeit & Anomaly Detection
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Automated rules engine scanning duplicate IDs, unapproved suppliers, invalid certificates, and modified SHA-256 records
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? 'Scanning…' : 'Run Deep Scan'}</span>
        </button>
      </div>

      {/* 4 Vector Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400">
            Duplicate Component IDs
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-red-400 tabular-nums">
            {counts.duplicate}
          </p>
        </div>
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400">
            Unapproved Suppliers
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {counts.unapproved}
          </p>
        </div>
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400">
            Invalid / Revoked Certificates
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-rose-400 tabular-nums">
            {counts.invalidCert}
          </p>
        </div>
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400">
            Modified Ledger Records
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-red-400 tabular-nums">
            {counts.modifiedLedger}
          </p>
        </div>
      </div>

      {/* Manual Serial / Component Scanner */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            Instant Component & Serial Lookup
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Verify any component ID (try{' '}
            <button
              type="button"
              onClick={() => setLookupQuery('CMP-CPU-9001')}
              className="font-mono text-cyan-400 hover:underline"
            >
              CMP-CPU-9001
            </button>{' '}
            or{' '}
            <button
              type="button"
              onClick={() => setLookupQuery('CMP-PWR-8802')}
              className="font-mono text-cyan-400 hover:underline"
            >
              CMP-PWR-8802
            </button>
            ) for cloning or revocation
          </p>
        </div>

        <form
          onSubmit={handleManualLookup}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            placeholder="Enter Component ID or Product ID (e.g., CMP-CPU-9001)"
            className="flex-1 px-3.5 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#13223E] border border-cyan-500/30 text-cyan-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Inspect Serial
          </button>
        </form>

        {lookupResult && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            {lookupResult.matches.length === 0 ? (
              <p className="text-xs text-slate-400">
                No registered component or product matched{' '}
                <span className="font-mono text-slate-200">
                  {lookupResult.searched}
                </span>
                .
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {lookupResult.matches.map((m, i) => (
                  <div
                    key={`${m.productId}-${m.componentId}-${i}`}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-100">
                        <span className="font-mono text-cyan-300">
                          {m.componentId}
                        </span>{' '}
                        in {m.productName} ({m.productId})
                      </p>
                      <p className="text-slate-400">
                        Supplier: {m.supplierName} ({m.supplierStatus}) · Cert:{' '}
                        <span className="font-mono">{m.certificateId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {m.duplicateCount > 1 && (
                        <span className="text-red-400 font-semibold">
                          Cloned ({m.duplicateCount}x occurrences)
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => openPublicVerify(m.productId)}
                        className="text-cyan-400 hover:underline"
                      >
                        Verify Product
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter alerts by product, component, or description..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg">
          {(
            [
              'All',
              'Duplicate Component ID',
              'Unapproved Supplier',
              'Invalid Certificate',
              'Modified Ledger Record',
            ] as const
          ).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-[#13223E] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'All' ? 'All Alerts' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl overflow-hidden">
        {filteredAlerts.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-medium text-slate-200">
              No counterfeit anomalies matched this filter
            </p>
            <p className="text-xs text-slate-400">
              All scanned products and ledger records passed this rule check.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/20 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AlertOctagon className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-sm font-semibold text-slate-100">
                        {alert.type}
                      </span>
                      <StatusLabel status={alert.severity} />
                      <span className="font-mono text-xs text-cyan-300">
                        {alert.productId}
                      </span>
                      {alert.componentId && (
                        <span className="font-mono text-xs text-slate-400">
                          · {alert.componentId}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  {alert.type === 'Modified Ledger Record' ? (
                    <button
                      type="button"
                      onClick={() => setActiveRoute('ledger')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#13223E] text-cyan-300 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Inspect Ledger</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          updateProductStatus(alert.productId, 'Suspicious')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/15 text-red-300 hover:bg-red-500/25 whitespace-nowrap"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Quarantine</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPublicVerify(alert.productId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#13223E] text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
