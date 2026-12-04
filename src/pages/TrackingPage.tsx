import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { LedgerTransaction } from '../types';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

export const TrackingPage: React.FC = () => {
  const {
    products,
    suppliers,
    transactions,
    appendLedgerEvent,
    openPublicVerify,
    selectedTrackProductId,
    notify,
  } = useTrustChain();

  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    selectedTrackProductId || products[0]?.id || 'PRD-2026-101'
  );

  // Add checkpoint form
  const [showAddForm, setShowAddForm] = useState(false);
  const [checkpointAction, setCheckpointAction] = useState(
    'Distribution Hub Customs Clearance'
  );
  const [checkpointLocation, setCheckpointLocation] = useState(
    'Rotterdam, Netherlands'
  );
  const [checkpointComponentId, setCheckpointComponentId] = useState('');
  const [checkpointDetails, setCheckpointDetails] = useState('');
  const [checkpointStatus, setCheckpointStatus] =
    useState<LedgerTransaction['status']>('Verified');
  const [formError, setFormError] = useState('');

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.modelCode.toLowerCase().includes(q)
    );
  }, [products, search]);

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  const productTimeline = useMemo(() => {
    if (!activeProduct) return [];
    return transactions
      .filter((tx) => tx.productId === activeProduct.id)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }, [transactions, activeProduct]);

  const handleAddCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!activeProduct) return;
    if (checkpointAction.trim().length < 3) {
      setFormError('Checkpoint action description is required.');
      return;
    }
    if (checkpointLocation.trim().length < 2) {
      setFormError('Location is required.');
      return;
    }

    const comp =
      activeProduct.components.find(
        (c) => c.componentId === checkpointComponentId
      ) ?? activeProduct.components[0];

    await appendLedgerEvent({
      productId: activeProduct.id,
      supplierId: comp?.supplierId ?? activeProduct.manufacturerId,
      componentId: comp?.componentId ?? 'ASSEMBLY-ROOT',
      action: checkpointAction.trim(),
      location: checkpointLocation.trim(),
      status: checkpointStatus,
      details:
        checkpointDetails.trim() ||
        `Checkpoint recorded for ${activeProduct.name}.`,
    });

    notify(
      'success',
      'Supply Chain Event Logged',
      `Appended SHA-256 checkpoint to ${activeProduct.id}.`
    );
    setCheckpointDetails('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Supply Chain Tracking
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            End-to-end component provenance timeline across suppliers, facilities, and QA checkpoints
          </p>
        </div>

        {activeProduct && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCheckpointComponentId(
                  activeProduct.components[0]?.componentId ?? ''
                );
                setShowAddForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Checkpoint</span>
            </button>
            <button
              type="button"
              onClick={() => openPublicVerify(activeProduct.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1B33] border border-slate-700/80 text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public View</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Product Selector List */}
        <div className="lg:col-span-4 bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3 max-h-[680px]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter products..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {filteredProducts.map((p) => {
              const selected = activeProduct?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProductId(p.id)}
                  className={`w-full py-3 px-3 text-left transition-colors rounded-lg ${
                    selected
                      ? 'bg-cyan-500/10 border border-cyan-500/30'
                      : 'hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-cyan-300">
                      {p.id}
                    </span>
                    <StatusLabel status={p.status} />
                  </div>
                  <p className="text-sm font-medium text-slate-100 mt-1 truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {p.components.length} components ·{' '}
                    <span className="tabular-nums">{p.manufacturingDate}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Product Timeline */}
        <div className="lg:col-span-8 space-y-5">
          {activeProduct ? (
            <>
              {/* Product Summary Header */}
              <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-cyan-400">
                      {activeProduct.id} · {activeProduct.modelCode}
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-100 mt-1">
                      {activeProduct.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Assembly: {activeProduct.assemblyLocation} · Mfg Date{' '}
                      <span className="tabular-nums">
                        {activeProduct.manufacturingDate}
                      </span>
                    </p>
                  </div>
                  <StatusLabel status={activeProduct.status} />
                </div>

                {/* Add Checkpoint Form */}
                {showAddForm && (
                  <form
                    onSubmit={handleAddCheckpoint}
                    className="mt-5 pt-5 border-t border-slate-800 space-y-3"
                    noValidate
                  >
                    <p className="text-xs font-semibold text-cyan-300">
                      Append New Supply Chain Checkpoint
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={checkpointAction}
                        onChange={(e) => setCheckpointAction(e.target.value)}
                        placeholder="Checkpoint action"
                        className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      />
                      <input
                        type="text"
                        value={checkpointLocation}
                        onChange={(e) => setCheckpointLocation(e.target.value)}
                        placeholder="Facility / City"
                        className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={checkpointComponentId}
                        onChange={(e) =>
                          setCheckpointComponentId(e.target.value)
                        }
                        className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      >
                        {activeProduct.components.map((c) => (
                          <option key={c.componentId} value={c.componentId}>
                            {c.componentId} — {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={checkpointStatus}
                        onChange={(e) =>
                          setCheckpointStatus(
                            e.target.value as LedgerTransaction['status']
                          )
                        }
                        className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      >
                        <option value="Verified">Verified</option>
                        <option value="Pending">Pending</option>
                        <option value="Suspicious">Suspicious</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={checkpointDetails}
                      onChange={(e) => setCheckpointDetails(e.target.value)}
                      placeholder="Inspection notes or customs reference..."
                      className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                    />
                    {formError && (
                      <p className="text-xs text-red-400">{formError}</p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-3 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-800 hover:bg-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                      >
                        Sign & Append Event
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Interactive Timeline */}
              <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6">
                <h4 className="font-display text-sm font-semibold text-slate-200 mb-5">
                  Chronological Provenance Timeline ({productTimeline.length}{' '}
                  events)
                </h4>

                {productTimeline.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6 text-center">
                    No ledger events recorded for this product yet. Use "Log
                    Checkpoint" above to append the first milestone.
                  </p>
                ) : (
                  <ol className="relative border-l border-slate-800 ml-3 space-y-6">
                    {productTimeline.map((tx) => {
                      const sup = supplierMap.get(tx.supplierId);
                      const StepIcon =
                        tx.status === 'Verified'
                          ? CheckCircle2
                          : tx.status === 'Pending'
                            ? Clock
                            : ShieldAlert;
                      const iconColor =
                        tx.status === 'Verified'
                          ? 'text-emerald-400'
                          : tx.status === 'Pending'
                            ? 'text-amber-400'
                            : 'text-red-400';

                      return (
                        <li key={tx.id} className="ml-6 relative">
                          <span
                            className={`absolute -left-[35px] top-0.5 w-5 h-5 rounded-full bg-[#0B1426] border border-slate-700 flex items-center justify-center ${iconColor}`}
                          >
                            <StepIcon className="w-3.5 h-3.5" />
                          </span>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <p className="text-sm font-semibold text-slate-100">
                              {tx.action}
                            </p>
                            <StatusLabel status={tx.status} />
                          </div>

                          <p className="text-xs text-slate-300 mt-1">
                            {tx.details}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                            <span>
                              Supplier:{' '}
                              <span className="text-slate-200">
                                {sup?.companyName ?? tx.supplierId}
                              </span>
                            </span>
                            <span>
                              Component:{' '}
                              <span className="font-mono text-cyan-300">
                                {tx.componentId}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {tx.location}
                            </span>
                            <span className="font-mono tabular-nums">
                              {new Date(tx.timestamp).toLocaleString()}
                            </span>
                          </div>

                          <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                            Block #{tx.index} · {tx.id} · SHA-256:{' '}
                            {tx.hash.slice(0, 20)}…
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </>
          ) : (
            <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-12 text-center text-sm text-slate-400">
              Select a product to inspect its supply chain journey.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
