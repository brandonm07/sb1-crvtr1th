import { useState, useRef } from 'react';
import { X, Upload, Camera, Save, Trash2, MapPin, Phone, Mail, Gift, Calendar, DollarSign, User, Smartphone } from 'lucide-react';
import { db } from '../lib/db';
import type { Member } from '../lib/db';
import { supabase } from '../lib/supabase';

interface MemberManagementProps {
  member: Member | null;
  onClose: () => void;
  onUpdate: (member: Member) => void;
  onDelete: (id: string) => void;
}

export default function MemberManagement({ member, onClose, onUpdate, onDelete }: MemberManagementProps) {
  const [formData, setFormData] = useState<Partial<Member>>(member || {
    name: '',
    email: '',
    phone: '',
    mobile_phone: '',
    status: 'New',
    birthday: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip_code: '',
    notes: '',
    photo_url: '',
    groups: [],
    member_since: new Date().getFullYear().toString(),
    giving_total: 0,
    avatar: '',
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `member-photos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('member-photos')
        .upload(filePath, file);

      if (uploadError) {
        if (uploadError.message.includes('Bucket not found')) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setFormData({ ...formData, photo_url: reader.result as string });
          };
          reader.readAsDataURL(file);
        } else {
          throw uploadError;
        }
      } else {
        const { data: { publicUrl } } = supabase.storage
          .from('member-photos')
          .getPublicUrl(filePath);
        setFormData({ ...formData, photo_url: publicUrl });
      }
    } catch (err) {
      console.error('Upload error:', err);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo_url: reader.result as string });
      };
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name || !formData.email) {
      setError('Name and email are required');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const avatar = formData.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
      const dataToSave = {
        ...formData,
        avatar,
        last_visit: formData.last_visit || null,
      };

      if (member?.id) {
        const updated = await db.members.update(member.id, dataToSave);
        onUpdate(updated);
      } else {
        const created = await db.members.create(dataToSave as Omit<Member, 'id'>);
        onUpdate(created);
      }
      onClose();
    } catch (err) {
      console.error('Save error:', err);
      setError('Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!member?.id) return;
    if (!confirm('Are you sure you want to delete this member? This will also delete all their donation records.')) return;

    try {
      await db.members.delete(member.id);
      onDelete(member.id);
      onClose();
    } catch (err) {
      console.error('Delete error:', err);
      setError('Failed to delete member');
    }
  };

  const formatPhoneNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6) return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-stone-100">
          <h2 className="text-xl font-bold text-stone-800">
            {member ? 'Edit Member' : 'Add New Member'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              {formData.photo_url ? (
                <img
                  src={formData.photo_url}
                  alt={formData.name || 'Member'}
                  className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                  {formData.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || <User size={48} />}
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-lg hover:bg-stone-50 transition-colors border border-stone-200"
              >
                {uploading ? (
                  <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Camera size={20} className="text-stone-600" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>
            <p className="text-sm text-stone-500 mt-2">Click camera icon to upload photo</p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  <User size={14} className="inline mr-1" />
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  placeholder="John Smith"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  <Mail size={14} className="inline mr-1" />
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  placeholder="john@email.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  <Phone size={14} className="inline mr-1" />
                  Home/Office Phone
                </label>
                <input
                  type="tel"
                  value={formData.phone || ''}
                  onChange={e => setFormData({ ...formData, phone: formatPhoneNumber(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  placeholder="(555) 123-4567"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  <Smartphone size={14} className="inline mr-1" />
                  Mobile Phone (for texting)
                </label>
                <input
                  type="tel"
                  value={formData.mobile_phone || ''}
                  onChange={e => setFormData({ ...formData, mobile_phone: formatPhoneNumber(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  placeholder="(555) 987-6543"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  <Gift size={14} className="inline mr-1" />
                  Birthday
                </label>
                <input
                  type="date"
                  value={formData.birthday || ''}
                  onChange={e => setFormData({ ...formData, birthday: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Status</label>
                <select
                  value={formData.status || 'New'}
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                >
                  <option value="New">New</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                <Calendar size={14} className="inline mr-1" />
                Member Since
              </label>
              <input
                type="text"
                value={formData.member_since || ''}
                onChange={e => setFormData({ ...formData, member_since: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                placeholder="2024"
              />
            </div>

            <div className="border-t border-stone-100 pt-4">
              <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                <MapPin size={16} />
                Address (Required for Tax Statements)
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    value={formData.address_line1 || ''}
                    onChange={e => setFormData({ ...formData, address_line1: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                    placeholder="123 Main Street"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Apt/Suite/Unit</label>
                  <input
                    type="text"
                    value={formData.address_line2 || ''}
                    onChange={e => setFormData({ ...formData, address_line2: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                    placeholder="Apt 4B"
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-stone-700 mb-1">City</label>
                    <input
                      type="text"
                      value={formData.city || ''}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                      placeholder="Springfield"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">State</label>
                    <input
                      type="text"
                      value={formData.state || ''}
                      onChange={e => setFormData({ ...formData, state: e.target.value.toUpperCase().slice(0, 2) })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                      placeholder="IL"
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">ZIP</label>
                    <input
                      type="text"
                      value={formData.zip_code || ''}
                      onChange={e => setFormData({ ...formData, zip_code: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                      placeholder="62701"
                      maxLength={5}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Notes</label>
              <textarea
                value={formData.notes || ''}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all resize-none"
                rows={3}
                placeholder="Any additional notes..."
              />
            </div>

            {member && (
              <div className="bg-stone-50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-stone-700">
                  <DollarSign size={18} />
                  <span className="font-medium">Total Giving:</span>
                  <span className="text-lg font-bold text-emerald-600">
                    ${(formData.giving_total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-stone-100 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 hover:shadow-red-500/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save size={18} />
                {member ? 'Save Changes' : 'Add Member'}
              </>
            )}
          </button>
          {member && (
            <button
              onClick={handleDelete}
              className="px-6 py-3 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <Trash2 size={18} />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-6 py-3 border border-stone-200 text-stone-600 rounded-xl hover:bg-stone-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
