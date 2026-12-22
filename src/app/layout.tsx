import "../style.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Worlds Beyond",
  verification: {
    google: [
      "8FyyJHihUqrI6y0t-A9_eQdeV7Q2Yt6GxZkJ9yeSy4c",
      "QHN42C4GPvNSzyb94M39T8B2di6_nusIW_6Ec_A3sVU",
    ],
  },
  icons: { icon: "data:," },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
