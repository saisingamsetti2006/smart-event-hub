import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FeedbackModal } from '../components/events/FeedbackModal';
import { PaymentProofModal } from '../components/events/PaymentProofModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertCircle,
  XCircle,
  Loader2,
  Sparkles,
  User,
  ShieldCheck,
  Receipt,
  GraduationCap,
  Hash,
} from 'lucide-react';

export const StudentDashboard = () => {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past' | 'profile'

  // Selected modals
  const [feedbackEvent, setFeedbackEvent] = useState(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [paymentEvent, setPaymentEvent] = useState(null);
  const [paymentReg, setPaymentReg] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [cancelReg, setCancelReg] = useState(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Profile editing
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    collegeRegistrationNumber: user?.collegeRegistrationNumber || user?.studentIdNumber || '',
    phone: user?.phone || '',
  });

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/registrations/my-registrations');
      if (data.success) {
        setRegistrations(data.registrations || []);
      }
    } catch (err) {
      toast.error('Failed to load registered events.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!cancelReg) return;
    setCancelling(true);
    try {
      const { data } = await api.post(`/registrations/${cancelReg._id}/cancel`);
      if (data.success) {
        toast.info(data.message);
        setConfirmCancelOpen(false);
        fetchRegistrations();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancellation failed.');
    } finally {
      setCancelling(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    await updateProfile({
      ...profileForm,
      studentIdNumber: profileForm.collegeRegistrationNumber,
    });
  };

  const now = new Date('2026-10-21T15:10:00.000Z');
  const activeRegistrations = registrations.filter(
    (r) =>
      r.status !== 'Cancelled' &&
      r.status !== 'cancelled' &&
      r.eventId &&
      new Date(r.eventId?.startDateTime) >= now &&
      r.eventId?.status !== 'completed'
  );
  const pastRegistrations = registrations.filter(
    (r) =>
      r.eventId &&
      (new Date(r.eventId?.startDateTime) < now || r.eventId?.status === 'completed')
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Profile Bar */}
      <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 border border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-indigo to-brand-violet flex items-center justify-center text-white font-black text-2xl shadow-glow">
            {user?.name?.charAt(0) || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{user?.name}</h1>
              <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                SRKR Student
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {user?.department} •{' '}
              <span className="font-mono text-indigo-300">
                {user?.collegeRegistrationNumber || user?.studentIdNumber || 'ID Pending'}
              </span>{' '}
              • SRKR Engineering College
            </p>
          </div>
        </div>

        {/* Stats Pill */}
        <div className="flex items-center gap-4 bg-slate-900/80 border border-slate-800 p-3 rounded-2xl">
          <div className="text-center px-3 border-r border-slate-800">
            <p className="text-base font-extrabold text-white">{activeRegistrations.length}</p>
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Active Events</p>
          </div>
          <div className="text-center px-3">
            <p className="text-base font-extrabold text-emerald-400">
              {registrations.filter((r) => r.isAttended).length}
            </p>
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Attended Events</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'upcoming'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Active Registrations ({activeRegistrations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('past')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'past'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Past / Historical ({pastRegistrations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Student Profile</span>
        </button>
      </div>

      {/* Active Registrations Tab Content */}
      {activeTab === 'upcoming' && (
        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-16 text-slate-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-indigo" />
              <p className="text-xs">Fetching your registrations...</p>
            </div>
          ) : activeRegistrations.length === 0 ? (
            <div className="text-center py-16 bg-navy-900/40 border border-slate-800 rounded-3xl p-8 space-y-4">
              <Calendar className="w-10 h-10 text-slate-500 mx-auto" />
              <h3 className="text-base font-bold text-white">No Active Event Registrations</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Explore campus hackathons, technical symposiums, and workshops at SRKR Engineering College.
              </p>
              <Link to="/#events" className="inline-block px-5 py-2.5 text-xs font-bold gradient-button text-white rounded-xl shadow-glow">
                Explore College Events
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeRegistrations.map((reg) => {
                const event = reg.eventId;
                if (!event) return null;
                const startDate = new Date(event.startDateTime);
                const isPaid = (reg.fee || event.fee || 0) > 0;
                const isConfirmed =
                  reg.status === 'Confirmed' || reg.status === 'confirmed';
                const isPending =
                  reg.paymentStatus === 'Pending Verification';
                const isRejected = reg.paymentStatus === 'Rejected';

                return (
                  <div
                    key={reg._id}
                    className="glass-card rounded-2xl overflow-hidden border border-slate-800/80 flex flex-col justify-between"
                  >
                    <div>
                      {/* Image Header with Badge */}
                      <div className="relative aspect-[16/9] w-full bg-slate-900 overflow-hidden">
                        <img src={event.posterUrl} alt={event.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent" />
                        <div className="absolute top-3 left-3 flex gap-2">
                          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-brand-violet text-white">
                            {event.category}
                          </span>
                          {isPaid ? (
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500 text-slate-950">
                              ₹{reg.fee || event.fee} INR
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500 text-white">
                              Free
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-5 space-y-3">
                        <Link to={`/events/${event._id}`}>
                          <h3 className="text-sm font-bold text-white hover:text-brand-indigo transition-colors line-clamp-1">
                            {event.title}
                          </h3>
                        </Link>

                        <div className="space-y-1.5 text-xs text-slate-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-brand-indigo" />
                            <span>
                              {startDate.toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}{' '}
                              • {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-brand-accent" />
                            <span className="truncate">{event.venue}</span>
                          </div>
                        </div>

                        {/* Status Tags */}
                        <div className="pt-2 space-y-2">
                          {/* Payment / Registration Status */}
                          {isConfirmed ? (
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Registration Confirmed</span>
                            </div>
                          ) : isPending ? (
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Payment Verification Pending</span>
                            </div>
                          ) : isRejected ? (
                            <div className="space-y-1 text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 p-2 rounded-lg">
                              <p className="font-bold flex items-center gap-1 text-rose-200">
                                <AlertCircle className="w-3.5 h-3.5" /> Payment Proof Rejected
                              </p>
                              {reg.paymentRejectionReason && (
                                <p className="text-[10px] italic">"{reg.paymentRejectionReason}"</p>
                              )}
                            </div>
                          ) : null}

                          {/* Attendance Status */}
                          <div className="text-[11px]">
                            {reg.isAttended ? (
                              <span className="font-bold text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Marked Present at Event
                              </span>
                            ) : (
                              <span className="text-slate-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> Attendance Pending Check-in
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="p-5 pt-0 space-y-2">
                      {isRejected && (
                        <button
                          onClick={() => {
                            setPaymentEvent(event);
                            setPaymentReg(reg);
                            setPaymentModalOpen(true);
                          }}
                          className="w-full py-2 rounded-xl gradient-button text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Re-upload Payment Proof</span>
                        </button>
                      )}

                      {isPending && (
                        <button
                          onClick={() => {
                            setPaymentEvent(event);
                            setPaymentReg(reg);
                            setPaymentModalOpen(true);
                          }}
                          className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-slate-700"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>View / Update Proof</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setCancelReg(reg);
                          setConfirmCancelOpen(true);
                        }}
                        className="w-full py-1.5 text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors text-center block"
                      >
                        Cancel Registration
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Past Events Tab Content */}
      {activeTab === 'past' && (
        <div className="space-y-6">
          {pastRegistrations.length === 0 ? (
            <div className="text-center py-16 bg-navy-900/40 border border-slate-800 rounded-3xl p-8 space-y-2 text-slate-400 text-xs">
              No historical event registrations found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastRegistrations.map((reg) => {
                const event = reg.eventId;
                if (!event) return null;

                return (
                  <div key={reg._id} className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-brand-violet uppercase">{event.category}</span>
                        <h4 className="text-sm font-bold text-white mt-1 line-clamp-1">{event.title}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Concluded on {new Date(event.startDateTime).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Attendance Verification & Feedback */}
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      {reg.isAttended ? (
                        <>
                          <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verified Attendee
                          </span>
                          <button
                            onClick={() => {
                              setFeedbackEvent(event);
                              setFeedbackModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg gradient-button text-white text-[11px] font-bold flex items-center gap-1 shadow-glow"
                          >
                            <MessageSquare className="w-3 h-3" />
                            Leave Feedback
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-500 italic">
                          Absent (No attendance recorded)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Profile Management Tab */}
      {activeTab === 'profile' && (
        <div className="max-w-xl mx-auto bg-navy-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-indigo/20 flex items-center justify-center text-brand-indigo">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">SRKR Student Profile</h3>
              <p className="text-xs text-slate-400">Keep your academic registration details updated.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Branch / Department</label>
              <input
                type="text"
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">College Registration Number</label>
              <input
                type="text"
                value={profileForm.collegeRegistrationNumber}
                onChange={(e) => setProfileForm({ ...profileForm, collegeRegistrationNumber: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white uppercase focus:outline-none focus:border-brand-indigo"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Contact Phone Number</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-indigo"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 gradient-button text-white text-xs font-bold rounded-xl shadow-glow transition-all"
            >
              Save Profile Changes
            </button>
          </form>
        </div>
      )}

      {/* Payment Proof Re-upload Modal */}
      {paymentEvent && (
        <PaymentProofModal
          isOpen={paymentModalOpen}
          onClose={() => {
            setPaymentModalOpen(false);
            setPaymentEvent(null);
            setPaymentReg(null);
          }}
          event={paymentEvent}
          existingRegistration={paymentReg}
          onSuccess={() => {
            fetchRegistrations();
          }}
        />
      )}

      {/* Feedback Modal */}
      {feedbackEvent && (
        <FeedbackModal
          isOpen={feedbackModalOpen}
          onClose={() => setFeedbackModalOpen(false)}
          event={feedbackEvent}
          onSuccess={() => {
            fetchRegistrations();
          }}
        />
      )}

      {/* Cancel Registration Confirm */}
      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelRegistration}
        title="Cancel Event Registration?"
        message={`Are you sure you want to release your seat for "${cancelReg?.eventId?.title}"?`}
        confirmText="Yes, Cancel Seat"
        isLoading={cancelling}
      />
    </div>
  );
};
