import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import {
  CalendarDays,
  Bell,
  User,
  LogOut,
  LayoutDashboard,
  Ticket,
  PlusCircle,
  ShieldCheck,
  Menu,
  X,
  CheckCircle2,
  Sparkles,
  ChevronDown
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notifications for logged-in user
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      if (data.success) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // Quiet fail for notifications
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // 30s poll
    return () => clearInterval(interval);
  }, [user]);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') {
      return <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Admin</span>;
    }
    if (role === 'organizer') {
      return <span className="bg-brand-violet/20 text-violet-300 border border-brand-violet/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Organizer</span>;
    }
    return <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Student</span>;
  };

  return (
    <nav className="sticky top-0 z-40 bg-navy-950/90 backdrop-blur-md border-b border-slate-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-indigo to-brand-violet flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
              <CalendarDays className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                Smart Event <span className="gradient-text font-black">Hub</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase hidden sm:block">SRKR Engineering College</p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/#events"
              className={`text-sm font-semibold transition-colors hover:text-brand-indigo ${
                location.pathname === '/' ? 'text-white' : 'text-slate-300'
              }`}
            >
              Explore Events
            </Link>

            {user?.role === 'student' && (
              <Link
                to="/student/my-events"
                className={`text-sm font-semibold flex items-center gap-1.5 transition-colors hover:text-brand-indigo ${
                  location.pathname === '/student/my-events' ? 'text-brand-indigo' : 'text-slate-300'
                }`}
              >
                <Ticket className="w-4 h-4 text-brand-accent" />
                My Registrations
              </Link>
            )}

            {user?.role === 'organizer' && (
              <Link
                to="/organizer"
                className={`text-sm font-semibold flex items-center gap-1.5 transition-colors hover:text-brand-indigo ${
                  location.pathname.startsWith('/organizer') ? 'text-brand-indigo' : 'text-slate-300'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-brand-violet" />
                Organizer Console
              </Link>
            )}

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className={`text-sm font-semibold flex items-center gap-1.5 transition-colors hover:text-rose-400 ${
                  location.pathname.startsWith('/admin') ? 'text-rose-400' : 'text-slate-300'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                Admin Dashboard
              </Link>
            )}
          </div>

          {/* Right Action Icons & Profile */}
          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <>
                {/* Notification Dropdown */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    aria-label="View notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-brand-violet text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-navy-900 border border-slate-800 shadow-2xl overflow-hidden z-50">
                      <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-navy-950/60">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white">Notifications</h4>
                          {unreadCount > 0 && (
                            <span className="text-[11px] bg-brand-indigo/30 text-indigo-300 px-2 py-0.5 rounded-full font-medium">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllRead}
                            className="text-xs text-brand-accent hover:underline font-medium"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-slate-400 text-sm">
                            No notifications yet
                          </div>
                        ) : (
                          notifications.map((item) => (
                            <div
                              key={item._id}
                              className={`p-3.5 hover:bg-slate-800/40 transition-colors ${
                                !item.isRead ? 'bg-brand-indigo/5' : ''
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="mt-0.5">
                                  <Sparkles className="w-4 h-4 text-brand-accent" />
                                </div>
                                <div className="flex-1">
                                  <p className="text-xs font-semibold text-slate-200">{item.title}</p>
                                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.message}</p>
                                  <span className="text-[10px] text-slate-500 mt-1 block">
                                    {new Date(item.createdAt).toLocaleDateString()} at{' '}
                                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Profile Menu */}
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-3 p-1.5 pl-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/60 hover:bg-slate-800/60 transition-all text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-violet to-brand-indigo flex items-center justify-center text-white font-bold text-xs uppercase shadow-glow">
                      {user.name.charAt(0)}
                    </div>
                    <div className="hidden lg:block text-xs">
                      <p className="font-semibold text-white leading-tight line-clamp-1">{user.name}</p>
                      <p className="text-slate-400 capitalize text-[10px]">{user.role}</p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-navy-900 border border-slate-800 shadow-2xl p-2 z-50 divide-y divide-slate-800/60">
                      <div className="p-3">
                        <p className="text-xs font-bold text-white leading-tight">{user.name}</p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{user.email}</p>
                        <div className="mt-2">{getRoleBadge(user.role)}</div>
                      </div>

                      <div className="py-1">
                        {user.role === 'student' && (
                          <Link
                            to="/student/my-events"
                            onClick={() => setShowProfileMenu(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Ticket className="w-4 h-4 text-brand-indigo" />
                            My Registrations
                          </Link>
                        )}

                        {user.role === 'organizer' && (
                          <Link
                            to="/organizer"
                            onClick={() => setShowProfileMenu(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-brand-violet" />
                            Manage Events
                          </Link>
                        )}

                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            onClick={() => setShowProfileMenu(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4 text-rose-400" />
                            Admin Console
                          </Link>
                        )}
                      </div>

                      <div className="pt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-xs font-semibold px-4 py-2 text-slate-300 hover:text-white transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="gradient-button text-xs font-bold text-white px-4 py-2 rounded-xl shadow-glow transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-300 hover:text-white focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-navy-950 border-b border-slate-800 px-4 pt-3 pb-6 space-y-3">
          <Link
            to="/#events"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-200 py-1.5"
          >
            Explore Events
          </Link>

          {user?.role === 'student' && (
            <Link
              to="/student/my-events"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-brand-indigo py-1.5"
            >
              My Registrations
            </Link>
          )}

          {user?.role === 'organizer' && (
            <Link
              to="/organizer"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-brand-violet py-1.5"
            >
              Organizer Console
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-rose-400 py-1.5"
            >
              Admin Dashboard
            </Link>
          )}

          <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-400 bg-rose-500/10 rounded-lg"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 text-xs font-semibold bg-slate-800 text-white rounded-lg"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 text-xs font-bold gradient-button text-white rounded-lg"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
