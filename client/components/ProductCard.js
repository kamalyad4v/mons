// components/ProductCard.js
// CSS-only product card (no real logos or copyrighted photos — pure Tailwind styling).

import Link from "next/link";

const CATEGORY_STYLES = {
  shoes: "from-slate-900 to-slate-700 text-emerald-300",
  apparel: "from-emerald-900 to-teal-700 text-emerald-100",
  accessories: "from-indigo-900 to-slate-700 text-indigo-200",
};

const CATEGORY_LABELS = {
  shoes: "FOOTWEAR",
  apparel: "APPAREL",
  accessories: "GEAR",
};

export default function ProductCard({ product }) {
  const style = CATEGORY_STYLES[product.category] || CATEGORY_STYLES.shoes;
  const label = CATEGORY_LABELS[product.category] || product.category.toUpperCase();
  const totalStock = (product.sizes || []).reduce((sum, s) => sum + s.stock, 0);

  return (
    <Link
      href={`/products/${product._id}`}
      className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition flex flex-col"
    >
      {/* Pure CSS placeholder visual */}
      <div className={`h-40 bg-gradient-to-br ${style} p-5 flex flex-col justify-between`}>
        <span className="text-[11px] font-bold tracking-widest uppercase opacity-80">
          {label}
        </span>
        <div className="text-2xl font-black tracking-tight text-white/90 group-hover:translate-x-1 transition">
          {product.name.split(" ").slice(-1)[0]}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900 group-hover:text-emerald-700 transition">
            {product.name}
          </h3>
          <p className="text-sm text-slate-500 line-clamp-2 mt-1">{product.description}</p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="font-bold text-slate-900">₹{product.price}</span>
          <span className={`text-xs font-medium ${totalStock > 0 ? "text-emerald-600" : "text-red-500"}`}>
            {totalStock > 0 ? `${totalStock} in stock` : "Out of stock"}
          </span>
        </div>
      </div>
    </Link>
  );
}
