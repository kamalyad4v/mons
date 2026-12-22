"use client";
// app/admin/page.js
// Admin dashboard: manage products (CRUD + image URL + CSV bulk upload),
// view all orders, update order statuses, and download the streamed orders CSV.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL, apiFetch, getToken } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";

const fmtUSD = (n) => `$${Number(n || 0).toFixed(2)}`;
const EMPTY_FORM = { name: "", description: "", category: "shoes", price: "", size: "9", stock: "10", image: "" };
const STATUSES = ["placed", "shipped", "delivered", "cancelled"];

export default function AdminPage() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const loadData = async () => {
    try {
      const [prodData, orderData] = await Promise.all([
        apiFetch("/products?limit=50"),
        apiFetch("/admin/orders?limit=50"),
      ]);
      setProducts(prodData.products || []);
      setOrders(orderData.orders || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    const user = getStoredUser();
    if (!getToken() || user?.role !== "admin") { router.push("/auth"); return; }
    loadData();
  }, [router]);

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setMessage(""); setError("");
    const payload = {
      name: form.name,
      description: form.description,
      category: form.category,
      price: Number(form.price),
      sizes: [{ size: form.size, stock: Number(form.stock) }],
      images: form.image ? [form.image.trim()] : [],
    };
    try {
      if (editingId) {
        await apiFetch(`/products/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
        setMessage("Product updated.");
      } else {
        await apiFetch("/products", { method: "POST", body: JSON.stringify(payload) });
        setMessage("Product created.");
      }
      setForm(EMPTY_FORM); setEditingId(null); loadData();
    } catch (err) { setError(err.message); }
  };

  const startEdit = (p) => {
    const first = p.sizes?.[0] || { size: "OS", stock: 0 };
    setEditingId(p._id);
    setForm({
      name: p.name,
      description: p.description,
      category: p.category,
      price: String(p.price),
      size: first.size,
      stock: String(first.stock),
      image: p.images?.[0] || "",
    });
  };

  const handleDelete = async (id) => {
    try { await apiFetch(`/products/${id}`, { method: "DELETE" }); setMessage("Product deleted."); loadData(); }
    catch (err) { setError(err.message); }
  };

  const handleBulkUpload = async () => {
    setMessage(""); setError("");
    try {
      const data = await apiFetch("/products/bulk-upload", { method: "POST", body: JSON.stringify({ filename: "sample-products.csv" }) });
      setMessage(`Imported ${data.count} products from sample-products.csv.`); loadData();
    } catch (err) { setError(err.message); }
  };

  const handleStatusChange = async (orderId, status) => {
    try { await apiFetch(`/admin/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); loadData(); }
    catch (err) { setError(err.message); }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/orders/export`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "orders.csv"; a.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <div className="flex gap-2">
          <button onClick={handleBulkUpload} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800">
            Bulk Upload CSV
          </button>
          <button onClick={handleExportCsv} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-sm font-semibold hover:bg-emerald-400">
            Export Orders CSV
          </button>
        </div>
      </div>

      {message && <p className="text-sm text-emerald-700 font-medium">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Add / Edit Product Form */}
      <form onSubmit={handleSaveProduct} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="font-bold text-slate-900">{editingId ? "Edit Product" : "Add Product"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="shoes">Shoes</option><option value="apparel">Apparel</option><option value="accessories">Accessories</option>
          </select>
          <input required type="number" min="0" placeholder="Price ($)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input required placeholder="Size (e.g. 42, M, OS)" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input required type="number" min="0" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Image URL (optional)" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-sm sm:col-span-3" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
            {editingId ? "Update Product" : "Create Product"}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Products Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <h2 className="font-bold text-slate-900 p-4 border-b border-slate-100">Products ({products.length})</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600">
            <tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Sizes/Stock</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="p-3 font-medium flex items-center gap-3">
                  {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-10 h-12 object-cover rounded bg-slate-100" />}
                  <span>{p.name}</span>
                </td>
                <td className="p-3 capitalize">{p.category}</td>
                <td className="p-3">{fmtUSD(p.price)}</td>
                <td className="p-3 text-slate-600">{(p.sizes || []).map((s) => `${s.size}:${s.stock}`).join(", ")}</td>
                <td className="p-3 space-x-3">
                  <button onClick={() => startEdit(p)} className="text-emerald-700 font-medium hover:underline">Edit</button>
                  <button onClick={() => handleDelete(p._id)} className="text-red-600 font-medium hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Orders Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <h2 className="font-bold text-slate-900 p-4 border-b border-slate-100">All Orders ({orders.length})</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600">
            <tr><th className="p-3">Order ID</th><th className="p-3">Customer</th><th className="p-3">Delivery</th><th className="p-3">Total</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="p-3 font-mono text-xs">{o._id}</td>
                <td className="p-3">{o.userId?.email || "—"}</td>
                <td className="p-3 text-xs text-slate-600 max-w-[200px] truncate">{[o.shippingAddress, o.phone].filter(Boolean).join(" · ") || "—"}</td>
                <td className="p-3 font-semibold">{fmtUSD(o.totalAmount)}</td>
                <td className="p-3">
                  <select value={o.status} onChange={(e) => handleStatusChange(o._id, e.target.value)} className="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
