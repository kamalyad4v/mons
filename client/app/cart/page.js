"use client";
// app/cart/page.js
// Real MongoDB Cart & Simulated Checkout page featuring the interactive ReceiptPrinter.
// Left: cart items with product images + quantity controls (PATCH/DELETE /api/cart/items).
// Right: ReceiptPrinter live checkout summary + Place Order (POST /api/orders).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, getToken } from "../../lib/api";
import { ReceiptPrinter } from "@/components/ui/receipt-printer";
import DepotOrderButton from "@/components/ui/depot-order-button";

const fmtUSD = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function CartPage() {
  const [cart, setCart] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [shippingAddress, setShippingAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [clientDate, setClientDate] = useState("");
  const router = useRouter();

  useEffect(() => {
    setClientDate(
      new Date().toLocaleString("en-US", {
        weekday: "short", day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      })
    );
  }, []);

  const loadCart = () => {
    setLoading(true);
    apiFetch("/cart")
      .then((data) => { setCart(data); setError(""); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!getToken()) { router.push("/auth"); return; }
    loadCart();
  }, [router]);

  const updateQuantity = async (productId, size, quantity) => {
    if (quantity < 1) return;
    try {
      const updated = await apiFetch(`/cart/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ size, quantity }),
      });
      setCart(updated);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const removeItem = async (productId, size) => {
    try {
      const updated = await apiFetch(`/cart/items/${productId}?size=${encodeURIComponent(size)}`, {
        method: "DELETE",
      });
      setCart(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const placeOrder = async () => {
    if (!shippingAddress.trim() || !phone.trim()) {
      setError("Please enter your delivery address and phone number.");
      return;
    }
    setPlacing(true);
    setError("");
    try {
      const order = await apiFetch("/orders", {
        method: "POST",
        body: JSON.stringify({
          shippingAddress: shippingAddress.trim(),
          phone: phone.trim(),
        }),
      });
      // Let the Depot delivery van animation finish (~3.8s) before showing the printed receipt.
      window.setTimeout(() => {
        setPlacedOrder(order);
        setCart({ items: [] });
        setPlacing(false);
      }, 3800);
    } catch (err) {
      setError(err.message);
      setPlacing(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading cart...</p>;

  const items = cart?.items || [];
  const receiptItems = (placedOrder ? placedOrder.items : items).map((item) => {
    const name = placedOrder ? item.name : item.productId?.name || "Item";
    const price = placedOrder ? item.price : item.productId?.price || 0;
    return {
      name: `${name} (${item.size})`,
      quantity: item.quantity,
      price,
    };
  });

  const formattedDate = placedOrder?.createdAt
    ? new Date(placedOrder.createdAt).toLocaleString("en-US", {
        weekday: "short", day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      })
    : clientDate;
  const receiptAddress = placedOrder
    ? [placedOrder.shippingAddress, placedOrder.phone].filter(Boolean).join(" · ") || "Online Field Store"
    : [shippingAddress.trim(), phone.trim()].filter(Boolean).join(" · ") || "Online Field Store";

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">Your Cart & Checkout</h1>
        <Link href="/products" className="text-sm font-medium text-slate-600 hover:underline">
          ← Back to Runway
        </Link>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
          {error}
        </p>
      )}

      {items.length === 0 && !placedOrder ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-slate-500">Your cart is empty.</p>
          <Link href="/products" className="inline-block px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold">
            Browse Runway Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left column: Cart items OR Order confirmation */}
          <div className="lg:col-span-2 space-y-3">
            {placedOrder ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-3">
                <h2 className="text-xl font-bold text-emerald-900">Order placed successfully!</h2>
                <p className="text-sm text-emerald-800">
                  Order ID: <span className="font-mono font-semibold">{placedOrder._id}</span> · Total:{" "}
                  <span className="font-semibold">{fmtUSD(placedOrder.totalAmount)}</span>
                </p>
                {(placedOrder.shippingAddress || placedOrder.phone) && (
                  <p className="text-sm text-emerald-800">
                    Deliver to: <span className="font-medium">{placedOrder.shippingAddress}</span>
                    {placedOrder.phone ? ` · ${placedOrder.phone}` : ""}
                  </p>
                )}
                <p className="text-xs text-emerald-700">
                  Stock has been decremented in MongoDB and your receipt is printing on the right — pull down on the paper to tear it off.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link href="/orders" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
                    View Order History →
                  </Link>
                  <Link href="/products" className="px-4 py-2 rounded-lg border border-emerald-300 text-emerald-900 text-sm font-semibold">
                    Continue Shopping
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {items.map((item) => {
                  const p = item.productId || {};
                  const img = p.images?.[0];
                  return (
                    <div
                      key={`${p._id}-${item.size}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {img ? (
                          <img
                            src={img}
                            alt={p.name || "Product"}
                            className="w-16 h-20 object-cover rounded-lg bg-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-20 rounded-lg bg-slate-900 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <Link href={`/products/${p._id}`} className="font-semibold text-slate-900 hover:underline block truncate">
                            {p.name || "Product"}
                          </Link>
                          <p className="text-sm text-slate-500">Size: {item.size} · {fmtUSD(p.price)}</p>
                          <p className="text-xs text-slate-400 mt-0.5">Line total: {fmtUSD((p.price || 0) * item.quantity)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => updateQuantity(p._id, item.size, item.quantity - 1)}
                          className="w-8 h-8 rounded border border-slate-300 font-bold hover:bg-slate-50"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(p._id, item.size, item.quantity + 1)}
                          className="w-8 h-8 rounded border border-slate-300 font-bold hover:bg-slate-50"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeItem(p._id, item.size)}
                          className="ml-2 text-sm text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Delivery Address & Phone */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 mt-4">
                  <h2 className="text-lg font-bold text-slate-900">Delivery Details</h2>
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="shipping-address" className="block text-sm font-medium text-slate-700 mb-1">
                        Delivery Address
                      </label>
                      <textarea
                        id="shipping-address"
                        rows={2}
                        required
                        placeholder="House no., Street, City, State, PIN / ZIP code"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="phone-number" className="block text-sm font-medium text-slate-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        id="phone-number"
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right column: ReceiptPrinter Checkout Summary */}
          <aside className="flex flex-col items-center gap-4">
            {!placedOrder && (
              <div className="w-full max-w-[340px] space-y-2 flex flex-col items-center">
                {shippingAddress.trim() && phone.trim() ? (
                  <DepotOrderButton
                    label="Place Order & Print Receipt"
                    doneLabel="Order Placed"
                    doneMessage="Order placed and saved to MongoDB. Printing your receipt."
                    onOrder={placeOrder}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setError("Please enter your delivery address and phone number.")}
                    className="w-full h-[62px] rounded-full bg-gradient-to-b from-[#2c2723] to-[#191512] text-[#f6f1e7] text-[15px] font-bold hover:opacity-95 transition"
                  >
                    Place Order & Print Receipt
                  </button>
                )}
                <p className="text-center text-xs text-slate-500">
                  Simulated checkout — server verifies stock and calculates total from MongoDB.
                </p>
              </div>
            )}

            <ReceiptPrinter
              key={placedOrder ? `order-${placedOrder._id}` : `cart-${items.length}`}
              store="MONS"
              address={receiptAddress}
              date={formattedDate}
              orderNumber={placedOrder ? placedOrder._id.slice(-6).toUpperCase() : "CART"}
              table={placedOrder ? "Paid (Sim)" : "Pending"}
              message={placedOrder ? "Thank you for shopping MONS" : "Preview — Place order to confirm"}
              items={receiptItems}
              taxRate={0}
              tips={[0, 0.1, 0.15, 0.2]}
              defaultTip={0}
              currency="USD"
              autoPrint={Boolean(placedOrder)}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
