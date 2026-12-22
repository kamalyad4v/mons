"use client";
// components/LayoutShell.js
// Renders the full-viewport MONS hero cleanly on "/" with no extra navbar/footer,
// and keeps the standard e-commerce Navbar + container + footer on all other routes.

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";

export default function LayoutShell({ children }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/products") {
    return children;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-sm text-slate-500">
        MONS Field System — Backend Development Fundamentals Project
      </footer>
    </>
  );
}
