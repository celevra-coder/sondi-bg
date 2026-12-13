"use client";

import { createClient as createLunaBrowserClient } from "@/lib/supabase-browser";

import { recordNativeAnalytics } from "@/lib/sondi-native-analytics-client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
  type CSSProperties
} from "react";

import styles from "./LunaAssistant.module.css";

import {
  decodeLunaMessage
} from "@/lib/sondi-luna-assistant-message";

function LunaFormattedText({
  text
}: {
  text: string;
}) {

  function inline(value: string) {

    return value.split(
      /(\*\*[^*\n]+\*\*)/g
    ).map((part, index) => {

      if (
        part.startsWith("**") &&
        part.endsWith("**")
      ) {
        return (
          <strong key={index}>
            {part.slice(2, -2)}
          </strong>
        );
      }

      return (
        <span key={index}>
          {part}
        </span>
      );
    });
  }

  return (
    <div className={styles.formattedAnswer}>
      {text.split(/\r?\n/).map((line, index) => {

        const value = line.trim();

        if (!value) {
          return (
            <div
              key={index}
              className={styles.answerSpace}
            />
          );
        }

        const heading = value.match(
          /^#{1,4}\s+(.+)$/
        );

        if (heading) {
          return (
            <div
              key={index}
              className={styles.answerHeading}
            >
              {inline(heading[1])}
            </div>
          );
        }

        const bullet = value.match(
          /^[-*]\s+(.+)$/
        );

        if (bullet) {
          return (
            <div
              key={index}
              className={styles.answerBullet}
            >
              <span aria-hidden="true">
                {"\u2022"}
              </span>

              <span>
                {inline(bullet[1])}
              </span>
            </div>
          );
        }

        return (
          <div
            key={index}
            className={styles.answerLine}
          >
            {inline(value)}
          </div>
        );
      })}
    </div>
  );
}

function LunaAnswer({ answer }: { answer: string }) {

  const message = decodeLunaMessage(answer);

  return (
    <>
      <LunaFormattedText text={message.text}/>

      {message.recommendServices && (

        <div className={styles.documentList}>

          <a
            href="/services"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.primary}
          >
            {"\u041d\u0430\u043c\u0435\u0440\u0438 \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0441\u0442 \u0438\u043b\u0438 \u0438\u0437\u043f\u044a\u043b\u043d\u0438\u0442\u0435\u043b"}
            {" \u2197"}
          </a>

          <small className={styles.documentNote}>
            {"\u041f\u0440\u043e\u0443\u0447\u0432\u0430\u043d\u0438\u044f \u0437\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438 \u0438 \u0441\u043e\u043d\u0434\u0430\u0436\u0438 \u2014 SONDI.BG"}
          </small>

        </div>

      )}

      {message.documents.length > 0 && (
        <div className={styles.documentList}>

          {message.documents.map(document => (
            <a
              key={document.url}
              href={document.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.documentCard}
            >
              <span className={styles.documentIcon}>
                {document.format === "pdf" ? "PDF" : "WEB"}
              </span>

              <span className={styles.documentDetails}>
                <strong>{document.title}</strong>

                <small>{document.hostname}</small>

                <small>
                  {"\u041e\u0442\u0432\u043e\u0440\u0438 \u043e\u0440\u0438\u0433\u0438\u043d\u0430\u043b\u043d\u0438\u044f \u0438\u0437\u0442\u043e\u0447\u043d\u0438\u043a"}
                  {" \u2197"}
                </small>
              </span>
            </a>
          ))}

          <small className={styles.documentNote}>
            {"\u0410\u0434\u0440\u0435\u0441\u0438\u0442\u0435 \u0441\u0430 \u043e\u0442 \u043d\u0430\u0446\u0438\u043e\u043d\u0430\u043b\u043d\u0438\u044f \u043a\u0430\u0442\u0430\u043b\u043e\u0433. \u0422\u0435\u043a\u0443\u0449\u0430\u0442\u0430 \u0438\u043c \u0434\u043e\u0441\u0442\u044a\u043f\u043d\u043e\u0441\u0442 \u043d\u0435 \u0435 \u043f\u0440\u043e\u0432\u0435\u0440\u0435\u043d\u0430."}
          </small>

        </div>
      )}
    </>
  );
}

type Props = {
  mobileMode?: boolean;
  analysisId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string;
};

type Access = {
  allowed: boolean;
  access_type?: string | null;
  unlimited?: boolean;
  question_limit?: number | null;
  questions_remaining?: number | null;
  reason?: string | null;
};

type Conversation = {
  id: string;
  analysis_id: string | null;
  latitude: number | null;
  longitude: number | null;
  title: string;
  archived: boolean;
};

type Turn = {
  id: string;
  question: string;
  answer: string;
};

type Reaction =
  | "idle-animated"
  | "smile"
  | "thinking"
  | "reading"
  | "explaining"
  | "confused"
  | "surprised"
  | "success";

type LunaLiveActivity =
  "thinking" | "reading" | "explaining";

async function readLunaLiveResponse(
  response: Response,
  onActivity: (activity: LunaLiveActivity) => void
): Promise<Response> {

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/x-ndjson")) {
    return response;
  }

  if (!response.body) {
    throw new Error("LUNA_STREAM_BODY_MISSING");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  let finalResult: {
    status: number;
    data: unknown;
  } | null = null;

  function consume(line: string) {

    if (!line.trim()) return;

    const event = JSON.parse(line);

    if (event.type === "activity") {

      if (
        event.activity === "thinking" ||
        event.activity === "reading" ||
        event.activity === "explaining"
      ) {
        onActivity(event.activity);
      }

    } else if (event.type === "result") {

      if (finalResult !== null) {
        throw new Error("LUNA_DUPLICATE_STREAM_RESULT");
      }

      if (
        !Number.isInteger(event.status) ||
        event.status < 200 ||
        event.status > 599 ||
        !event.data ||
        typeof event.data !== "object"
      ) {
        throw new Error("LUNA_INVALID_STREAM_RESULT");
      }

      finalResult = {
        status: event.status,
        data: event.data
      };
    }
  }

  try {

    while (true) {

      const chunk = await reader.read();

      if (chunk.done) break;

      buffer += decoder.decode(
        chunk.value,
        { stream: true }
      );

      let newline = buffer.indexOf("\n");

      while (newline >= 0) {

        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);

        consume(line);

        newline = buffer.indexOf("\n");
      }

      if (buffer.length > 200000) {
        throw new Error("LUNA_STREAM_EVENT_TOO_LARGE");
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      consume(buffer);
    }

  } finally {
    reader.releaseLock();
  }

  const result = finalResult as {
    status: number;
    data: unknown;
  } | null;

  if (!result) {
    throw new Error("LUNA_STREAM_RESULT_MISSING");
  }

  return new Response(
    JSON.stringify(result.data),
    {
      status: result.status,
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
}

function detectImmediateReaction(
  message: string
): Reaction {

  const text = message.toLocaleLowerCase("bg-BG")
    .normalize("NFC");

  const success =
    /\u0443\u0441\u043f\u044f\u0445\u043c\u0435|\u043d\u0430\u043c\u0435\u0440\u0438\u0445\u043c\u0435|\u043e\u0442\u043a\u0440\u0438\u0445\u043c\u0435|\u043f\u043e\u043b\u0443\u0447\u0438 \u0441\u0435|\u0443\u0441\u043f\u0435\u0445\u043c\u0435|\u0443\u0441\u043f\u0435\u0448\u043d\u043e/.test(text);

  const hypothetical =
    /\u043f\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u0438 \u0441\u0438|\u0430\u043a\u043e|\u0445\u0438\u043f\u043e\u0442\u0435\u0442\u0438\u0447\u043d\u043e/.test(text);

  const gratitude =
    /\u0431\u043b\u0430\u0433\u043e\u0434\u0430\u0440\u044f|\u0431\u0440\u0430\u0432\u043e|\u0441\u0443\u043f\u0435\u0440|\u0441\u0442\u0440\u0430\u0445\u043e\u0442\u043d|\u0434\u043e\u0432\u043e\u043b\u043d|\u0447\u0443\u0434\u0435\u0441\u043d|\u0431\u043b\u0430\u0433\u043e\u0434\u0430\u0440\u0435\u043d|\u2764|\uD83D\uDE0A|\uD83D\uDE0D/.test(text);

  const surprise =
    /\u043f\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u0438 \u0441\u0438|\u043d\u0435\u0432\u0435\u0440\u043e\u044f\u0442\u043d|\u043d\u0435\u043e\u0447\u0430\u043a\u0432\u0430\u043d|\u043e\u0447\u0430\u043a\u0432\u0430\u0448\u0435 \u043b\u0438|\u043d\u044f\u043c\u0430 \u0434\u0430 \u043f\u043e\u0432\u044f\u0440\u0432\u0430\u0448|\u0443\u0434\u0438\u0432\u0438\u0442\u0435\u043b\u043d|\uD83D\uDE32/.test(text);

  const confusion =
    /\u043d\u0435 \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u043c|\u043a\u0430\u043a \u0435 \u0432\u044a\u0437\u043c\u043e\u0436\u043d\u043e|\u043e\u0431\u044a\u0440\u043a\u0430\u043d|\u043f\u0440\u043e\u0442\u0438\u0432\u043e\u0440\u0435\u0447|\u043d\u0435\u043b\u043e\u0433\u0438\u0447\u043d|\uD83E\uDD14/.test(text);

  const greeting =
    /^\s*(\u0437\u0434\u0440\u0430\u0432\u0435\u0439|\u0437\u0434\u0440\u0430\u0441\u0442\u0438|\u0434\u043e\u0431\u044a\u0440 \u0434\u0435\u043d|\u0434\u043e\u0431\u0440\u043e \u0443\u0442\u0440\u043e|\u0445\u0435\u0439)/.test(text);

  if (success && !hypothetical) return "success";
  if (surprise) return "surprised";
  if (confusion) return "confused";
  if (gratitude || greeting) return "smile";

  return "thinking";
}

const BG = {
  reading: "\u041b\u0443\u043d\u0430 \u043f\u0440\u043e\u0443\u0447\u0432\u0430 \u0434\u0430\u043d\u043d\u0438\u0442\u0435...",
  explaining: "\u041b\u0443\u043d\u0430 \u043f\u043e\u0434\u0433\u043e\u0442\u0432\u044f \u043e\u0442\u0433\u043e\u0432\u043e\u0440\u0430...",
  name: "\u041b\u0443\u043d\u0430",
  subtitle:
    "\u0413\u0435\u043e\u043b\u043e\u0436\u043a\u0438 AI \u0430\u0441\u0438\u0441\u0442\u0435\u043d\u0442",
  hello:
    "\u0417\u0434\u0440\u0430\u0432\u0435\u0439! \u0410\u0437 \u0441\u044a\u043c \u041b\u0443\u043d\u0430. \u041c\u043e\u0436\u0435\u043c \u0434\u0430 \u043e\u0431\u0441\u044a\u0434\u0438\u043c \u0433\u0435\u043e\u043b\u043e\u0433\u0438\u044f\u0442\u0430, \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u0438 \u0438 \u0432\u044a\u0437\u043c\u043e\u0436\u043d\u043e\u0441\u0442\u0438\u0442\u0435 \u0437\u0430 \u0441\u043e\u043d\u0434\u0438\u0440\u0430\u043d\u0435.",
  ask:
    "\u0417\u0430\u0434\u0430\u0439 \u0432\u044a\u043f\u0440\u043e\u0441 \u043d\u0430 \u041b\u0443\u043d\u0430...",
  send:
    "\u0418\u0437\u043f\u0440\u0430\u0442\u0438",
  loading:
    "\u0417\u0430\u0440\u0435\u0436\u0434\u0430\u043d\u0435...",
  thinking:
    "\u041b\u0443\u043d\u0430 \u0430\u043d\u0430\u043b\u0438\u0437\u0438\u0440\u0430 \u0434\u0430\u043d\u043d\u0438\u0442\u0435...",
  remaining:
    "\u041e\u0441\u0442\u0430\u0432\u0430\u0449\u0438 \u0432\u044a\u043f\u0440\u043e\u0441\u0438",
  unlimited:
    "\u041d\u0435\u043e\u0433\u0440\u0430\u043d\u0438\u0447\u0435\u043d\u0438 \u0440\u0430\u0437\u0433\u043e\u0432\u043e\u0440\u0438",
  history:
    "\u0418\u0441\u0442\u043e\u0440\u0438\u044f",
  newChat:
    "\u041d\u043e\u0432 \u0440\u0430\u0437\u0433\u043e\u0432\u043e\u0440",
  older:
    "\u041f\u043e-\u0441\u0442\u0430\u0440\u0438 \u0441\u044a\u043e\u0431\u0449\u0435\u043d\u0438\u044f",
  close:
    "\u041c\u0438\u043d\u0438\u043c\u0438\u0437\u0438\u0440\u0430\u0439",
  unavailable:
    "В момента разговорите с Луна са недостъпни. Опитай отново след малко.",
  exhausted:
    "Достигнато е ограничението за този разговор. Можеш да провериш достъпа си отново.",
  retry:
    "\u0412\u044a\u0437\u043d\u0438\u043a\u043d\u0430 \u0442\u0435\u0445\u043d\u0438\u0447\u0435\u0441\u043a\u0438 \u043f\u0440\u043e\u0431\u043b\u0435\u043c. \u041e\u043f\u0438\u0442\u0430\u0439 \u043e\u0442\u043d\u043e\u0432\u043e.",
  busy:
    "\u0412\u0435\u0447\u0435 \u0438\u043c\u0430 \u0432\u044a\u043f\u0440\u043e\u0441 \u0432 \u043f\u0440\u043e\u0446\u0435\u0441 \u043d\u0430 \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0430.",
  chooseLocation:
    "\u0418\u0437\u0431\u0435\u0440\u0438 \u043b\u043e\u043a\u0430\u0446\u0438\u044f \u043e\u0442 \u043a\u0430\u0440\u0442\u0430\u0442\u0430.",
  map:
    "\u041e\u0442\u0432\u043e\u0440\u0438 \u043a\u0430\u0440\u0442\u0430\u0442\u0430",
  disclaimer:
    "\u041b\u0443\u043d\u0430 \u0435 \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0438\u0440\u0430\u043d AI \u0430\u0441\u0438\u0441\u0442\u0435\u043d\u0442 \u043d\u0430 SONDI.BG. \u0418\u043d\u0442\u0435\u0440\u043f\u0440\u0435\u0442\u0430\u0446\u0438\u0438\u0442\u0435 \u0439 \u0441\u0435 \u043e\u0441\u043d\u043e\u0432\u0430\u0432\u0430\u0442 \u043d\u0430 \u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0438 \u0434\u0430\u043d\u043d\u0438, \u0434\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0438\u0440\u0430\u043d\u0438 \u043f\u0440\u043e\u0443\u0447\u0432\u0430\u043d\u0438\u044f \u0438 \u043d\u0430\u0443\u0447\u043d\u0438 \u0437\u0430\u043a\u043e\u043d\u043e\u043c\u0435\u0440\u043d\u043e\u0441\u0442\u0438. \u0422\u043e\u0447\u043d\u0438\u0442\u0435 \u0434\u044a\u043b\u0431\u043e\u0447\u0438\u043d\u0438, \u0434\u0435\u0431\u0438\u0442\u0438 \u0438 \u0442\u0435\u043c\u043f\u0435\u0440\u0430\u0442\u0443\u0440\u0438 \u043f\u043e\u0434\u043b\u0435\u0436\u0430\u0442 \u043d\u0430 \u0442\u0435\u0440\u0435\u043d\u043d\u043e \u043f\u043e\u0442\u0432\u044a\u0440\u0436\u0434\u0435\u043d\u0438\u0435."
};

export default function LunaAssistant(props: Props) {
  const [open, setOpen] = useState(false);
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const welcomeDismissed = useRef(false);

  // SONDI_LUNA_WELCOME_30S_V1
  const welcomeAutoFinished = useRef(false);

  const welcomeSessionKey = props.mobileMode
    ? "sondi_luna_mobile_welcome_until_v1"
    : "sondi_luna_web_welcome_until_v1";

  function finishWelcomeIntroduction() {
    welcomeDismissed.current = true;
    welcomeAutoFinished.current = true;

    try {
      sessionStorage.setItem(
        welcomeSessionKey,
        "0"
      );
    } catch {}
  }
  const [available, setAvailable] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // SONDI_LUNA_DRAG_V1
  const launcherRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);

  const [launcherPosition, setLauncherPosition] =
    useState<{ x: number; y: number } | null>(null);

  const [dragging, setDragging] = useState(false);

  const [bubblePosition, setBubblePosition] =
    useState<CSSProperties | undefined>(undefined);

  const [bubbleBelow, setBubbleBelow] = useState(false);

  const launcherPositionRef =
    useRef<{ x: number; y: number } | null>(null);

  const suppressLauncherClick = useRef(false);

  const dragState = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const launcherStorageKey = "sondi_luna_position_v1";

  function clampLauncherPosition(x: number, y: number) {
    const element = launcherRef.current;
    const width = element?.offsetWidth || 82;
    const height = element?.offsetHeight || 108;

    return {
      x: Math.max(8, Math.min(
        x, Math.max(8, window.innerWidth - width - 8)
      )),
      y: Math.max(8, Math.min(
        y, Math.max(8, window.innerHeight - height - 8)
      ))
    };
  }

  function updateLauncherPosition(x: number, y: number) {
    const next = clampLauncherPosition(x, y);
    launcherPositionRef.current = next;
    setLauncherPosition(next);
  }

  function saveLauncherPosition() {
    try {
      if (launcherPositionRef.current) {
        localStorage.setItem(
          launcherStorageKey,
          JSON.stringify(launcherPositionRef.current)
        );
      }
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(launcherStorageKey);
      if (!raw) return;

      const saved = JSON.parse(raw);

      if (
        typeof saved?.x === "number" &&
        typeof saved?.y === "number" &&
        Number.isFinite(saved.x) &&
        Number.isFinite(saved.y)
      ) {
        launcherPositionRef.current = saved;
        setLauncherPosition(saved);
      }
    } catch {
      // Keep the original default position.
    }
  }, []);

  useLayoutEffect(() => {
    if (!loaded || !available || open) return;

    function keepLauncherVisible() {
      const current = launcherPositionRef.current;
      if (current) {
        updateLauncherPosition(current.x, current.y);
      }
    }

    keepLauncherVisible();

    window.addEventListener("resize", keepLauncherVisible);

    return () => {
      window.removeEventListener(
        "resize", keepLauncherVisible
      );
    };
  }, [loaded, available, open]);

  useLayoutEffect(() => {
    if (!welcomeVisible || open || !launcherPosition) return;

    function placeWelcomeBubble() {
      const launcher = launcherRef.current;
      const bubble = bubbleRef.current;

      if (!launcher || !bubble) return;

      const rect = launcher.getBoundingClientRect();
      const width = bubble.offsetWidth;
      const height = bubble.offsetHeight;

      const center = rect.left + rect.width / 2;

      const left = Math.max(8, Math.min(
        center - width / 2,
        window.innerWidth - width - 8
      ));

      const below = rect.top < height + 24;

      const preferredTop = below
        ? rect.bottom + 16
        : rect.top - height - 16;

      const top = Math.max(8, Math.min(
        preferredTop,
        window.innerHeight - height - 8
      ));

      const arrowLeft = Math.max(18, Math.min(
        center - left - 11,
        width - 40
      ));

      setBubbleBelow(below);
      setBubblePosition({
        left,
        top,
        right: "auto",
        bottom: "auto",
        "--luna-arrow-left": arrowLeft + "px"
      } as CSSProperties);
    }

    placeWelcomeBubble();

    window.addEventListener("resize", placeWelcomeBubble);

    return () => {
      window.removeEventListener(
        "resize", placeWelcomeBubble
      );
    };
  }, [launcherPosition, welcomeVisible, open]);

  function handleLauncherPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>
  ) {
    if (!event.isPrimary || event.button !== 0) return;

    suppressLauncherClick.current = false;

    const rect = event.currentTarget.getBoundingClientRect();

    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleLauncherPointerMove(
    event: ReactPointerEvent<HTMLButtonElement>
  ) {
    const state = dragState.current;

    if (!state || state.pointerId !== event.pointerId) return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (!state.moved && Math.hypot(dx, dy) < 6) return;

    state.moved = true;
    suppressLauncherClick.current = true;
    setDragging(true);

    updateLauncherPosition(
      state.originX + dx,
      state.originY + dy
    );
  }

  function finishLauncherDrag(
    event: ReactPointerEvent<HTMLButtonElement>
  ) {
    const state = dragState.current;

    if (!state || state.pointerId !== event.pointerId) return;

    if (state.moved) {
      suppressLauncherClick.current = true;
      saveLauncherPosition();
    }

    dragState.current = null;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handleLauncherClick(
    event: ReactMouseEvent<HTMLButtonElement>
  ) {
    if (suppressLauncherClick.current && event.detail !== 0) {
      suppressLauncherClick.current = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    suppressLauncherClick.current = false;
    openLunaChat();
  }

  const [access, setAccess] = useState<Access | null>(null);
  const [conversations, setConversations] =
    useState<Conversation[]>([]);
  const [active, setActive] =
    useState<Conversation | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reaction, setReaction] =
    useState<Reaction>("idle-animated");
  const [showHistory, setShowHistory] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const draftId = useRef("");
  const retryRequest = useRef<{
    id: string;
    conversationId: string;
    question: string;
  } | null>(null);

  const sending = useRef(false);

  const immediateReactionTimer =
    useRef<number | null>(null);
  const latestActivity =
    useRef<LunaLiveActivity>("thinking");

  const bottom = useRef<HTMLDivElement>(null);
  const scrollToNewAnswer = useRef(false);

  const analysisId = active
    ? active.analysis_id
    : props.analysisId || null;

  const latitude = active
    ? active.latitude
    : props.latitude ?? null;

  const longitude = active
    ? active.longitude
    : props.longitude ?? null;

  const validLocation =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= 40 &&
    latitude <= 45 &&
    longitude >= 20 &&
    longitude <= 30;

  const activityLabel =
    reaction === "reading"
      ? BG.reading
      : reaction === "explaining"
        ? BG.explaining
        : BG.thinking;

  /* SONDI_LUNA_FREE_AUTH_V1 */

  const registrationRequired =
    access?.reason === "authentication_required";

  function rememberLunaAuthReturn() {
    try {
      const current = new URL(window.location.href);

      const allowed = [
        "/map",
        "/explore",
        "/mobile",
        "/account",
        "/pro",
        "/depth-structure",
        "/geology/report",
        "/expert-access"
      ];

      const target = allowed.includes(current.pathname)
        ? current.pathname + current.search
        : "/explore";

      document.cookie =
        "sondi_auth_next=" +
        encodeURIComponent(target) +
        "; path=/; max-age=3600; samesite=lax" +
        (current.protocol === "https:" ? "; secure" : "");
    } catch {}
  }

  function requireLunaRegistration() {
    setAccess({
      allowed: false,
      reason: "authentication_required"
    });

    setConversations([]);
    setActive(null);
    setTurns([]);
    setQuestion("");
    setPendingQuestion("");
    setShowHistory(false);
    setHasMore(false);
    setPage(0);
    setError("");

    draftId.current = "";
    retryRequest.current = null;
  }

  const canSend = Boolean(
    access?.allowed &&
    (access.unlimited || analysisId || validLocation)
  );

  useEffect(() => {
    // SONDI_LUNA_ON_DEMAND_IMAGES_V1
    if (!open) return;


    const assets = [
      "idle-animated",
      "smile",
      "thinking",
      "reading",
      "explaining",
      "confused",
      "surprised",
      "success"
    ];

    const images = assets.map(asset => {

      const image = new window.Image();

      image.src = "/luna/" + asset + ".webp";

      return image;
    });

    return () => {
      images.length = 0;
    };

  }, [open]);

  async function loadAccess() {

    /* SONDI_LUNA_GUEST_PREFLIGHT_V1 */

    const supabase = createLunaBrowserClient();

    const {
      data: { session },
      error: sessionError
    } = await supabase.auth.getSession();

    if (!sessionError && !session) {
      setAvailable(true);
      requireLunaRegistration();
      return;
    }

    const params = new URLSearchParams();

    if (props.analysisId) {
      params.set("analysis_id", props.analysisId);
    }

    const response = await fetch(
      "/api/luna-assistant?" + params.toString(),
      { cache: "no-store" }
    );

    if (response.status === 503) {
      setAvailable(false);
      return;
    }

    setAvailable(true);

    if (response.status === 401) {
      requireLunaRegistration();
      return;
    }

    if (!response.ok) {
      throw new Error("ACCESS_LOAD_FAILED");
    }

    const data = await response.json();

    setAccess(data.access);
    setConversations(data.conversations || []);
  }

  useEffect(() => {
    let cancelled = false;

    loadAccess()
      .catch(() => {
        if (!cancelled) setError(BG.retry);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {

    return () => {
      if (immediateReactionTimer.current !== null) {
        window.clearTimeout(immediateReactionTimer.current);
      }
    };

  }, []);

  useLayoutEffect(() => {
    if (!open) return;

    if (!scrollToNewAnswer.current) {
      if (busy) {
        bottom.current?.scrollIntoView({
          block: "nearest",
          behavior: "auto"
        });
      }
      return;
    }

    if (busy) return;

    let secondFrame = 0;

    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const container = bottom.current?.closest(
          "." + styles.history
        );

        if (!container) return;

        const answers = container.querySelectorAll(
          "." + styles.assistantMessage
        );

        const latest = answers[answers.length - 1];

        if (!latest) return;

        const target =
          container.scrollTop +
          latest.getBoundingClientRect().top -
          container.getBoundingClientRect().top -
          12;

        container.scrollTop = Math.max(0, target);

        scrollToNewAnswer.current = false;
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [turns, pendingQuestion, open, busy]);

  useEffect(() => {
    if (!open || busy) return;
    if (reaction === "idle-animated") return;

    const timer = window.setTimeout(
      () => setReaction("idle-animated"),
      4500
    );

    return () => window.clearTimeout(timer);
  }, [reaction, open, busy]);

  async function loadConversation(
    id: string,
    nextPage = 0
  ) {
    if (sending.current) return;

    try {
      setError("");

      const response = await fetch(
        "/api/luna-assistant?conversation_id=" +
          encodeURIComponent(id) +
          "&page=" + nextPage,
        { cache: "no-store" }
      );

      if (response.status === 401) {
        requireLunaRegistration();
        return;
      }

      if (!response.ok) {
        throw new Error("HISTORY_LOAD_FAILED");
      }

      const data = await response.json();

      setActive(data.conversation);
      setAccess(data.access);

      setTurns(previous =>
        nextPage === 0
          ? data.turns || []
          : [...(data.turns || []), ...previous]
      );

      setPage(nextPage);
      setHasMore(Boolean(data.has_more));
      setShowHistory(false);

      draftId.current = id;
      retryRequest.current = null;

    } catch {
      setError(BG.retry);
    }
  }

  async function newConversation() {
    if (sending.current) return;

    setActive(null);
    setTurns([]);
    setQuestion("");
    setPage(0);
    setHasMore(false);
    setShowHistory(false);
    setError("");

    draftId.current = crypto.randomUUID();
    retryRequest.current = null;

    try {
      await loadAccess();
    } catch {
      setError(BG.retry);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();

    const text = question.trim();

    if (
      sending.current ||
      !canSend ||
      !text ||
      text.length > 6000
    ) return;

    sending.current = true;
    setBusy(true);
    setError("");
    setPendingQuestion(text);

    if (immediateReactionTimer.current !== null) {
      window.clearTimeout(immediateReactionTimer.current);
    }

    latestActivity.current = "thinking";

    const initialReaction = detectImmediateReaction(text);

    setReaction(initialReaction);

    if (initialReaction !== "thinking") {

      immediateReactionTimer.current =
        window.setTimeout(() => {

          immediateReactionTimer.current = null;

          if (sending.current) {
            setReaction(latestActivity.current);
          }

        }, 1800);
    }

    if (!draftId.current) {
      draftId.current = active?.id || crypto.randomUUID();
    }

    const conversationId = draftId.current;

    const previous = retryRequest.current;

    const requestId =
      previous?.conversationId === conversationId &&
      previous.question === text
        ? previous.id
        : crypto.randomUUID();

    retryRequest.current = {
      id: requestId,
      conversationId,
      question: text
    };

    try {
      const networkResponse = await fetch(
        "/api/luna-assistant",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Sondi-Luna-Stream": "1"
          },
          body: JSON.stringify({
            conversation_id: conversationId,
            request_id: requestId,
            analysis_id: analysisId,
            official_context_token:
              document.getElementById(
                "sondi-luna-official-context"
              )?.dataset.token || null,
            latitude,
            longitude,
            question: text
          })
        }
      );

      const response = await readLunaLiveResponse(
        networkResponse,
        activity => {

          latestActivity.current = activity;

          // The initial emotional expression takes priority.
          // Afterwards display the latest real server phase.
          if (
            sending.current &&
            immediateReactionTimer.current === null
          ) {
            setReaction(activity);
          }
        }
      );

      const data = await response.json();

      if (immediateReactionTimer.current !== null) {

        window.clearTimeout(immediateReactionTimer.current);
        immediateReactionTimer.current = null;
      }

      if (
        response.status === 401 ||
        data.error === "authentication_required"
      ) {
        requireLunaRegistration();
        setReaction("smile");
        return;
      }

      if (data.access) setAccess(data.access);

      if (!response.ok || !data.success) {

        if (data.error === "request_in_progress") {
          setError(BG.busy);
          setReaction("thinking");
        } else {
          if (response.status < 500) {
            retryRequest.current = null;
          }
          setError(
            data.error === "question_limit_reached"
              ? BG.exhausted
              : BG.retry
          );
          setReaction("confused");
        }

        return;
      }

      void recordNativeAnalytics({
        event: "luna_question",
        section: "luna"
      }, requestId);

      scrollToNewAnswer.current = true;

      setTurns(previousTurns => {
        if (previousTurns.some(
          turn => turn.id === data.turn_id
        )) return previousTurns;

        return [
          ...previousTurns,
          {
            id: data.turn_id,
            question: text,
            answer: data.answer
          }
        ];
      });

      setQuestion("");
      retryRequest.current = null;
      setReaction(decodeLunaMessage(data.answer).reaction);

      if (!active && !analysisId) {
        setActive({
          id: conversationId,
          analysis_id: analysisId,
          latitude: latitude,
          longitude: longitude,
          title: text.slice(0, 100),
          archived: false
        });
      }

      const params = new URLSearchParams();

      if (props.analysisId) {
        params.set("analysis_id", props.analysisId);
      }

      const listResponse = await fetch(
        "/api/luna-assistant?" + params.toString(),
        { cache: "no-store" }
      ).catch(() => null);

      if (listResponse?.ok) {
        const listData = await listResponse.json();
        setConversations(listData.conversations || []);

        const savedConversation =
          (listData.conversations || []).find(
            (item: Conversation) =>
              item.id === conversationId
          );

        if (savedConversation) {
          setActive(savedConversation);
        }
      }

    } catch {
      setError(BG.retry);
      setReaction("confused");

    } finally {
      if (immediateReactionTimer.current !== null) {

        window.clearTimeout(immediateReactionTimer.current);
        immediateReactionTimer.current = null;
      }

      sending.current = false;
      setBusy(false);
      setPendingQuestion("");
    }
  }

  useEffect(() => {
    if (
      !loaded ||
      !available ||
      open ||
      welcomeDismissed.current
    ) return;

    let deadline = Date.now() + 30000;

    try {
      const stored = sessionStorage.getItem(
        welcomeSessionKey
      );

      if (stored !== null) {
        deadline = Number(stored);
      } else {
        sessionStorage.setItem(
          welcomeSessionKey,
          String(deadline)
        );
      }
    } catch {}

    const remaining = deadline - Date.now();

    if (
      !Number.isFinite(remaining) ||
      remaining <= 0
    ) {
      welcomeAutoFinished.current = true;
      setWelcomeVisible(false);
      return;
    }

    welcomeAutoFinished.current = false;
    setWelcomeVisible(true);

    const timer = window.setTimeout(() => {
      welcomeAutoFinished.current = true;
      setWelcomeVisible(false);
    }, remaining);

    return () => window.clearTimeout(timer);

  }, [loaded, available, open, welcomeSessionKey]);

  function openLunaChat() {
    if (!open) {
      void recordNativeAnalytics({
        event: "luna_open",
        section: "luna"
      });
    }
    finishWelcomeIntroduction();
    setWelcomeVisible(false);
    setOpen(true);

    if (!busy) {
      setReaction("smile");
    }
  }

  useEffect(() => {
    if (!props.mobileMode || !loaded || !available) return;

    function handleMobileOpen() {
      if (!open) {
        void recordNativeAnalytics({
          event: "luna_open",
          section: "luna",
          platform: "mobile_web"
        });
      }
      finishWelcomeIntroduction();
    setWelcomeVisible(false);
      setOpen(true);
    }

    window.addEventListener(
      "sondi-mobile-open-luna",
      handleMobileOpen
    );

    return () => {
      window.removeEventListener(
        "sondi-mobile-open-luna",
        handleMobileOpen
      );
    };
  }, [props.mobileMode, loaded, available, open]);

  if (!loaded || !available) {
    if (!props.mobileMode) return null;

    return (
      <div role="status" style={{
        position: "fixed",
        bottom: 80,
        right: 12,
        zIndex: 1400,
        padding: 10,
        borderRadius: 12,
        background: "#ffffff",
        color: "#173c48",
        fontSize: 12
      }}>
        {!loaded
          ? "\u041b\u0443\u043d\u0430..."
          : "\u041b\u0443\u043d\u0430 \u0435 \u043d\u0435\u0434\u043e\u0441\u0442\u044a\u043f\u043d\u0430"}
      </div>
    );
  }

  return (
    <div className={styles.root} data-mobile-luna={props.mobileMode ? "1" : undefined}>

      {!open && welcomeVisible && (
        <button
          type="button"
          ref={bubbleRef}
          className={styles.welcomeBubble}
          style={launcherPosition ? bubblePosition : undefined}
          data-positioned={launcherPosition ? "1" : undefined}
          data-below={bubbleBelow ? "1" : undefined}
          onClick={openLunaChat}
        >
          Имаш въпроси или нещо не разбираш? Тук съм, за да ти помогна!
        </button>
      )}

      {!open && (
        <button
          type="button"
          ref={launcherRef}
          className={styles.launcher}
          style={launcherPosition ? {
            left: launcherPosition.x,
            top: launcherPosition.y,
            right: "auto",
            bottom: "auto"
          } : undefined}
          data-dragging={dragging ? "1" : undefined}
          aria-label={BG.name + " - " + BG.subtitle}
          onPointerEnter={event => {
            if (
              event.pointerType === "mouse" &&
              !open &&
              !dragging
            ) {
              setWelcomeVisible(true);
            }
          }}
          onPointerLeave={event => {
            if (
              event.pointerType === "mouse" &&
              welcomeAutoFinished.current
            ) {
              setWelcomeVisible(false);
            }
          }}
          onPointerDown={handleLauncherPointerDown}
          onPointerMove={handleLauncherPointerMove}
          onPointerUp={finishLauncherDrag}
          onPointerCancel={finishLauncherDrag}
          onLostPointerCapture={finishLauncherDrag}
          onClick={handleLauncherClick}
        >
          <img
            src="/luna/avatar.webp"
            draggable={false}
            alt={BG.name}
          />
          <span>{BG.name}</span>
          <i className={styles.onlineDot}/>
        </button>
      )}

      {open && (
        <section
          className={styles.panel}
          aria-label={BG.name}
        >

          <header className={styles.header}>
            <img
              src="/luna/avatar.webp"
              alt=""
              className={styles.headerAvatar}
            />

            <div className={styles.headerTitle}>
              <strong>{BG.name}</strong>
              <small>{BG.subtitle}</small>
            </div>

            <button
              type="button"
              title={BG.history}
              aria-label={BG.history}
              disabled={busy || !access?.allowed}
              onClick={() => setShowHistory(!showHistory)}
            >
              &#9776;
            </button>

            <button
              type="button"
              aria-label={BG.close}
              title={BG.close}
              onClick={() => setOpen(false)}
            >
              &#8722;
            </button>
          </header>

          <div className={styles.character}>
            <img
              key={reaction}
              src={"/luna/" + reaction + ".webp"}
              alt={BG.name}
            />
            <div className={styles.characterText}>
              <strong>
                {busy ? activityLabel : BG.name}
              </strong>

              {access?.unlimited ? (
                <small>{BG.unlimited}</small>
              ) : access?.question_limit ? (
                <small>
                  {BG.remaining}:{" "}
                  {access.questions_remaining ?? 0}
                  {" / "}
                  {access.question_limit}
                </small>
              ) : (
                <small>SONDI.BG</small>
              )}

              {validLocation && (
                <small>
                  {props.locationLabel && !active
                    ? props.locationLabel
                    : latitude!.toFixed(5) +
                      ", " +
                      longitude!.toFixed(5)}
                </small>
              )}
            </div>
          </div>

          {showHistory ? (
            <div className={styles.history}>
              <button
                type="button"
                className={styles.primary}
                onClick={newConversation}
              >
                + {BG.newChat}
              </button>

              {conversations.map(conversation => (
                <button
                  type="button"
                  key={conversation.id}
                  className={styles.historyItem}
                  onClick={() =>
                    loadConversation(conversation.id)
                  }
                >
                  {conversation.title ||
                    BG.newChat}
                </button>
              ))}
            </div>
          ) : (
            <div
              className={styles.messages}
              aria-live="polite"
            >
              <div className={styles.assistantMessage}>
                {BG.hello}
              </div>

              {hasMore && active && (
                <button
                  type="button"
                  className={styles.historyItem}
                  onClick={() =>
                    loadConversation(active.id, page + 1)
                  }
                >
                  {BG.older}
                </button>
              )}

              {turns.map(turn => (
                <div
                  className={styles.turn}
                  key={turn.id}
                >
                  <div className={styles.userMessage}>
                    {turn.question}
                  </div>

                  <div className={styles.assistantMessage}>
                    <LunaAnswer answer={turn.answer}/>
                  </div>
                </div>
              ))}

              {pendingQuestion && (
                <div className={styles.userMessage}>
                  {pendingQuestion}
                </div>
              )}

              {busy && (
                <div className={styles.typing}>
                  <span/><span/><span/>
                  {activityLabel}
                </div>
              )}

              {registrationRequired && (
                <div
                  className={styles.paywall}
                  data-luna-registration-required="1"
                >
                  <strong>
                    Здравей! Радвам се, че си тук.
                    За да си поговорим, е необходимо
                    да имаш безплатен профил в SONDI.BG.
                    Регистрирай се и ще можем заедно
                    да разгледаме геологията и подземните
                    води в района, който те интересува.
                  </strong>

                  <a
                    className={styles.primary}
                    href="/register"
                    onClick={rememberLunaAuthReturn}
                  >
                    Безплатна регистрация
                  </a>

                  <a
                    href="/login"
                    onClick={rememberLunaAuthReturn}
                  >
                    Вече имаш профил? Вход
                  </a>
                </div>
              )}

              {/* SONDI_LUNA_FREE_MESSAGES_V1 */}

              {access && !access.allowed && !registrationRequired && (
                <div className={styles.paywall}>
                  <strong>
                    {access.reason === "question_limit_reached"
                      ? BG.exhausted
                      : BG.unavailable}
                  </strong>

                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => {
                      setError("");
                      void loadAccess().catch(() => {
                        setError(BG.retry);
                      });
                    }}
                  >
                    Провери отново
                  </button>
                </div>
              )}

              {access?.allowed &&
                !access.unlimited &&
                !analysisId &&
                !validLocation && (
                  <div className={styles.paywall}>
                    {BG.chooseLocation}
                    <a
                      className={styles.primary}
                      href="/map"
                    >
                      {BG.map}
                    </a>
                  </div>
                )}

              {error && (
                <div
                  role="alert"
                  className={styles.error}
                >
                  {error}
                </div>
              )}

              <div ref={bottom}/>
            </div>
          )}

          <footer className={styles.footer}>
            {!showHistory && canSend && (
              <form
                onSubmit={send}
                className={styles.form}
              >
                <textarea
                  rows={2}
                  value={question}
                  maxLength={6000}
                  disabled={busy}
                  placeholder={BG.ask}
                  aria-label={BG.ask}
                  onChange={event => {
                    setQuestion(event.target.value);
                  }}
                  onKeyDown={event => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />

                <button
                  className={styles.primary}
                  type="submit"
                  disabled={busy || !question.trim()}
                >
                  {BG.send}
                </button>
              </form>
            )}

            <p className={styles.disclaimer}>
              {BG.disclaimer}
            </p>
          </footer>

        </section>
      )}

    </div>
  );
}
