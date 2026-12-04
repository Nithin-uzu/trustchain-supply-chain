export type UserRole = 'Admin' | 'Supplier' | 'Manufacturer';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  company: string;
  supplierId?: string;
  createdAt: string;
}

export type SupplierStatus = 'Approved' | 'Pending' | 'Rejected';

export type SupplierCategory =
  | 'Battery Supplier'
  | 'Display Supplier'
  | 'Processor Supplier'
  | 'Final Assembly Manufacturer'
  | 'Memory & Storage'
  | 'PCB & Enclosure'
  | 'Sensor Modules'
  | 'Power Electronics';

export interface Supplier {
  id: string;
  companyName: string;
  category: SupplierCategory;
  country: string;
  city: string;
  contactEmail: string;
  certificationCode: string;
  certificationStandard: string;
  certificationExpiry: string;
  status: SupplierStatus;
  complianceScore: number;
  registeredAt: string;
}

export type ProductStatus = 'Verified' | 'Pending' | 'Suspicious' | 'Rejected';

export interface ProductComponent {
  componentId: string;
  name: string;
  category: string;
  supplierId: string;
  batchNumber: string;
  certificateId: string;
  verified: boolean;
}

export interface Product {
  id: string;
  name: string;
  modelCode: string;
  category: string;
  manufacturerId: string;
  manufacturingDate: string;
  assemblyLocation: string;
  status: ProductStatus;
  components: ProductComponent[];
  createdAt: string;
}

export type TransactionStatus = 'Verified' | 'Pending' | 'Suspicious' | 'Rejected';

export interface LedgerTransaction {
  index: number;
  id: string;
  productId: string;
  supplierId: string;
  componentId: string;
  action: string;
  location: string;
  timestamp: string;
  status: TransactionStatus;
  details: string;
  previousHash: string;
  hash: string;
}

export interface LedgerVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenIndices: number[];
  issues: {
    index: number;
    txId: string;
    reason: string;
  }[];
  verifiedAt: string;
}

export interface ZkVerificationRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  claimType: string;
  thresholdLabel: string;
  commitmentHash: string;
  challengeToken: string;
  passed: boolean;
  timestamp: string;
  simulationMode: true;
}

export interface CounterfeitAlert {
  id: string;
  severity: 'Critical' | 'High' | 'Medium';
  type:
    | 'Duplicate Component ID'
    | 'Unapproved Supplier'
    | 'Invalid Certificate'
    | 'Modified Ledger Record';
  productId: string;
  componentId?: string;
  supplierId?: string;
  txId?: string;
  description: string;
  detectedAt: string;
}

export type PageRoute =
  | 'auth'
  | 'dashboard'
  | 'suppliers'
  | 'products'
  | 'tracking'
  | 'zk-verification'
  | 'ledger'
  | 'counterfeit'
  | 'reports'
  | 'public-verify';
