import { useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "../store/auth";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  function logout() {
    clearSession();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/events" className="text-xl font-black text-white">
          Venu<span className="text-teal-300">X</span>
        </Link>

        <button
          type="button"
          aria-label="Toggle navigation"
          className="rounded-lg border border-white/10 px-3 py-2 text-white md:hidden"
          onClick={() => setOpen((value) => !value)}
        >
          Menu
        </button>

        <div
          className={`${open ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col gap-4 border-b border-white/10 bg-navy-950 p-4 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:p-0`}
        >
          <Link to="/events" className="text-slate-300 hover:text-white">
            Events
          </Link>
          <Link to="/bookings" className="text-slate-300 hover:text-white">
            My Bookings
          </Link>
          {user?.role === "ADMIN" && (
            <Link to="/admin" className="text-slate-300 hover:text-white">
              Admin
            </Link>
          )}
          {user && (
            <div className="relative">
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((value) => !value)}
                className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white"
              >
                Account
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full mt-2 min-w-48 rounded-xl border border-white/10 bg-navy-900 p-3 shadow-xl">
                  <p className="truncate px-2 py-1 text-sm text-slate-300">
                    {user.email}
                  </p>
                  <button
                    type="button"
                    onClick={logout}
                    className="mt-2 w-full rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/10"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
