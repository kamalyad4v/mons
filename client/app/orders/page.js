"use client";
// app/orders/page.js
// Displays past orders for the logged-in user (GET /api/orders).
// Notice each item shows the snapshotted name and price saved at order time.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, getToken } from "../../lib/api";

const fmtUSD = (n) => `$${Number(n || 0).toFixed(2)}`;

const STATUS_BADGE = {
  placed: "bg-blue-100 text-blue-800",
  shipped: "bg-amber-100 text-amber-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) { router.push("/auth"); return; }
    apiFetch("/orders")
      .then((data) => setOrders(data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) return <p className="text-slate-500">Loading orders...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">Order History</h1>
        <Link href="/products" className="text-sm font-medium text-slate-600 hover:underline">
          ← Back to Runway
        </Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}

      {orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-slate-500">You have not placed any orders yet.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold">
            Shop Runway Looks
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs text-slate-500 font-mono">Order #{order._id}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[order.status] || "bg-slate-100"}`}>
                  {order.status}
                </span>
              </div>

              <ul className="space-y-1 text-sm text-slate-700">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{item.name} (Size {item.size}) × {item.quantity}</span>
                    <span className="font-medium">{fmtUSD(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>

              {(order.shippingAddress || order.phone) && (
                <p className="text-xs text-slate-500">
                  Delivery: {order.shippingAddress || "—"}
                  {order.phone ? ` · ${order.phone}` : ""}
                </p>
              )}

              <div className="text-right font-bold text-slate-900 pt-2 border-t border-slate-100">
                Total: {fmtUSD(order.totalAmount)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
