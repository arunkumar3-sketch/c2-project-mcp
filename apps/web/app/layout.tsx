import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Secure Knowledge Assistant",
  description: "Company document Q&A with team-based access control",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}