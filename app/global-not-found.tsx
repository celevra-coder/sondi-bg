import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.sondi.bg"),
  title: {
    absolute: "Страницата не е намерена | SONDI.BG"
  },
  description:
    "Търсената страница не съществува или е преместена.",
  robots: {
    index: false,
    follow: false
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    siteName: "SONDI.BG",
    title: "Страницата не е намерена | SONDI.BG",
    description: "Търсената страница не е намерена.",
    images: [{
      url: "https://www.sondi.bg/opengraph-image",
      width: 1200,
      height: 630
    }]
  },
  twitter: {
    card: "summary_large_image",
    title: "Страницата не е намерена | SONDI.BG",
    images: ["https://www.sondi.bg/opengraph-image"]
  }
};

export default function GlobalNotFound() {
  return (
    <html lang="bg">
      <body className="min-h-screen bg-[#f2f8f8] text-[#17353d]">
        <main className="flex min-h-screen items-center justify-center px-5">
          <section className="w-full max-w-xl rounded-3xl border border-[#d9e7e9] bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-bold tracking-widest text-[#177f98]">
              SONDI.BG
            </p>
            <p className="mt-4 text-6xl font-bold">
              404
            </p>
            <h1 className="mt-4 text-2xl font-bold">
              Страницата не е намерена
            </h1>
            <p className="mt-4 text-[#60757b]">
              Търсената страница не съществува или е преместена.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="rounded-xl bg-[#14596a] px-5 py-3 font-bold text-white"
              >
                Начална страница
              </Link>
              <Link
                href="/map"
                className="rounded-xl border border-[#d9e7e9] px-5 py-3 font-bold text-[#14596a]"
              >
                Към картата
              </Link>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
