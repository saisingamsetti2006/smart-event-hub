import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Building,
} from 'lucide-react';

export const ReviewEventModal = ({ isOpen, onClose, event, onReviewed }) => {
  const toast = useToast();
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [loading, setLoading] = useState(false);

  if (!event) return null;

  const handleApprove = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/admin/events/${event._id}/review`, {
        action: 'approve',
      });
      if (data.success) {
        toast.success(`Event "${event.title}" has been approved and published!`);
        if (onReviewed) onReviewed();
        onClose();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to approve event.');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      return toast.error('A mandatory rejection reason must be provided to the organizer.');
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/admin/events/${event._id}/review`, {
        action: 'reject',
        rejectionReason: rejectionReason.trim(),
      });
      if (data.success) {
        toast.warning(`Event submission rejected with note sent to organizer.`);
        if (onReviewed) onReviewed();
        onClose();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reject event.');
    } finally {
      setLoading(false);
    }
  };

  const startDate = new Date(event.startDateTime).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const endDate = new Date(event.endDateTime).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Administrative Event Submission Review" maxWidth="max-w-2xl">
      <div className="space-y-5">
        {/* Poster & Header */}
        <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
          <img src={event.posterUrl} alt={event.title} className="w-full h-full object-cover" />
          <div className="absolute top-3 left-3">
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-brand-violet/90 text-white shadow-md">
              {event.category}
            </span>
          </div>
        </div>

        {/* Event Title & Organizer Info */}
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-white">{event.title}</h3>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Building className="w-3.5 h-3.5 text-brand-indigo" />
              {event.organizerId?.name} ({event.organizerId?.department})
            </span>
            <span>•</span>
            <span>{event.organizerId?.email}</span>
          </div>
        </div>

        {/* Schedule, Fee & Venue Meta Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-300">
              <Calendar className="w-4 h-4 text-brand-indigo shrink-0" />
              <span>Starts: {startDate}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Calendar className="w-4 h-4 text-brand-violet shrink-0" />
              <span>Ends: {endDate}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300 pt-1">
              <span className="font-bold text-white">Fee:</span>
              {(event.fee || 0) > 0 ? (
                <span className="text-amber-400 font-extrabold font-mono">₹{event.fee} INR</span>
              ) : (
                <span className="text-emerald-400 font-bold">Free (₹0)</span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-300">
              <MapPin className="w-4 h-4 text-brand-accent shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Users className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Requested Capacity: {event.capacity} seats</span>
            </div>
            {event.paymentQrUrl && (
              <div className="pt-1 flex items-center gap-2">
                <span className="text-slate-400">UPI QR:</span>
                <a
                  href={event.paymentQrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand-indigo hover:underline font-bold"
                >
                  View Uploaded QR Image
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Description</h4>
          <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-line max-h-36 overflow-y-auto bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            {event.description}
          </p>
        </div>

        {/* Mandatory Rejection Form when Reject mode is active */}
        {rejectMode && (
          <div className="space-y-2 p-4 rounded-xl bg-rose-950/20 border border-rose-500/30">
            <label className="block text-xs font-bold text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Mandatory Rejection Reason for Organizer
            </label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="State clear reasons or required changes (e.g. Venue scheduling conflict, incomplete safety permissions, clarification required on speaker list)..."
              rows={3}
              className="w-full bg-slate-900 border border-rose-500/40 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-400"
              autoFocus
            />
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {!rejectMode ? (
              <>
                <button
                  type="button"
                  onClick={() => setRejectMode(true)}
                  className="px-4 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" />
                  Reject Submission
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleApprove}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-lg shadow-emerald-950/40 flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Approve & Publish
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setRejectMode(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={loading || !rejectionReason.trim()}
                  onClick={handleReject}
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all shadow-lg shadow-rose-950/40 flex items-center gap-2 disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm Rejection
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
