import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  CreditCard,
  AlertTriangle,
  Plus,
  Calendar,
  Bell,
} from 'lucide-react';
import { paymentsAPI, subscriptionsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(new Date(dateStr));
};

const getDaysRemaining = (expiryDate) => {
  const diff = new Date(expiryDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export default function ClientDashboard() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [subsRes, payRes] = await Promise.all([
          subscriptionsAPI.getMine(),
          paymentsAPI.getMine(),
        ]);
        setSubscriptions(subsRes.data.data || []);
        setPayments(payRes.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const activeSub = subscriptions.find((s) => s.status === 'active');
  const activeDaysLeft = activeSub ? getDaysRemaining(activeSub.expiryDate) : 0;
  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const approvedTotal = payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your active subscription, payment approvals, and renewal alerts.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/plans"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Plans
          </Link>
          <Link
            to="/payment"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Payment
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Expiring Soon Alert */}
      {activeSub && activeDaysLeft <= 7 && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Subscription Expiring Soon ({activeDaysLeft} {activeDaysLeft === 1 ? 'day' : 'days'} remaining)
              </h3>
              <p className="text-xs text-amber-800">
                Your <strong>{activeSub.planId?.name}</strong> plan expires on{' '}
                <strong>{formatDate(activeSub.expiryDate)}</strong>. Submit a renewal payment to avoid interruption.
              </p>
            </div>
          </div>
          <Link
            to={`/payment?planId=${activeSub.planId?._id}`}
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Renew Plan
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Plan"
          value={activeSub ? activeSub.planId?.name : 'None'}
          subtitle={activeSub ? `Expires ${formatDate(activeSub.expiryDate)}` : 'No active subscription'}
          icon={ShieldCheck}
          accent={activeSub ? 'emerald' : 'indigo'}
        />
        <StatCard
          title="Days Remaining"
          value={activeSub ? `${activeDaysLeft}d` : '—'}
          subtitle={activeSub ? 'Until plan expiration' : 'Select a plan to start'}
          icon={Clock}
          accent={activeSub && activeDaysLeft <= 7 ? 'amber' : 'sky'}
        />
        <StatCard
          title="Pending Approvals"
          value={pendingPaymentsCount}
          subtitle="Awaiting admin review"
          icon={Bell}
          accent="amber"
        />
        <StatCard
          title="Total Approved Spend"
          value={`₹${approvedTotal}`}
          subtitle={`${payments.length} payment submission(s)`}
          icon={CreditCard}
          accent="indigo"
        />
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          <div className="h-44 animate-pulse rounded-2xl bg-white border border-slate-200" />
          <div className="h-64 animate-pulse rounded-2xl bg-white border border-slate-200" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Subscriptions Section */}
          <section>
            <h2 className="text-lg font-bold text-slate-900">My Subscriptions</h2>
            {subscriptions.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm text-slate-600">
                  You don&apos;t have any subscriptions yet.
                </p>
                <Link
                  to="/plans"
                  className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Choose a Plan
                </Link>
              </div>
            ) : (
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {subscriptions.map((sub) => {
                  const daysLeft = getDaysRemaining(sub.expiryDate);
                  const totalDays = sub.planId?.duration || 30;
                  const progressPct =
                    sub.status === 'active'
                      ? Math.min(100, Math.max(5, Math.round(((totalDays - daysLeft) / totalDays) * 100)))
                      : 100;

                  return (
                    <div
                      key={sub._id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <h3 className="text-lg font-bold text-slate-900">
                              {sub.planId?.name || 'Subscription'}
                            </h3>
                            <StatusBadge status={sub.status} />
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            ₹{sub.planId?.price} • {sub.planId?.duration} days validity
                          </p>
                        </div>
                        {sub.status === 'active' && (
                          <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                            {daysLeft} days left
                          </span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                        <div>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Calendar className="h-3.5 w-3.5" /> Start Date
                          </span>
                          <p className="mt-0.5 font-semibold text-slate-800">
                            {formatDate(sub.startDate)}
                          </p>
                        </div>
                        <div>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Calendar className="h-3.5 w-3.5" /> Expiry Date
                          </span>
                          <p className="mt-0.5 font-semibold text-slate-800">
                            {formatDate(sub.expiryDate)}
                          </p>
                        </div>
                      </div>

                      {sub.status === 'active' && (
                        <div className="mt-4">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600 transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {sub.remindersSent?.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span>Reminders sent:</span>
                          {sub.remindersSent.map((d) => (
                            <span
                              key={d}
                              className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700 ring-1 ring-amber-600/20"
                            >
                              {d}d notice
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Payment History Table */}
          <section>
            <h2 className="text-lg font-bold text-slate-900">Payment History</h2>
            <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {payments.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No payment submissions found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Plan</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Method</th>
                        <th className="px-5 py-3.5">Transaction ID</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Submitted</th>
                        <th className="px-5 py-3.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((payment) => (
                        <tr key={payment._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-semibold text-slate-900">
                            {payment.planId?.name || 'Plan'}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-700">
                            ₹{payment.amount}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{payment.paymentMethod}</td>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                            {payment.transactionId}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={payment.status} />
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500">
                            {formatDate(payment.createdAt)}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600">
                            {payment.status === 'rejected' && payment.rejectionReason ? (
                              <span className="text-rose-600">{payment.rejectionReason}</span>
                            ) : payment.status === 'approved' ? (
                              <span className="text-emerald-600">Verified & Activated</span>
                            ) : (
                              <span className="text-slate-400">Under review</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
