"use client";
// components/Navbar.js
// Top navigation bar. Shows Admin link only when the stored user has role === "admin".
// Note: hiding a link is just UI convenience — real security is adminMiddleware on the server.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAuth, getStoredUser } from "../lib/auth";

export default function Navbar() {
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    syncUser();
    window.addEventListener("auth-change", syncUser);
    return () => window.removeEventListener("auth-change", syncUser);
  }, []);

  const handleLogout = () => {
    clearAuth();
    router.push("/");
  };

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800">
      <nav className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold tracking-widest uppercase flex items-center gap-2">
          <span className="inline-flex items-center justify-center gap-[3px] px-2 py-1 bg-[#1b1c1f]" style={{ clipPath: "polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)" }}>
            <span className="w-[4px] h-[8px] bg-[#e0313f] -skew-x-[20deg]" />
            <span className="w-[4px] h-[8px] bg-[#e0313f] -skew-x-[20deg]" />
            <span className="w-[4px] h-[8px] bg-[#e0313f] -skew-x-[20deg]" />
          </span>
          MONS
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
          <Link href="/products" className="hover:text-emerald-300 transition">Products</Link>
          <Link href="/cart" className="hover:text-emerald-300 transition">Cart</Link>
          {user && <Link href="/orders" className="hover:text-emerald-300 transition">Orders</Link>}
          {user?.role === "admin" && (
            <Link href="/admin" className="text-emerald-300 hover:text-emerald-200 transition">
              Admin
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-700">
              <span className="text-slate-300 hidden sm:inline">{user.name}</span>
              <button
                onClick={handleLogout}
                className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="px-3 py-1.5 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
