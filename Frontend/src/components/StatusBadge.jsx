const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  expired: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  admin: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  client: 'bg-sky-50 text-sky-700 ring-sky-600/20',
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}
