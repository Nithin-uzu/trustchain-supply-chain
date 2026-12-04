import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

export const PublicVerifyPage: React.FC = () => {
  const {
    currentUser,
    products,
    suppliers,
    transactions,
    counterfeitAlerts,
    selectedVerifyProductId,
    openPublicVerify,
    setActiveRoute,
  } = useTrustChain();

  const [lookupInput, setLookupInput] = useState(selectedVerifyProductId);

  const product = useMemo(
    () =>
      products.find(
        (p) => p.id.toUpperCase() === selectedVerifyProductId.trim().toUpperCase()
      ) ?? null,
    [products, selectedVerifyProductId]
  );

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers]
  );

  const productAlerts = useMemo(() => {
    if (!product) return [];
    return counterfeitAlerts.filter((a) => a.productId === product.id);
  }, [counterfeitAlerts, product]);

  const productLedger = useMemo(() => {
    if (!product) return [];
    return transactions
      .filter((t) => t.productId === product.id)
      .sort((a, b) => a.index - b.index);
  }, [transactions, product]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    openPublicVerify(lookupInput.trim().toUpperCase());
  };

  const verifyUrl = product
    ? `${window.location.origin}${window.location.pathname}?verify=${encodeURIComponent(product.id)}`
    : '';

  const isAuthentic =
    product && product.status === 'Verified' && productAlerts.length === 0;
  const isSuspicious =
    product &&
    (product.status === 'Suspicious' ||
      product.status === 'Rejected' ||
      productAlerts.length > 0);

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100">
      {/* If unauthenticated public visitor, render clean Public Header */}
      {!currentUser && (
        <header className="h-16 px-6 lg:px-10 border-b border-slate-800/80 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base text-slate-100">
              TrustChain
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute('auth')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Sign In to Workspace</span>
          </button>
        </header>
      )}

      <div className={`${!currentUser ? 'max-w-5xl mx-auto p-6 lg:p-10' : ''} space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
              Public Product Provenance Verification
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Scan a QR certificate or enter a Product ID to verify authentic electronics origin and component compliance
            </p>
          </div>
        </div>

        {/* Lookup & Quick Select Bar */}
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col md:flex-row gap-3">
          <form onSubmit={handleLookup} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Product ID (e.g., PRD-2026-101, PRD-2026-108)"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              Verify ID
            </button>
          </form>

          <select
            value={selectedVerifyProductId}
            onChange={(e) => {
              setLookupInput(e.target.value);
              openPublicVerify(e.target.value);
            }}
            aria-label="Select sample product to verify"
            className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} — {p.name} ({p.status})
              </option>
            ))}
          </select>
        </div>

        {!product ? (
          <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-12 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
            <p className="text-base font-semibold text-slate-100">
              Product ID "{selectedVerifyProductId}" Not Found
            </p>
            <p className="text-xs text-slate-400">
              No matching electronics hardware record exists in the TrustChain
              provenance registry.
            </p>
          </div>
        ) : (
          <>
            {/* Authenticity Verdict Banner */}
            <div
              className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isAuthentic
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : isSuspicious
                    ? 'bg-red-500/10 border-red-500/30'
                    : 'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {isAuthentic ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                ) : isSuspicious ? (
                  <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                )}

                <div>
                  <p
                    className={`text-base font-bold ${
                      isAuthentic
                        ? 'text-emerald-300'
                        : isSuspicious
                          ? 'text-red-300'
                          : 'text-amber-300'
                    }`}
                  >
                    {isAuthentic
                      ? 'Authentic Hardware Verified'
                      : isSuspicious
                        ? 'Counterfeit / Compliance Warning Flagged'
                        : 'Pending Final Compliance Approval'}
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    {isAuthentic
                      ? 'All components originate from approved suppliers with valid certificates and intact SHA-256 provenance.'
                      : isSuspicious
                        ? `${productAlerts.length} compliance anomaly alert(s) detected on this unit. Do not certify for deployment.`
                        : 'One or more supplier certifications are currently awaiting administrative review.'}
                  </p>
                </div>
              </div>

              <StatusLabel status={product.status} />
            </div>

            {/* Product Details + QR Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 bg-[#0B1426] border border-slate-800/80 rounded-xl p-6 space-y-5">
                <div>
                  <p className="font-mono text-xs text-cyan-400">
                    {product.id} · {product.modelCode}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-50 mt-1">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {product.category} · Assembled at {product.assemblyLocation}{' '}
                    on{' '}
                    <span className="tabular-nums">
                      {product.manufacturingDate}
                    </span>
                  </p>
                </div>

                {/* Alerts on this product if any */}
                {productAlerts.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/25 space-y-1.5">
                    <p className="text-xs font-semibold text-red-300">
                      Detected Counterfeit / Compliance Anomalies
                    </p>
                    {productAlerts.map((a) => (
                      <p key={a.id} className="text-xs text-red-200/90">
                        · {a.type}: {a.description}
                      </p>
                    ))}
                  </div>
                )}

                {/* Component Provenance Table */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-300 mb-3">
                    Verified Bill of Materials ({product.components.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 pr-3">Component ID</th>
                          <th className="py-2 pr-3">Component</th>
                          <th className="py-2 pr-3">Supplier</th>
                          <th className="py-2 pr-3">Certificate</th>
                          <th className="py-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {product.components.map((comp) => {
                          const sup = supplierMap.get(comp.supplierId);
                          return (
                            <tr key={comp.componentId}>
                              <td className="py-2.5 pr-3 font-mono text-cyan-300 whitespace-nowrap">
                                {comp.componentId}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-100">
                                {comp.name}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-300">
                                {sup?.companyName ?? comp.supplierId}
                              </td>
                              <td className="py-2.5 pr-3 font-mono text-slate-400">
                                {comp.certificateId}
                              </td>
                              <td className="py-2.5 text-right">
                                <StatusLabel
                                  status={
                                    sup?.status === 'Approved' && comp.verified
                                      ? 'Verified'
                                      : sup?.status === 'Pending'
                                        ? 'Pending'
                                        : 'Suspicious'
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Scannable QR Certificate */}
              <div className="lg:col-span-4 bg-[#0B1426] border border-slate-800/80 rounded-xl p-6 flex flex-col items-center justify-between gap-4">
                <div className="text-center">
                  <h4 className="font-display text-sm font-semibold text-slate-100">
                    QR Provenance Certificate
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Scan to open this verification record
                  </p>
                </div>

                <div className="p-4 bg-white rounded-xl">
                  <QRCodeSVG
                    value={verifyUrl}
                    size={168}
                    level="M"
                    includeMargin={false}
                  />
                </div>

                <div className="w-full pt-3 border-t border-slate-800 text-xs space-y-1">
                  <p className="text-slate-400">Latest Ledger SHA-256 Proof</p>
                  <p className="font-mono text-[11px] text-emerald-400 break-all">
                    {productLedger[productLedger.length - 1]?.hash ??
                      'No ledger block sealed yet'}
                  </p>
                </div>
              </div>
            </div>

            {/* Supply Chain Checkpoints */}
            <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-6">
              <h4 className="font-display text-sm font-semibold text-slate-100 mb-4">
                Custody & Audit Checkpoints ({productLedger.length})
              </h4>

              {productLedger.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No custody checkpoints recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {productLedger.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-medium text-slate-100">
                          {tx.action}
                        </p>
                        <p className="text-slate-400">{tx.details}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-slate-400 shrink-0">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {tx.location}
                        </span>
                        <span className="font-mono tabular-nums">
                          {new Date(tx.timestamp).toLocaleDateString()}
                        </span>
                        <StatusLabel status={tx.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
