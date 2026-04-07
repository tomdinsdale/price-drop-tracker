import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Price Drop Tracker",
  description: "Track fashion item prices and get notified when they drop",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
