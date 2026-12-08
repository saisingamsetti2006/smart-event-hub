import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { Star, Loader2, MessageSquare, CheckCircle2 } from 'lucide-react';

export const FeedbackModal = ({ isOpen, onClose, event, onSuccess }) => {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      return toast.error('Please enter a feedback comment.');
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/feedback', {
        eventId: event._id,
        rating,
        comment: comment.trim(),
      });

      if (data.success) {
        toast.success('Thank you! Your verified feedback has been posted.');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Submit Attendee Feedback: ${event.title}`} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-brand-indigo/10 border border-brand-indigo/20 p-3 rounded-xl flex items-center gap-2.5 text-xs text-indigo-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Your verified attendance badge will be displayed alongside your review.</span>
        </div>

        {/* 5-Star Picker */}
        <div className="flex flex-col items-center justify-center py-2 space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Overall Event Experience
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                className="p-1 focus:outline-none transition-transform hover:scale-125"
                aria-label={`Rate ${star} star`}
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    (hoverRating || rating) >= star
                      ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                      : 'text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-amber-400">
            {rating === 5 && 'Outstanding! (5/5)'}
            {rating === 4 && 'Great Experience! (4/5)'}
            {rating === 3 && 'Good / Average (3/5)'}
            {rating === 2 && 'Needs Improvement (2/5)'}
            {rating === 1 && 'Poor Experience (1/5)'}
          </span>
        </div>

        {/* Comment Textarea */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-brand-indigo" />
            Your Detailed Review
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="What did you enjoy most? Were the speakers, venue, or schedule well managed?"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo"
            maxLength={1000}
            required
          />
          <div className="text-right text-[10px] text-slate-500 mt-1">
            {comment.length} / 1000 characters
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !comment.trim()}
            className="gradient-button px-5 py-2 text-xs font-bold text-white rounded-xl flex items-center gap-2 shadow-glow disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Submit Verified Review
          </button>
        </div>
      </form>
    </Modal>
  );
};
