import SondiGreekSalinity from "@/components/explore/SondiGreekSalinity";
import SondiGreekExhibition from "@/components/explore/SondiGreekExhibition";

import Link from "next/link";
import { notFound } from "next/navigation";
import SondiCountrySelector from "@/components/SondiCountrySelector";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "SONDI.BG – Υπόγεια ύδατα και γεωτρήσεις στην Ελλάδα",
  description: "Διαδραστικοί γεωλογικοί χάρτες, γεωτρήσεις, υπόγεια ύδατα και γεωθερμία στην Ελλάδα.",
  robots: { index: false, follow: false }
};

export default function GreeceHome() {
  if (
    process.env.SONDI_GR_ENABLED !== "1" &&
    (
      process.env.NODE_ENV !== "development" ||
      process.env.SONDI_GR_PREVIEW !== "1"
    )
  ) notFound();

  return (
    <main lang="el" className="overflow-hidden bg-white text-[#153943]">

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c9dce0] bg-[#e1f3f6] px-5 py-3 lg:px-10">
        <Link href="/gr" className="flex items-center gap-3">
          <img src="/sondi-mark.png" alt="SONDI" className="h-12 w-12 object-contain" />
          <span>
            <strong className="block text-2xl tracking-tight">
              Sondi<span className="text-[#167d96]">.bg</span>
            </strong>
            <small className="block text-[8px] tracking-[.25em]">
              UNDERGROUND WATER
            </small>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href="/gr/map" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#b9d8df] bg-white/40 px-4 py-2.5 text-sm font-semibold text-[#153943] shadow-[0_3px_12px_rgba(21,57,67,.07)] backdrop-blur-md transition-all duration-200 hover:bg-white/75 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#167d96]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/>
  <path d="M9 3v15M15 6v15"/>
</svg>
Χάρτης
          </Link>
          <a href="#gr-data" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#b9d8df] bg-white/40 px-4 py-2.5 text-sm font-semibold text-[#153943] shadow-[0_3px_12px_rgba(21,57,67,.07)] backdrop-blur-md transition-all duration-200 hover:bg-white/75 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#167d96]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <ellipse cx="12" cy="5" rx="8" ry="3"/>
  <path d="M4 5v14a8 3 0 0 0 16 0V5"/>
  <path d="M4 12a8 3 0 0 0 16 0"/>
</svg>
Δεδομένα
          </a>
          <SondiCountrySelector country="GR" />
        </nav>
      </header>
<section className="relative min-h-[690px] bg-[#dff2f7]">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -left-[12%] top-[8%] text-[150px] font-bold tracking-[-0.08em] text-[#c8e8ef]/45">
            WATER
          </div>
          <div className="absolute right-[4%] top-[7%] text-[130px] font-bold tracking-[-0.08em] text-white/30">
            GEOLOGY
          </div>
        </div>

        <div className="relative mx-auto grid max-w-[1540px] gap-10 px-7 pb-[170px] pt-16 lg:grid-cols-[.92fr_1.08fr] lg:px-10">
          <div className="relative z-20 pt-5">
            <div className="text-xs font-medium uppercase tracking-[0.28em] text-[#387f91]">
              Υπόγεια ύδατα · Ελλάδα
            </div>

            <h1 className="mt-7 max-w-[720px] text-5xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#153943] md:text-6xl xl:text-[72px]">
              Ο υπόγειος κόσμος
              <br />
              είναι πλέον ορατός.
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-[#426a74]">
              Χάρτες, επίσημα δεδομένα και επαγγελματικά εργαλεία για
              τα υπόγεια ύδατα, τη γεωλογία και τις γεωτρήσεις.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/gr/map"
                className="rounded-full bg-[#153943] px-7 py-3.5 text-sm font-medium text-white transition hover:bg-[#1f6170]"
              >
                Εξερευνήστε τον χάρτη
              </Link>
            </div>
          </div>

          <div className="relative hidden min-h-[430px] md:block">

            
            <div className="absolute right-[0%] top-[5%] h-[385px] w-[76%] rotate-[6deg] overflow-hidden rounded-[18px] border-[11px] border-white bg-[#dceff4] shadow-[0_28px_70px_rgba(25,72,84,.18)]">

              <div className="absolute left-5 top-5 z-30 rounded-full bg-white/95 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.20em] text-[#397887] shadow-md">
                Γεωλογικός χάρτης
              </div>

              <div className="absolute inset-0 overflow-hidden bg-[#d7edf2]">

                <picture>
                  <source
                    media="(min-width: 768px)"
                    srcSet="/showcase/sondi-gr-home-geology.webp"
                    type="image/webp"
                  />
                  <source
                    media="(min-width: 768px)"
                    srcSet="/showcase/sondi-gr-home-geology.webp"
                    type="image/webp"
                  />
                  <img
                    src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                    alt="Γεωλογικός χάρτης"
                    className="absolute inset-0 h-full w-full scale-[1.18] object-cover"
                  />
                </picture>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-[#0e5262]/15" />

                <div className="absolute left-[58%] top-[47%] z-20">
                  <div className="h-3 w-3 rounded-full bg-[#0b839e] shadow-[0_0_0_8px_rgba(11,131,158,.18)]" />
                </div>
              </div>

              <div className="absolute bottom-5 right-5 z-30 rounded-[14px] bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
                <div className="text-[9px] uppercase tracking-[0.18em] text-[#75959d]">
                  Χωρικά δεδομένα
                </div>
                <div className="mt-1 text-xs font-semibold text-[#173e48]">
                  Υδάτινα συστήματα · Γεωλογία · Παρακολούθηση
                </div>
              </div>
            </div>


            
            <div className="absolute left-[4%] top-[19%] z-10 h-[325px] w-[57%] -rotate-[7deg] overflow-hidden rounded-[18px] border-[10px] border-white bg-[#173f49] shadow-[0_28px_70px_rgba(25,72,84,.20)]">



              
              {/* SONDI_HERO_CARD_VIDEO_V1 */}
              <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              >
                <source
                  src="/videos/sondi-hero-lite.mp4"
                  type="video/mp4"
                />
              </video>

              <div className="absolute inset-0 bg-gradient-to-t from-[#082d36]/65 via-transparent to-black/10" />

              <div className="absolute bottom-5 left-5 right-5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-white/60">
                  Από το πεδίο στην ανάλυση
                </div>

                <div className="mt-1 text-lg font-medium text-white">
                  Νερό · Γεωφυσική · Γεωτρήσεις
                </div>
              </div>
            </div>


            
            <div className="absolute bottom-[0%] left-[27%] z-20 w-[365px] rounded-[18px] border border-white/45 bg-[#b9e3ec]/45 p-6 shadow-[0_22px_60px_rgba(24,82,96,.18)] backdrop-blur-xl">

              <div className="flex items-center justify-between border border-white/40">
                <div className="text-[10px] uppercase tracking-[0.20em] text-[#70929b]">
                  Ανάλυση τοποθεσίας
                </div>

                <div className="h-2.5 w-2.5 rounded-full bg-[#39a5bc] shadow-[0_0_0_6px_rgba(57,165,188,.10)]" />
              </div>

              <div className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-[#153943]">
                40.6401, 22.9444
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/30 bg-white/35 px-3 py-1.5 text-[11px] text-[#174f5d]">
                  Γεωλογία
                </span>

                <span className="rounded-full border border-white/30 bg-white/35 px-3 py-1.5 text-[11px] text-[#174f5d]">
                  Υδάτινα συστήματα
                </span>

                <span className="rounded-full border border-white/30 bg-white/35 px-3 py-1.5 text-[11px] text-[#174f5d]">
                  Παρακολούθηση
                </span>
              </div>

              <div className="mt-5 border-t border-white/35 pt-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#78939a]">
                    Χωρικό πλαίσιο
                  </span>

                  <span className="font-medium text-[#1c7488]">
                    Χωρική ανάλυση
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-[125px] bg-white [clip-path:polygon(0_62%,17%_78%,38%_46%,61%_70%,78%_38%,100%_58%,100%_100%,0_100%)]" />
      </section>

      <div id="gr-data" className="scroll-mt-24"><SondiGreekExhibition />
{/* SONDI_GR_HOME_SALINITY_V1 */}
<SondiGreekSalinity /></div>

{/* SONDI_GR_HOME_FINAL_V1 */}

<section className="mx-auto mb-16 max-w-[1320px] px-5 md:px-8">

  <div className="grid overflow-hidden rounded-[28px] bg-[#123e46] text-white shadow-xl md:grid-cols-2">

    <div className="p-8 md:p-14">

      <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[10px] tracking-[.18em]">
        ΕΠΙΤΟΠΙΑ ΕΡΕΥΝΑ ΣΤΗΝ ΕΛΛΑΔΑ
      </p>

      <h2 className="mt-6 text-4xl font-black md:text-5xl">
        AQUA<span className="text-[#8ce2d3]">GEO</span>
      </h2>

      <h3 className="mt-4 text-xl font-semibold">
        Έρευνα υπόγειων και θερμών υδάτων.
      </h3>

      <p className="mt-5 max-w-lg text-sm leading-7 text-white/80">
        Επιτόπιες γεωφυσικές μετρήσεις για τον εντοπισμό
        υπόγειων υδάτων και την αξιολόγηση του κατάλληλου
        σημείου γεώτρησης.
      </p>

      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        {["Υπόγεια ύδατα","Γεωθερμία","Άρδευση","Τεχνική έκθεση"].map(item => (
          <span key={item}
            className="rounded-full border border-white/20 px-3 py-2">
            {item}
          </span>
        ))}
      </div>

      <a href="https://podzemni-vodi.sondi.bg/el/"
        target="_blank" rel="noopener noreferrer"
        className="mt-8 inline-flex rounded-xl bg-[#a5e5d7] px-6 py-4 text-sm font-bold text-[#123e46]">
        Μάθετε περισσότερα →
      </a>

    </div>

    <div className="relative min-h-[260px] overflow-hidden bg-[#174b55] md:min-h-[420px]">

      <video autoPlay muted loop playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover">
        <source src="/videos/sondi-hero-lite.mp4" type="video/mp4" />
      </video>

      <div className="absolute inset-0 bg-gradient-to-t from-[#082e38]/90 via-transparent to-transparent" />

      <div className="absolute bottom-7 left-7 right-7">
        <p className="text-xs tracking-[.2em] text-cyan-100">
          ΑΠΟ ΤΟ ΠΕΔΙΟ ΣΤΗΝ ΑΝΑΛΥΣΗ
        </p>

        <p className="mt-2 text-xl font-bold">
          Νερό · Γεωφυσική · Γεωτρήσεις
        </p>
      </div>
    </div>
  </div>
</section>

<section className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 md:py-16">

  <div className="grid gap-5 md:grid-cols-[1.65fr_1fr]">

    <article className="relative overflow-hidden rounded-[24px] bg-[#153f49] p-7 text-white shadow-xl md:p-9">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />

      <p className="text-[11px] tracking-[.25em] text-cyan-200">
        SONDI EXPERT
      </p>

      <h2 className="mt-4 text-2xl font-bold md:text-3xl">
        Από τις συντεταγμένες στην επαγγελματική ανάλυση.
      </h2>

      <p className="mt-4 max-w-xl text-sm leading-7 text-cyan-50/80">
        Γεωλογικά δεδομένα, υπόγεια ύδατα, γεωθερμία,
        λιθολογία και υδρογεωλογικές πληροφορίες
        για την τοποθεσία που σας ενδιαφέρει.
      </p>

      <Link href="/gr/map"
        className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-[#153f49]">
        Ανάλυση τοποθεσίας →
      </Link>
    </article>

    <article className="rounded-[24px] border border-[#d1e8ed] bg-[#eaf6f8] p-7 md:p-9">
      <p className="text-[11px] tracking-[.25em] text-[#428b9b]">
        ΥΠΟΓΕΙΑ ΥΔΑΤΑ
      </p>

      <h2 className="mt-4 text-xl font-bold text-[#153f49]">
        Ανακαλύψτε τον κόσμο κάτω από τα πόδια σας.
      </h2>

      <p className="mt-4 text-sm leading-7 text-[#52727c]">
        Εξερευνήστε γεωτρήσεις, πηγές, γεωλογικούς
        σχηματισμούς και καταγεγραμμένα δεδομένα
        από όλη την Ελλάδα.
      </p>

      <Link href="/gr/map"
        className="mt-5 inline-block text-sm font-bold text-[#16879c]">
        Εξερευνήστε τον χάρτη →
      </Link>
    </article>
  </div>

  <article className="mt-5 rounded-[24px] border border-[#d9e9ed] bg-[#f1f8f9] p-7 md:p-9">
    <p className="text-[11px] tracking-[.25em] text-[#428b9b]">
      ΠΗΓΕΣ ΚΑΙ ΔΙΑΦΑΝΕΙΑ
    </p>

    <h2 className="mt-3 text-xl font-bold text-[#153f49]">
      Δεδομένα με τεκμηριωμένη προέλευση.
    </h2>

    <p className="mt-3 max-w-3xl text-sm leading-7 text-[#52727c]">
      Η πλατφόρμα συνδυάζει γεωλογικά αρχεία,
      μητρώα γεωτρήσεων, δεδομένα παρακολούθησης
      και γεωχωρικές πληροφορίες της Ελλάδας.
    </p>

    <a href="https://geoportal.eagme.gr/"
       target="_blank" rel="noopener noreferrer"
       className="mt-4 inline-block text-sm font-semibold text-[#16879c]">
      Γεωπύλη ΕΑΓΜΕ →
    </a>
  </article>
</section>

<footer className="bg-[#133c46] text-white">
  <div className="mx-auto grid max-w-[1320px] gap-10 px-7 py-12 sm:grid-cols-2 lg:grid-cols-4">

    <div>
      <Link href="/gr" className="text-2xl font-black">
        Sondi<span className="text-[#81d9e5]">.bg</span>
      </Link>
      <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
        Υπόγεια ύδατα, γεωλογία και γεωτρήσεις
        στην Ελλάδα.
      </p>
    </div>

    <div className="space-y-3 text-sm text-white/75">
      <h3 className="mb-4 text-xs font-bold tracking-wider text-white">
        ΠΛΑΤΦΟΡΜΑ
      </h3>
      <Link className="block" href="/gr">Αρχική</Link>
      <Link className="block" href="/gr/map">Διαδραστικός χάρτης</Link>
      <Link className="block" href="/gr/map">SONDI EXPERT</Link>
      <a className="block" href="#gr-data">Γεωλογικά δεδομένα</a>
    </div>

    <div className="space-y-3 text-sm text-white/75">
      <h3 className="mb-4 text-xs font-bold tracking-wider text-white">
        ΠΛΗΡΟΦΟΡΙΕΣ
      </h3>
      <a className="block"
        href="https://geoportal.eagme.gr/"
        target="_blank" rel="noopener noreferrer">
        Πηγές δεδομένων
      </a>
      <a className="block"
        href="https://podzemni-vodi.sondi.bg/el/"
        target="_blank" rel="noopener noreferrer">
        Επιτόπιες έρευνες AQUAGEO
      </a>
    </div>

    <div className="space-y-3 text-sm text-white/75">
      <h3 className="mb-4 text-xs font-bold tracking-wider text-white">
        ΧΩΡΑ
      </h3>
      <Link className="block" href="/gr">Ελλάδα</Link>
      <Link className="block" href="/">България</Link>
    </div>

  </div>

  <div className="mx-auto max-w-[1320px] border-t border-white/10 px-7 py-6 text-xs text-white/50">
    © SONDI.BG · Ελλάδα
  </div>
</footer>


    </main>
  );
}
