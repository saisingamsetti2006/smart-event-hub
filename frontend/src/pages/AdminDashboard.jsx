import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { ReviewEventModal } from '../components/events/ReviewEventModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  ShieldCheck,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Eye,
  Trash2,
  Search,
  Filter,
  Loader2,
  Building,
  UserX,
  UserCheck,
  BarChart3,
} from 'lucide-react';

export const AdminDashboard = () => {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('submissions'); // 'submissions' | 'organizers' | 'users' | 'events'
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Submissions state
  const [pendingEvents, setPendingEvents] = useState([]);
  const [selectedPendingEvent, setSelectedPendingEvent] = useState(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Users state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // Remove event state
  const [eventToRemove, setEventToRemove] = useState(null);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [removeReason, setRemoveReason] = useState('');
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    fetchDashboardStats();
    fetchPendingEvents();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab, userSearch, roleFilter, userStatusFilter]);

  const fetchDashboardStats = async () => {
    try {
      const { data } = await api.get('/admin/dashboard');
      if (data.success) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    }
  };

  const fetchPendingEvents = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/pending-events');
      if (data.success) {
        setPendingEvents(data.events || []);
      }
    } catch (err) {
      toast.error('Failed to load pending submissions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const params = {
        role: roleFilter,
        status: userStatusFilter,
      };
      if (userSearch.trim()) params.search = userSearch.trim();

      const { data } = await api.get('/admin/users', { params });
      if (data.success) {
        setUsers(data.users || []);
      }
    } catch (err) {
      toast.error('Failed to load users.');
    }
  };

  const handleVerifyOrganizer = async (userId, status) => {
    try {
      const { data } = await api.put(`/admin/users/${userId}/verify-organizer`, {
        status,
        notes: status === 'verified' ? 'Approved by Student Affairs Committee' : 'Application documentation insufficient',
      });
      if (data.success) {
        toast.success(`Organizer verification status set to ${status}.`);
        fetchDashboardStats();
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update verification status.');
    }
  };

  const handleToggleUserStatus = async (user) => {
    const newStatus = user.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      const { data } = await api.put(`/admin/users/${user._id}/status`, {
        accountStatus: newStatus,
      });
      if (data.success) {
        toast.info(`Account has been ${newStatus}.`);
        fetchUsers();
        fetchDashboardStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to modify account status.');
    }
  };

  const handleRemoveEvent = async () => {
    if (!eventToRemove) return;
    setRemoving(true);
    try {
      const { data } = await api.delete(`/admin/events/${eventToRemove._id}`, {
        data: { reason: removeReason || 'Violation of college event policies.' },
      });
      if (data.success) {
        toast.success(data.message);
        setConfirmRemoveOpen(false);
        fetchDashboardStats();
        fetchPendingEvents();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove event.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 border border-slate-800 p-6 sm:p-8 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-600 to-brand-violet flex items-center justify-center text-white font-black text-2xl shadow-glow">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">Administrator Moderation Console</h1>
              <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              SRKR Engineering College • Event Verification, Organizer Audits & Platform Integrity
            </p>
          </div>
        </div>
      </div>

      {/* Analytics KPI Ribbon */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-amber-400">{stats.pendingEvents}</p>
            <p className="text-[10px] uppercase font-bold text-amber-400">Pending Reviews</p>
          </div>
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-white">{stats.totalEvents}</p>
            <p className="text-[10px] uppercase font-bold text-slate-400">Total Events</p>
          </div>
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-emerald-400">{stats.approvedEvents}</p>
            <p className="text-[10px] uppercase font-bold text-emerald-400">Live / Published</p>
          </div>
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-brand-indigo">{stats.totalRegistrations}</p>
            <p className="text-[10px] uppercase font-bold text-brand-indigo">Registrations</p>
          </div>
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-cyan-400">{stats.totalStudents}</p>
            <p className="text-[10px] uppercase font-bold text-cyan-400">Students</p>
          </div>
          <div className="p-4 rounded-2xl bg-navy-900/60 border border-slate-800 text-center space-y-1">
            <p className="text-2xl font-black text-violet-400">{stats.pendingOrganizers}</p>
            <p className="text-[10px] uppercase font-bold text-violet-400">Pending Hosts</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('submissions')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'submissions'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Pending Event Submissions ({pendingEvents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('organizers')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'organizers'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Organizer Verifications</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'users'
              ? 'gradient-button text-white shadow-glow'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts</span>
        </button>
      </div>

      {/* Submissions Tab Content */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          {loading ? (
            <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-indigo" />
              <p className="text-xs">Loading pending submissions...</p>
            </div>
          ) : pendingEvents.length === 0 ? (
            <div className="p-16 text-center bg-navy-900/40 border border-slate-800 rounded-3xl space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-base font-bold text-white">All Submissions Reviewed!</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No events currently awaiting administrator approval. New submissions will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pendingEvents.map((event) => (
                <div
                  key={event._id}
                  className="glass-card rounded-2xl overflow-hidden border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full bg-slate-900 overflow-hidden">
                      <img src={event.posterUrl} alt={event.title} className="w-full h-full object-cover" />
                      <div className="absolute top-3 left-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-violet text-white">
                          {event.category}
                        </span>
                      </div>
                      <div className="absolute top-3 right-3">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 uppercase">
                          Pending
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-white line-clamp-1">{event.title}</h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{event.description}</p>

                      <div className="text-xs text-slate-400 space-y-1 pt-1 border-t border-slate-800">
                        <p>
                          <strong className="text-slate-300">Host:</strong> {event.organizerId?.name} (
                          {event.organizerId?.department})
                        </p>
                        <p>
                          <strong className="text-slate-300">Venue:</strong> {event.venue}
                        </p>
                        <p>
                          <strong className="text-slate-300">Date:</strong>{' '}
                          {new Date(event.startDateTime).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <button
                      onClick={() => {
                        setSelectedPendingEvent(event);
                        setReviewModalOpen(true);
                      }}
                      className="w-full py-2.5 rounded-xl gradient-button text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-glow"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review & Moderate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Organizers Tab Content */}
      {activeTab === 'organizers' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-navy-900/80 overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-navy-950/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Club Organizer Applications</h3>
              <button onClick={() => fetchUsers()} className="text-xs text-brand-accent hover:underline">
                Refresh List
              </button>
            </div>

            <div className="p-4">
              {users.filter((u) => u.role === 'organizer').length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Switch to the "User Accounts" tab or click refresh to inspect organizer accounts.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {users
                    .filter((u) => u.role === 'organizer')
                    .map((org) => (
                      <div key={org._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white">{org.name}</h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                org.organizerVerificationStatus === 'verified'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : org.organizerVerificationStatus === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}
                            >
                              {org.organizerVerificationStatus}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {org.email} • {org.department} • {org.college}
                          </p>
                          {org.bio && <p className="text-xs text-slate-300 italic mt-1 max-w-xl">"{org.bio}"</p>}
                        </div>

                        {org.organizerVerificationStatus === 'pending' && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleVerifyOrganizer(org._id, 'verified')}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md"
                            >
                              Verify Account
                            </button>
                            <button
                              onClick={() => handleVerifyOrganizer(org._id, 'rejected')}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Users Tab Content */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-navy-900/60 p-3 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user by name, email, department..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="organizer">Organizers</option>
                <option value="admin">Admins</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          {/* User Table */}
          <div className="rounded-2xl border border-slate-800 bg-navy-900/80 overflow-hidden">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-navy-950/80 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Moderation Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">
                      <div>
                        <p>{u.name}</p>
                        <p className="text-[10px] text-slate-400 font-normal">{u.email}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          u.role === 'admin'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : u.role === 'organizer'
                            ? 'bg-brand-violet/20 text-violet-300 border border-brand-violet/30'
                            : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">{u.department || 'General'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.accountStatus === 'active'
                            ? 'text-emerald-400 bg-emerald-500/10'
                            : 'text-rose-400 bg-rose-500/10'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleUserStatus(u)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            u.accountStatus === 'active'
                              ? 'text-rose-400 hover:bg-rose-500/10 border border-rose-500/30'
                              : 'text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/30'
                          }`}
                        >
                          {u.accountStatus === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedPendingEvent && (
        <ReviewEventModal
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          event={selectedPendingEvent}
          onReviewed={() => {
            fetchPendingEvents();
            fetchDashboardStats();
          }}
        />
      )}

      {/* Remove Event Dialog */}
      <ConfirmDialog
        isOpen={confirmRemoveOpen}
        onClose={() => setConfirmRemoveOpen(false)}
        onConfirm={handleRemoveEvent}
        title="Remove Published Event?"
        message={`Are you sure you want to permanently remove "${eventToRemove?.title}"? An official notice will be transmitted to the organizer.`}
        confirmText="Remove Event"
        isLoading={removing}
      />
    </div>
  );
};
