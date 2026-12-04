import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CounterfeitAlert,
  LedgerTransaction,
  LedgerVerificationResult,
  PageRoute,
  Product,
  Supplier,
  SupplierStatus,
  UserAccount,
  UserRole,
  ZkVerificationRecord,
} from '../types';
import {
  createInitialSeedTransactions,
  SEED_PRODUCTS,
  SEED_SUPPLIERS,
  SEED_USERS,
  SEED_ZK_RECORDS,
} from '../data/seedData';
import {
  computeTransactionHash,
  GENESIS_HASH,
  verifyLedgerChain,
} from '../utils/crypto';
import { runCounterfeitAudit } from '../utils/counterfeit';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

const STORAGE_KEYS = {
  USERS: 'trustchain_users_v1',
  CURRENT_USER: 'trustchain_session_v1',
  SUPPLIERS: 'trustchain_suppliers_v1',
  PRODUCTS: 'trustchain_products_v1',
  TRANSACTIONS: 'trustchain_ledger_v1',
  ZK_RECORDS: 'trustchain_zk_v1',
};

interface TrustChainContextValue {
  ready: boolean;
  currentUser: UserAccount | null;
  users: UserAccount[];
  suppliers: Supplier[];
  products: Product[];
  transactions: LedgerTransaction[];
  zkRecords: ZkVerificationRecord[];
  counterfeitAlerts: CounterfeitAlert[];
  lastLedgerCheck: LedgerVerificationResult | null;
  activeRoute: PageRoute;
  selectedVerifyProductId: string;
  selectedTrackProductId: string;
  toasts: ToastMessage[];
  setActiveRoute: (route: PageRoute) => void;
  openPublicVerify: (productId?: string) => void;
  openTracking: (productId?: string) => void;
  notify: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => boolean;
  loginAsDemoRole: (role: UserRole) => void;
  registerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    company: string;
  }) => boolean;
  logout: () => void;
  addSupplier: (
    supplier: Omit<Supplier, 'registeredAt' | 'status' | 'complianceScore'>
  ) => boolean;
  updateSupplier: (id: string, patch: Partial<Supplier>) => void;
  setSupplierStatus: (id: string, status: SupplierStatus) => void;
  deleteSupplier: (id: string) => void;
  registerProduct: (
    product: Omit<Product, 'createdAt' | 'status'>
  ) => Promise<boolean>;
  updateProductStatus: (id: string, status: Product['status']) => void;
  appendLedgerEvent: (payload: {
    productId: string;
    supplierId: string;
    componentId: string;
    action: string;
    location: string;
    status: LedgerTransaction['status'];
    details: string;
  }) => Promise<LedgerTransaction>;
  verifyLedger: () => Promise<LedgerVerificationResult>;
  tamperTransaction: (index: number, newDetails: string) => void;
  repairLedger: () => Promise<void>;
  addZkRecord: (record: Omit<ZkVerificationRecord, 'id' | 'timestamp' | 'simulationMode'>) => void;
  refreshCounterfeitAudit: () => Promise<CounterfeitAlert[]>;
  resetDemoData: () => Promise<void>;
}

const TrustChainContext = createContext<TrustChainContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const TrustChainProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);
  const [zkRecords, setZkRecords] = useState<ZkVerificationRecord[]>([]);
  const [counterfeitAlerts, setCounterfeitAlerts] = useState<CounterfeitAlert[]>([]);
  const [lastLedgerCheck, setLastLedgerCheck] =
    useState<LedgerVerificationResult | null>(null);
  const [activeRoute, setActiveRoute] = useState<PageRoute>('auth');
  const [selectedVerifyProductId, setSelectedVerifyProductId] =
    useState<string>('PRD-2026-101');
  const [selectedTrackProductId, setSelectedTrackProductId] =
    useState<string>('PRD-2026-101');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, message?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initialize localStorage + SHA-256 chain + URL QR code parameter
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      const storedUsers = readJson<UserAccount[]>(STORAGE_KEYS.USERS, []);
      const initUsers = storedUsers.length > 0 ? storedUsers : SEED_USERS;
      if (storedUsers.length === 0) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initUsers));
      }

      const storedSuppliers = readJson<Supplier[]>(STORAGE_KEYS.SUPPLIERS, []);
      const initSuppliers =
        storedSuppliers.length > 0 ? storedSuppliers : SEED_SUPPLIERS;
      if (storedSuppliers.length === 0) {
        localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(initSuppliers));
      }

      const storedProducts = readJson<Product[]>(STORAGE_KEYS.PRODUCTS, []);
      const initProducts = storedProducts.length > 0 ? storedProducts : SEED_PRODUCTS;
      if (storedProducts.length === 0) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initProducts));
      }

      let initTransactions = readJson<LedgerTransaction[]>(
        STORAGE_KEYS.TRANSACTIONS,
        []
      );
      if (initTransactions.length === 0) {
        initTransactions = await createInitialSeedTransactions();
        localStorage.setItem(
          STORAGE_KEYS.TRANSACTIONS,
          JSON.stringify(initTransactions)
        );
      }

      const storedZk = readJson<ZkVerificationRecord[]>(STORAGE_KEYS.ZK_RECORDS, []);
      const initZk = storedZk.length > 0 ? storedZk : SEED_ZK_RECORDS;
      if (storedZk.length === 0) {
        localStorage.setItem(STORAGE_KEYS.ZK_RECORDS, JSON.stringify(initZk));
      }

      const sessionUser = readJson<UserAccount | null>(
        STORAGE_KEYS.CURRENT_USER,
        null
      );

      const alerts = await runCounterfeitAudit(
        initSuppliers,
        initProducts,
        initTransactions
      );
      const chainStatus = await verifyLedgerChain(initTransactions);

      if (cancelled) return;

      setUsers(initUsers);
      setSuppliers(initSuppliers);
      setProducts(initProducts);
      setTransactions(initTransactions);
      setZkRecords(initZk);
      setCurrentUser(sessionUser);
      setCounterfeitAlerts(alerts);
      setLastLedgerCheck(chainStatus);

      // Check URL query param for QR Code Public Verification (?verify=PRD-2026-101)
      const params = new URLSearchParams(window.location.search);
      const verifyParam = params.get('verify');
      if (verifyParam) {
        setSelectedVerifyProductId(verifyParam);
        setActiveRoute('public-verify');
      } else if (sessionUser) {
        setActiveRoute('dashboard');
      } else {
        setActiveRoute('auth');
      }

      setReady(true);
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync collections to localStorage after initial ready
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [ready, users]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
  }, [ready, suppliers]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [ready, products]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [ready, transactions]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEYS.ZK_RECORDS, JSON.stringify(zkRecords));
  }, [ready, zkRecords]);

  // Re-run counterfeit audit whenever core data changes
  useEffect(() => {
    if (!ready) return;
    runCounterfeitAudit(suppliers, products, transactions).then(
      setCounterfeitAlerts
    );
  }, [ready, suppliers, products, transactions]);

  const openPublicVerify = useCallback((productId?: string) => {
    if (productId) {
      setSelectedVerifyProductId(productId);
    }
    setActiveRoute('public-verify');
  }, []);

  const openTracking = useCallback((productId?: string) => {
    if (productId) {
      setSelectedTrackProductId(productId);
    }
    setActiveRoute('tracking');
  }, []);

  const login = useCallback(
    (email: string, password: string): boolean => {
      const normalized = email.trim().toLowerCase();
      const found = users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        notify('error', 'Authentication Failed', 'Invalid email or password.');
        return false;
      }
      setCurrentUser(found);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(found));
      setActiveRoute('dashboard');
      notify('success', `Welcome back, ${found.name}`, `Signed in as ${found.role}.`);
      return true;
    },
    [users, notify]
  );

  const loginAsDemoRole = useCallback(
    (role: UserRole) => {
      const match = users.find((u) => u.role === role) ?? SEED_USERS.find((u) => u.role === role);
      if (!match) return;
      setCurrentUser(match);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(match));
      setActiveRoute('dashboard');
      notify('success', `Demo Session Started`, `Logged in as ${match.role} (${match.name}).`);
    },
    [users, notify]
  );

  const registerAccount = useCallback(
    (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      company: string;
    }): boolean => {
      const normalized = payload.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        notify(
          'error',
          'Registration Failed',
          'An account with this email already exists.'
        );
        return false;
      }
      const newUser: UserAccount = {
        id: `USR-${Date.now().toString().slice(-6)}`,
        name: payload.name.trim(),
        email: normalized,
        password: payload.password,
        role: payload.role,
        company: payload.company.trim(),
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));
      setActiveRoute('dashboard');
      notify('success', 'Account Created', `Signed in as ${newUser.role}.`);
      return true;
    },
    [users, notify]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    setActiveRoute('auth');
    notify('info', 'Signed Out', 'Your demo session has ended.');
  }, [notify]);

  const addSupplier = useCallback(
    (
      supplier: Omit<Supplier, 'registeredAt' | 'status' | 'complianceScore'>
    ): boolean => {
      if (suppliers.some((s) => s.id.toUpperCase() === supplier.id.toUpperCase())) {
        notify('error', 'Duplicate Supplier ID', `Supplier ${supplier.id} already exists.`);
        return false;
      }
      const newSupplier: Supplier = {
        ...supplier,
        id: supplier.id.trim().toUpperCase(),
        status: 'Pending',
        complianceScore: 88,
        registeredAt: new Date().toISOString().slice(0, 10),
      };
      setSuppliers((prev) => [newSupplier, ...prev]);
      notify('success', 'Supplier Added', `${newSupplier.companyName} registered as Pending.`);
      return true;
    },
    [suppliers, notify]
  );

  const updateSupplier = useCallback(
    (id: string, patch: Partial<Supplier>) => {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
      );
      notify('success', 'Supplier Updated', `Saved changes for ${id}.`);
    },
    [notify]
  );

  const setSupplierStatus = useCallback(
    (id: string, status: SupplierStatus) => {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                status,
                complianceScore:
                  status === 'Approved'
                    ? Math.max(s.complianceScore, 92)
                    : status === 'Rejected'
                      ? Math.min(s.complianceScore, 45)
                      : s.complianceScore,
              }
            : s
        )
      );
      notify('success', `Supplier ${status}`, `Supplier ${id} marked as ${status}.`);
    },
    [notify]
  );

  const deleteSupplier = useCallback(
    (id: string) => {
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      notify('info', 'Supplier Removed', `Removed supplier ${id} from registry.`);
    },
    [notify]
  );

  const appendLedgerEvent = useCallback(
    async (payload: {
      productId: string;
      supplierId: string;
      componentId: string;
      action: string;
      location: string;
      status: LedgerTransaction['status'];
      details: string;
    }): Promise<LedgerTransaction> => {
      const prevTx = transactions[transactions.length - 1];
      const nextIndex = (prevTx?.index ?? 0) + 1;
      const prevHash = prevTx ? prevTx.hash : GENESIS_HASH;
      const unsigned: Omit<LedgerTransaction, 'hash'> = {
        index: nextIndex,
        id: `TX-${8000 + nextIndex}`,
        productId: payload.productId,
        supplierId: payload.supplierId,
        componentId: payload.componentId,
        action: payload.action,
        location: payload.location,
        timestamp: new Date().toISOString(),
        status: payload.status,
        details: payload.details,
        previousHash: prevHash,
      };
      const hash = await computeTransactionHash(unsigned);
      const signed: LedgerTransaction = { ...unsigned, hash };
      setTransactions((prev) => [...prev, signed]);
      return signed;
    },
    [transactions]
  );

  const registerProduct = useCallback(
    async (product: Omit<Product, 'createdAt' | 'status'>): Promise<boolean> => {
      const cleanId = product.id.trim().toUpperCase();
      if (products.some((p) => p.id.toUpperCase() === cleanId)) {
        notify('error', 'Duplicate Product ID', `Product ID ${cleanId} is already registered.`);
        return false;
      }

      // Determine automatic initial compliance status
      const allSuppliersApproved = product.components.every((c) => {
        const sup = suppliers.find((s) => s.id === c.supplierId);
        return sup && sup.status === 'Approved';
      });
      const anySupplierRejected = product.components.some((c) => {
        const sup = suppliers.find((s) => s.id === c.supplierId);
        return sup && sup.status === 'Rejected';
      });
      const existingCompIds = new Set(
        products.flatMap((p) => p.components.map((c) => c.componentId.toUpperCase()))
      );
      const hasDuplicateComp = product.components.some((c) =>
        existingCompIds.has(c.componentId.trim().toUpperCase())
      );

      let initialStatus: Product['status'] = 'Verified';
      if (anySupplierRejected || hasDuplicateComp) {
        initialStatus = 'Suspicious';
      } else if (!allSuppliersApproved) {
        initialStatus = 'Pending';
      }

      const newProduct: Product = {
        ...product,
        id: cleanId,
        status: initialStatus,
        createdAt: new Date().toISOString(),
      };

      setProducts((prev) => [newProduct, ...prev]);

      // Append cryptographic ledger record
      const leadComp = newProduct.components[0];
      await appendLedgerEvent({
        productId: newProduct.id,
        supplierId: leadComp?.supplierId ?? newProduct.manufacturerId,
        componentId: leadComp?.componentId ?? 'ASSEMBLY-ROOT',
        action: 'Product Registered & Provenance Sealed',
        location: newProduct.assemblyLocation,
        status: initialStatus,
        details: `Registered ${newProduct.name} (${newProduct.components.length} components).`,
      });

      notify(
        initialStatus === 'Suspicious' ? 'error' : 'success',
        'Product Registered',
        `${newProduct.id} logged to SHA-256 ledger with status: ${initialStatus}.`
      );
      return true;
    },
    [products, suppliers, appendLedgerEvent, notify]
  );

  const updateProductStatus = useCallback(
    (id: string, status: Product['status']) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status } : p))
      );
      notify('success', 'Product Status Updated', `${id} marked as ${status}.`);
    },
    [notify]
  );

  const verifyLedger = useCallback(async (): Promise<LedgerVerificationResult> => {
    const result = await verifyLedgerChain(transactions);
    setLastLedgerCheck(result);
    if (result.valid) {
      notify(
        'success',
        'Ledger Integrity Verified',
        `All ${result.checkedCount} SHA-256 hash links passed cryptographic verification.`
      );
    } else {
      notify(
        'error',
        'Ledger Tampering Detected',
        `${result.issues.length} integrity violation(s) found across ${result.brokenIndices.length} block(s).`
      );
    }
    return result;
  }, [transactions, notify]);

  const tamperTransaction = useCallback(
    (index: number, newDetails: string) => {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.index === index
            ? {
                ...tx,
                details: newDetails,
              }
            : tx
        )
      );
      notify(
        'info',
        `Simulated Tampering on Block #${index}`,
        'Payload modified without recomputing SHA-256 hash. Click "Verify Ledger" to detect.'
      );
    },
    [notify]
  );

  const repairLedger = useCallback(async () => {
    const rebuilt: LedgerTransaction[] = [];
    let prevHash = GENESIS_HASH;
    for (let i = 0; i < transactions.length; i++) {
      const tx = transactions[i];
      const unsigned: Omit<LedgerTransaction, 'hash'> = {
        index: i + 1,
        id: tx.id,
        productId: tx.productId,
        supplierId: tx.supplierId,
        componentId: tx.componentId,
        action: tx.action,
        location: tx.location,
        timestamp: tx.timestamp,
        status: tx.status,
        details: tx.details,
        previousHash: prevHash,
      };
      const hash = await computeTransactionHash(unsigned);
      rebuilt.push({ ...unsigned, hash });
      prevHash = hash;
    }
    setTransactions(rebuilt);
    const result = await verifyLedgerChain(rebuilt);
    setLastLedgerCheck(result);
    notify(
      'success',
      'Ledger Re-Hashed',
      'Recomputed SHA-256 chain across all blocks.'
    );
  }, [transactions, notify]);

  const addZkRecord = useCallback(
    (record: Omit<ZkVerificationRecord, 'id' | 'timestamp' | 'simulationMode'>) => {
      const next: ZkVerificationRecord = {
        ...record,
        id: `ZK-SIM-${300 + zkRecords.length + 1}`,
        timestamp: new Date().toISOString(),
        simulationMode: true,
      };
      setZkRecords((prev) => [next, ...prev]);
      notify(
        record.passed ? 'success' : 'error',
        record.passed
          ? 'ZK Simulation Proof Verified'
          : 'ZK Simulation Claim Failed',
        `Commitment ${next.commitmentHash.slice(0, 14)}… recorded.`
      );
    },
    [zkRecords.length, notify]
  );

  const refreshCounterfeitAudit = useCallback(async () => {
    const alerts = await runCounterfeitAudit(suppliers, products, transactions);
    setCounterfeitAlerts(alerts);
    notify(
      alerts.length > 0 ? 'info' : 'success',
      'Counterfeit Scan Complete',
      `Identified ${alerts.length} active compliance/counterfeit anomaly alert(s).`
    );
    return alerts;
  }, [suppliers, products, transactions, notify]);

  const resetDemoData = useCallback(async () => {
    const freshTx = await createInitialSeedTransactions();
    setUsers(SEED_USERS);
    setSuppliers(SEED_SUPPLIERS);
    setProducts(SEED_PRODUCTS);
    setTransactions(freshTx);
    setZkRecords(SEED_ZK_RECORDS);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(SEED_USERS));
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(SEED_SUPPLIERS));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(SEED_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(freshTx));
    localStorage.setItem(STORAGE_KEYS.ZK_RECORDS, JSON.stringify(SEED_ZK_RECORDS));
    const check = await verifyLedgerChain(freshTx);
    setLastLedgerCheck(check);
    notify('success', 'Demo Data Restored', 'Reloaded 8 suppliers, 12 products, and 20 SHA-256 transactions.');
  }, [notify]);

  const value = useMemo<TrustChainContextValue>(
    () => ({
      ready,
      currentUser,
      users,
      suppliers,
      products,
      transactions,
      zkRecords,
      counterfeitAlerts,
      lastLedgerCheck,
      activeRoute,
      selectedVerifyProductId,
      selectedTrackProductId,
      toasts,
      setActiveRoute,
      openPublicVerify,
      openTracking,
      notify,
      dismissToast,
      login,
      loginAsDemoRole,
      registerAccount,
      logout,
      addSupplier,
      updateSupplier,
      setSupplierStatus,
      deleteSupplier,
      registerProduct,
      updateProductStatus,
      appendLedgerEvent,
      verifyLedger,
      tamperTransaction,
      repairLedger,
      addZkRecord,
      refreshCounterfeitAudit,
      resetDemoData,
    }),
    [
      ready,
      currentUser,
      users,
      suppliers,
      products,
      transactions,
      zkRecords,
      counterfeitAlerts,
      lastLedgerCheck,
      activeRoute,
      selectedVerifyProductId,
      selectedTrackProductId,
      toasts,
      openPublicVerify,
      openTracking,
      notify,
      dismissToast,
      login,
      loginAsDemoRole,
      registerAccount,
      logout,
      addSupplier,
      updateSupplier,
      setSupplierStatus,
      deleteSupplier,
      registerProduct,
      updateProductStatus,
      appendLedgerEvent,
      verifyLedger,
      tamperTransaction,
      repairLedger,
      addZkRecord,
      refreshCounterfeitAudit,
      resetDemoData,
    ]
  );

  return (
    <TrustChainContext.Provider value={value}>
      {children}
    </TrustChainContext.Provider>
  );
};

export function useTrustChain(): TrustChainContextValue {
  const ctx = useContext(TrustChainContext);
  if (!ctx) {
    throw new Error('useTrustChain must be used inside TrustChainProvider');
  }
  return ctx;
}
