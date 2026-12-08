import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  User,
  Hash,
  Phone,
  BookOpen,
  Calendar,
  Loader2,
  Eye,
} from 'lucide-react';

export const PaymentReviewModal = ({
  isOpen,
  onClose,
  submission,
  onReviewed,
}) => {
  const toast = useToast();
  const [actionType, setActionType] = useState(null); // 'approve' | 'reject' | null
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fullImageOpen, setFullImageOpen] = useState(false);

  if (!submission) return null;

  const student = submission.studentId || {};
  const event = submission.eventId || {};

  const handleReview = async (action) => {
    if (action === 'reject' && !rejectionReason.trim()) {
      return toast.error('Please enter a rejection reason for the student.');
    }

    try {
      setSubmitting(true);
      const { data } = await api.patch(`/registrations/${submission._id}/review-payment`, {
        action,
        rejectionReason: action === 'reject' ? rejectionReason.trim() : undefined,
      });

      if (data.success) {
        toast.success(data.message);
        if (onReviewed) onReviewed();
        onClose();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update payment status.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Review Manual UPI Payment Proof"
      size="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Verification Info Notice */}
        <div className="p-3 bg-brand-indigo/10 border border-brand-indigo/20 rounded-xl flex items-start gap-2.5 text-xs text-indigo-300">
          <ShieldCheck className="w-4 h-4 shrink-0 text-brand-accent mt-0.5" />
          <span>
            Compare the student's transaction ID and uploaded receipt against your UPI app statement before approving.
          </span>
        </div>

        {/* Student and Event Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-400">Student Information</span>
            <p className="font-bold text-white text-sm">{student.name}</p>
            <p className="text-slate-300 flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-brand-indigo" />
              <span className="font-mono">{student.collegeRegistrationNumber || student.studentIdNumber || 'N/A'}</span>
            </p>
            <p className="text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>{student.department}</span>
            </p>
            {student.phone && (
              <p className="text-slate-400 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>{student.phone}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-400">Payment Details</span>
            <p className="text-white font-bold text-sm">{event.title}</p>
            <p className="text-emerald-400 font-extrabold text-base">
              ₹{submission.fee || event.fee}{' '}
              <span className="text-xs font-normal text-slate-400">INR</span>
            </p>
            <div className="pt-1">
              <span className="text-[10px] text-slate-400 block">Submitted Transaction ID / UTR:</span>
              <span className="font-mono text-xs font-black text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 inline-block mt-0.5">
                {submission.transactionId || 'None provided'}
              </span>
            </div>
          </div>
        </div>

        {/* Screenshot Preview */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Uploaded Payment Screenshot Receipt
          </label>
          {submission.paymentScreenshotUrl ? (
            <div className="relative border border-slate-800 rounded-2xl overflow-hidden bg-slate-950 p-2 text-center group">
              <img
                src={submission.paymentScreenshotUrl}
                alt="Payment proof screenshot"
                className="max-h-72 mx-auto object-contain rounded-xl"
              />
              <div className="absolute top-4 right-4 flex gap-2">
                <a
                  href={submission.paymentScreenshotUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-navy-950/80 hover:bg-navy-950 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 backdrop-blur-md border border-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Full Image</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-xs text-slate-500">
              No screenshot image attached to this submission.
            </div>
          )}
        </div>

        {/* Rejection Reason Input when rejecting */}
        {actionType === 'reject' && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl space-y-2">
            <label className="block text-xs font-bold text-rose-300">
              Rejection Reason (Visible to Student) <span className="text-rose-400">*</span>
            </label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Transaction ID does not match our bank account statement. Please upload the official PhonePe receipt."
              rows={3}
              className="w-full bg-slate-950 border border-rose-500/40 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-400"
              required
            />
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            {actionType !== 'reject' ? (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setActionType('reject')}
                  className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject Payment</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview('approve')}
                  className="gradient-button px-5 py-2.5 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-glow disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Approve Payment</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setActionType(null)}
                  className="px-4 py-2.5 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Back
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview('reject')}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Confirm Rejection</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
