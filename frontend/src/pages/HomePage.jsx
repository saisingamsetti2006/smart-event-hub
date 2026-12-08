import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { EventCard } from '../components/common/EventCard';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';
import {
  Search,
  Calendar,
  Sparkles,
  Filter,
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
  Compass,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Hackathon',
  'Technical',
  'Cultural',
  'Workshop',
  'Sports',
  'Seminar',
];

export const HomePage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [timeFilter, setTimeFilter] = useState('all'); // 'all' | 'upcoming' | 'today' | 'past'
  const [sortBy, setSortBy] = useState('upcoming'); // 'upcoming' | 'popular' | 'newest'
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchEvents();
  }, [selectedCategory, timeFilter, sortBy, page]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchEvents();
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {
        category: selectedCategory,
        timeFilter,
        sort: sortBy,
        page,
        limit: 9,
      };
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/events', { params });
      if (data.success) {
        setEvents(data.events || []);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  };

  // Find a standout featured event for hero spotlight
  const featuredEvent = events.find((e) => e.category === 'Hackathon') || events[0];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner Section with Glowing Mesh */}
      <section className="relative overflow-hidden pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-violet/20 via-navy-950/60 to-navy-950 pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand-indigo/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center space-y-6">
          {/* Tag Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-violet/10 border border-brand-violet/30 text-xs font-bold text-violet-300 shadow-glow">
            <Sparkles className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
            <span>SRKR Engineering College • Event Hub</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-[1.15]">
            Discover, Experience & Lead <br />
            <span className="gradient-text">SRKR College Events</span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-slate-300 text-sm sm:text-base leading-relaxed">
            From technical symposiums, drone bootcamps, and 36-hour hackathons to district sports championships. Connect directly with departments and clubs.
          </p>

          {/* Interactive Search Bar */}
          <div className="max-w-2xl mx-auto pt-4">
            <div className="relative flex items-center bg-navy-900/90 border-2 border-slate-700/80 hover:border-brand-indigo rounded-2xl shadow-2xl p-2 transition-all">
              <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events, workshops, hackathons, or clubs..."
                className="w-full bg-transparent border-none text-white placeholder-slate-400 text-sm px-3 py-2 focus:outline-none"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="text-xs text-slate-400 hover:text-white px-2"
                >
                  Clear
                </button>
              )}
              <a
                href="#events"
                className="gradient-button text-white text-xs font-bold px-5 py-2.5 rounded-xl shrink-0 flex items-center gap-1.5 shadow-glow"
              >
                <span>Search</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Feature Badges Ribbon */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Admin Approved Events</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-brand-accent" />
              <span>Manual UPI Verification</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-indigo" />
              <span>Real-Time Seat Reservation</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Spotlight Section */}
      {featuredEvent && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-accent" />
              <h2 className="text-xl font-extrabold text-white">Featured Campus Event</h2>
            </div>
            <span className="text-xs font-bold text-brand-indigo uppercase tracking-wider">Spotlight</span>
          </div>

          <div className="relative rounded-3xl overflow-hidden border border-brand-indigo/30 bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {/* Poster Image (Preserves uncropped aspect ratio) */}
              <div className="lg:col-span-7 relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                {/* Ambient blurred backdrop */}
                <img
                  src={featuredEvent.posterUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-xl opacity-20 scale-110 pointer-events-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-transparent via-transparent to-navy-950/80 pointer-events-none" />

                {/* Uncropped High-Fidelity Poster */}
                <img
                  src={featuredEvent.posterUrl}
                  alt={featuredEvent.title}
                  className="relative z-10 max-h-full max-w-full object-contain p-2 drop-shadow-xl"
                />
                <div className="absolute top-4 left-4 z-20">
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-violet text-white shadow-glow">
                    {featuredEvent.category}
                  </span>
                </div>
              </div>

              {/* Event Content */}
              <div className="lg:col-span-5 p-6 lg:p-8 space-y-4">
                <span className="text-xs font-bold text-brand-accent uppercase tracking-wider">
                  Upcoming Mainstage
                </span>
                <h3 className="text-2xl font-black text-white leading-tight">
                  {featuredEvent.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {featuredEvent.description}
                </p>

                <div className="space-y-2 pt-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-brand-indigo" />
                    <span>
                      {new Date(featuredEvent.startDateTime).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>
                      {Math.max(0, featuredEvent.capacity - (featuredEvent.registeredCount || 0))} seats remaining
                    </span>
                  </div>
                </div>

                <div className="pt-4">
                  <Link
                    to={`/events/${featuredEvent._id}`}
                    className="inline-flex items-center gap-2 gradient-button text-white font-bold text-xs px-6 py-3 rounded-xl shadow-glow transition-all"
                  >
                    <span>View & Register Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Events Catalog Section */}
      <section id="events" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-24">
        {/* Title and Controls Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Compass className="w-6 h-6 text-brand-indigo" />
              Explore All Events
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Showing {totalCount} verified campus events open for registration
            </p>
          </div>

          {/* Time & Sort Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Time Filter Tabs */}
            <div className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex">
              <button
                onClick={() => {
                  setTimeFilter('all');
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'all' ? 'bg-brand-indigo text-white shadow-glow' : 'text-slate-400 hover:text-white'
                }`}
              >
                All Events
              </button>
              <button
                onClick={() => {
                  setTimeFilter('upcoming');
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'upcoming' ? 'bg-brand-indigo text-white shadow-glow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Upcoming
              </button>
              <button
                onClick={() => {
                  setTimeFilter('today');
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'today' ? 'bg-brand-indigo text-white shadow-glow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => {
                  setTimeFilter('past');
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'past' ? 'bg-brand-indigo text-white shadow-glow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Past / Concluded
              </button>
            </div>

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="upcoming">Sort: Date (Earliest)</option>
              <option value="popular">Sort: Most Popular</option>
              <option value="newest">Sort: Newly Added</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'gradient-button text-white shadow-glow'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Event Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/40 rounded-3xl border border-slate-800/80 p-8 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/80 text-slate-500 mx-auto flex items-center justify-center">
              <Calendar className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">No Events Found</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              We couldn't find any events matching your selected filters or search query. Try resetting your search terms.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
                setTimeFilter('upcoming');
              }}
              className="px-4 py-2 text-xs font-bold text-brand-indigo hover:underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-8">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs font-semibold text-slate-400">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
