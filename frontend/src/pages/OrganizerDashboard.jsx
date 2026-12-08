import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EventFormModal } from '../components/events/EventFormModal';
import { AttendeeListModal } from '../components/events/AttendeeListModal';
import { PaymentReviewModal } from '../components/events/PaymentReviewModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  Calendar,
  PlusCircle,
  Users,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Building,
  ShieldAlert,
  Loader2,
  Receipt,
  DollarSign,
  Search,
  Check,
  Eye,
  Smartphone,
} from 'lucide-react';

export const OrganizerDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('events'); // 'events' | 'payments'

  // Events State
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  });
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Payments State
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [reviewSubmission, setReviewSubmission] = useState(null);

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState(null);

  const [attendeeModalOpen, setAttendeeModalOpen] = useState(false);
  const [activeAttendeeEvent, setActiveAttendeeEvent] = useState(null);

  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [eventToCancel, setEventToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchMyEvents();
    fetchPayments();
  }, []);

  useEffect(() => {
    fetchMyEvents();
  }, [statusFilter]);

  useEffect(() => {
    if (activeTab === 'payments') {
      fetchPayments();
    }
  }, [activeTab, paymentStatusFilter]);

  const fetchMyEvents = async () => {
    setLoadingEvents(true);
    try {
      const { data } = await api.get('/events/organizer/my-events', {
        params: { status: statusFilter },
      });
      if (data.success) {
        setEvents(data.events || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (err) {
      toast.error('Failed to load organizer events.');
    } finally {
      setLoadingEvents(false);
    }
  };

  const fetchPayments = async () => {
    setLoadingPayments(true);
    try {
      const { data } = await api.get('/registrations/organizer/payments', {
        params: { paymentStatus: paymentStatusFilter },
      });
      if (data.success) {
        setPayments(data.submissions || []);
      }
    } catch (err) {
      toast.error('Failed to load payment submissions.');
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleCancelEvent = async () => {
    if (!eventToCancel) return;
    setCancelling(true);
    try {
      const { data } = await api.post(`/events/${eventToCancel._id}/cancel`);
      if (data.success) {
        toast.info(data.message);
        setConfirmCancelOpen(false);
        fetchMyEvents();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel event.');
    } finally {
      setCancelling(false);
    }
  };

  const isVerified = user?.organizerVerificationStatus === 'verified' || user?.role === 'admin';
  const pendingPaymentsCount = payments.filter((p) => p.paymentStatus === 'Pending Verification').length;

  const filteredPayments = payments.filter((p) => {
    const student = p.studentId || {};
    const regNo = student.collegeRegistrationNumber || student.studentIdNumber || '';
    const q = paymentSearch.toLowerCase();
    return (
      (student.name || '').toLowerCase().includes(q) ||
      (student.email || '').toLowerCase().includes(q) ||
      regNo.toLowerCase().includes(q) ||
      (p.transactionId || '').toLowerCase().includes(q) ||
      (p.eventId?.title || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Verification Alert if Pending */}
      {!isVerified && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 flex items-start gap-3 text-amber-200">
          <ShieldAlert className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-sm text-white">Organizer Verification Pending</h4>
            <p className="leading-relaxed">
              Your club credentials are currently under review by SRKR campus administrators. Once verified, you will be able to submit events for public discovery and launch ticketing.
            </p>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 border border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-violet to-brand-indigo flex items-center justify-center text-white font-black text-2xl shadow-glow">
            <Building className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{user?.name}</h1>
              <span className="bg-brand-violet/20 text-violet-300 border border-brand-violet/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                Club Organizer
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {user?.department} • SRKR Engineering College
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setEventToEdit(null);
            setFormModalOpen(true);
          }}
          disabled={!isVerified}
          className="gradient-button px-5 py-3 rounded-2xl text-xs font-bold text-white flex items-center gap-2 shadow-glow hover:scale-[1.02] transition-all disabled:opacity-50 disabled:pointer-events-none"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create College Event</span>
        </button>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'events'
              ? 'gradient-button text-white shadow-glow'
              : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>My Events ({stats.total})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all relative ${
            activeTab === 'payments'
              ? 'gradient-button text-white shadow-glow'
              : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Payment Verifications</span>
          {pendingPaymentsCount > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] animate-pulse">
              {pendingPaymentsCount}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: EVENTS ROSTER */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Statistics Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-white">{stats.total}</p>
              <p className="text-[10px] uppercase font-bold text-slate-400">Total Events</p>
            </div>
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-emerald-400">{stats.approved}</p>
              <p className="text-[10px] uppercase font-bold text-emerald-400">Published</p>
            </div>
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-amber-400">{stats.pending}</p>
              <p className="text-[10px] uppercase font-bold text-amber-400">Pending Admin</p>
            </div>
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-slate-400">{stats.draft}</p>
              <p className="text-[10px] uppercase font-bold text-slate-400">Drafts</p>
            </div>
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-rose-400">{stats.rejected}</p>
              <p className="text-[10px] uppercase font-bold text-rose-400">Requires Edit</p>
            </div>
            <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
              <p className="text-2xl font-black text-slate-500">{stats.cancelled}</p>
              <p className="text-[10px] uppercase font-bold text-slate-500">Cancelled</p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
            {['all', 'approved', 'pending', 'draft', 'rejected', 'completed'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all capitalize whitespace-nowrap ${
                  statusFilter === st
                    ? 'gradient-button text-white shadow-glow'
                    : 'text-slate-400 hover:text-white bg-slate-900/40'
                }`}
              >
                {st === 'pending'
                  ? 'Pending Review'
                  : st === 'approved'
                  ? 'Published'
                  : st === 'completed'
                  ? 'Completed / Historical'
                  : st}
              </button>
            ))}
          </div>

          {/* Events Grid */}
          {loadingEvents ? (
            <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-violet" />
              <p className="text-xs">Loading organizer events...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="p-16 text-center bg-navy-900/40 border border-slate-800 rounded-3xl space-y-3">
              <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Events Found</h3>
              <p className="text-xs text-slate-400">
                You don't have any events matching the selected status filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => {
                const startDate = new Date(event.startDateTime);
                const isApproved = event.status === 'approved';
                const isRejected = event.status === 'rejected';
                const isPaid = (event.fee || 0) > 0;

                return (
                  <div
                    key={event._id}
                    className="glass-card rounded-2xl overflow-hidden border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      {/* Poster Header */}
                      <div className="relative aspect-[16/9] w-full bg-slate-900 overflow-hidden">
                        <img
                          src={event.posterUrl}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent" />

                        {/* Status Badge */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          {isPaid ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 backdrop-blur-md">
                              ₹{event.fee} INR
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/90 text-white backdrop-blur-md">
                              Free
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-md shadow-md ${
                              event.status === 'approved'
                                ? 'bg-emerald-500/90 text-white'
                                : event.status === 'pending'
                                ? 'bg-amber-500/90 text-slate-950 font-black'
                                : event.status === 'rejected'
                                ? 'bg-rose-500/90 text-white'
                                : 'bg-slate-800/90 text-slate-300'
                            }`}
                          >
                            {event.status}
                          </span>
                        </div>

                        <div className="absolute bottom-2.5 left-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-violet text-white">
                            {event.category}
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-white line-clamp-2">
                          {event.title}
                        </h3>

                        <div className="space-y-1 text-xs text-slate-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-brand-indigo" />
                            <span>{startDate.toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-emerald-400" />
                            <span>
                              {event.registeredCount || 0} / {event.capacity} seats filled
                            </span>
                          </div>
                        </div>

                        {/* Rejection Reason Banner */}
                        {isRejected && (
                          <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl space-y-1 text-xs text-rose-300">
                            <p className="font-bold flex items-center gap-1.5 text-rose-200">
                              <XCircle className="w-3.5 h-3.5 text-rose-400" />
                              Admin Rejection Reason:
                            </p>
                            <p className="text-[11px] leading-relaxed italic">
                              "{event.rejectionReason}"
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions Bar */}
                    <div className="p-5 pt-0 space-y-2">
                      {/* Attendee Roster & Manual Check-in */}
                      <button
                        onClick={() => {
                          setActiveAttendeeEvent(event);
                          setAttendeeModalOpen(true);
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-slate-700 transition-colors shadow-sm"
                      >
                        <Users className="w-4 h-4 text-emerald-400" />
                        <span>Manage Attendees ({event.registeredCount || 0})</span>
                      </button>

                      {/* Edit and Cancel Controls */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <button
                          onClick={() => {
                            setEventToEdit(event);
                            setFormModalOpen(true);
                          }}
                          className="text-xs font-semibold text-brand-indigo hover:text-indigo-300 flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>{isRejected ? 'Edit & Resubmit' : 'Edit Event'}</span>
                        </button>

                        {event.status !== 'cancelled' && event.status !== 'completed' && (
                          <button
                            onClick={() => {
                              setEventToCancel(event);
                              setConfirmCancelOpen(true);
                            }}
                            className="text-xs text-rose-400 hover:text-rose-300 font-medium"
                          >
                            Cancel Event
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PAYMENT VERIFICATION SECTION */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Top Control Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/70 p-4 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
                placeholder="Search student, Reg No, Txn ID, Event..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none"
              >
                <option value="all">All Payment Submissions</option>
                <option value="Pending Verification">Pending Verification ({pendingPaymentsCount})</option>
                <option value="Verified">Verified Payments</option>
                <option value="Rejected">Rejected Proofs</option>
              </select>
            </div>
          </div>

          {/* Submissions Roster */}
          {loadingPayments ? (
            <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-violet" />
              <p className="text-xs">Loading payment submissions...</p>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="p-16 text-center bg-navy-900/40 border border-slate-800 rounded-3xl space-y-3">
              <Receipt className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Payment Submissions Found</h3>
              <p className="text-xs text-slate-400">
                There are no student payment submissions matching your current search or filter.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-navy-950/90 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Event & Fee</th>
                    <th className="py-3 px-4">Student Info</th>
                    <th className="py-3 px-4">Transaction / UTR ID</th>
                    <th className="py-3 px-4">Proof Preview</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredPayments.map((sub) => {
                    const student = sub.studentId || {};
                    const event = sub.eventId || {};

                    return (
                      <tr key={sub._id} className="hover:bg-slate-800/40 transition-colors">
                        {/* Event & Fee */}
                        <td className="py-3.5 px-4 font-semibold text-white">
                          <div>
                            <p className="line-clamp-1">{event.title || 'Event'}</p>
                            <p className="text-emerald-400 font-extrabold text-xs mt-0.5">
                              ₹{sub.fee || event.fee || 0} INR
                            </p>
                          </div>
                        </td>

                        {/* Student Details */}
                        <td className="py-3.5 px-4">
                          <div>
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-indigo-300 font-mono text-[11px]">
                              {student.collegeRegistrationNumber || student.studentIdNumber || 'N/A'}
                            </p>
                            <p className="text-slate-400 text-[10px]">{student.department}</p>
                            {student.phone && (
                              <p className="text-slate-500 text-[10px]">Ph: {student.phone}</p>
                            )}
                          </div>
                        </td>

                        {/* Transaction ID */}
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-amber-300">
                          <span className="bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            {sub.transactionId || 'None'}
                          </span>
                        </td>

                        {/* Screenshot Thumbnail */}
                        <td className="py-3.5 px-4">
                          {sub.paymentScreenshotUrl ? (
                            <button
                              type="button"
                              onClick={() => setReviewSubmission(sub)}
                              className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 block"
                            >
                              <img
                                src={sub.paymentScreenshotUrl}
                                alt="Proof thumbnail"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-navy-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                <Eye className="w-4 h-4" />
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-500 text-[11px]">No image</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {sub.paymentStatus === 'Verified' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          )}
                          {sub.paymentStatus === 'Pending Verification' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
                              <Clock className="w-3 h-3" /> Pending Review
                            </span>
                          )}
                          {sub.paymentStatus === 'Rejected' && (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                <XCircle className="w-3 h-3" /> Rejected
                              </span>
                              {sub.paymentRejectionReason && (
                                <p className="text-[10px] text-slate-400 italic mt-0.5 truncate max-w-[140px]">
                                  "{sub.paymentRejectionReason}"
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setReviewSubmission(sub)}
                            className="px-3.5 py-1.5 rounded-xl bg-brand-indigo hover:bg-brand-indigo/80 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-glow"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Review Proof</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Event Creation & Edit Modal */}
      <EventFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        eventToEdit={eventToEdit}
        onSuccess={() => fetchMyEvents()}
      />

      {/* Attendee List & Manual Attendance Modal */}
      {activeAttendeeEvent && (
        <AttendeeListModal
          isOpen={attendeeModalOpen}
          onClose={() => setAttendeeModalOpen(false)}
          event={activeAttendeeEvent}
          onAttendanceUpdated={() => fetchMyEvents()}
        />
      )}

      {/* Payment Review Modal */}
      {reviewSubmission && (
        <PaymentReviewModal
          isOpen={Boolean(reviewSubmission)}
          onClose={() => setReviewSubmission(null)}
          submission={reviewSubmission}
          onReviewed={() => {
            fetchPayments();
            fetchMyEvents();
          }}
        />
      )}

      {/* Cancel Event Confirmation */}
      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelEvent}
        title="Cancel Campus Event?"
        message={`Are you sure you want to cancel "${eventToCancel?.title}"? All registered students will be notified immediately.`}
        confirmText="Yes, Cancel Event"
        isLoading={cancelling}
      />
    </div>
  );
};
