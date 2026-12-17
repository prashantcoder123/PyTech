import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Layers, LogOut, Menu, X, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/plans'} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Sub<span className="text-indigo-600">Track</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-2">
          <NavLink to="/plans" className={navLinkClass}>
            Plans
          </NavLink>
          {user && user.role === 'client' && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                My Dashboard
              </NavLink>
              <NavLink to="/payment" className={navLinkClass}>
                Submit Payment
              </NavLink>
            </>
          )}
          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Console
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                {user.role === 'admin' ? (
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                ) : (
                  <User className="h-4 w-4 text-sky-600" />
                )}
                <span className="text-xs font-semibold text-slate-700">{user.name}</span>
                <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500 ring-1 ring-slate-200">
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-2">
          <div className="flex flex-col gap-1">
            <NavLink to="/plans" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Plans
            </NavLink>
            {user?.role === 'client' && (
              <>
                <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                  My Dashboard
                </NavLink>
                <NavLink to="/payment" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                  Submit Payment
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Admin Console
              </NavLink>
            )}
          </div>
          <div className="border-t border-slate-100 pt-2">
            {user ? (
              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Logout ({user.name})
              </button>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-indigo-600 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
