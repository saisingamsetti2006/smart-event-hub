import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PaymentProofModal } from '../components/events/PaymentProofModal';
import { FeedbackModal } from '../components/events/FeedbackModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  ArrowLeft,
  Share2,
  Sparkles,
  ShieldCheck,
  Star,
  MessageSquare,
  AlertCircle,
  Loader2,
  Receipt,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';

export const EventDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isStudent } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [userRegistration, setUserRegistration] = useState(null);
  const [hasAttended, setHasAttended] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Modals state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  useEffect(() => {
    fetchEventDetails();
    fetchFeedback();
  }, [id, user]);

  const fetchEventDetails = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/events/${id}`);
      if (data.success) {
        setEvent(data.event);
        let studentReg = data.userRegistration || null;

        // If logged in as student, ensure student registration and attendance are verified directly
        if (user && isStudent) {
          try {
            const myRegs = await api.get('/registrations/my-registrations');
            const found = myRegs.data.registrations?.find((r) => {
              const regEventId = r.eventId?._id || r.eventId;
              return regEventId?.toString() === id?.toString();
            });
            if (found && found.status !== 'Cancelled' && found.status !== 'cancelled') {
              studentReg = found;
              if (found.isAttended) {
                setHasAttended(true);
              }
            }
          } catch (e) {
            console.error('Error fetching student registrations:', e);
          }
        }

        setUserRegistration(studentReg);
      }
    } catch (error) {
      toast.error('Failed to load event details.');
    } finally {
      setLoading(false);
    }
  };

  const fetchFeedback = async () => {
    try {
      const { data } = await api.get(`/feedback/event/${id}`);
      if (data.success) {
        setFeedbacks(data.feedbacks || []);
        setAvgRating(data.averageRating || 0);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch {}
  };

  const handleRegisterClick = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    if (!isStudent) {
      toast.info('Only students can register for events.');
      return;
    }

    const isPaid = (event?.fee || 0) > 0;

    // For paid events: open payment QR modal
    if (isPaid) {
      setPaymentModalOpen(true);
      return;
    }

    // For free events: instant confirmation
    setRegistering(true);
    try {
      const { data } = await api.post('/registrations/register', { eventId: id });
      if (data.success) {
        toast.success(data.message || 'Registration confirmed! Your seat is secured.');
        setUserRegistration(data.registration);
        setEvent((prev) => ({
          ...prev,
          registeredCount: data.event.registeredCount,
          seatsRemaining: Math.max(0, prev.capacity - data.event.registeredCount),
        }));
      }
    } catch (error) {
      if (error.response?.status === 409) {
        // Already registered: smoothly update UI to registered state without error toast
        if (error.response.data?.registration) {
          setUserRegistration(error.response.data.registration);
        }
        toast.info(error.response.data?.message || 'You are already registered for this event.');
        fetchEventDetails();
      } else {
        toast.error(error.response?.data?.message || 'Registration failed.');
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!userRegistration) return;
    setCancelling(true);
    try {
      const { data } = await api.post(`/registrations/${userRegistration._id}/cancel`);
      if (data.success) {
        toast.info(data.message);
        setUserRegistration(null);
        setConfirmCancelOpen(false);
        setEvent((prev) => ({
          ...prev,
          registeredCount: Math.max(0, (prev.registeredCount || 1) - 1),
        }));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Cancellation failed.');
    } finally {
      setCancelling(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        text: `Check out ${event?.title} at SRKR Engineering College!`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Event link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-brand-indigo" />
        <p className="text-sm">Loading event details...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-white">Event Not Found</h2>
        <p className="text-xs text-slate-400">This event may have been removed or is pending approval.</p>
        <Link to="/" className="inline-block px-4 py-2 text-xs font-bold gradient-button text-white rounded-xl">
          Back to Events
        </Link>
      </div>
    );
  }

  const now = new Date('2026-10-21T15:10:00.000Z');
  const startDate = new Date(event.startDateTime);
  const endDate = new Date(event.endDateTime);
  const deadline = new Date(event.registrationDeadline);

  const isPast = startDate < now || event.status === 'completed';
  const isDeadlinePassed = deadline < now;
  const seatsRemaining = Math.max(0, event.capacity - (event.registeredCount || 0));
  const isFull = seatsRemaining === 0;
  const percentFull = Math.min(100, Math.round(((event.registeredCount || 0) / event.capacity) * 100));

  const isPaid = (event.fee || 0) > 0;
  const isConfirmed =
    userRegistration &&
    (userRegistration.status === 'Confirmed' || userRegistration.status === 'confirmed');
  const isPendingVerification =
    userRegistration && userRegistration.paymentStatus === 'Pending Verification';
  const isRejected =
    userRegistration && userRegistration.paymentStatus === 'Rejected';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Back button and Share */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Hub</span>
        </button>

        <button
          onClick={handleShare}
          className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share Event</span>
        </button>
      </div>

      {/* Main Grid: Details (Left 8 cols) & Action Box (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Media & Info */}
        <div className="lg:col-span-8 space-y-8">
          {/* Large Hero Poster (Preserves aspect ratio and readability) */}
          <div className="relative w-full rounded-3xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950 flex items-center justify-center min-h-[380px] max-h-[580px]">
            {/* Ambient Blurred Backdrop */}
            <img
              src={event.posterUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-20 scale-110 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent pointer-events-none" />

            {/* Uncropped High-Fidelity Poster */}
            <img
              src={event.posterUrl}
              alt={event.title}
              className="relative z-10 max-h-[560px] w-auto max-w-full object-contain mx-auto drop-shadow-2xl py-2"
            />

            <div className="absolute top-4 left-4 z-20 flex gap-2">
              <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-brand-violet/90 text-white shadow-glow uppercase tracking-wider backdrop-blur-md">
                {event.category}
              </span>
              {isPaid ? (
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-amber-500/90 text-slate-950 backdrop-blur-md">
                  ₹{event.fee} INR
                </span>
              ) : (
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-500/90 text-white backdrop-blur-md">
                  Free Event
                </span>
              )}
            </div>

            {isPast && (
              <div className="absolute top-4 right-4 z-20">
                <span className="text-xs font-black px-3 py-1.5 rounded-full bg-slate-900/90 text-slate-300 border border-slate-700 uppercase tracking-wider">
                  Event Concluded
                </span>
              </div>
            )}
          </div>

          {/* Title and Organizer Header */}
          <div className="space-y-4">
            <div className="inline-block px-3 py-1 rounded-full bg-brand-indigo/10 border border-brand-indigo/20 text-brand-indigo text-xs font-semibold tracking-wide">
              SRKR Engineering College • Bhimavaram
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
              {event.title}
            </h1>

            {/* Organizer Bio Card */}
            {event.organizerId && (
              <div className="flex items-center justify-between p-4 rounded-2xl bg-navy-900/80 border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-violet to-brand-indigo flex items-center justify-center text-white font-extrabold text-base shadow-glow">
                    {event.organizerId.name?.charAt(0) || 'O'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white">{event.organizerId.name}</p>
                      <ShieldCheck className="w-4 h-4 text-emerald-400" title="Verified Campus Organizer" />
                    </div>
                    <p className="text-xs text-slate-400">
                      {event.organizerId.department} • SRKR Engineering College
                    </p>
                  </div>
                </div>

                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-brand-indigo/10 text-indigo-300 border border-brand-indigo/20 hidden sm:block">
                  Verified Host
                </span>
              </div>
            )}
          </div>

          {/* Schedule & Venue Meta Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center gap-2 text-brand-indigo">
                <Calendar className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Date</span>
              </div>
              <p className="text-sm font-bold text-white">
                {startDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
              <p className="text-xs text-slate-400">
                {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                {endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center gap-2 text-brand-accent">
                <MapPin className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Venue</span>
              </div>
              <p className="text-sm font-bold text-white line-clamp-2">{event.venue}</p>
              <p className="text-xs text-slate-400">SRKR Campus Grounds</p>
            </div>

            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Registration</span>
              </div>
              <p className="text-sm font-bold text-white">
                {isPast ? 'Concluded' : isDeadlinePassed ? 'Closed' : 'Open'}
              </p>
              <p className="text-xs text-slate-400">
                Deadline: {deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Detailed Description */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-white">About the Event</h3>
            <div className="p-6 rounded-2xl bg-navy-900/40 border border-slate-800/80 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {event.description}
            </div>
          </div>

          {/* Attendee Instructions */}
          {event.instructions && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-white">Attendee Instructions</h3>
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{event.instructions}</span>
              </div>
            </div>
          )}

          {/* Verified Feedback & Reviews Section */}
          <div className="space-y-4 pt-6 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  Verified Attendee Reviews
                </h3>
                <p className="text-xs text-slate-400">
                  {totalReviews > 0
                    ? `Average Rating: ${avgRating.toFixed(1)} / 5 (${totalReviews} reviews)`
                    : 'No reviews yet'}
                </p>
              </div>

              {/* Leave Review Button (Active only if student has verified attendance) */}
              {user && isStudent && hasAttended && (
                <button
                  onClick={() => setFeedbackModalOpen(true)}
                  className="px-4 py-2 text-xs font-bold gradient-button text-white rounded-xl flex items-center gap-1.5 shadow-glow"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Leave Review</span>
                </button>
              )}
            </div>

            {feedbacks.length === 0 ? (
              <div className="p-8 text-center bg-slate-900/30 rounded-2xl border border-slate-800/60 text-xs text-slate-400">
                Reviews can be submitted only by students after verified event attendance.
              </div>
            ) : (
              <div className="space-y-3">
                {feedbacks.map((fb) => (
                  <div key={fb._id} className="p-4 rounded-2xl bg-navy-900/50 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-brand-violet text-white text-xs font-bold flex items-center justify-center">
                          {fb.studentId?.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{fb.studentId?.name || 'Verified Student'}</p>
                          <p className="text-[10px] text-slate-400">{fb.studentId?.department}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg text-xs font-bold text-amber-300">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{fb.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed pl-9">{fb.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Action & Registration Box */}
        <div className="lg:col-span-4 sticky top-24">
          <div className="rounded-3xl bg-navy-900/90 border-2 border-brand-indigo/30 p-6 shadow-2xl space-y-6">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-brand-indigo" />
                  Capacity Status
                </span>
                <span className={seatsRemaining < 10 && seatsRemaining > 0 ? 'text-amber-400 font-bold' : 'text-slate-200'}>
                  {isFull ? 'Full Capacity' : `${seatsRemaining} seats left`}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isFull
                      ? 'bg-rose-500'
                      : percentFull >= 80
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-brand-indigo to-brand-violet'
                  }`}
                  style={{ width: `${percentFull}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>{event.registeredCount || 0} Registered</span>
                <span>{event.capacity} Max Seats</span>
              </div>
            </div>

            {/* Registration Action Area */}
            <div className="space-y-3">
              {isConfirmed ? (
                /* Confirmed Registration State */
                <div className="space-y-3">
                  <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded-2xl flex items-center gap-3 text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-white text-sm">Registration Confirmed!</p>
                      <p className="text-[11px] text-emerald-300">
                        {isPaid ? 'Payment Verified • Seat Secured' : 'Free Registration • Seat Secured'}
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/student/my-events"
                    className="w-full py-3 px-4 rounded-xl gradient-button text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow text-center block"
                  >
                    <span>View in My Registrations</span>
                  </Link>

                  {!isPast && (
                    <button
                      onClick={() => setConfirmCancelOpen(true)}
                      className="w-full py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              ) : isPendingVerification ? (
                /* Payment Pending Verification State */
                <div className="space-y-3">
                  <div className="bg-amber-950/40 border border-amber-500/40 p-4 rounded-2xl space-y-1.5 text-xs text-amber-300">
                    <div className="flex items-center gap-2 font-bold text-amber-200">
                      <Clock className="w-4 h-4 text-amber-400" />
                      <span>Payment Proof Submitted</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Waiting for organizer verification. We will notify you once your registration is confirmed.
                    </p>
                    {userRegistration?.transactionId && (
                      <p className="font-mono text-[10px] text-amber-400 bg-amber-500/10 p-1 rounded inline-block">
                        Txn ID: {userRegistration.transactionId}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => setPaymentModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-slate-700"
                  >
                    <span>Update Payment Proof</span>
                  </button>
                </div>
              ) : isRejected ? (
                /* Payment Rejected State */
                <div className="space-y-3">
                  <div className="bg-rose-950/40 border border-rose-500/40 p-4 rounded-2xl space-y-1.5 text-xs text-rose-300">
                    <div className="flex items-center gap-2 font-bold text-rose-200">
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                      <span>Payment Proof Rejected</span>
                    </div>
                    <p className="text-[11px] text-slate-300 italic">
                      "{userRegistration?.paymentRejectionReason || 'Please re-submit your receipt.'}"
                    </p>
                  </div>

                  <button
                    onClick={() => setPaymentModalOpen(true)}
                    className="w-full py-3 px-4 rounded-xl gradient-button text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
                  >
                    <span>Re-upload Payment Proof</span>
                  </button>
                </div>
              ) : isPast ? (
                /* Concluded State */
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400 text-xs font-bold cursor-not-allowed text-center"
                >
                  Event Concluded (Historical)
                </button>
              ) : isFull ? (
                /* Full Capacity State */
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-500 text-xs font-bold cursor-not-allowed"
                >
                  Event Full (No Seats Remaining)
                </button>
              ) : isDeadlinePassed ? (
                /* Deadline Closed State */
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-500 text-xs font-bold cursor-not-allowed"
                >
                  Registration Closed
                </button>
              ) : (
                /* Active Register Button */
                <button
                  onClick={handleRegisterClick}
                  disabled={registering}
                  className="w-full py-3.5 px-4 rounded-xl gradient-button text-white text-sm font-bold flex items-center justify-center gap-2 shadow-glow hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  {registering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Securing Seat...</span>
                    </>
                  ) : isPaid ? (
                    <>
                      <Receipt className="w-4 h-4" />
                      <span>Register Now — ₹{event.fee} INR</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Register Now (Free)</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Quick Guarantees */}
            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-2">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>SRKR Engineering College verified event</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Clock className="w-4 h-4 text-brand-indigo shrink-0" />
                <span>Attendance marked manually by event organizers</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Proof Modal for Paid Events */}
      {isPaid && (
        <PaymentProofModal
          isOpen={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          event={event}
          existingRegistration={userRegistration}
          onSuccess={(newReg) => {
            setUserRegistration(newReg);
          }}
        />
      )}

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        event={event}
        onSuccess={() => {
          fetchFeedback();
        }}
      />

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelRegistration}
        title="Cancel Event Registration?"
        message="Are you sure you want to cancel your registration? Your seat will be made available to other students."
        confirmText="Yes, Cancel Registration"
        isLoading={cancelling}
      />
    </div>
  );
};
