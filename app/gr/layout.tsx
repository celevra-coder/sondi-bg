import "../globals.css";
import type { ReactNode } from "react";

export default function GreeceRootLayout({
  children
}: {
  children: ReactNode;
}) {
  return (
    <html lang="el">
      <body style={{ margin: 0, fontFamily: "Arial, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
