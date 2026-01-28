import { useState, useEffect } from 'react';
import { Plus, DollarSign, Calendar, CreditCard, FileText, Search, Filter, TrendingUp, Users, Receipt, X, Edit2, Trash2, Check, AlertCircle } from 'lucide-react';
import { db } from '../lib/db';
import type { Member, Donation, DonationWithMember } from '../lib/db';

interface GivingManagementProps {
  members: Member[];
  onMemberUpdate: (member: Member) => void;
}

const DONATION_TYPES = [
  { value: 'tithe', label: 'Tithe', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'offering', label: 'Offering', color: 'bg-blue-100 text-blue-700' },
  { value: 'building_fund', label: 'Building Fund', color: 'bg-amber-100 text-amber-700' },
  { value: 'mission', label: 'Mission', color: 'bg-red-100 text-red-700' },
  { value: 'boy_scouts', label: 'Boy Scouts', color: 'bg-teal-100 text-teal-700' },
  { value: 'daughters_of_antioch', label: 'Daughters of Antioch', color: 'bg-rose-100 text-rose-700' },
];

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'ach', label: 'ACH/Bank Transfer' },
  { value: 'online', label: 'Online' },
  { value: 'other', label: 'Other' },
];

export default function GivingManagement({ members, onMemberUpdate }: GivingManagementProps) {
  const [donations, setDonations] = useState<DonationWithMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDonation, setShowAddDonation] = useState(false);
  const [editingDonation, setEditingDonation] = useState<Donation | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [error, setError] = useState('');

  const [newDonation, setNewDonation] = useState({
    member_id: '',
    amount: '',
    donation_date: new Date().toISOString().split('T')[0],
    donation_type: 'tithe' as Donation['donation_type'],
    payment_method: 'cash' as Donation['payment_method'],
    check_number: '',
    fund_designation: '',
    tax_deductible: true,
    notes: '',
  });

  useEffect(() => {
    loadDonations();
  }, [filterYear]);

  const loadDonations = async () => {
    try {
      setLoading(true);
      const data = await db.donations.getByYear(filterYear);
      setDonations(data);
    } catch (err) {
      console.error('Error loading donations:', err);
      setError('Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDonation = async () => {
    if (!newDonation.member_id || !newDonation.amount) {
      setError('Member and amount are required');
      return;
    }

    const amount = parseFloat(newDonation.amount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    try {
      setError('');
      const donationData = {
        ...newDonation,
        amount,
        receipt_sent: false,
        receipt_sent_date: null,
      };

      if (editingDonation) {
        await db.donations.update(editingDonation.id, donationData);
      } else {
        await db.donations.create(donationData);
      }

      const newTotal = await db.donations.updateMemberGivingTotal(newDonation.member_id);
      const updatedMember = members.find(m => m.id === newDonation.member_id);
      if (updatedMember) {
        onMemberUpdate({ ...updatedMember, giving_total: newTotal });
      }

      await loadDonations();
      resetForm();
    } catch (err) {
      console.error('Error saving donation:', err);
      setError('Failed to save donation');
    }
  };

  const handleDeleteDonation = async (donation: DonationWithMember) => {
    if (!confirm('Are you sure you want to delete this donation record? This action cannot be undone.')) return;

    try {
      await db.donations.delete(donation.id);
      const newTotal = await db.donations.updateMemberGivingTotal(donation.member_id);
      const updatedMember = members.find(m => m.id === donation.member_id);
      if (updatedMember) {
        onMemberUpdate({ ...updatedMember, giving_total: newTotal });
      }
      await loadDonations();
    } catch (err) {
      console.error('Error deleting donation:', err);
      setError('Failed to delete donation');
    }
  };

  const resetForm = () => {
    setNewDonation({
      member_id: '',
      amount: '',
      donation_date: new Date().toISOString().split('T')[0],
      donation_type: 'tithe',
      payment_method: 'cash',
      check_number: '',
      fund_designation: '',
      tax_deductible: true,
      notes: '',
    });
    setEditingDonation(null);
    setShowAddDonation(false);
  };

  const startEdit = (donation: DonationWithMember) => {
    setEditingDonation(donation);
    setNewDonation({
      member_id: donation.member_id,
      amount: donation.amount.toString(),
      donation_date: donation.donation_date,
      donation_type: donation.donation_type,
      payment_method: donation.payment_method,
      check_number: donation.check_number,
      fund_designation: donation.fund_designation,
      tax_deductible: donation.tax_deductible,
      notes: donation.notes,
    });
    setShowAddDonation(true);
  };

  const filteredDonations = donations.filter(d => {
    const member = d.member;
    const matchesSearch = member?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member?.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || d.donation_type === filterType;
    return matchesSearch && matchesType;
  });

  const totalYTD = filteredDonations.reduce((sum, d) => sum + Number(d.amount), 0);
  const avgDonation = filteredDonations.length > 0 ? totalYTD / filteredDonations.length : 0;
  const uniqueGivers = new Set(filteredDonations.map(d => d.member_id)).size;

  const getDonationTypeStyle = (type: string) => {
    return DONATION_TYPES.find(t => t.value === type)?.color || 'bg-stone-100 text-stone-700';
  };

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Giving & Donations</h1>
          <p className="text-stone-500 mt-1">Track and manage contributions</p>
        </div>
        <button
          onClick={() => setShowAddDonation(true)}
          className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 hover:shadow-red-500/40 transition-all flex items-center gap-2"
        >
          <Plus size={20} />
          Record Donation
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between">
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500">
              <DollarSign size={24} className="text-white" />
            </div>
          </div>
          <p className="text-3xl font-bold text-stone-800 mt-4">
            ${totalYTD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-stone-500 text-sm mt-1">{filterYear} Total</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between">
            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500">
              <TrendingUp size={24} className="text-white" />
            </div>
          </div>
          <p className="text-3xl font-bold text-stone-800 mt-4">
            ${avgDonation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-stone-500 text-sm mt-1">Average Donation</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between">
            <div className="p-3 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500">
              <Users size={24} className="text-white" />
            </div>
          </div>
          <p className="text-3xl font-bold text-stone-800 mt-4">{uniqueGivers}</p>
          <p className="text-stone-500 text-sm mt-1">Active Givers</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between">
            <div className="p-3 rounded-xl bg-gradient-to-br from-red-400 to-rose-500">
              <Receipt size={24} className="text-white" />
            </div>
          </div>
          <p className="text-3xl font-bold text-stone-800 mt-4">{filteredDonations.length}</p>
          <p className="text-stone-500 text-sm mt-1">Total Transactions</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search by member name..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
        >
          <option value="all">All Types</option>
          {DONATION_TYPES.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
        <select
          value={filterYear}
          onChange={e => setFilterYear(parseInt(e.target.value))}
          className="px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
        >
          {years.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2">
          <AlertCircle size={20} />
          {error}
          <button onClick={() => setError('')} className="ml-auto p-1 hover:bg-red-100 rounded">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-semibold text-stone-600">Date</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-stone-600">Member</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-stone-600">Type</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-stone-600">Method</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-stone-600">Amount</th>
                <th className="text-center px-6 py-4 text-sm font-semibold text-stone-600">Tax Ded.</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-stone-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-stone-500">Loading donations...</p>
                  </td>
                </tr>
              ) : filteredDonations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-stone-500">
                    No donations found for {filterYear}
                  </td>
                </tr>
              ) : (
                filteredDonations.map(donation => (
                  <tr key={donation.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-stone-700">
                      {new Date(donation.donation_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-xs font-medium">
                          {donation.member?.avatar || '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-stone-800">{donation.member?.name || 'Unknown'}</p>
                          <p className="text-xs text-stone-500">{donation.member?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDonationTypeStyle(donation.donation_type)}`}>
                        {DONATION_TYPES.find(t => t.value === donation.donation_type)?.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600">
                      {PAYMENT_METHODS.find(m => m.value === donation.payment_method)?.label}
                      {donation.check_number && <span className="text-stone-400 ml-1">#{donation.check_number}</span>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-sm font-semibold text-stone-800">
                        ${Number(donation.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {donation.tax_deductible ? (
                        <Check size={18} className="text-emerald-500 mx-auto" />
                      ) : (
                        <X size={18} className="text-stone-300 mx-auto" />
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => startEdit(donation)}
                          className="p-2 hover:bg-stone-100 rounded-lg transition-colors"
                        >
                          <Edit2 size={16} className="text-stone-500" />
                        </button>
                        <button
                          onClick={() => handleDeleteDonation(donation)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddDonation && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center p-6 border-b border-stone-100">
              <h2 className="text-xl font-bold text-stone-800">
                {editingDonation ? 'Edit Donation' : 'Record New Donation'}
              </h2>
              <button onClick={resetForm} className="p-2 hover:bg-stone-100 rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Member *</label>
                <select
                  value={newDonation.member_id}
                  onChange={e => setNewDonation({ ...newDonation, member_id: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                >
                  <option value="">Select a member...</option>
                  {members.map(member => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Amount *</label>
                  <div className="relative">
                    <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={newDonation.amount}
                      onChange={e => setNewDonation({ ...newDonation, amount: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={newDonation.donation_date}
                    onChange={e => setNewDonation({ ...newDonation, donation_date: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Type</label>
                  <select
                    value={newDonation.donation_type}
                    onChange={e => setNewDonation({ ...newDonation, donation_type: e.target.value as Donation['donation_type'] })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                  >
                    {DONATION_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Payment Method</label>
                  <select
                    value={newDonation.payment_method}
                    onChange={e => setNewDonation({ ...newDonation, payment_method: e.target.value as Donation['payment_method'] })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                  >
                    {PAYMENT_METHODS.map(method => (
                      <option key={method.value} value={method.value}>{method.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {newDonation.payment_method === 'check' && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Check Number</label>
                  <input
                    type="text"
                    value={newDonation.check_number}
                    onChange={e => setNewDonation({ ...newDonation, check_number: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    placeholder="1234"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Fund Designation (Optional)</label>
                <input
                  type="text"
                  value={newDonation.fund_designation}
                  onChange={e => setNewDonation({ ...newDonation, fund_designation: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                  placeholder="e.g., Youth Mission Trip"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="tax_deductible"
                  checked={newDonation.tax_deductible}
                  onChange={e => setNewDonation({ ...newDonation, tax_deductible: e.target.checked })}
                  className="w-5 h-5 rounded border-stone-300 text-red-600 focus:ring-red-500"
                />
                <label htmlFor="tax_deductible" className="text-sm text-stone-700">
                  Tax Deductible Contribution
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Notes</label>
                <textarea
                  value={newDonation.notes}
                  onChange={e => setNewDonation({ ...newDonation, notes: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none"
                  rows={2}
                  placeholder="Any additional notes..."
                />
              </div>

              <button
                onClick={handleAddDonation}
                className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 hover:shadow-red-500/40 transition-all"
              >
                {editingDonation ? 'Update Donation' : 'Record Donation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
