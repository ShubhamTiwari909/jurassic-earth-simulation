import "../style.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Worlds Beyond",
  icons: { icon: "data:," },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
