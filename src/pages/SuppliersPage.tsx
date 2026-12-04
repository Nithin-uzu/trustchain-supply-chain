import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Supplier,
  SupplierCategory,
  SupplierStatus,
} from '../types';
import { useTrustChain } from '../context/TrustChainContext';
import { StatusLabel } from '../components/StatusLabel';

const CATEGORIES: SupplierCategory[] = [
  'Battery Supplier',
  'Display Supplier',
  'Processor Supplier',
  'Final Assembly Manufacturer',
  'Memory & Storage',
  'PCB & Enclosure',
  'Sensor Modules',
  'Power Electronics',
];

export const SuppliersPage: React.FC = () => {
  const {
    suppliers,
    addSupplier,
    updateSupplier,
    setSupplierStatus,
    deleteSupplier,
    currentUser,
  } = useTrustChain();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | SupplierStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'name' | 'score' | 'date'>('date');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Form state
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] =
    useState<SupplierCategory>('Battery Supplier');
  const [formCountry, setFormCountry] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCertCode, setFormCertCode] = useState('');
  const [formCertStandard, setFormCertStandard] = useState('');
  const [formCertExpiry, setFormCertExpiry] = useState('2028-01-01');
  const [formError, setFormError] = useState('');

  const canManage = currentUser?.role === 'Admin';

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers
      .filter((s) => {
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (categoryFilter !== 'All' && s.category !== categoryFilter)
          return false;
        if (!q) return true;
        return (
          s.id.toLowerCase().includes(q) ||
          s.companyName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.country.toLowerCase().includes(q) ||
          s.certificationCode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.companyName.localeCompare(b.companyName);
        if (sortBy === 'score') return b.complianceScore - a.complianceScore;
        return b.registeredAt.localeCompare(a.registeredAt);
      });
  }, [suppliers, search, statusFilter, categoryFilter, sortBy]);

  const openAddModal = () => {
    setEditingSupplier(null);
    setFormId(`SUP-NEW-${String(suppliers.length + 1).padStart(2, '0')}`);
    setFormName('');
    setFormCategory('Battery Supplier');
    setFormCountry('');
    setFormCity('');
    setFormEmail('');
    setFormCertCode('CERT-ISO9001-');
    setFormCertStandard('ISO 9001:2015 / RoHS 3');
    setFormCertExpiry('2028-06-30');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (sup: Supplier) => {
    setEditingSupplier(sup);
    setFormId(sup.id);
    setFormName(sup.companyName);
    setFormCategory(sup.category);
    setFormCountry(sup.country);
    setFormCity(sup.city);
    setFormEmail(sup.contactEmail);
    setFormCertCode(sup.certificationCode);
    setFormCertStandard(sup.certificationStandard);
    setFormCertExpiry(sup.certificationExpiry);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formId.trim().length < 4) {
      setFormError('Supplier ID must be at least 4 characters.');
      return;
    }
    if (formName.trim().length < 2) {
      setFormError('Company name is required.');
      return;
    }
    if (!formCity.trim() || !formCountry.trim()) {
      setFormError('City and country are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())) {
      setFormError('Valid contact email is required.');
      return;
    }
    if (formCertCode.trim().length < 5 || !formCertStandard.trim()) {
      setFormError('Valid certification code and standard are required.');
      return;
    }

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, {
        companyName: formName.trim(),
        category: formCategory,
        country: formCountry.trim(),
        city: formCity.trim(),
        contactEmail: formEmail.trim(),
        certificationCode: formCertCode.trim().toUpperCase(),
        certificationStandard: formCertStandard.trim(),
        certificationExpiry: formCertExpiry,
      });
      setModalOpen(false);
    } else {
      const ok = addSupplier({
        id: formId.trim().toUpperCase(),
        companyName: formName.trim(),
        category: formCategory,
        country: formCountry.trim(),
        city: formCity.trim(),
        contactEmail: formEmail.trim(),
        certificationCode: formCertCode.trim().toUpperCase(),
        certificationStandard: formCertStandard.trim(),
        certificationExpiry: formCertExpiry,
      });
      if (ok) {
        setModalOpen(false);
      } else {
        setFormError(`Supplier ID ${formId.trim().toUpperCase()} already exists.`);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50 tracking-tight">
            Supplier Management
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {suppliers.length} registered vendors ·{' '}
            {suppliers.filter((s) => s.status === 'Approved').length} approved ·{' '}
            {suppliers.filter((s) => s.status === 'Pending').length} pending review
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Supplier</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by supplier ID, company, city, or certificate..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#060D1A] border border-slate-800 rounded-lg">
            {(['All', 'Approved', 'Pending', 'Rejected'] as const).map(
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
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by supplier category"
            className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'name' | 'score' | 'date')
            }
            aria-label="Sort suppliers"
            className="px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="date">Sort: Newest</option>
            <option value="name">Sort: Company A–Z</option>
            <option value="score">Sort: Highest Score</option>
          </select>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-[#0B1426] border border-slate-800/80 rounded-xl overflow-hidden">
        {filteredSuppliers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No suppliers match your current search or filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setCategoryFilter('All');
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#13223E] text-cyan-300 hover:bg-slate-800 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#081020]">
                  <th className="py-3 px-4">Supplier ID</th>
                  <th className="py-3 px-4">Company & Location</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Certification</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredSuppliers.map((sup) => (
                  <tr
                    key={sup.id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap">
                      {sup.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-100">
                        {sup.companyName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {sup.city}, {sup.country} · {sup.contactEmail}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">
                      {sup.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-xs text-slate-200">
                        {sup.certificationCode}
                      </p>
                      <p className="text-xs text-slate-400">
                        {sup.certificationStandard} · Exp{' '}
                        <span className="tabular-nums">
                          {sup.certificationExpiry}
                        </span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-100 tabular-nums">
                      {sup.complianceScore}%
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={sup.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {canManage && sup.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => setSupplierStatus(sup.id, 'Approved')}
                            title="Approve supplier"
                            className="p-1.5 rounded-md text-emerald-400 hover:bg-emerald-500/15 transition-colors"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {canManage && sup.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => setSupplierStatus(sup.id, 'Rejected')}
                            title="Reject supplier"
                            className="p-1.5 rounded-md text-rose-400 hover:bg-rose-500/15 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(sup)}
                          title="Edit supplier"
                          className="p-1.5 rounded-md text-slate-300 hover:bg-slate-700/60 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => deleteSupplier(sup.id)}
                            title="Delete supplier"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#0B1426] border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                {editingSupplier
                  ? `Edit Supplier (${editingSupplier.id})`
                  : 'Register New Supplier'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Supplier ID
                  </label>
                  <input
                    type="text"
                    value={formId}
                    disabled={Boolean(editingSupplier)}
                    onChange={(e) => setFormId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 disabled:opacity-60 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) =>
                      setFormCategory(e.target.value as SupplierCategory)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Quantum Silicon Materials Ltd."
                  className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="Seoul"
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    placeholder="South Korea"
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Compliance Contact Email
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="compliance@supplier.com"
                  className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Certificate Code
                  </label>
                  <input
                    type="text"
                    value={formCertCode}
                    onChange={(e) => setFormCertCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Standard
                  </label>
                  <input
                    type="text"
                    value={formCertStandard}
                    onChange={(e) => setFormCertStandard(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={formCertExpiry}
                    onChange={(e) => setFormCertExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D1A] border border-slate-700/80 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    required
                  />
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
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
                >
                  {editingSupplier ? 'Save Changes' : 'Register Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
