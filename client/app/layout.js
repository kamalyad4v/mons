// app/layout.js
// Root layout shared by every page in the Next.js App Router.

import "./globals.css";
import "./mons-hero.css";
import LayoutShell from "../components/LayoutShell";

export const metadata = {
  title: "MONS — Field System 08",
  description: "MONS rain shell system. Hover to unmask.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
