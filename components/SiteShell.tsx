"use client";

import SondiCountrySelector from "@/components/SondiCountrySelector";


import { prepareMobilePushLogout } from "@/lib/sondi-mobile-push-logout";

import Link from "next/link";
import SondiGlobalNotifications from "@/components/SondiGlobalNotifications";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { useEffect, useState } from "react";

const menus = [
  {
    label: "\u0421\u041e\u041d\u0414\u0410\u0416\u0418",
    items: [
      ["\u041f\u0440\u0435\u0434\u0438 \u0434\u0430 \u043d\u0430\u043f\u0440\u0430\u0432\u0438\u0442\u0435 \u0441\u043e\u043d\u0434\u0430\u0436", "/drilling"],
      ["\u0418\u0437\u0431\u043e\u0440 \u043d\u0430 \u043c\u044f\u0441\u0442\u043e", "/drilling/location"],
      ["\u0414\u044a\u043b\u0431\u043e\u0447\u0438\u043d\u0430 \u0438 \u0434\u0435\u0431\u0438\u0442", "/drilling/depth"],
      ["\u0412\u043e\u0434\u043d\u0438 \u043d\u0438\u0432\u0430", "/drilling/water-levels"],
      ["\u041f\u043e\u043c\u043f\u0438 \u0438 \u043e\u0431\u043e\u0440\u0443\u0434\u0432\u0430\u043d\u0435", "/drilling/equipment"],
    ],
  },
  {
    label: "\u0420\u0410\u0417\u0428\u0418\u0420\u0415\u041d\u0418 \u0410\u041d\u0410\u041b\u0418\u0417\u0418",
    items: [
      ["\u0420\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u0434\u0435\u0439\u043d\u043e\u0441\u0442 \u043e\u043a\u043e\u043b\u043e \u043b\u043e\u043a\u0430\u0446\u0438\u044f", "/map"],
      ["\u0413\u0435\u043e\u043b\u043e\u0433\u0438\u044f \u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430", "/groundwater/bodies"],
      ["\u041c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433 \u0438 \u0432\u043e\u0434\u043d\u0438 \u0434\u0430\u043d\u043d\u0438", "/monitoring"],
      ["\u0421\u043e\u043d\u0434\u0430\u0436\u0435\u043d \u0430\u043d\u0430\u043b\u0438\u0437", "/pro"],
      ["\u0412\u0435\u0440\u043e\u044f\u0442\u043d\u043e\u0441\u0442 \u0437\u0430 \u0432\u043e\u0434\u0430 \u0432 \u0442\u043e\u0447\u043a\u0430\u0442\u0430", "/analysis"],
    ],
  },
];


const expertDescriptions: Record<string, string> = {
  "/map":
    "\u0420\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u043c\u0440\u0435\u0436\u0430 \u0438 \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0435\u043d \u043a\u043e\u043d\u0442\u0435\u043a\u0441\u0442 \u043e\u043a\u043e\u043b\u043e \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u043b\u043e\u043a\u0430\u0446\u0438\u044f",
  "/groundwater/bodies":
    "\u0413\u0435\u043e\u043b\u043e\u0436\u043a\u0430 \u0441\u0440\u0435\u0434\u0430, \u0432\u043e\u0434\u043e\u043d\u043e\u0441\u043d\u0438 \u0442\u0435\u043b\u0430, \u0440\u0435\u0441\u0443\u0440\u0441 \u0438 \u0445\u0430\u0440\u0430\u043a\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043a\u0430 \u043d\u0430 \u0440\u0430\u0439\u043e\u043d\u0430",
  "/monitoring":
    "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u0442\u043e\u0447\u043a\u0438, \u0438\u0437\u043c\u0435\u0440\u0432\u0430\u043d\u0438\u044f \u0438 \u0432\u043e\u0434\u043d\u0438 \u0434\u0430\u043d\u043d\u0438",
  "/pro":
    "\u041f\u0440\u0430\u043a\u0442\u0438\u0447\u0435\u0441\u043a\u0438 \u0441\u043e\u043d\u0434\u0430\u0436\u0435\u043d \u0430\u043d\u0430\u043b\u0438\u0437 \u0441 \u0440\u0438\u0441\u043a\u043e\u0432\u0435, \u0442\u0435\u0440\u0435\u043d\u043d\u0438 \u0443\u0441\u043b\u043e\u0432\u0438\u044f \u0438 \u043f\u0440\u0435\u043f\u043e\u0440\u044a\u043a\u0438",
  "/analysis":
    "\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435 \u0437\u0430 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0430 \u0442\u043e\u0447\u043a\u0430 \u0438 \u043e\u0446\u0435\u043d\u043a\u0430 \u043d\u0430 \u0432\u0435\u0440\u043e\u044f\u0442\u043d\u043e\u0441\u0442\u0442\u0430 \u0437\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0430 \u0432\u043e\u0434\u0430",
};


export default function SiteShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useEffect(() => {

    if (
      window !== window.top ||
      !(window as any).SondiNativePush
    ) return;

    const path = window.location.pathname;

    if (path === "/mobile") return;

    const params = new URLSearchParams();

    if ([
      "/expert-access",
      "/pro",
      "/depth-structure",
      "/geology/report"
    ].includes(path)) {

      params.set("view", path + window.location.search);

    } else if (
      path === "/forum" ||
      path.startsWith("/forum/")
    ) {

      params.set("tab", "forum");
      params.set("view", path + window.location.search);

    } else if (
      path === "/admin" ||
      (path.startsWith("/admin/") &&
       path !== "/admin/login")
    ) {

      params.set("tab", "profile");
      params.set("view", path + window.location.search);

    } else if (path === "/account") {

      params.set("tab", "profile");

    } else if (![
      "/", "/map", "/explore"
    ].includes(path)) {

      return;
    }

    window.location.replace(
      "/mobile" +
      (params.size ? "?" + params.toString() : "")
    );

  }, [pathname]);

  const [mobileCommunityFrame, setMobileCommunityFrame] =
    useState(false);

  useEffect(() => {
    const embedded =
      window.parent !== window &&
      ["sondi_mobile_community", "sondi_mobile_admin"].includes(window.name);

    setMobileCommunityFrame(embedded);

    if (!embedded) return;

    function handleReturn(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;

      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;

      const url = new URL(link.href);

      if (
        url.origin === window.location.origin &&
        ["/mobile", "/map", "/explore", "/"].includes(url.pathname)
      ) {
        event.preventDefault();
        event.stopPropagation();

        window.parent.postMessage(
          { type: "SONDI_MOBILE_COMMUNITY_HOME_V1" },
          window.location.origin
        );
      }
    }

    document.addEventListener("click", handleReturn, true);

    return () => {
      document.removeEventListener("click", handleReturn, true);
    };
  }, []);

  const [mobileAnalysisFrame, setMobileAnalysisFrame] =
    useState(false);

  useEffect(() => {
    const embedded =
      window.parent !== window &&
      window.name === "sondi_mobile_analysis";

    setMobileAnalysisFrame(embedded);

    if (!embedded) return;

    function handleReturn(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;

      const link = event.target.closest("a[href]");

      if (!(link instanceof HTMLAnchorElement)) return;

      const url = new URL(link.href);

      if (
        url.origin === window.location.origin &&
        ["/map", "/mobile", "/explore"].includes(url.pathname)
      ) {
        event.preventDefault();
        event.stopPropagation();

        window.parent.postMessage(
          { type: "SONDI_MOBILE_CLOSE_ANALYSIS_V1" },
          window.location.origin
        );
      }
    }

    document.addEventListener("click", handleReturn, true);

    return () => {
      document.removeEventListener("click", handleReturn, true);
    };
  }, []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSectionOpen, setMobileSectionOpen] = useState<string | null>(null);
  const [headerOpen, setHeaderOpen] = useState(false);

  // SONDI_DESKTOP_NAV_ACCESSIBILITY_V1

  const [desktopMenuOpen, setDesktopMenuOpen] =
    useState<string | null>(null);

  useEffect(() => {
    setDesktopMenuOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (!headerOpen && pathname !== "/" && pathname !== "/explore") {
      setDesktopMenuOpen(null);
    }
  }, [headerOpen, pathname]);


  const [socialUnread, setSocialUnread] =
    useState(0);
  const [supabase] = useState(() => createClient());
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [isAdmin, setIsAdmin] =
    useState(false);

const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setIsAuthenticated(Boolean(data.session));
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setIsAuthenticated(Boolean(session));
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    let active = true;

    async function syncAdminState() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data: adminRow } =
        await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

      if (!active) return;

      setIsAdmin(Boolean(adminRow));
    }

    void syncAdminState();

    const {
      data: {
        subscription:
          adminSubscription,
      },
    } = supabase.auth.onAuthStateChange(
      () => {
        void syncAdminState();
      }
    );

    return () => {
      active = false;
      adminSubscription.unsubscribe();
    };
  }, [supabase]);

  async function handleSignOut() {
    try {
      await prepareMobilePushLogout();
    } catch {
      window.alert("Неуспешен изход. Опитайте отново.");
      return;
    }

    await supabase.auth.signOut();
    window.location.href = "/";
  }

  function rememberAuthReturn() {
    const target =
      `${window.location.pathname}${window.location.search}${window.location.hash}`;

    document.cookie =
      `sondi_auth_next=${encodeURIComponent(target)}; path=/; max-age=3600; samesite=lax`;
  }

  const keepHeaderVisible = pathname === "/" || pathname === "/explore";

  const shellFreeRoutes = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ];

  if (mobileCommunityFrame || mobileAnalysisFrame || pathname === "/mobile" || pathname.startsWith("/mobile/") || shellFreeRoutes.includes(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#102f38]">


      {!keepHeaderVisible && (
        <div
          className={
            "fixed left-0 right-0 top-0 z-[110] h-5" +
            (pathname === "/map"
              ? " [@media(hover:none)]:hidden"
              : "")
          }
          onMouseEnter={() => setHeaderOpen(true)}
        />
      )}

      {!keepHeaderVisible && (
        <div className="fixed right-4 top-3 z-[120] flex items-center gap-2">

          
          

          <button
          type="button"
          onClick={() => {
            const nextOpen = !headerOpen;
            setHeaderOpen(nextOpen);

            if (typeof window !== "undefined" && window.innerWidth < 1280) {
              setMobileOpen(nextOpen);
            }
          }}
          className="relative rounded-full border border-[#b9dbe3] bg-[#e8f6f9]/95 px-4 py-2 text-xs font-medium text-[#24505b] shadow-md backdrop-blur-xl transition hover:bg-white"
        >
          {headerOpen && mobileOpen ? "Затвори" : "Меню"}

          {isAuthenticated &&
            !headerOpen &&
            socialUnread > 0 && (

              <span
                className="absolute -right-1 -top-2 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white"
                aria-label={
                  socialUnread + " непрочетени съобщения и известия"
                }
              >
                {socialUnread > 99 ? "99+" : socialUnread}
              </span>

          )}
        </button>
        </div>
      )}

      <header
        inert={!keepHeaderVisible && !headerOpen}
        onMouseEnter={() => setHeaderOpen(true)}
        onMouseLeave={() => {
          if (!keepHeaderVisible) setHeaderOpen(false);
        }}
        className={[
          "z-[100] border-b border-[#cde7ee] bg-[#e5f5f9]/95 backdrop-blur-xl transition-transform duration-300 ease-out",
          keepHeaderVisible
            ? "sticky top-0 translate-y-0"
            : "fixed left-0 right-0 top-0",
          !keepHeaderVisible && !headerOpen
            ? "-translate-y-full"
            : "translate-y-0",
        ].join(" ")}
      >
        <div className="mx-auto flex h-[86px] max-w-[1540px] items-center px-7 lg:px-10">
          <Link prefetch={false} href="/" className="group flex shrink-0 items-center gap-3">
            <div className="relative h-14 w-14 overflow-hidden">
              <img
                src="/sondi-mark-web.webp"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-contain mix-blend-multiply transition duration-500 group-hover:scale-[1.04]"
              />
              <div className="pointer-events-none absolute -left-8 top-[-20%] h-[140%] w-5 rotate-[22deg] bg-white/50 blur-[3px] opacity-0 transition-all duration-700 ease-out group-hover:left-[110%] group-hover:opacity-70" />
            </div>

            <div className="relative overflow-hidden">
              <div className="relative text-[25px] font-semibold tracking-[-0.05em]">
                Sondi<span className="text-[#19839c]">.bg</span>
              </div>
              <div className="-mt-1 text-[8px] uppercase tracking-[0.3em] text-[#648894]">
                Underground Water
              </div>
              <div className="pointer-events-none absolute -left-10 top-[-30%] h-[160%] w-6 rotate-[22deg] bg-white/60 blur-[4px] opacity-0 transition-all duration-700 ease-out group-hover:left-[115%] group-hover:opacity-80" />
            </div>
          </Link>

          <nav className="ml-auto hidden h-full items-center gap-1 xl:flex">
            <div className="mr-3 shrink-0"><SondiCountrySelector country="BG" /></div>
<Link prefetch={false}
              href="/"
              className="px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
            >
              НАЧАЛО
            </Link>

            <Link
              href="/map"
              className="px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
            >
              КАРТА
            </Link>

            
            


            <Link
              href="/services"
              className="px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
            >
              УСЛУГИ
            </Link>

            

            <Link prefetch={false}
              href="/legal"
              className="px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
            >
              {"\u0417\u0410\u041a\u041e\u041d\u041e\u0412\u0410 \u041f\u0420\u041e\u0412\u0415\u0420\u041a\u0410"}
            </Link>

            {menus.map((menu) => (
              <div
                key={menu.label}
                className="group relative flex h-full items-center"
                onMouseEnter={() => setDesktopMenuOpen(menu.label)}
                onMouseLeave={(event) => {
                  if (!event.currentTarget.contains(document.activeElement)) {
                    setDesktopMenuOpen(current =>
                      current === menu.label ? null : current
                    );
                  }
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setDesktopMenuOpen(current =>
                      current === menu.label ? null : current
                    );
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    event.currentTarget
                      .querySelector("button")?.focus();
                    setDesktopMenuOpen(null);
                  }
                }}
              >
                <button
                  type="button"
                  aria-expanded={desktopMenuOpen === menu.label}
                  aria-controls={"sondi-desktop-menu-" + menus.indexOf(menu)}
                  onClick={() =>
                    setDesktopMenuOpen(current =>
                      current === menu.label ? null : menu.label
                    )
                  }
                  className="flex items-center gap-2 px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition group-hover:text-[#15809a]"
                >
                  {menu.label}
                  <span className="text-[8px]">▼</span>
                </button>

                {menu.label === "\u0420\u0410\u0417\u0428\u0418\u0420\u0415\u041d\u0418 \u0410\u041d\u0410\u041b\u0418\u0417\u0418" ? (
                  <div
                    id={"sondi-desktop-menu-" + menus.indexOf(menu)}
                    hidden={!(desktopMenuOpen === menu.label)}
                    className="left-1/2 top-[72px] w-[690px] -translate-x-1/2"
                  >
                    <div className="border border-[#cde5eb] bg-[#f8fdfe] p-3 shadow-[0_22px_60px_rgba(29,77,90,.16)]">
                      <div className="mb-3 px-2 pt-1">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3f8898]">
                          {"\u0420\u0410\u0417\u0428\u0418\u0420\u0415\u041d\u0418 \u0410\u041d\u0410\u041b\u0418\u0417\u0418"}
                        </div>
                        <div className="mt-1 text-[12px] text-[#718a91]">
                          {"\u041f\u043e\u0432\u0435\u0447\u0435 \u0434\u0430\u043d\u043d\u0438 \u0438 \u043f\u043e-\u0434\u044a\u043b\u0431\u043e\u043a \u043f\u043e\u0433\u043b\u0435\u0434 \u0432\u044a\u0440\u0445\u0443 \u0438\u0437\u0431\u0440\u0430\u043d\u043e\u0442\u043e \u043c\u044f\u0441\u0442\u043e"}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {menu.items.map(([label, href], index) => (
                          <div
                            key={label}
                            className="flex min-h-[104px] gap-4 border border-[#e1eef1] bg-white px-4 py-4"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#b9dae1] bg-[#e7f4f7] text-[11px] font-semibold text-[#28798b]">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0 flex-1">
                              <span className="text-[14px] font-semibold leading-5 text-[#294e59]">
                                {label}
                              </span>

                              <p className="mt-1.5 text-[12px] leading-[1.55] text-[#6b858c]">
                                {expertDescriptions[href]}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    id={"sondi-desktop-menu-" + menus.indexOf(menu)}
                    hidden={!(desktopMenuOpen === menu.label)}
                    className="left-0 top-[72px] w-[315px]"
                  >
                    <div className="overflow-hidden border border-[#cde5eb] bg-[#f8fdfe] shadow-[0_22px_60px_rgba(29,77,90,.16)]">
                      {menu.items.map(([label, href]) => (
                        <Link prefetch={false}
                          key={label}
                          href={href}
                          className="flex items-center justify-between border-b border-[#e0eef2] px-5 py-4 text-sm text-[#355863] transition last:border-b-0 hover:bg-[#dff2f7] hover:pl-7 hover:text-[#137891]"
                        >
                          <span>{label}</span>
                          <span className="text-[#7caab5]">
                            {"\u2192"}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div
              className="group relative flex h-full items-center"
              onMouseEnter={() => setDesktopMenuOpen("knowledge")}
              onMouseLeave={(event) => {
                if (!event.currentTarget.contains(document.activeElement)) {
                  setDesktopMenuOpen(current =>
                    current === "knowledge" ? null : current
                  );
                }
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setDesktopMenuOpen(current =>
                    current === "knowledge" ? null : current
                  );
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.currentTarget
                    .querySelector("button")?.focus();
                  setDesktopMenuOpen(null);
                }
              }}
            >
              <button
                aria-expanded={desktopMenuOpen === "knowledge"}
                aria-controls="sondi-desktop-knowledge"
                onClick={() =>
                  setDesktopMenuOpen(current =>
                    current === "knowledge" ? null : "knowledge"
                  )
                }
                type="button"
                className="flex items-center gap-2 px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition group-hover:text-[#15809a]"
              >
                {"\u0417\u041d\u0410\u041d\u0418\u042f"}
                <span className="text-[8px]">{"\u25bc"}</span>
              </button>

              <div
                    id="sondi-desktop-knowledge"
                    hidden={!(desktopMenuOpen === "knowledge")}
                    className="left-1/2 top-[72px] w-[330px] -translate-x-1/2"
                  >
                <div className="overflow-hidden border border-[#cde5eb] bg-[#f8fdfe] shadow-[0_22px_60px_rgba(29,77,90,.16)]">
                  <Link prefetch={false}
                    href="/knowledge"
                    className="flex items-center justify-between border-b border-[#e0eef2] px-5 py-4 text-sm text-[#355863] transition hover:bg-[#dff2f7] hover:pl-7 hover:text-[#137891]"
                  >
                    <span>{"\u0411\u0430\u0437\u0430 \u0437\u043d\u0430\u043d\u0438\u044f"}</span>
                    <span className="text-[#7caab5]">{"\u2192"}</span>
                  </Link>

                  <Link prefetch={false}
                    href="/water"
                    className="flex items-center justify-between px-5 py-4 text-sm text-[#355863] transition hover:bg-[#dff2f7] hover:pl-7 hover:text-[#137891]"
                  >
                    <span>{"\u041f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438 \u043f\u043e \u0440\u0430\u0439\u043e\u043d\u0438"}</span>
                    <span className="text-[#7caab5]">{"\u2192"}</span>
                  </Link>
                </div>
              </div>
            </div>

            <Link prefetch={false}
              href="/about"
              className="px-2 2xl:px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
            >
              ЗА НАС
            </Link>

            <div className="ml-1 h-7 w-px bg-[#bfdde5]" />

            {authReady && (
              isAuthenticated ? (
                <>
                  <Link prefetch={false}
                    href={isAdmin ? "/admin" : "/account"}
                    className="px-2 py-3 text-[13px] font-medium text-[#294e59] transition hover:text-[#15809a]"
                  >
                    {"ПРОФИЛ"}
                  </Link>

                  <SondiGlobalNotifications
                    onCounts={setSocialUnread}
                  />

                  
                  <div className="ml-2 flex min-w-[105px] shrink-0 flex-col items-stretch gap-1.5">
                    <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="flex h-[29px] w-full items-center justify-center whitespace-nowrap rounded-full bg-[#177f98] px-4 text-[11px] font-semibold text-white transition hover:bg-[#126a80]"
                  >
                    {"ИЗХОД"}
                  </button>
                    

                  </div>

                </>
              ) : (
                <>
                  <Link prefetch={false}
                    href="/login"
                    onClick={rememberAuthReturn}
                    className="px-2 py-3 text-[13px] font-medium text-[#294e59]"
                  >
                    {"ВХОД"}
                  </Link>

                  
                  <div className="ml-2 flex min-w-[105px] shrink-0 flex-col items-stretch gap-1.5">
                    <Link prefetch={false}
                    href="/register"
                    onClick={rememberAuthReturn}
                    className="flex h-[29px] w-full items-center justify-center whitespace-nowrap rounded-full bg-[#177f98] px-4 text-[11px] font-semibold text-white transition hover:bg-[#126a80]"
                  >
                    {"РЕГИСТРАЦИЯ"}
                  </Link>
                    

                  </div>

                </>
              )
            )}
          
            {/* SONDI_FORUM_POSITION_73 */}
            
</nav>

          <div className="ml-auto flex items-center gap-2 xl:hidden">

            {isAuthenticated && (
              <SondiGlobalNotifications />
            )}

            <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="ml-auto text-2xl xl:hidden"
            aria-label="Меню"
          >
            ☰
          </button>

          </div>
        </div>

        {mobileOpen && (
          <div className="max-h-[calc(100vh-86px)] overflow-y-auto border-t border-[#cde5eb] bg-[#f5fbfd] px-7 py-6 xl:hidden">
            <div className="grid gap-5 text-sm">
              <Link prefetch={false}
                href="/"
                onClick={() => setMobileOpen(false)}
                className="font-medium text-[#294e59]"
              >
                {"\u041d\u0430\u0447\u0430\u043b\u043e"}
              </Link>

              <Link
                href="/map"
                onClick={() => setMobileOpen(false)}
                className="font-medium text-[#294e59]"
              >
                {"\u041a\u0430\u0440\u0442\u0430"}
              </Link>

              


              <Link
                href="/services"
                onClick={() => setMobileOpen(false)}
                className="font-medium text-[#294e59]"
              >
                {"\u0423\u0441\u043b\u0443\u0433\u0438"}
              </Link>

              <SondiCountrySelector country="BG" />

              <Link prefetch={false}
                href="/legal"
                onClick={() => setMobileOpen(false)}
                className="font-medium text-[#294e59]"
              >
                {"\u0417\u0430\u043a\u043e\u043d\u043e\u0432\u0430 \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430"}
              </Link>

              {menus.map(menu => {
                const isOpen =
                  mobileSectionOpen === menu.label;

                return (
                  <div
                    key={`mobile-${menu.label}`}
                    className="border-t border-[#d7e9ed] pt-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setMobileSectionOpen(
                          isOpen
                            ? null
                            : menu.label
                        )
                      }
                      className="flex w-full items-center justify-between rounded-xl px-2 py-3 text-left transition hover:bg-[#e7f4f7]"
                      aria-expanded={isOpen}
                    >
                      <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#3f8898]">
                        {menu.label}
                      </span>

                      <span
                        className={[
                          "flex h-7 w-7 items-center justify-center rounded-full border border-[#bddce3] bg-white text-sm text-[#28798b] transition-transform duration-200",
                          isOpen
                            ? "rotate-180"
                            : "",
                        ].join(" ")}
                        aria-hidden="true"
                      >
                        {"\u2304"}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-1 grid gap-1.5 pb-2 pl-2">
                        {menu.items.map(
                          ([label, href]) => (
                            <Link prefetch={false}
                              key={`mobile-${href}`}
                              href={href}
                              onClick={() => {
                                setMobileOpen(false);
                                setMobileSectionOpen(null);
                              }}
                              className="flex items-center justify-between gap-4 rounded-xl px-3 py-3 leading-5 text-[#355863] transition hover:bg-[#e3f3f6]"
                            >
                              <span>
                                {label}
                              </span>

                              <span
                                className={[
                                  "shrink-0",
                                  menu.label ===
                                  "\u0420\u0410\u0417\u0428\u0418\u0420\u0415\u041d\u0418 \u0410\u041d\u0410\u041b\u0418\u0417\u0418"
                                    ? "flex h-6 w-6 items-center justify-center rounded-full bg-[#e3f3ed] text-sm font-bold text-[#19805f]"
                                    : "text-base text-[#65a4b2]",
                                ].join(" ")}
                                aria-hidden="true"
                              >
                                {menu.label ===
                                "\u0420\u0410\u0417\u0428\u0418\u0420\u0415\u041d\u0418 \u0410\u041d\u0410\u041b\u0418\u0417\u0418"
                                  ? "\u2713"
                                  : "\u2192"}
                              </span>
                            </Link>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="border-t border-[#d7e9ed] pt-4">
                <div className="grid gap-4">
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setMobileSectionOpen(
                          mobileSectionOpen === "knowledge"
                            ? null
                            : "knowledge"
                        )
                      }
                      className="flex w-full items-center justify-between font-medium text-[#294e59]"
                      aria-expanded={mobileSectionOpen === "knowledge"}
                    >
                      <span>{"\u0417\u043d\u0430\u043d\u0438\u044f"}</span>
                      <span
                        className={[
                          "transition-transform duration-200",
                          mobileSectionOpen === "knowledge"
                            ? "rotate-180"
                            : "",
                        ].join(" ")}
                      >
                        {"\u2304"}
                      </span>
                    </button>

                    {mobileSectionOpen === "knowledge" && (
                      <div className="mt-3 grid gap-2 pl-3">
                        <Link prefetch={false}
                          href="/knowledge"
                          onClick={() => {
                            setMobileOpen(false);
                            setMobileSectionOpen(null);
                          }}
                          className="rounded-lg px-2 py-2 text-[#355863] transition hover:bg-[#e3f3f6]"
                        >
                          {"\u0411\u0430\u0437\u0430 \u0437\u043d\u0430\u043d\u0438\u044f"}
                        </Link>

                        <Link prefetch={false}
                          href="/water"
                          onClick={() => {
                            setMobileOpen(false);
                            setMobileSectionOpen(null);
                          }}
                          className="rounded-lg px-2 py-2 text-[#355863] transition hover:bg-[#e3f3f6]"
                        >
                          {"\u041f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438 \u043f\u043e \u0440\u0430\u0439\u043e\u043d\u0438"}
                        </Link>
                      </div>
                    )}
                  </div>

                  <Link prefetch={false}
                    href="/about"
                    onClick={() => setMobileOpen(false)}
                    className="font-medium text-[#294e59]"
                  >
                    {"\u0417\u0430 \u043d\u0430\u0441"}
                  </Link>
                </div>
              </div>

              {authReady && (
                <div className="border-t border-[#d7e9ed] pt-4">
                  {isAuthenticated ? (
                    <div className="grid gap-4">
                      <Link prefetch={false}
                        href={
                          isAdmin
                            ? "/admin"
                            : "/account"
                        }
                        onClick={() =>
                          setMobileOpen(false)
                        }
                        className="font-medium text-[#294e59]"
                      >
                        {"\u041f\u0440\u043e\u0444\u0438\u043b"}
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          void handleSignOut()
                        }
                        className="text-left font-medium text-[#294e59]"
                      >
                        {"\u0418\u0437\u0445\u043e\u0434"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      <Link prefetch={false}
                        href="/login"
                        onClick={() => {
                          rememberAuthReturn();
                          setMobileOpen(false);
                        }}
                        className="font-medium text-[#294e59]"
                      >
                        {"\u0412\u0445\u043e\u0434"}
                      </Link>

                      <Link prefetch={false}
                        href="/register"
                        onClick={() => {
                          rememberAuthReturn();
                          setMobileOpen(false);
                        }}
                        className="inline-flex w-fit rounded-full bg-[#177f98] px-5 py-3 text-xs font-semibold text-white"
                      >
                        {"\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044f"}
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

      </header>

      <div className="flex-1">{children}</div>

      


      <footer className="bg-[#143d47] text-white">
        <div className="mx-auto max-w-[1540px] px-7 py-14 lg:px-10">
          <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-1">
              <div className="text-3xl font-semibold tracking-[-0.05em]">
                Sondi<span className="text-[#6dc4d7]">.bg</span>
              </div>

              <p className="mt-5 text-sm leading-7 text-white/55">
                Подземни води, геология, мониторинг и сондажи в България.
              </p>
            </div>

            <div>
              <div className="text-sm font-semibold">ПЛАТФОРМА</div>
              <div className="mt-5 flex flex-col gap-3 text-sm text-white/55">
                <Link href="/map">Интерактивна карта</Link>
                
                
                <Link prefetch={false} href="/expert">Sondi EXPERT</Link>
                <Link prefetch={false} href="/contact">Контакти</Link>
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold">ИНФОРМАЦИЯ</div>
              <div className="mt-5 flex flex-col gap-3 text-sm text-white/55">
                <Link prefetch={false} href="/sources">Източници на данни</Link>
              </div>
            </div>


            <div>
              <div className="text-sm font-semibold">ПРАВНА ИНФОРМАЦИЯ</div>
              <div className="mt-5 flex flex-col gap-3 text-sm text-white/55">
                <Link prefetch={false} href="/privacy">Политика за поверителност</Link>
                <Link prefetch={false} href="/terms">Условия за ползване</Link>
                <Link prefetch={false} href="/cookies">Политика за бисквитки</Link>
                <div id="sondi-ad-consent-footer" />
                <Link prefetch={false} href="/disclaimer">Отказ от отговорност</Link>
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold">
                {"\u041e\u0411\u0429\u041d\u041e\u0421\u0422"}
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <a
                  href="https://www.facebook.com/profile.php?id=61594073405125"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[15px] font-black leading-none text-[#1877F2]">f</span>
                  <span>
                    {"Facebook \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u0430"}
                  </span>
                </a>

                <a
                  href="https://www.facebook.com/groups/1384411913062426"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[15px] font-black leading-none text-[#1877F2]">f</span>
                  <span>
                    {"Facebook \u0433\u0440\u0443\u043f\u0430"}
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 md:flex-row md:justify-between">
            <span>© 2026 Sondi.bg. Всички права запазени.</span>
            <span>Подземни води · Геология · Сондажи</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
