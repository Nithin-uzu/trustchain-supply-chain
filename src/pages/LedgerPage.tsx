import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { TransactionStatus } from '../types';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

export const LedgerPage: React.FC = () => {
  const {
    transactions,
    lastLedgerCheck,
    verifyLedger,
    tamperTransaction,
    repairLedger,
  } = useTrustChain();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TransactionStatus>(
    'All'
  );
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [verifying, setVerifying] = useState(false);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (statusFilter !== 'All' && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.productId.toLowerCase().includes(q) ||
        tx.componentId.toLowerCase().includes(q) ||
        tx.action.toLowerCase().includes(q) ||
        tx.hash.toLowerCase().includes(q)
      );
    });
    return sortOrder === 'desc' ? [...list].reverse() : list;
  }, [transactions, search, statusFilter, sortOrder]);

  const handleVerify = async () => {
    setVerifying(true);
    await verifyLedger();
    setVerifying(false);
  };

  const brokenSet = useMemo(
    () => new Set(lastLedgerCheck?.brokenIndices ?? []),
    [lastLedgerCheck]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Digital Provenance Ledger
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Immutable-style SHA-256 hash chain linking {transactions.length}{' '}
            supply-chain records sequentially
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastLedgerCheck && !lastLedgerCheck.valid && (
            <button
              type="button"
              onClick={repairLedger}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-Sync Chain Hashes</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{verifying ? 'Verifying SHA-256…' : 'Verify Ledger'}</span>
          </button>
        </div>
      </div>

      {/* Integrity Status Banner */}
      {lastLedgerCheck && (
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            lastLedgerCheck.valid
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-red-500/10 border-red-500/30 text-red-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {lastLedgerCheck.valid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-1">
              <p className="text-sm font-semibold">
                {lastLedgerCheck.valid
                  ? `Cryptographic Integrity Confirmed (${lastLedgerCheck.checkedCount} Blocks Valid)`
                  : `Ledger Tampering Detected (${lastLedgerCheck.issues.length} Integrity Failure${lastLedgerCheck.issues.length > 1 ? 's' : ''})`}
              </p>
              {lastLedgerCheck.valid ? (
                <p className="text-emerald-300/80">
                  Every block's recomputed Web Crypto SHA-256 digest and previous
                  hash pointer matched sequentially.
                </p>
              ) : (
                <ul className="space-y-1 text-red-300/90">
                  {lastLedgerCheck.issues.map((issue, idx) => (
                    <li key={idx}>
                      Block #{issue.index} ({issue.txId}): {issue.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <span className="font-mono text-[11px] opacity-80 shrink-0 tabular-nums">
            Checked {new Date(lastLedgerCheck.verifiedAt).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Tx ID, product ID, component ID, action, or SHA-256 hash..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg">
            {(['All', 'Verified', 'Pending', 'Suspicious', 'Rejected'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#13223E] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'desc' | 'asc')}
            aria-label="Sort ledger order"
            className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="desc">Block Order: Latest First</option>
            <option value="asc">Block Order: Genesis First</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#081020]">
                <th className="py-3 px-4">Block</th>
                <th className="py-3 px-4">Product & Component</th>
                <th className="py-3 px-4">Event Payload</th>
                <th className="py-3 px-4">Previous Hash → Current SHA-256</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Tamper Demo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filteredTransactions.map((tx) => {
                const isBroken = brokenSet.has(tx.index);
                return (
                  <tr
                    key={tx.id}
                    className={`transition-colors ${
                      isBroken
                        ? 'bg-red-500/10 hover:bg-red-500/15'
                        : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <p className="text-slate-100 font-semibold">
                        #{tx.index}
                      </p>
                      <p className="text-slate-400">{tx.id}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono text-cyan-300">{tx.productId}</p>
                      <p className="font-mono text-slate-400">
                        {tx.componentId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-medium text-slate-100">{tx.action}</p>
                      <p className="text-slate-400 mt-0.5 line-clamp-2">
                        {tx.details}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                        {tx.location} ·{' '}
                        {new Date(tx.timestamp).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <p className="text-slate-500">
                        Prev: {tx.previousHash.slice(0, 16)}…
                      </p>
                      <p
                        className={
                          isBroken ? 'text-red-400 font-semibold' : 'text-emerald-400'
                        }
                      >
                        Curr: {tx.hash.slice(0, 16)}…
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={isBroken ? 'Tampered' : tx.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          tamperTransaction(
                            tx.index,
                            `[UNAUTHORIZED EDIT @ ${new Date().toLocaleTimeString()}] Substituted uncertified batch.`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 transition-colors whitespace-nowrap"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Simulate Tamper</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
