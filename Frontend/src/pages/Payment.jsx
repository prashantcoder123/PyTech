import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CreditCard, CheckCircle2, AlertCircle, Building2, Smartphone } from 'lucide-react';
import { plansAPI, paymentsAPI } from '../services/api';

export default function Payment() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [planId, setPlanId] = useState(searchParams.get('planId') || '');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');

  const [loadingPlans, setLoadingPlans] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedPayment, setSubmittedPayment] = useState(null);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const res = await plansAPI.getAll();
        const available = res.data.data || [];
        setPlans(available);
        if (!planId && available.length > 0) {
          setPlanId(available[0]._id);
        }
      } catch {
        setError('Failed to load subscription plans.');
      } finally {
        setLoadingPlans(false);
      }
    };
    loadPlans();
  }, [planId]);

  const selectedPlan = plans.find((p) => p._id === planId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await paymentsAPI.submit({
        planId,
        paymentMethod,
        transactionId: transactionId.trim(),
        notes: notes.trim(),
      });
      setSubmittedPayment(res.data.data);
      setTransactionId('');
      setNotes('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit payment details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedPayment) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Payment Submitted!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your payment reference <span className="font-mono font-semibold text-slate-800">{submittedPayment.transactionId}</span> for{' '}
            <span className="font-semibold text-slate-800">{submittedPayment.planId?.name}</span> (₹{submittedPayment.amount}) is now pending admin verification.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Once approved, your subscription activates automatically and you will receive an activation email.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Go to My Dashboard
            </button>
            <button
              onClick={() => setSubmittedPayment(null)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Submit Another Payment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Submit Payment Details</h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete your transfer using one of the payment channels below, then submit your Transaction ID for approval.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Payment Instructions Card */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Payment Instructions
            </h2>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-indigo-50/70 p-4">
                <div className="flex items-center gap-2 font-semibold text-indigo-900">
                  <Smartphone className="h-4 w-4 text-indigo-600" />
                  UPI Transfer
                </div>
                <p className="mt-1 text-xs text-indigo-700">
                  UPI ID: <span className="font-mono font-bold">subtrack.payments@upi</span>
                </p>
                <p className="text-xs text-indigo-700">Payee: PyTech Digital / SubTrack</p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <div className="flex items-center gap-2 font-semibold text-slate-800">
                  <Building2 className="h-4 w-4 text-slate-600" />
                  Bank Transfer (NEFT / IMPS)
                </div>
                <p className="mt-1 text-xs text-slate-600">Account Name: SubTrack Services</p>
                <p className="text-xs text-slate-600">A/C No: 50200012345678</p>
                <p className="text-xs text-slate-600">IFSC: HDFC0001234</p>
              </div>
            </div>

            {selectedPlan && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Selected Plan</span>
                  <span className="font-semibold text-slate-900">{selectedPlan.name}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Validity</span>
                  <span className="font-medium text-slate-700">{selectedPlan.duration} days</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className="font-semibold text-slate-800">Amount Payable</span>
                  <span className="text-xl font-extrabold text-indigo-600">₹{selectedPlan.price}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Submission Form */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loadingPlans ? (
              <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
            ) : plans.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No active plans available. <Link to="/plans" className="text-indigo-600 underline">View Plans</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Subscription Plan
                  </label>
                  <select
                    required
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {plans.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — ₹{p.price} ({p.duration} days)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Card">Card</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={selectedPlan ? `₹${selectedPlan.price}` : ''}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Transaction / UTR Reference ID
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={100}
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g., UTR20261217998877"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Must be unique. Our admin team uses this reference to verify your payment.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Notes <span className="text-xs text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Sender name or bank details for faster verification"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  {submitting ? 'Submitting Payment...' : 'Submit Payment for Approval'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
