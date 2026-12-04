import {
  CounterfeitAlert,
  LedgerTransaction,
  Product,
  Supplier,
} from '../types';
import { verifyLedgerChain } from './crypto';

export async function runCounterfeitAudit(
  suppliers: Supplier[],
  products: Product[],
  transactions: LedgerTransaction[]
): Promise<CounterfeitAlert[]> {
  const alerts: CounterfeitAlert[] = [];
  const now = new Date().toISOString();

  // 1. Detect Duplicate Component IDs across distinct products
  const componentMap = new Map<string, { productId: string; componentName: string }[]>();
  for (const product of products) {
    for (const comp of product.components) {
      const normalized = comp.componentId.trim().toUpperCase();
      if (!normalized) continue;
      const list = componentMap.get(normalized) ?? [];
      list.push({ productId: product.id, componentName: comp.name });
      componentMap.set(normalized, list);
    }
  }

  for (const [componentId, occurrences] of componentMap.entries()) {
    const distinctProducts = Array.from(new Set(occurrences.map((o) => o.productId)));
    if (distinctProducts.length > 1) {
      alerts.push({
        id: `ALT-DUP-${componentId}`,
        severity: 'Critical',
        type: 'Duplicate Component ID',
        productId: distinctProducts[distinctProducts.length - 1],
        componentId,
        description: `Component ID ${componentId} appears across ${distinctProducts.length} separate products (${distinctProducts.join(', ')}), indicating potential hardware cloning.`,
        detectedAt: now,
      });
    }
  }

  // 2. Detect Unapproved / Rejected Suppliers & 3. Invalid Certificates
  const supplierById = new Map(suppliers.map((s) => [s.id, s]));

  for (const product of products) {
    for (const comp of product.components) {
      const supplier = supplierById.get(comp.supplierId);
      if (!supplier) {
        alerts.push({
          id: `ALT-NOSUP-${product.id}-${comp.componentId}`,
          severity: 'Critical',
          type: 'Unapproved Supplier',
          productId: product.id,
          componentId: comp.componentId,
          supplierId: comp.supplierId,
          description: `Component ${comp.componentId} references unknown supplier ${comp.supplierId}.`,
          detectedAt: now,
        });
      } else if (supplier.status !== 'Approved') {
        alerts.push({
          id: `ALT-SUP-${product.id}-${comp.componentId}`,
          severity: supplier.status === 'Rejected' ? 'Critical' : 'Medium',
          type: 'Unapproved Supplier',
          productId: product.id,
          componentId: comp.componentId,
          supplierId: supplier.id,
          description: `Supplier ${supplier.companyName} (${supplier.id}) is currently marked "${supplier.status}" for component ${comp.name}.`,
          detectedAt: now,
        });
      }

      const cert = comp.certificateId.trim().toUpperCase();
      const isInvalidCert =
        !cert ||
        cert.includes('INVALID') ||
        cert.includes('REVOKED') ||
        cert.includes('EXPIRED') ||
        cert.length < 6;

      const supplierCertExpired =
        supplier && new Date(supplier.certificationExpiry) < new Date();

      if (isInvalidCert || supplierCertExpired) {
        alerts.push({
          id: `ALT-CERT-${product.id}-${comp.componentId}`,
          severity: 'High',
          type: 'Invalid Certificate',
          productId: product.id,
          componentId: comp.componentId,
          supplierId: comp.supplierId,
          description: isInvalidCert
            ? `Certificate "${comp.certificateId || 'MISSING'}" on ${comp.componentId} failed syntax/revocation validation.`
            : `Supplier certificate ${supplier?.certificationCode} expired on ${supplier?.certificationExpiry}.`,
          detectedAt: now,
        });
      }
    }
  }

  // 4. Detect Modified Ledger Records via Web Crypto SHA-256 chain check
  const ledgerResult = await verifyLedgerChain(transactions);
  if (!ledgerResult.valid) {
    for (const issue of ledgerResult.issues) {
      const tx = transactions.find((t) => t.index === issue.index);
      alerts.push({
        id: `ALT-LEDGER-${issue.index}-${issue.txId}`,
        severity: 'Critical',
        type: 'Modified Ledger Record',
        productId: tx?.productId ?? 'LEDGER',
        componentId: tx?.componentId,
        txId: issue.txId,
        description: `Block #${issue.index} (${issue.txId}): ${issue.reason}`,
        detectedAt: now,
      });
    }
  }

  return alerts;
}
