import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { plansAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Plans() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await plansAPI.getAll();
        setPlans(res.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load subscription plans.');
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const handleSelectPlan = (planId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role === 'admin') {
      navigate('/admin');
      return;
    }
    navigate(`/payment?planId=${planId}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
          <Sparkles className="h-3.5 w-3.5" />
          Simple, Transparent Pricing
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Choose the right subscription plan
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Select a plan, submit your payment reference, and get activated as soon as our admin verifies your transaction.
        </p>
      </div>

      {loading ? (
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          {error}
        </div>
      ) : plans.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          No subscription plans are currently available.
        </div>
      ) : (
        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan, index) => {
            const isPopular = plan.name.toLowerCase() === 'pro' || (plans.length === 3 && index === 1);
            return (
              <div
                key={plan._id}
                className={`relative flex flex-col justify-between rounded-2xl bg-white p-7 transition ${
                  isPopular
                    ? 'border-2 border-indigo-600 shadow-lg shadow-indigo-600/10'
                    : 'border border-slate-200 shadow-xs hover:shadow-md'
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-xs">
                    Most Popular
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {plan.duration} days
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{plan.description}</p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900">₹{plan.price}</span>
                    <span className="text-sm font-medium text-slate-500">/ {plan.duration} days</span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6">
                    {(plan.features?.length ? plan.features : ['Subscription access', 'Email notifications']).map(
                      (feature, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <span>{feature}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <button
                  onClick={() => handleSelectPlan(plan._id)}
                  className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                    isPopular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {user?.role === 'admin' ? 'Manage in Admin Console' : 'Select Plan'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
