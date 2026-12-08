import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import {
  Upload,
  Calendar,
  Clock,
  MapPin,
  Users,
  Image as ImageIcon,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  QrCode,
  DollarSign,
  Smartphone,
} from 'lucide-react';

const CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Conference',
  'Social & Club',
  'Other',
];

export const EventFormModal = ({ isOpen, onClose, eventToEdit, onSuccess }) => {
  const toast = useToast();
  const isEditing = Boolean(eventToEdit);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Technical',
    startDateTime: '',
    endDateTime: '',
    registrationDeadline: '',
    venue: '',
    capacity: 100,
    fee: 0,
    upiId: '',
    instructions: '',
  });

  const [posterFile, setPosterFile] = useState(null);
  const [posterPreview, setPosterPreview] = useState('');
  const [paymentQrFile, setPaymentQrFile] = useState(null);
  const [paymentQrPreview, setPaymentQrPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Populate data when editing
  useEffect(() => {
    if (eventToEdit) {
      const formatForInput = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };

      setFormData({
        title: eventToEdit.title || '',
        description: eventToEdit.description || '',
        category: eventToEdit.category || 'Technical',
        startDateTime: formatForInput(eventToEdit.startDateTime),
        endDateTime: formatForInput(eventToEdit.endDateTime),
        registrationDeadline: formatForInput(eventToEdit.registrationDeadline),
        venue: eventToEdit.venue || '',
        capacity: eventToEdit.capacity || 100,
        fee: eventToEdit.fee || 0,
        upiId: eventToEdit.upiId || '',
        instructions: eventToEdit.instructions || '',
      });
      setPosterPreview(eventToEdit.posterUrl || '');
      setPaymentQrPreview(eventToEdit.paymentQrUrl || '');
      setPosterFile(null);
      setPaymentQrFile(null);
    } else {
      const now = new Date();
      const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const inSevenDaysEnd = new Date(inSevenDays.getTime() + 4 * 60 * 60 * 1000);
      const inSixDays = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);

      const pad = (n) => String(n).padStart(2, '0');
      const format = (d) =>
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

      setFormData({
        title: '',
        description: '',
        category: 'Technical',
        startDateTime: format(inSevenDays),
        endDateTime: format(inSevenDaysEnd),
        registrationDeadline: format(inSixDays),
        venue: '',
        capacity: 100,
        fee: 0,
        upiId: '',
        instructions: '',
      });
      setPosterFile(null);
      setPosterPreview('');
      setPaymentQrFile(null);
      setPaymentQrPreview('');
    }
  }, [eventToEdit, isOpen]);

  const handlePosterChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid image type. Please select a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds the 5MB limit.');
      return;
    }

    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const handlePaymentQrChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid image type. Please select a JPEG, PNG, or WebP QR image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds 5MB limit.');
      return;
    }

    setPaymentQrFile(file);
    setPaymentQrPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (submitNow) => {
    if (!formData.title.trim()) {
      return toast.error('Please enter an event title.');
    }
    if (!formData.description.trim()) {
      return toast.error('Please enter an event description.');
    }
    if (!formData.venue.trim()) {
      return toast.error('Please enter an event venue.');
    }
    if (!formData.startDateTime || !formData.endDateTime) {
      return toast.error('Please specify start and end dates.');
    }
    if (new Date(formData.endDateTime) <= new Date(formData.startDateTime)) {
      return toast.error('End date and time must be after start date and time.');
    }
    if (new Date(formData.registrationDeadline) > new Date(formData.startDateTime)) {
      return toast.error('Registration deadline must be before or on event start time.');
    }
    if (!isEditing && !posterFile && !posterPreview) {
      return toast.error('Please upload an event poster image.');
    }

    const numFee = Number(formData.fee) || 0;

    // Requirement: Require a payment QR image for paid events before submitting for approval
    if (submitNow && numFee > 0 && !paymentQrFile && !paymentQrPreview) {
      return toast.error(
        'Paid events require a UPI payment QR image before submission for Admin approval.'
      );
    }

    setSubmitting(true);

    try {
      const dataPayload = new FormData();
      dataPayload.append('title', formData.title.trim());
      dataPayload.append('description', formData.description.trim());
      dataPayload.append('category', formData.category);
      dataPayload.append('startDateTime', new Date(formData.startDateTime).toISOString());
      dataPayload.append('endDateTime', new Date(formData.endDateTime).toISOString());
      dataPayload.append('registrationDeadline', new Date(formData.registrationDeadline).toISOString());
      dataPayload.append('venue', formData.venue.trim());
      dataPayload.append('capacity', formData.capacity);
      dataPayload.append('fee', numFee);
      dataPayload.append('upiId', formData.upiId.trim());
      dataPayload.append('instructions', formData.instructions.trim());
      dataPayload.append('submitNow', submitNow);

      if (posterFile) {
        dataPayload.append('poster', posterFile);
      } else if (posterPreview) {
        dataPayload.append('posterUrl', posterPreview);
      }

      if (paymentQrFile) {
        dataPayload.append('paymentQr', paymentQrFile);
      } else if (paymentQrPreview) {
        dataPayload.append('paymentQrUrl', paymentQrPreview);
      }

      let res;
      if (isEditing) {
        res = await api.put(`/events/${eventToEdit._id}`, dataPayload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post('/events', dataPayload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (res.data.success) {
        toast.success(res.data.message);
        if (onSuccess) onSuccess(res.data.event);
        onClose();
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to save event. Please check inputs.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const isPaid = (Number(formData.fee) || 0) > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Event: ${eventToEdit?.title}` : 'Create SRKR College Event'}
      size="max-w-3xl"
    >
      <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
        {/* Re-approval notice */}
        {isEditing && eventToEdit?.status === 'approved' && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-start gap-3 text-amber-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Note:</strong> Modifying key details (dates, venue, capacity, fee) on an approved event will automatically trigger re-approval by the Administrator.
            </span>
          </div>
        )}

        {/* Poster Upload with Live Preview */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Event Poster Image (Max 5MB • JPEG, PNG, WebP) <span className="text-rose-400">*</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {posterPreview ? (
              <div className="relative aspect-[16/9] w-full sm:w-48 rounded-xl overflow-hidden border border-slate-700 bg-slate-900 group shrink-0">
                <img src={posterPreview} alt="Poster preview" className="w-full h-full object-cover" />
                <label className="absolute inset-0 bg-navy-950/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition-opacity text-white text-xs font-bold gap-1">
                  <Upload className="w-4 h-4" />
                  <span>Change Poster</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePosterChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="aspect-[16/9] w-full sm:w-48 rounded-xl border-2 border-dashed border-slate-700 hover:border-brand-indigo flex flex-col items-center justify-center cursor-pointer transition-colors text-slate-400 hover:text-white p-4 text-center shrink-0 bg-slate-900/40">
                <ImageIcon className="w-6 h-6 mb-1 text-slate-400" />
                <span className="text-xs font-semibold">Upload Poster</span>
                <span className="text-[10px] text-slate-400">Click or Drag Image</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePosterChange} className="hidden" />
              </label>
            )}

            <div className="text-xs text-slate-400 leading-relaxed">
              <p className="text-slate-300 font-medium">Poster Guidelines:</p>
              <ul className="list-disc list-inside space-y-1 mt-1 text-[11px]">
                <li>Use high resolution 16:9 landscape aspect ratio.</li>
                <li>Clear legible headlines for SRKR students.</li>
                <li>Securely stored and served for all devices.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Event Title <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. SRKR HackOverflow 2026"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-brand-indigo"
            maxLength={150}
            required
          />
        </div>

        {/* Category, Capacity & Fee Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Category <span className="text-rose-400">*</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Seating Capacity <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
              min={1}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Event Fee (₹ INR) <span className="text-slate-400 font-normal">(0 = Free)</span>
            </label>
            <input
              type="number"
              value={formData.fee}
              onChange={(e) => setFormData({ ...formData, fee: Math.max(0, parseInt(e.target.value, 10) || 0) })}
              min={0}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
            />
          </div>
        </div>

        {/* Conditional UPI QR and ID for Paid Events */}
        {isPaid && (
          <div className="p-4 bg-slate-900/90 border border-brand-indigo/30 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-accent">
              <QrCode className="w-4 h-4" />
              <span>Paid Event: UPI Payment Configuration</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Organizer UPI ID (Optional)
                </label>
                <input
                  type="text"
                  value={formData.upiId}
                  onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                  placeholder="e.g. srkrengg@sbi or club@okhdfcbank"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Displayed alongside the QR code for student reference.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  UPI Payment QR Image <span className="text-rose-400">*</span>
                </label>

                {paymentQrPreview ? (
                  <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-slate-700 bg-white p-1 group">
                    <img src={paymentQrPreview} alt="UPI QR preview" className="w-full h-full object-contain" />
                    <label className="absolute inset-0 bg-navy-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition-opacity text-white text-[10px] font-bold gap-1">
                      <Upload className="w-4 h-4" />
                      <span>Replace QR</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePaymentQrChange} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="w-full border-2 border-dashed border-slate-700 hover:border-brand-indigo rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-950/60 text-slate-400 hover:text-white">
                    <QrCode className="w-6 h-6 text-brand-indigo mb-1" />
                    <span className="text-xs font-semibold">Upload UPI QR Image</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">JPEG, PNG, WebP up to 5MB</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePaymentQrChange} className="hidden" />
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Start Date & Time</label>
            <input
              type="datetime-local"
              value={formData.startDateTime}
              onChange={(e) => setFormData({ ...formData, startDateTime: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">End Date & Time</label>
            <input
              type="datetime-local"
              value={formData.endDateTime}
              onChange={(e) => setFormData({ ...formData, endDateTime: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Registration Closes</label>
            <input
              type="datetime-local"
              value={formData.registrationDeadline}
              onChange={(e) => setFormData({ ...formData, registrationDeadline: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              required
            />
          </div>
        </div>

        {/* Venue */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Venue Location <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={formData.venue}
            onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
            placeholder="e.g. Main Auditorium, SRKR Campus, Bhimavaram"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
            maxLength={200}
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Detailed Description <span className="text-rose-400">*</span>
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            placeholder="Outline agenda, rules, guest speakers, eligibility criteria..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
            required
          />
        </div>

        {/* Instructions */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Attendee Check-In Instructions (Optional)
          </label>
          <input
            type="text"
            value={formData.instructions}
            onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
            placeholder="e.g. Bring student college ID card, laptops with pre-installed tools"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
            >
              Save as Draft
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(true)}
              className="gradient-button px-5 py-2 text-xs font-bold text-white rounded-xl flex items-center gap-2 shadow-glow disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isEditing ? 'Save & Submit Changes' : 'Submit for Admin Review'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
