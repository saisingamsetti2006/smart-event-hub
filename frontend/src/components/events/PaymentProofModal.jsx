import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import {
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Smartphone,
  ShieldCheck,
  Loader2,
  FileText,
  X,
  ExternalLink,
} from 'lucide-react';

export const PaymentProofModal = ({
  isOpen,
  onClose,
  event,
  existingRegistration = null,
  onSuccess,
}) => {
  const toast = useToast();
  const [transactionId, setTransactionId] = useState(
    existingRegistration?.transactionId || ''
  );
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(
    existingRegistration?.paymentScreenshotUrl || null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!event) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, and WebP images are permitted (max 5MB).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Screenshot file size exceeds 5MB limit.');
      return;
    }

    setErrorMsg('');
    setScreenshotFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!transactionId.trim()) {
      setErrorMsg('Please enter your 12-digit UPI transaction reference ID / UTR number.');
      return;
    }

    if (!screenshotFile && !existingRegistration?.paymentScreenshotUrl) {
      setErrorMsg('Please select and upload your payment confirmation screenshot.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('eventId', event._id);
      formData.append('transactionId', transactionId.trim());
      if (screenshotFile) {
        formData.append('paymentScreenshot', screenshotFile);
      }

      const { data } = await api.post('/registrations/submit-payment-proof', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success) {
        toast.success('Payment proof submitted! Waiting for organizer verification.');
        if (onSuccess) onSuccess(data.registration);
        onClose();
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Failed to submit payment proof. Please verify your details.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const isResubmission =
    existingRegistration &&
    existingRegistration.paymentStatus === 'Rejected';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manual UPI Payment Verification"
      size="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Header alert */}
        {isResubmission ? (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">Previous Submission Update Required</p>
              <p className="mt-0.5">
                Reason: {existingRegistration.paymentRejectionReason || 'Details could not be verified.'}
              </p>
              <p className="mt-1 text-slate-400">
                Please re-upload a clear screenshot or corrected UTR transaction ID below.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 bg-brand-indigo/10 border border-brand-indigo/20 rounded-2xl flex items-start gap-3 text-xs text-indigo-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-brand-accent mt-0.5" />
            <div>
              <p className="font-bold text-white">Manual College Verification Workflow</p>
              <p className="text-slate-400 mt-0.5">
                Scan the organizer's QR code using any UPI app (PhonePe, Google Pay, Paytm).
                After completing payment, enter your transaction ID and upload the receipt screenshot.
              </p>
            </div>
          </div>
        )}

        {/* Payment QR Section */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-center gap-6">
          <div className="bg-white p-3 rounded-2xl shadow-xl border border-slate-700/50 flex flex-col items-center">
            {event.paymentQrUrl ? (
              <img
                src={event.paymentQrUrl}
                alt={`${event.title} UPI Payment QR`}
                className="w-44 h-44 object-contain rounded-xl"
              />
            ) : (
              <div className="w-44 h-44 flex flex-col items-center justify-center text-slate-400 text-xs text-center p-4">
                <QrCode className="w-12 h-12 text-slate-300 mb-2" />
                <span>UPI QR Code</span>
              </div>
            )}
            <span className="text-[10px] font-bold text-slate-600 mt-2 flex items-center gap-1 uppercase tracking-wider">
              <Smartphone className="w-3 h-3" /> Scan & Pay via UPI
            </span>
          </div>

          <div className="flex-1 space-y-3 text-center md:text-left">
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-brand-accent">
                Event Registration Fee
              </span>
              <div className="text-3xl font-black text-white mt-0.5">
                ₹{event.fee} <span className="text-xs font-normal text-slate-400">INR</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-white">{event.title}</p>
              {event.upiId && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-lg text-indigo-300 font-mono text-[11px] border border-slate-700">
                  <span>UPI ID:</span>
                  <span className="font-bold text-white">{event.upiId}</span>
                </div>
              )}
            </div>

            <div className="pt-1 text-[11px] text-slate-400 space-y-1">
              <p className="flex items-center gap-1.5 justify-center md:justify-start">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Supports PhonePe, Google Pay, Paytm, BHIM, Navi, etc.
              </p>
              <p className="flex items-center gap-1.5 justify-center md:justify-start">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Never share bank PIN, passwords, or OTPs.
              </p>
            </div>
          </div>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Transaction ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              UPI Transaction ID / UTR / Reference No. <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 428901234567 or UPI/4028/..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo font-mono"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Locate the 12-digit UTR/UPI reference ID from your banking app receipt.
            </p>
          </div>

          {/* Screenshot Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Payment Confirmation Screenshot <span className="text-rose-400">*</span>
            </label>

            {previewUrl ? (
              <div className="relative border border-slate-700 rounded-2xl p-2 bg-slate-900/60 flex items-center gap-4">
                <img
                  src={previewUrl}
                  alt="Payment preview"
                  className="w-20 h-20 object-cover rounded-xl border border-slate-800"
                />
                <div className="flex-1 text-xs">
                  <p className="font-semibold text-white truncate max-w-xs">
                    {screenshotFile ? screenshotFile.name : 'Current uploaded screenshot'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {screenshotFile
                      ? `${(screenshotFile.size / 1024).toFixed(0)} KB`
                      : 'Previously saved proof'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScreenshotFile(null);
                    setPreviewUrl(null);
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="border-2 border-dashed border-slate-700 hover:border-brand-indigo/60 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-900/40">
                <Upload className="w-8 h-8 text-brand-indigo mb-2" />
                <span className="text-xs font-semibold text-slate-300">
                  Click to select payment screenshot
                </span>
                <span className="text-[11px] text-slate-500 mt-1">
                  JPEG, PNG, or WebP up to 5MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl gradient-button text-white text-xs font-bold flex items-center gap-2 shadow-glow disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Proof...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit for Verification</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
