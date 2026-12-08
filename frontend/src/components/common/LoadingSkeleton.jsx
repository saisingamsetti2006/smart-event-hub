import React from 'react';

export const EventCardSkeleton = () => {
  return (
    <div className="rounded-2xl bg-navy-900/60 border border-slate-800/80 overflow-hidden animate-pulse">
      <div className="aspect-[16/9] w-full bg-slate-800/60" />
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          <div className="h-5 bg-slate-800/80 rounded w-3/4" />
          <div className="h-4 bg-slate-800/50 rounded w-1/2" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3 bg-slate-800/50 rounded w-full" />
          <div className="h-3 bg-slate-800/40 rounded w-5/6" />
        </div>
        <div className="pt-4 border-t border-slate-800/60 flex justify-between items-center">
          <div className="h-4 bg-slate-800/60 rounded w-1/3" />
          <div className="h-8 bg-slate-800/80 rounded-xl w-28" />
        </div>
      </div>
    </div>
  );
};

export const TableRowSkeleton = ({ cols = 5 }) => {
  return (
    <tr className="animate-pulse border-b border-slate-800/60">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-4 px-4">
          <div className="h-4 bg-slate-800/60 rounded w-4/5" />
        </td>
      ))}
    </tr>
  );
};

export const StatCardSkeleton = () => {
  return (
    <div className="p-6 rounded-2xl bg-navy-900/60 border border-slate-800/80 animate-pulse space-y-3">
      <div className="flex justify-between items-center">
        <div className="h-4 bg-slate-800/60 rounded w-24" />
        <div className="w-10 h-10 rounded-xl bg-slate-800/80" />
      </div>
      <div className="h-8 bg-slate-800/90 rounded w-16" />
      <div className="h-3 bg-slate-800/40 rounded w-32" />
    </div>
  );
};
