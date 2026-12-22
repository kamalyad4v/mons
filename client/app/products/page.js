// app/products/page.js
// Embeds the standalone plain HTML/CSS/vanilla JS "Try the Look — Runway" page
// and passes NEXT_PUBLIC_API_URL so deployed environments talk to the live backend.

export default function ProductsPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const src = `/runway.html?api=${encodeURIComponent(apiUrl)}`;

  return (
    <iframe
      src={src}
      title="MONS — Try the Look | Runway"
      className="fixed inset-0 w-full h-full border-0 block bg-white"
    />
  );
}
