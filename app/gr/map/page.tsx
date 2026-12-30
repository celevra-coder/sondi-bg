import { notFound } from "next/navigation";


import SondiCountrySelector from "@/components/SondiCountrySelector";





export const dynamic = "force-dynamic";





export const metadata = {


  title: "SONDI | Υπόγεια ύδατα στην Ελλάδα",


  robots: { index: false, follow: false }


};





export default function GreecePage() {


  if (


    process.env.SONDI_GR_ENABLED !== "1" &&
    (
      process.env.NODE_ENV !== "development" ||
      process.env.SONDI_GR_PREVIEW !== "1"
    )


  ) notFound();





  return (


    <main className="sondi-gr-map-page" lang="el"


      style={{


        position: "fixed",


        inset: 0,


        display: "flex",


        flexDirection: "column",


        background: "#ffffff"


      }}>


      <header className="sondi-gr-map-header" style={{


        display: "flex",


        alignItems: "center",


        justifyContent: "space-between",


        flexWrap: "wrap",


        gap: 8,


        padding: "12px 24px",

        background: "#e1f3f6",

        minHeight: 72,


        borderBottom: "1px solid #c9dce0",


        color: "#173f48"


      }}>


        <div>



<span style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
    verticalAlign: "middle"
}}>
    <img src="/sondi-mark.png"
         alt=""
         style={{
             width: 48,
             height: 48,
             objectFit: "contain"
         }} />
    <span>
        <strong style={{
            display: "block",
            fontSize: 25,
            letterSpacing: "-1px",
            lineHeight: 1.1
        }}>
            Sondi<span style={{color:"#167d96"}}>.bg</span>
        </strong>
        <small style={{
            display: "block",
            fontSize: 8,
            letterSpacing: "3px",
            color: "#607f89"
        }}>
            UNDERGROUND WATER
        </small>
    </span>
</span>



          <span className="sondi-gr-map-title" style={{ marginLeft: 12 }}>


            Υδρογεωλογικός χάρτης


          </span>


        </div>


        {/* SONDI_GR_HOME_NAV_V1 */}
        <nav className="sondi-gr-map-nav" style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8
        }}>
          <a
            href="/gr"
            aria-label="Αρχική σελίδα"
            title="Αρχική σελίδα"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              padding: "10px 14px",
              border: "1px solid #c9dce0",
              borderRadius: 8,
              background: "#ffffff",
              color: "#153943",
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap"
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v12h14V9" />
              <path d="M9 21v-8h6v8" />
            </svg>
            <span className="sondi-gr-home-label">Αρχική σελίδα</span>
          </a>
          <SondiCountrySelector country="GR" />
        </nav>


      </header>


      <iframe
        allow="geolocation"


        src="/geology-map/gr-preview.html?v=20261230-mobile1"


        title="Υδρογεωλογικός χάρτης Ελλάδας"


        style={{


          width: "100%",


          flex: "1 1 0",


          minHeight: 0,


          border: 0,


          display: "block"


        }}


      />



      <style>{`
        /* SONDI_GR_MOBILE_LAYOUT_V3 */
        @media (max-width:1100px), (pointer:coarse) {
          .sondi-gr-map-page {
            overflow: hidden;
          }
          .sondi-gr-map-header {
            flex-wrap: nowrap !important;
            min-height: 58px !important;
            padding: 6px 9px !important;
            gap: 5px !important;
            flex-shrink: 0;
            box-sizing: border-box;
          }
          .sondi-gr-map-header > div {
            min-width: 0;
          }
          .sondi-gr-map-header img[src="/sondi-mark.png"] {
            width: 30px !important;
            height: 30px !important;
          }
          .sondi-gr-map-header strong {
            font-size: 19px !important;
          }
          .sondi-gr-map-header small,
          .sondi-gr-map-title,
          .sondi-gr-home-label {
            display: none !important;
          }
          .sondi-gr-map-nav {
            flex-wrap: nowrap !important;
            gap: 5px !important;
          }
          .sondi-gr-map-nav > a {
            padding: 8px !important;
          }
          .sondi-gr-map-nav img {
            max-width: 29px !important;
            object-fit: contain;
          }
        }
      `}</style>

    </main>


  );


}
