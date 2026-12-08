import React from 'react';
import { CalendarDays, ShieldCheck, Heart, Sparkles, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="bg-navy-950 border-t border-slate-800/80 text-slate-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-indigo to-brand-violet flex items-center justify-center text-white shadow-glow">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-extrabold text-white tracking-tight">
                  Smart Event <span className="gradient-text font-black">Hub</span>
                </span>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  SRKR Engineering College
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              The official collegiate event management and discovery platform for SRKR Engineering College, Bhimavaram. Empowering students, departments, and clubs.
            </p>
            <div className="flex items-center gap-2 text-xs text-brand-accent">
              <Sparkles className="w-4 h-4" />
              <span>Campus Verified Events & Attendance</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-3">Event Categories</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/#events" className="hover:text-white transition-colors">Hackathons & Coding</Link></li>
              <li><Link to="/#events" className="hover:text-white transition-colors">Cultural & Music Fests</Link></li>
              <li><Link to="/#events" className="hover:text-white transition-colors">Hands-on Workshops</Link></li>
              <li><Link to="/#events" className="hover:text-white transition-colors">Sports Championships</Link></li>
              <li><Link to="/#events" className="hover:text-white transition-colors">Technical Symposiums</Link></li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-3">College Portals</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/student/my-events" className="hover:text-white transition-colors">Student Registrations</Link></li>
              <li><Link to="/organizer" className="hover:text-white transition-colors">Club & Department Console</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Administrative Approval Desk</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Campus Login</Link></li>
            </ul>
          </div>

          {/* Trust & Safety */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-3">Platform Integrity</h4>
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>SRKR Verified Events Only</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                All college events require official administrative approval. Registrations, fee payments, and attendances are verified directly by organizers.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Smart Event Hub • SRKR Engineering College. All rights reserved.</p>
          <p className="flex items-center gap-1.5 text-slate-400">
            Chinna Amiram, Bhimavaram, West Godavari, Andhra Pradesh - 534204
          </p>
        </div>
      </div>
    </footer>
  );
};
