import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  GitBranch,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Product, ProductComponent, ProductStatus } from '../types';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

export const ProductsPage: React.FC = () => {
  const {
    products,
    suppliers,
    registerProduct,
    openPublicVerify,
    openTracking,
  } = useTrustChain();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProductStatus>('All');
  const [sortBy, setSortBy] = useState<'date' | 'id' | 'name'>('date');

  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [qrProduct, setQrProduct] = useState<Product | null>(null);

  // Registration form state
  const [productId, setProductId] = useState(
    `PRD-2026-${101 + products.length}`
  );
  const [productName, setProductName] = useState('');
  const [modelCode, setModelCode] = useState('');
  const [category, setCategory] = useState('Enterprise Computing');
  const [manufacturingDate, setManufacturingDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [assemblyLocation, setAssemblyLocation] = useState(
    'Guadalajara, Mexico'
  );
  const [components, setComponents] = useState<ProductComponent[]>([
    {
      componentId: `CMP-BAT-${Math.floor(2000 + Math.random() * 900)}`,
      name: 'VoltCell High-Density Battery Pack',
      category: 'Battery',
      supplierId: suppliers[0]?.id ?? 'SUP-BAT-01',
      batchNumber: 'BCH-2026-01',
      certificateId: suppliers[0]?.certificationCode ?? 'CERT-UN383-9041',
      verified: true,
    },
  ]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const supplierNameMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s.companyName])),
    [suppliers]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.modelCode.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.components.some((c) => c.componentId.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'id') return a.id.localeCompare(b.id);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return b.manufacturingDate.localeCompare(a.manufacturingDate);
      });
  }, [products, search, statusFilter, sortBy]);

  const openModal = () => {
    setProductId(`PRD-2026-${101 + products.length}`);
    setProductName('');
    setModelCode('');
    setCategory('Enterprise Computing');
    setManufacturingDate(new Date().toISOString().slice(0, 10));
    setAssemblyLocation('Guadalajara, Mexico');
    setComponents([
      {
        componentId: `CMP-NEW-${Math.floor(1000 + Math.random() * 8999)}`,
        name: '',
        category: 'Processor',
        supplierId: suppliers[0]?.id ?? 'SUP-BAT-01',
        batchNumber: 'BCH-2026-A1',
        certificateId: suppliers[0]?.certificationCode ?? 'CERT-UN383-9041',
        verified: true,
      },
    ]);
    setFormError('');
    setShowRegisterModal(true);
  };

  const addComponentRow = () => {
    const defaultSup = suppliers[0];
    setComponents((prev) => [
      ...prev,
      {
        componentId: `CMP-NEW-${Math.floor(1000 + Math.random() * 8999)}`,
        name: '',
        category: 'Display',
        supplierId: defaultSup?.id ?? 'SUP-DSP-02',
        batchNumber: 'BCH-2026-B1',
        certificateId: defaultSup?.certificationCode ?? 'CERT-ROHS-4418',
        verified: true,
      },
    ]);
  };

  const updateComponentRow = (
    idx: number,
    patch: Partial<ProductComponent>
  ) => {
    setComponents((prev) =>
      prev.map((c, i) => {
        if (i !== idx) return c;
        const next = { ...c, ...patch };
        if (patch.supplierId) {
          const sup = suppliers.find((s) => s.id === patch.supplierId);
          if (sup) {
            next.certificateId = sup.certificationCode;
            next.verified = sup.status === 'Approved';
          }
        }
        return next;
      })
    );
  };

  const removeComponentRow = (idx: number) => {
    if (components.length <= 1) return;
    setComponents((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (productId.trim().length < 5) {
      setFormError('Unique Product ID must be at least 5 characters.');
      return;
    }
    if (productName.trim().length < 3 || modelCode.trim().length < 2) {
      setFormError('Product name and model code are required.');
      return;
    }
    if (!manufacturingDate || !assemblyLocation.trim()) {
      setFormError('Manufacturing date and assembly location are required.');
      return;
    }
    if (
      components.some(
        (c) => !c.componentId.trim() || !c.name.trim() || !c.supplierId
      )
    ) {
      setFormError('Every component needs an ID, name, and supplier.');
      return;
    }

    setSubmitting(true);
    const ok = await registerProduct({
      id: productId.trim().toUpperCase(),
      name: productName.trim(),
      modelCode: modelCode.trim().toUpperCase(),
      category,
      manufacturerId: 'SUP-ASM-04',
      manufacturingDate,
      assemblyLocation: assemblyLocation.trim(),
      components,
    });
    setSubmitting(false);

    if (ok) {
      setShowRegisterModal(false);
    } else {
      setFormError(`Product ID ${productId.trim().toUpperCase()} already exists.`);
    }
  };

  const getVerifyUrl = (id: string) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?verify=${encodeURIComponent(id)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Product Registration & BOM Registry
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Register electronics hardware with component provenance and QR verification
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Register Product</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product ID, model, category, or component ID..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg">
            {(['All', 'Verified', 'Pending', 'Suspicious'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'date' | 'id' | 'name')
            }
            aria-label="Sort products"
            className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="date">Sort: Mfg Date</option>
            <option value="id">Sort: Product ID</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No products matched your filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#13223E] text-cyan-300 hover:bg-slate-800 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-cyan-400">
                      {product.id} · {product.modelCode}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-100 mt-1">
                      {product.name}
                    </h3>
                  </div>
                  <StatusLabel status={product.status} />
                </div>

                <p className="text-xs text-slate-400">
                  {product.category} · Mfg{' '}
                  <span className="tabular-nums">{product.manufacturingDate}</span>{' '}
                  · {product.assemblyLocation}
                </p>

                <div className="pt-3 border-t border-slate-800/70 space-y-2">
                  <p className="text-xs font-medium text-slate-300">
                    Bill of Materials ({product.components.length})
                  </p>
                  <div className="space-y-1.5">
                    {product.components.map((comp) => (
                      <div
                        key={comp.componentId}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-slate-200 truncate">{comp.name}</p>
                          <p className="font-mono text-[11px] text-slate-400 truncate">
                            {comp.componentId} ·{' '}
                            {supplierNameMap.get(comp.supplierId) ??
                              comp.supplierId}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            comp.verified ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {comp.verified ? 'OK' : 'Flagged'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setQrProduct(product)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#13223E] text-cyan-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QR Code</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openTracking(product.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>Track</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicVerify(product.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Verify Page</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* QR Code Modal */}
      {qrProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#0B1426] border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-cyan-400">
                  {qrProduct.id}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  Product Provenance QR Code
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-white">
              <QRCodeSVG
                value={getVerifyUrl(qrProduct.id)}
                size={196}
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-100">
                {qrProduct.name}
              </p>
              <p className="font-mono text-[11px] text-slate-400 break-all">
                {getVerifyUrl(qrProduct.id)}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setQrProduct(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = qrProduct.id;
                  setQrProduct(null);
                  openPublicVerify(id);
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400"
              >
                Open Public Verification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Product Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#0B1426] border border-slate-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Register Electronics Product
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Unique Product ID
                  </label>
                  <input
                    type="text"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Model Code
                  </label>
                  <input
                    type="text"
                    value={modelCode}
                    onChange={(e) => setModelCode(e.target.value)}
                    placeholder="e.g., QBP-17-PRO"
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Manufacturing Date
                  </label>
                  <input
                    type="date"
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g., QuantumBook Air 14"
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option>Enterprise Computing</option>
                    <option>Automotive Electronics</option>
                    <option>Professional Displays</option>
                    <option>Industrial IoT</option>
                    <option>Medical Devices</option>
                    <option>Power Electronics</option>
                    <option>Data Center Hardware</option>
                    <option>Aerospace & Robotics</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Assembly Facility Location
                </label>
                <input
                  type="text"
                  value={assemblyLocation}
                  onChange={(e) => setAssemblyLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              {/* Components Builder */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-200">
                    Components & Supplier Assignment
                  </p>
                  <button
                    type="button"
                    onClick={addComponentRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#13223E] text-cyan-300 hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Component</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {components.map((comp, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#060D1A] border border-slate-800 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={comp.componentId}
                          onChange={(e) =>
                            updateComponentRow(idx, {
                              componentId: e.target.value,
                            })
                          }
                          placeholder="Component ID"
                          className="px-2.5 py-1.5 rounded bg-[#0B1426] border border-slate-700/80 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                        <input
                          type="text"
                          value={comp.name}
                          onChange={(e) =>
                            updateComponentRow(idx, { name: e.target.value })
                          }
                          placeholder="Component Name"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[#0B1426] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                        <select
                          value={comp.supplierId}
                          onChange={(e) =>
                            updateComponentRow(idx, {
                              supplierId: e.target.value,
                            })
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[#0B1426] border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                        >
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.companyName} ({s.status})
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={comp.certificateId}
                            onChange={(e) =>
                              updateComponentRow(idx, {
                                certificateId: e.target.value,
                              })
                            }
                            placeholder="Certificate ID"
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0B1426] border border-slate-700/80 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                          />
                          {components.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeComponentRow(idx)}
                              aria-label="Remove component"
                              className="p-1.5 text-slate-400 hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {formError && (
                <p className="text-xs text-red-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {submitting ? 'Hashing & Saving…' : 'Register & Seal to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
