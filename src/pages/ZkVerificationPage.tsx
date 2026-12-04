import React, { useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Info,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useTrustChain } from '../context/TrustChainContext';
import { sha256 } from '../utils/crypto';
import { StatusLabel } from '../components/StatusLabel';

interface ClaimDefinition {
  id: string;
  label: string;
  thresholdLabel: string;
  unit: string;
  defaultValue: number;
  evaluate: (val: number) => boolean;
}

const CLAIMS: ClaimDefinition[] = [
  {
    id: 'cobalt',
    label: 'Conflict-Free Cobalt Sourcing',
    thresholdLabel: 'Ethical Mineral Purity >= 99.0%',
    unit: '%',
    defaultValue: 99.4,
    evaluate: (v) => v >= 99.0,
  },
  {
    id: 'rohs',
    label: 'RoHS Lead-Free Compliance',
    thresholdLabel: 'Lead Concentration <= 0.10%',
    unit: '%',
    defaultValue: 0.04,
    evaluate: (v) => v <= 0.1,
  },
  {
    id: 'carbon',
    label: 'ISO 14001 Fab Carbon Cap',
    thresholdLabel: 'Emissions <= 45.0 kg CO2e / wafer',
    unit: 'kg CO2e',
    defaultValue: 38.2,
    evaluate: (v) => v <= 45.0,
  },
];

export const ZkVerificationPage: React.FC = () => {
  const { suppliers, zkRecords, addZkRecord, notify } = useTrustChain();

  const [selectedSupplierId, setSelectedSupplierId] = useState(
    suppliers[0]?.id ?? 'SUP-BAT-01'
  );
  const [selectedClaimId, setSelectedClaimId] = useState(CLAIMS[0].id);
  const [secretValue, setSecretValue] = useState(String(CLAIMS[0].defaultValue));
  const [confidentialNote, setConfidentialNote] = useState(
    'Refinery Batch #KR-882 · Unit Cost $14.20'
  );
  const [saltNonce, setSaltNonce] = useState('SALT-784129');
  const [formError, setFormError] = useState('');

  const [generatedProof, setGeneratedProof] = useState<{
    supplierId: string;
    supplierName: string;
    claimType: string;
    thresholdLabel: string;
    commitmentHash: string;
    challengeToken: string;
    passed: boolean;
  } | null>(null);

  const activeClaim =
    CLAIMS.find((c) => c.id === selectedClaimId) ?? CLAIMS[0];

  const handleClaimChange = (claimId: string) => {
    setSelectedClaimId(claimId);
    const next = CLAIMS.find((c) => c.id === claimId);
    if (next) setSecretValue(String(next.defaultValue));
    setGeneratedProof(null);
  };

  const handleGenerateSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const numVal = Number(secretValue);
    if (Number.isNaN(numVal)) {
      setFormError('Enter a valid numeric confidential measurement.');
      return;
    }
    if (saltNonce.trim().length < 4) {
      setFormError('Salt nonce must be at least 4 characters.');
      return;
    }

    const supplier = suppliers.find((s) => s.id === selectedSupplierId);
    if (!supplier) return;

    const passed = activeClaim.evaluate(numVal);
    // Hash the private witness + salt using Web Crypto SHA-256 so the secret is never exposed in the public commitment
    const commitmentInput = `${supplier.id}|${activeClaim.id}|${numVal}|${confidentialNote}|${saltNonce}`;
    const commitmentHash = await sha256(commitmentInput);
    const challengeToken = `CHL-${Math.floor(1000 + Math.random() * 9000)}-${supplier.id.slice(-2)}`;

    setGeneratedProof({
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      claimType: activeClaim.label,
      thresholdLabel: activeClaim.thresholdLabel,
      commitmentHash,
      challengeToken,
      passed,
    });

    notify(
      'info',
      'Simulation Commitment Generated',
      'Private supplier inputs hashed locally. Review the Verifier panel to attest.'
    );
  };

  const handleRecordVerification = () => {
    if (!generatedProof) return;
    addZkRecord(generatedProof);
    setGeneratedProof(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
          Zero-Knowledge Compliance Verification
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Interactive selective-disclosure simulation demonstrating threshold compliance without exposing trade secrets
        </p>
      </div>

      {/* Explicit Simulation Notice */}
      <div className="bg-[#0F1B33] border border-cyan-500/30 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed space-y-1">
          <p className="font-semibold text-cyan-300">
            Simulation Notice — Educational Demonstration Only
          </p>
          <p>
            This module simulates the workflow of Zero-Knowledge Proof (ZKP)
            selective disclosure using Web Crypto SHA-256 hash commitments and
            salted nonces. It is explicitly a conceptual simulation for college
            demonstration and does not execute a real zk-SNARK or zk-STARK
            arithmetic circuit.
          </p>
        </div>
      </div>

      {/* Two-Column Prover & Verifier Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Prover Panel */}
        <div className="lg:col-span-6 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-cyan-400" />
              <span>1. Prover (Supplier Confidential Inputs)</span>
            </h3>
            <span className="text-xs text-slate-400">Private Witness</span>
          </div>

          <form
            onSubmit={handleGenerateSimulation}
            className="space-y-4 flex-1 flex flex-col"
            noValidate
          >
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Supplier Entity
              </label>
              <select
                value={selectedSupplierId}
                onChange={(e) => {
                  setSelectedSupplierId(e.target.value);
                  setGeneratedProof(null);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName} ({s.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Compliance Claim Rule
              </label>
              <select
                value={selectedClaimId}
                onChange={(e) => handleClaimChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {CLAIMS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.thresholdLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Secret Measured Value ({activeClaim.unit})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={secretValue}
                  onChange={(e) => setSecretValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Hidden from verifier · Rule: {activeClaim.thresholdLabel}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Blinding Salt / Nonce
                </label>
                <input
                  type="text"
                  value={saltNonce}
                  onChange={(e) => setSaltNonce(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Proprietary Trade Secret (Never Shared)
              </label>
              <input
                type="text"
                value={confidentialNote}
                onChange={(e) => setConfidentialNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {formError && (
              <p className="text-xs text-red-400" role="alert">
                {formError}
              </p>
            )}

            <div className="mt-auto pt-3">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Generate Simulated Commitment Proof</span>
              </button>
            </div>
          </form>
        </div>

        {/* Verifier Panel */}
        <div className="lg:col-span-6 bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>2. Verifier (Public Disclosure View)</span>
            </h3>
            <span className="text-xs text-slate-400">Zero Secret Exposure</span>
          </div>

          {!generatedProof ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 border border-dashed border-slate-800 rounded-lg">
              <p className="text-sm text-slate-300">
                No active commitment proof generated yet.
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Enter confidential supplier metrics on the left and generate a
                simulated commitment to inspect what the auditor sees.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#060D1A] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Supplier</span>
                    <span className="font-medium text-slate-100">
                      {generatedProof.supplierName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Public Claim</span>
                    <span className="text-cyan-300">
                      {generatedProof.claimType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Threshold Checked</span>
                    <span className="text-slate-200">
                      {generatedProof.thresholdLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      Raw Secret Value & Cost
                    </span>
                    <span className="font-mono text-slate-500">
                      [REDACTED / ZERO-DISCLOSURE]
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#060D1A] border border-slate-800 space-y-1.5">
                  <p className="text-slate-400">
                    SHA-256 Salted Commitment Digest
                  </p>
                  <p className="font-mono text-[11px] text-cyan-300 break-all">
                    {generatedProof.commitmentHash}
                  </p>
                  <p className="text-slate-400 pt-1">
                    Challenge Token:{' '}
                    <span className="font-mono text-slate-200">
                      {generatedProof.challengeToken}
                    </span>
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-lg border flex items-center gap-3 ${
                    generatedProof.passed
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}
                >
                  {generatedProof.passed ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-semibold">
                      Simulated Proof Assertion:{' '}
                      {generatedProof.passed
                        ? 'COMPLIANT (PASS)'
                        : 'THRESHOLD VIOLATION (FAIL)'}
                    </p>
                    <p className="text-xs opacity-85 mt-0.5">
                      Verifier confirms threshold predicate without reading raw
                      supplier data.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRecordVerification}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                Verify & Log Simulation Attestation
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recorded ZK Simulation Log */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Recorded ZK Simulation Attestations
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              All entries explicitly tagged as simulated selective-disclosure proofs
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {zkRecords.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#081020]">
                <th className="py-3 px-4">Sim ID</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Claim Verified</th>
                <th className="py-3 px-4">SHA-256 Commitment</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {zkRecords.map((rec) => (
                <tr
                  key={rec.id}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-cyan-300 whitespace-nowrap">
                    {rec.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-100">
                    {rec.supplierName}
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    <p>{rec.claimType}</p>
                    <p className="text-[11px] text-slate-500">
                      {rec.thresholdLabel} · Simulation
                    </p>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {rec.commitmentHash.slice(0, 22)}…
                  </td>
                  <td className="py-3 px-4">
                    <StatusLabel status={rec.passed ? 'Passed' : 'Rejected'} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                    {new Date(rec.timestamp).toLocaleDateString()}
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
