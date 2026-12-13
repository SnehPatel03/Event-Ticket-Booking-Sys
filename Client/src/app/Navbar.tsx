import { useState } from "react";

import { Link, NavLink, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/VxButton";
import { useAuthStore } from "../store/auth";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-brutal border-2 px-3 py-2 text-sm font-bold transition-colors ${
    isActive
      ? "border-ink bg-primary text-ink"
      : "border-transparent text-ink/70 hover:border-ink hover:bg-surface hover:text-ink"
  }`;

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
    <header className="sticky top-0 z-40 border-b-[3px] border-ink bg-paper">
      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6"
      >
        <Link
          to="/events"
          aria-label="VenuX home"
          className="flex shrink-0 items-center gap-2 text-2xl font-black tracking-tight text-ink"
        >
          <img src="/venux-mark.svg" alt="" className="size-8 rounded-sm" />
          <span>Venu<span className="bg-primary px-1">X</span></span>
        </Link>

        <Button
          variant="outline"
          size="sm"
          className="md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="primary-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close" : "Menu"}
        </Button>

        <div
          id="primary-navigation"
          className={`${open ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col gap-2 border-b-[3px] border-ink bg-paper p-4 md:static md:flex md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0`}
        >
          <NavLink to="/events" className={navLinkClass} onClick={() => setOpen(false)}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={navLinkClass} onClick={() => setOpen(false)}>
            My Bookings
          </NavLink>
          {user?.role === "ADMIN" && (
            <NavLink to="/admin" className={navLinkClass} onClick={() => setOpen(false)}>
              Admin
            </NavLink>
          )}
          {user && (
            <div className="relative md:ml-2">
              <Button
                variant="secondary"
                size="sm"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => setAccountOpen((value) => !value)}
              >
                Account
              </Button>
              {accountOpen && (
                <div
                  id="account-menu"
                  aria-label="Account actions"
                  className="absolute right-0 top-full mt-3 flex min-w-56 flex-col gap-2 border-[3px] border-ink bg-surface p-3 text-ink shadow-brutal-card"
                >
                  <p className="max-w-64 truncate px-1 py-1 text-sm font-medium">
                    {user.email}
                  </p>
                  <Button variant="outline" size="sm" onClick={logout}>
                    Logout
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
