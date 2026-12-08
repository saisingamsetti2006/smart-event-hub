import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import {
  Users,
  Search,
  Download,
  CheckCircle2,
  Clock,
  Loader2,
  FileSpreadsheet,
  UserCheck,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

export const AttendeeListModal = ({ isOpen, onClose, event, onAttendanceUpdated }) => {
  const toast = useToast();
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState(null);
  const [search, setSearch] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('all'); // 'all' | 'attended' | 'pending'
  const [paymentFilter, setPaymentFilter] = useState('all'); // 'all' | 'Verified' | 'Pending Verification' | 'Not Required'

  useEffect(() => {
    if (isOpen && event) {
      fetchAttendees();
    }
  }, [isOpen, event]);

  const fetchAttendees = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/registrations/event/${event._id}/attendees`);
      if (data.success) {
        setAttendees(data.attendees || []);
      }
    } catch (error) {
      toast.error('Failed to load attendee roster.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPresent = async (item) => {
    // Check eligibility
    const isConfirmed = item.status === 'Confirmed' || item.status === 'confirmed';
    if (!isConfirmed) {
      return toast.error('Only Confirmed registrations are eligible for attendance.');
    }

    const isPaid = (event.fee || 0) > 0;
    if (isPaid && item.paymentStatus !== 'Verified') {
      return toast.error('Payment must be Verified before marking student attendance.');
    }

    try {
      setMarkingId(item.registrationId);
      const { data } = await api.post('/attendance/mark', {
        eventId: event._id,
        registrationId: item.registrationId,
      });

      if (data.success) {
        toast.success(data.message || `Marked Present for ${item.student?.name}!`);
        // Update local state
        setAttendees((prev) =>
          prev.map((att) =>
            att.registrationId === item.registrationId
              ? {
                  ...att,
                  hasAttended: true,
                  attendedAt: data.attendance?.attendedAt || new Date(),
                  markedBy: data.attendance?.markedBy,
                }
              : att
          )
        );
        if (onAttendanceUpdated) onAttendanceUpdated();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to record attendance.';
      toast.error(msg);
    } finally {
      setMarkingId(null);
    }
  };

  const filteredAttendees = attendees.filter((item) => {
    const student = item.student || {};
    const regNo = student.collegeRegistrationNumber || student.studentIdNumber || '';
    const matchesSearch =
      (student.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (student.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (student.department || '').toLowerCase().includes(search.toLowerCase()) ||
      regNo.toLowerCase().includes(search.toLowerCase()) ||
      (item.transactionId || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (attendanceFilter === 'attended' && !item.hasAttended) return false;
    if (attendanceFilter === 'pending' && item.hasAttended) return false;

    if (paymentFilter !== 'all' && item.paymentStatus !== paymentFilter) return false;

    return true;
  });

  const exportCSV = () => {
    if (attendees.length === 0) return toast.info('No attendees to export.');

    const headers = [
      'Student Name',
      'Email',
      'College Reg. Number',
      'Branch/Department',
      'Phone',
      'Registration Status',
      'Payment Status',
      'Fee (INR)',
      'Transaction ID',
      'Attended',
      'Attended At',
      'Marked By',
    ];

    const rows = attendees.map((a) => [
      `"${a.student?.name || ''}"`,
      `"${a.student?.email || ''}"`,
      `"${a.student?.collegeRegistrationNumber || a.student?.studentIdNumber || ''}"`,
      `"${a.student?.department || ''}"`,
      `"${a.student?.phone || ''}"`,
      a.status,
      a.paymentStatus,
      a.fee || 0,
      `"${a.transactionId || ''}"`,
      a.hasAttended ? 'YES' : 'NO',
      a.attendedAt ? new Date(a.attendedAt).toLocaleString() : '',
      `"${a.markedBy?.name || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `${event.title.replace(/[^a-z0-9]/gi, '_')}_Attendees_SRKR.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Attendee roster exported as CSV.');
  };

  if (!event) return null;

  const totalAttended = attendees.filter((a) => a.hasAttended).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Attendee Management: ${event.title}`}
      size="max-w-5xl"
    >
      <div className="space-y-4">
        {/* Controls: Search, Filters & Export */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Reg No (e.g. 22B91A0501)..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            {/* Attendance Filter */}
            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="all">Attendance: All ({attendees.length})</option>
              <option value="attended">Present ({totalAttended})</option>
              <option value="pending">Not Checked-in ({attendees.length - totalAttended})</option>
            </select>

            {/* Payment Filter */}
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="all">Payment: All</option>
              <option value="Verified">Verified Payment</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Not Required">Free (Not Required)</option>
              <option value="Rejected">Rejected</option>
            </select>

            <button
              onClick={exportCSV}
              className="px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Attendance Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400">Total Registered</span>
            <p className="text-base font-black text-white mt-0.5">{attendees.length}</p>
          </div>
          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-emerald-400">Marked Present</span>
            <p className="text-base font-black text-emerald-300 mt-0.5">{totalAttended}</p>
          </div>
          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-amber-400">Remaining</span>
            <p className="text-base font-black text-amber-300 mt-0.5">{Math.max(0, attendees.length - totalAttended)}</p>
          </div>
          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-brand-indigo">Attendance Rate</span>
            <p className="text-base font-black text-indigo-300 mt-0.5">
              {attendees.length > 0 ? Math.round((totalAttended / attendees.length) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Table View */}
        <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60 max-h-[420px] overflow-y-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-indigo" />
              <p className="text-xs">Loading attendee roster...</p>
            </div>
          ) : filteredAttendees.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs">
              No registered students match the selected filters.
            </div>
          ) : (
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-navy-950/90 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800 sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4">Reg No & Branch</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Attendance Status</th>
                  <th className="py-3 px-4 text-right">Manual Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredAttendees.map((item) => {
                  const student = item.student || {};
                  const isEligible =
                    (item.status === 'Confirmed' || item.status === 'confirmed') &&
                    ((event.fee || 0) === 0 || item.paymentStatus === 'Verified');

                  return (
                    <tr
                      key={item.registrationId}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Student Details */}
                      <td className="py-3 px-4 font-semibold text-white">
                        <div>
                          <p className="text-xs">{student.name}</p>
                          <p className="text-[11px] text-slate-400 font-normal">{student.email}</p>
                          {student.phone && (
                            <p className="text-[10px] text-slate-500 font-normal">Ph: {student.phone}</p>
                          )}
                        </div>
                      </td>

                      {/* Reg No & Branch */}
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-mono text-xs font-bold text-indigo-300">
                            {student.collegeRegistrationNumber || student.studentIdNumber || 'N/A'}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
                            {student.department || 'SRKR Student'}
                          </p>
                        </div>
                      </td>

                      {/* Payment Status */}
                      <td className="py-3 px-4">
                        <div>
                          {item.paymentStatus === 'Verified' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Verified
                            </span>
                          )}
                          {item.paymentStatus === 'Pending Verification' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              Pending Verify
                            </span>
                          )}
                          {item.paymentStatus === 'Not Required' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                              Free Event
                            </span>
                          )}
                          {item.paymentStatus === 'Rejected' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              Rejected
                            </span>
                          )}
                          {item.transactionId && (
                            <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate max-w-[120px]">
                              Txn: {item.transactionId}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Attendance Status */}
                      <td className="py-3 px-4">
                        {item.hasAttended ? (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Present
                            </span>
                            {item.attendedAt && (
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(item.attendedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                            <Clock className="w-3 h-3" /> Not Checked In
                          </span>
                        )}
                      </td>

                      {/* Manual Attendance Action Button */}
                      <td className="py-3 px-4 text-right">
                        {item.hasAttended ? (
                          <span className="text-[11px] font-medium text-emerald-400">
                            Recorded
                          </span>
                        ) : isEligible ? (
                          <button
                            type="button"
                            disabled={markingId === item.registrationId}
                            onClick={() => handleMarkPresent(item)}
                            className="px-3 py-1.5 rounded-xl bg-brand-indigo hover:bg-brand-indigo/80 text-white font-bold text-xs flex items-center gap-1.5 ml-auto transition-colors shadow-glow disabled:opacity-50"
                          >
                            {markingId === item.registrationId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )}
                            <span>Mark Present</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-amber-400/90 font-medium">
                            {item.paymentStatus === 'Pending Verification'
                              ? 'Payment Pending'
                              : 'Ineligible'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center text-xs text-slate-400 pt-2 border-t border-slate-800">
          <span>
            SRKR Engineering College • Attendee Roster
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
          >
            Close Roster
          </button>
        </div>
      </div>
    </Modal>
  );
};
