import { useEffect, useState } from 'react';
import {
  Users,
  CreditCard,
  ShieldCheck,
  Clock,
  Check,
  X,
  Plus,
  Pencil,
  Trash2,
  Ban,
  Play,
  IndianRupee,
} from 'lucide-react';
import { adminAPI, plansAPI } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import PlanModal from '../components/PlanModal';
import RejectModal from '../components/RejectModal';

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

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('payments');
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);

  const [paymentFilter, setPaymentFilter] = useState('all');
  const [subFilter, setSubFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchAllData = async () => {
    try {
      const [usersRes, paymentsRes, subsRes, plansRes] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getPayments(),
        adminAPI.getSubscriptions(),
        plansAPI.getAll(true),
      ]);
      setUsers(usersRes.data.data || []);
      setPayments(paymentsRes.data.data || []);
      setSubscriptions(subsRes.data.data || []);
      setPlans(plansRes.data.data || []);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleApprove = async (paymentId) => {
    setBusyId(paymentId);
    try {
      const res = await adminAPI.approvePayment(paymentId);
      const emailNote = res.data.emailStatus?.sent
        ? 'Activation email sent.'
        : 'Subscription activated (SMTP skipped/not configured).';
      showToast('success', `Payment approved! ${emailNote}`);
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (paymentId, reason) => {
    try {
      await adminAPI.rejectPayment(paymentId, reason);
      setRejectTarget(null);
      showToast('success', 'Payment rejected.');
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Rejection failed.');
    }
  };

  const handleCancelSubscription = async (subId) => {
    if (!window.confirm('Are you sure you want to cancel this active subscription?')) return;
    setBusyId(subId);
    try {
      await adminAPI.cancelSubscription(subId);
      showToast('success', 'Subscription cancelled.');
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to cancel subscription.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePlan = async (planPayload) => {
    try {
      if (editingPlan) {
        await adminAPI.updatePlan(editingPlan._id, planPayload);
        showToast('success', 'Plan updated successfully.');
      } else {
        await adminAPI.createPlan(planPayload);
        showToast('success', 'Plan created successfully.');
      }
      setPlanModalOpen(false);
      setEditingPlan(null);
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save plan.');
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Delete this plan?')) return;
    try {
      await adminAPI.deletePlan(planId);
      showToast('success', 'Plan deleted.');
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Could not delete plan.');
    }
  };

  const handleRunExpiryJob = async () => {
    setBusyId('expiry-job');
    try {
      const res = await adminAPI.runExpiryCheck();
      const { expiredCount, remindersSent, remindersFailed } = res.data.data;
      showToast(
        'success',
        `Expiry check done — Expired: ${expiredCount}, Reminders sent: ${remindersSent}, Skipped/Failed: ${remindersFailed}`
      );
      await fetchAllData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to run expiry check.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const activeSubsCount = subscriptions.filter((s) => s.status === 'active').length;
  const totalRevenue = payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const filteredPayments =
    paymentFilter === 'all' ? payments : payments.filter((p) => p.status === paymentFilter);

  const filteredSubscriptions =
    subFilter === 'all' ? subscriptions : subscriptions.filter((s) => s.status === subFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify client payments, manage subscription plans, and monitor expiry timelines.
          </p>
        </div>
        <button
          onClick={handleRunExpiryJob}
          disabled={busyId === 'expiry-job'}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <Play className="h-4 w-4 text-indigo-600" />
          {busyId === 'expiry-job' ? 'Running Check...' : 'Run Expiry & Reminder Job'}
        </button>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`mt-5 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Pending Payments"
          value={pendingCount}
          subtitle="Require verification"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Active Subscriptions"
          value={activeSubsCount}
          subtitle={`${subscriptions.length} total subscriptions`}
          icon={ShieldCheck}
          accent="emerald"
        />
        <StatCard
          title="Approved Revenue"
          value={`₹${totalRevenue}`}
          subtitle={`${payments.filter((p) => p.status === 'approved').length} approved payments`}
          icon={IndianRupee}
          accent="indigo"
        />
        <StatCard
          title="Registered Users"
          value={users.length}
          subtitle={`${users.filter((u) => u.role === 'client').length} clients`}
          icon={Users}
          accent="sky"
        />
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'payments', label: `Payments (${payments.length})`, icon: CreditCard },
          { id: 'subscriptions', label: `Subscriptions (${subscriptions.length})`, icon: ShieldCheck },
          { id: 'plans', label: `Plans (${plans.length})`, icon: Plus },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-6 h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <div className="mt-6">
          {/* PAYMENTS TAB */}
          {activeTab === 'payments' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {['all', 'pending', 'approved', 'rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setPaymentFilter(status)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                      paymentFilter === status
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Client</th>
                        <th className="px-5 py-3.5">Plan</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Txn Reference</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Submitted</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPayments.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="px-5 py-8 text-center text-slate-500">
                            No payments match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredPayments.map((p) => (
                          <tr key={p._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-slate-900">{p.userId?.name || 'User'}</p>
                              <p className="text-xs text-slate-500">{p.userId?.email}</p>
                            </td>
                            <td className="px-5 py-3.5">
                              <p className="font-medium text-slate-800">{p.planId?.name || 'Plan'}</p>
                              <p className="text-xs text-slate-400">{p.paymentMethod}</p>
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-slate-900">₹{p.amount}</td>
                            <td className="px-5 py-3.5">
                              <span className="font-mono text-xs text-slate-700">{p.transactionId}</span>
                              {p.notes && (
                                <p className="mt-0.5 text-[11px] text-slate-400 truncate max-w-[180px]">
                                  {p.notes}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusBadge status={p.status} />
                              {p.rejectionReason && (
                                <p className="mt-1 text-[11px] text-rose-600 max-w-[180px]">
                                  {p.rejectionReason}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-500">
                              {formatDate(p.createdAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              {p.status === 'pending' ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    onClick={() => handleApprove(p._id)}
                                    disabled={busyId === p._id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => setRejectTarget(p)}
                                    disabled={busyId === p._id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Processed</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS TAB */}
          {activeTab === 'subscriptions' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {['all', 'active', 'expired', 'cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setSubFilter(status)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                      subFilter === status
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Client</th>
                        <th className="px-5 py-3.5">Plan</th>
                        <th className="px-5 py-3.5">Start Date</th>
                        <th className="px-5 py-3.5">Expiry Date</th>
                        <th className="px-5 py-3.5">Remaining</th>
                        <th className="px-5 py-3.5">Reminders Sent</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubscriptions.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="px-5 py-8 text-center text-slate-500">
                            No subscriptions found.
                          </td>
                        </tr>
                      ) : (
                        filteredSubscriptions.map((sub) => {
                          const daysLeft = getDaysRemaining(sub.expiryDate);
                          return (
                            <tr key={sub._id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3.5">
                                <p className="font-semibold text-slate-900">{sub.userId?.name}</p>
                                <p className="text-xs text-slate-500">{sub.userId?.email}</p>
                              </td>
                              <td className="px-5 py-3.5 font-medium text-slate-800">
                                {sub.planId?.name} (₹{sub.planId?.price})
                              </td>
                              <td className="px-5 py-3.5 text-xs text-slate-600">
                                {formatDate(sub.startDate)}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-slate-600">
                                {formatDate(sub.expiryDate)}
                              </td>
                              <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                                {sub.status === 'active' ? `${daysLeft} days` : '—'}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-slate-600">
                                {sub.remindersSent?.length
                                  ? sub.remindersSent.map((d) => `${d}d`).join(', ')
                                  : 'None'}
                              </td>
                              <td className="px-5 py-3.5">
                                <StatusBadge status={sub.status} />
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                {sub.status === 'active' ? (
                                  <button
                                    onClick={() => handleCancelSubscription(sub._id)}
                                    disabled={busyId === sub._id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 cursor-pointer"
                                  >
                                    <Ban className="h-3.5 w-3.5" />
                                    Cancel
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PLANS TAB */}
          {activeTab === 'plans' && (
            <div>
              <div className="mb-4 flex justify-end">
                <button
                  onClick={() => {
                    setEditingPlan(null);
                    setPlanModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Create Plan
                </button>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {plans.map((plan) => (
                  <div
                    key={plan._id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                        <StatusBadge status={plan.isActive ? 'active' : 'expired'} />
                      </div>
                      <p className="mt-1 text-2xl font-extrabold text-indigo-600">
                        ₹{plan.price}
                        <span className="text-xs font-medium text-slate-500">
                          {' '}
                          / {plan.duration} days
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-slate-600">{plan.description}</p>
                      <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                        {(plan.features || []).map((f, i) => (
                          <li key={i}>• {f}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                      <button
                        onClick={() => {
                          setEditingPlan(plan);
                          setPlanModalOpen(true);
                        }}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePlan(plan._id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {activeTab === 'users' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Name</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{u.name}</td>
                        <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={u.role} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDate(u.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <PlanModal
        isOpen={planModalOpen}
        onClose={() => {
          setPlanModalOpen(false);
          setEditingPlan(null);
        }}
        onSave={handleSavePlan}
        initialPlan={editingPlan}
      />

      <RejectModal
        payment={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
      />
    </div>
  );
}
