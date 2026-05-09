import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScholaSeal",
  description: "Research integrity, evidence traceability, and journal compliance in one manuscript workspace."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
