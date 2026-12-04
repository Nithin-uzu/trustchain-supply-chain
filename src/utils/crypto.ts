import { LedgerTransaction, LedgerVerificationResult } from '../types';

export const GENESIS_HASH =
  '0000000000000000000000000000000000000000000000000000000000000000';

/**
 * Computes a real SHA-256 hex digest using the browser Web Crypto API.
 */
export async function sha256(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Canonical serialization of a transaction's payload for deterministic SHA-256 hashing.
 * Any modification to any field inside the payload will invalidate its SHA-256 digest.
 */
export function serializeTransactionPayload(
  tx: Omit<LedgerTransaction, 'hash'>
): string {
  return JSON.stringify({
    index: tx.index,
    id: tx.id,
    productId: tx.productId,
    supplierId: tx.supplierId,
    componentId: tx.componentId,
    action: tx.action,
    location: tx.location,
    timestamp: tx.timestamp,
    status: tx.status,
    details: tx.details,
    previousHash: tx.previousHash,
  });
}

export async function computeTransactionHash(
  tx: Omit<LedgerTransaction, 'hash'>
): Promise<string> {
  return sha256(serializeTransactionPayload(tx));
}

/**
 * Builds a valid hash-chained array of transactions from raw unsigned events.
 */
export async function buildHashChain(
  rawTransactions: Array<Omit<LedgerTransaction, 'index' | 'previousHash' | 'hash'>>
): Promise<LedgerTransaction[]> {
  const chain: LedgerTransaction[] = [];
  let prevHash = GENESIS_HASH;

  for (let i = 0; i < rawTransactions.length; i++) {
    const unsigned: Omit<LedgerTransaction, 'hash'> = {
      ...rawTransactions[i],
      index: i + 1,
      previousHash: prevHash,
    };
    const hash = await computeTransactionHash(unsigned);
    chain.push({ ...unsigned, hash });
    prevHash = hash;
  }

  return chain;
}

/**
 * Verifies the entire ledger sequentially:
 * 1. Checks that each record's previousHash matches the preceding record's hash (or GENESIS_HASH for index 1).
 * 2. Recomputes SHA-256(payload) and verifies it matches the stored hash.
 */
export async function verifyLedgerChain(
  transactions: LedgerTransaction[]
): Promise<LedgerVerificationResult> {
  const brokenIndices: number[] = [];
  const issues: LedgerVerificationResult['issues'] = [];

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    const expectedPrevHash = i === 0 ? GENESIS_HASH : transactions[i - 1].hash;

    if (tx.previousHash !== expectedPrevHash) {
      brokenIndices.push(tx.index);
      issues.push({
        index: tx.index,
        txId: tx.id,
        reason: `Broken chain link: previousHash (${tx.previousHash.slice(0, 12)}…) does not match Block #${i} hash (${expectedPrevHash.slice(0, 12)}…).`,
      });
    }

    const recomputed = await computeTransactionHash({
      index: tx.index,
      id: tx.id,
      productId: tx.productId,
      supplierId: tx.supplierId,
      componentId: tx.componentId,
      action: tx.action,
      location: tx.location,
      timestamp: tx.timestamp,
      status: tx.status,
      details: tx.details,
      previousHash: tx.previousHash,
    });

    if (recomputed !== tx.hash) {
      if (!brokenIndices.includes(tx.index)) {
        brokenIndices.push(tx.index);
      }
      issues.push({
        index: tx.index,
        txId: tx.id,
        reason: `Content tampered: stored hash (${tx.hash.slice(0, 12)}…) does not match recomputed SHA-256 (${recomputed.slice(0, 12)}…).`,
      });
    }
  }

  return {
    valid: issues.length === 0,
    checkedCount: transactions.length,
    brokenIndices,
    issues,
    verifiedAt: new Date().toISOString(),
  };
}
