"use client";
// app/products/[id]/page.js
// Product detail page: renders the real product image from MongoDB, size/stock selector,
// and Add to Cart wired to POST /api/cart/items.

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch, getToken } from "../../../lib/api";

const fmtUSD = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/products/${id}`)
      .then((data) => {
        setProduct(data);
        const firstAvailable = (data.sizes || []).find((s) => s.stock > 0);
        if (firstAvailable) setSelectedSize(firstAvailable.size);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const handleAddToCart = async () => {
    setMessage("");
    setError("");
    if (!getToken()) {
      router.push("/auth");
      return;
    }
    if (!selectedSize) {
      setError("Please select a size");
      return;
    }
    try {
      await apiFetch("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product._id, size: selectedSize, quantity: Number(quantity) }),
      });
      setMessage("Added to cart!");
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !product) return <p className="text-red-600">{error}</p>;
  if (!product) return <p className="text-slate-500">Loading product...</p>;

  const activeSizeObj = (product.sizes || []).find((s) => s.size === selectedSize);
  const mainImage = product.images?.[0];

  return (
    <div className="space-y-6">
      <Link href="/products" className="text-sm text-slate-700 hover:underline">
        ← Back to Runway
      </Link>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Real product image from MongoDB (with CSS fallback) */}
        <div className="min-h-[340px] bg-slate-100 flex items-center justify-center p-8">
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              className="max-h-[420px] w-auto object-contain"
            />
          ) : (
            <div className="w-full h-full bg-slate-900 text-white p-8 flex items-end">
              <span className="text-3xl font-black">{product.name}</span>
            </div>
          )}
        </div>

        <div className="p-8 space-y-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              {product.category}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{product.name}</h1>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{fmtUSD(product.price)}</p>
            <p className="text-slate-600 mt-3">{product.description}</p>
          </div>

          {/* Size selector */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Select Size</label>
            <div className="flex flex-wrap gap-2">
              {(product.sizes || []).map((s) => (
                <button
                  key={s.size}
                  disabled={s.stock === 0}
                  onClick={() => setSelectedSize(s.size)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                    selectedSize === s.size
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-300 hover:border-slate-500"
                  } disabled:opacity-40 disabled:line-through`}
                >
                  {s.size} ({s.stock})
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-700">Quantity</label>
            <input
              type="number"
              min="1"
              max={activeSizeObj?.stock || 1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-20 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
            />
          </div>

          <button
            onClick={handleAddToCart}
            disabled={!activeSizeObj || activeSizeObj.stock === 0}
            className="w-full py-3 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 transition disabled:opacity-40"
          >
            Add to Cart
          </button>

          {message && (
            <p className="text-sm text-emerald-700 font-medium">
              {message}{" "}
              <Link href="/cart" className="underline">Go to Cart & Checkout →</Link>
            </p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
