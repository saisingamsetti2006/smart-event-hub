import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowUpRight, Clock, Sparkles, Receipt } from 'lucide-react';

export const EventCard = ({ event }) => {
  if (!event) return null;

  const now = new Date('2026-10-21T15:10:00.000Z');
  const startDate = new Date(event.startDateTime);
  const deadline = new Date(event.registrationDeadline);
  const isPast = startDate < now || event.status === 'completed';
  const isClosed = deadline < now || isPast;
  const seatsRemaining = Math.max(0, event.capacity - (event.registeredCount || 0));
  const isFull = seatsRemaining === 0;
  const percentFull = Math.min(100, Math.round(((event.registeredCount || 0) / event.capacity) * 100));
  const isPaid = (event.fee || 0) > 0;

  // Category Color mapping
  const getCategoryBadgeClass = (cat) => {
    switch (cat) {
      case 'Hackathon':
        return 'bg-brand-violet/20 text-violet-300 border-brand-violet/40';
      case 'Technical':
        return 'bg-brand-indigo/20 text-indigo-300 border-brand-indigo/40';
      case 'Cultural':
        return 'bg-pink-500/20 text-pink-300 border-pink-500/40';
      case 'Workshop':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'Sports':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'Seminar':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      default:
        return 'bg-slate-700/40 text-slate-300 border-slate-600/40';
    }
  };

  const formattedDate = startDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = startDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="glass-card rounded-2xl overflow-hidden flex flex-col group border border-slate-800/80 hover:border-brand-indigo/40 transition-all duration-300">
      {/* Poster Image with Category & Availability Badges (Preserves full readable content) */}
      <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full overflow-hidden bg-slate-950 flex items-center justify-center">
        {/* Ambient blurred backdrop to fill container */}
        <img
          src={event.posterUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover blur-md opacity-25 scale-110 pointer-events-none"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent pointer-events-none" />

        {/* Crisp Uncropped Poster */}
        <img
          src={event.posterUrl}
          alt={event.title}
          className="relative z-10 max-h-full max-w-full object-contain group-hover:scale-[1.03] transition-transform duration-500 ease-out drop-shadow-md py-1"
          loading="lazy"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full border backdrop-blur-md uppercase tracking-wider ${getCategoryBadgeClass(
                event.category
              )}`}
            >
              {event.category}
            </span>
            {isPaid ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 shadow-md backdrop-blur-md">
                ₹{event.fee}
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/90 text-white shadow-md backdrop-blur-md">
                Free
              </span>
            )}
          </div>

          {isPast ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800/90 text-slate-300 shadow-lg backdrop-blur-md">
              Concluded
            </span>
          ) : isFull ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-500/90 text-white shadow-lg backdrop-blur-md">
              Sold Out
            </span>
          ) : isClosed ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800/90 text-slate-300 shadow-lg backdrop-blur-md">
              Closed
            </span>
          ) : percentFull >= 80 ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/90 text-slate-950 font-extrabold shadow-lg backdrop-blur-md flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Fast Filling
            </span>
          ) : (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 backdrop-blur-md">
              Open
            </span>
          )}
        </div>

        {/* Organizer Club Tag */}
        {event.organizerId && (
          <div className="absolute bottom-2.5 left-3 flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-brand-violet/80 text-white text-[10px] font-bold flex items-center justify-center border border-white/20">
              {event.organizerId.name?.charAt(0) || 'C'}
            </div>
            <span className="text-xs font-medium text-slate-200 drop-shadow-md truncate max-w-[200px]">
              {event.organizerId.name}
            </span>
          </div>
        )}
      </div>

      {/* Card Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {/* Title */}
          <Link to={`/events/${event._id}`}>
            <h3 className="text-base font-bold text-white group-hover:text-brand-indigo transition-colors line-clamp-2 leading-snug">
              {event.title}
            </h3>
          </Link>

          {/* Schedule & Venue Meta */}
          <div className="mt-3 space-y-1.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-indigo shrink-0" />
              <span>
                {formattedDate} • {formattedTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-accent shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>
        </div>

        {/* Capacity & Seats Progress Bar */}
        <div className="pt-3 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              Seats
            </span>
            <span className={seatsRemaining < 10 && seatsRemaining > 0 ? 'text-amber-400 font-bold' : 'text-slate-200'}>
              {isPast ? 'Completed' : isFull ? '0 seats left' : `${seatsRemaining} of ${event.capacity} left`}
            </span>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isPast
                  ? 'bg-slate-600'
                  : isFull
                  ? 'bg-rose-500'
                  : percentFull >= 80
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-brand-indigo to-brand-violet'
              }`}
              style={{ width: `${percentFull}%` }}
            />
          </div>

          {/* Action Link */}
          <Link
            to={`/events/${event._id}`}
            className="mt-3 w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-brand-indigo text-white text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 group-hover:shadow-glow"
          >
            <span>{isPast ? 'View Event Details' : isFull ? 'View Event Details' : isPaid ? `Register (₹${event.fee})` : 'Register Free'}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
