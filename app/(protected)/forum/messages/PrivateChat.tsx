"use client";

import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import ForumAvatar from "../ForumAvatar";

type Profile = {
  editorial_avatar_url?: string | null;
  conversation_kind?: "private" | "editorial";
  user_id: string;
  username: string;
  has_avatar: boolean;
  updated_at: string;
};

type Conversation = {
  conversation_kind?: "private" | "editorial";
  avatar_url?: string | null;
  conversation_status?: string;
  ai_processing_allowed?: boolean;
  id: string;
  participant_a: string;
  participant_b: string;
  last_message_at: string;
  other_user_id: string;
  username: string | null;
  has_avatar: boolean;
  profile_updated_at: string | null;
  last_message_id: string | null;
  last_message_body: string;
  last_message_sender_id: string | null;
  last_message_created_at: string | null;
  last_message_read_at: string | null;
  last_message_has_images: boolean;
  unread_count: number;
};

type Message = {
  ai_assisted?: boolean;
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};


type ChatAttachment = {
  id: string;
  message_id: string;
  width: number;
  height: number;
  attachment_kind: "image" | "document";
  original_filename: string | null;
  file_extension: string | null;
  file_size: number;
};

type PendingChatPhoto = {
  editorial?: boolean;
  key: string;
  file: File;
  preview: string;
  attachmentId?: string;
  kind?: "image" | "document";
};


type PrivateSendAttempt = {
  kind?: "private" | "editorial";
  conversationId?: string;
  requestId: string;
  recipientId: string;
  body: string;
  attachmentIds: string[];
  createdAt: number;
};

const MAX_SEND_RETRY_AGE =
  6 * 24 * 60 * 60 * 1000;

const MAX_CHAT_PHOTOS = 4;

const MAX_CHAT_DOCUMENT_SIZE =
  20 * 1024 * 1024;

const CHAT_DOCUMENT_EXTENSIONS = [
  "pdf", "doc", "docx",
  "xls", "xlsx",
  "txt", "csv", "dat",
  "kml", "kmz", "gpx", "geojson"
];

function chatDocumentExtension(name: string) {

  return name.includes(".")
    ? name.split(".").pop()?.toLowerCase() ?? ""
    : "";

}

function isChatDocument(file: File) {

  return CHAT_DOCUMENT_EXTENSIONS.includes(
    chatDocumentExtension(file.name)
  );

}

function chatFileSize(bytes: number) {

  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

}

const MAX_CHAT_UPLOAD = 3 * 1024 * 1024;

async function prepareChatPhoto(file: File): Promise<File> {

  if (
    !["image/jpeg", "image/png", "image/webp"]
      .includes(file.type) ||
    file.size < 1 ||
    file.size > 20 * 1024 * 1024
  ) {
    throw new Error(
      "Избери JPG, PNG или WebP снимка до 20 MB."
    );
  }

  let bitmap: ImageBitmap | null = null;
  let fallbackImage: HTMLImageElement | null = null;
  let fallbackUrl: string | null = null;

  try {

    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
    }

  } catch {
    // Older WebViews may reject direct bitmap decoding.
  }

  if (!bitmap) {

    fallbackUrl = URL.createObjectURL(file);

    try {

      const image = new Image();

      await new Promise<void>((resolve, reject) => {

        const timeout = window.setTimeout(
          () => reject(
            new Error("Снимката се зарежда прекалено бавно.")
          ),
          15000
        );

        image.onload = () => {
          window.clearTimeout(timeout);
          resolve();
        };

        image.onerror = () => {
          window.clearTimeout(timeout);
          reject(
            new Error("Форматът на снимката не може да бъде прочетен.")
          );
        };

        image.src = fallbackUrl!;

      });

      fallbackImage = image;

    } catch (error) {

      URL.revokeObjectURL(fallbackUrl);
      throw error;

    }
  }

  const imageSource = bitmap ?? fallbackImage;

  if (!imageSource) {
    throw new Error("Снимката не може да бъде обработена.");
  }

  const imageWidth = bitmap
    ? bitmap.width
    : fallbackImage!.naturalWidth;

  const imageHeight = bitmap
    ? bitmap.height
    : fallbackImage!.naturalHeight;

  try {

    const canvas = document.createElement("canvas");

    const scale = Math.min(
      1,
      2000 / Math.max(imageWidth, imageHeight)
    );

    canvas.width = Math.max(
      1, Math.round(imageWidth * scale)
    );

    canvas.height = Math.max(
      1, Math.round(imageHeight * scale)
    );

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Снимката не може да бъде обработена.");
    }

    context.drawImage(
      imageSource, 0, 0, canvas.width, canvas.height
    );

    for (const quality of [0.85, 0.72, 0.55]) {

      const blob = await new Promise<Blob | null>(
        resolve => canvas.toBlob(
          resolve,
          "image/webp",
          quality
        )
      );

      if (
        blob &&
        blob.type === "image/webp" &&
        blob.size <= MAX_CHAT_UPLOAD
      ) {

        return new File(
          [blob],
          "photo.webp",
          { type: "image/webp" }
        );

      }

    }

    throw new Error(
      "Снимката е прекалено голяма след компресиране."
    );

  } finally {

    bitmap?.close();

    if (fallbackUrl) {
      URL.revokeObjectURL(fallbackUrl);
    }

  }

}


const PRIVATE_REPORT_REASONS = [
  {
    value: "spam",
    label: "Спам или нежелана реклама"
  },
  {
    value: "harassment",
    label: "Обиди и тормоз"
  },
  {
    value: "threats",
    label: "Заплахи"
  },
  {
    value: "fraud",
    label: "Измама"
  },
  {
    value: "inappropriate",
    label: "Неподходящо съдържание"
  },
  {
    value: "other",
    label: "Друга причина"
  }
] as const;

const PAGE_SIZE = 50;



function timeLabel(value: string) {

  return new Intl.DateTimeFormat("bg-BG", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Sofia"
  }).format(new Date(value));

}

function dateLabel(value: string) {

  return new Intl.DateTimeFormat("bg-BG", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Sofia"
  }).format(new Date(value));

}


function inboxTimeLabel(value: string) {

  const date = new Date(value);

  const dayFormat = new Intl.DateTimeFormat(
    "en-CA",
    {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Europe/Sofia"
    }
  );

  const now = new Date();

  const yesterday =
    new Date(now.getTime() - 86400000);

  if (
    dayFormat.format(date) ===
    dayFormat.format(now)
  ) {
    return timeLabel(value);
  }

  if (
    dayFormat.format(date) ===
    dayFormat.format(yesterday)
  ) {
    return "Вчера";
  }

  return dateLabel(value);

}

function chatError(message: string) {

  if (message.includes("MESSAGING_UNAVAILABLE")) {
    return "Изпращането на съобщения до този потребител не е достъпно.";
  }

  if (
    message.includes("RATE_LIMIT") ||
    message.includes("DAILY_LIMIT")
  ) {
    return "Изпращаш прекалено много съобщения. Опитай по-късно.";
  }

  return "Съобщението не може да бъде изпратено. Опитай отново.";

}

export default function PrivateChat({
  userId,
  initialRecipient
}: {
  userId: string;
  initialRecipient: string | null;
}) {

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [profiles, setProfiles] =
    useState<Record<string, Profile>>({});

  const [recipient, setRecipient] =
    useState<string | null>(initialRecipient);

  const [messages, setMessages] =
    useState<Message[]>([]);



  const [body, setBody] = useState("");

  const [reportTarget, setReportTarget] =
    useState<Message | null>(null);

  const [reportReason, setReportReason] =
    useState("");

  const [reportDetails, setReportDetails] =
    useState("");

  const [reportError, setReportError] =
    useState("");

  const [reportBusy, setReportBusy] =
    useState(false);

  const [reportNotice, setReportNotice] =
    useState("");

  const [reportedMessages, setReportedMessages] =
    useState<Set<string>>(() => new Set());

  const reportLock = useRef(false);

  const reportDialogRef =
    useRef<HTMLDialogElement>(null);

  const reportReturnFocus =
    useRef<HTMLElement | null>(null);


  const [photos, setPhotos] =
    useState<PendingChatPhoto[]>([]);

  const [attachments, setAttachments] =
    useState<Record<string, ChatAttachment[]>>({});

  const [photoBusy, setPhotoBusy] = useState(false);

  const photoInput = useRef<HTMLInputElement>(null);

  const documentInput = useRef<HTMLInputElement>(null);

  const [attachmentMenuOpen, setAttachmentMenuOpen] =
    useState(false);

  useEffect(() => {
    setAttachmentMenuOpen(false);
  }, [recipient]);

  const photoRef = useRef<PendingChatPhoto[]>([]);

  const photoLock = useRef(false);

  const [viewImage, setViewImage] =
    useState<string | null>(null);

  function updatePhotos(next: PendingChatPhoto[]) {

    photoRef.current = next;
    setPhotos(next);

  }

  async function uploadChatDocument(
    file: File,
    target: string
  ): Promise<Response> {

    let attachmentId: string | null = null;
    const editorial = isEditorial;
    const editorialConversation = conversationId;

    try {

      const reservation = await fetch(
        editorial
          ? "/api/forum/editorial-files"
          : "/api/forum/messages/documents/reserve",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            recipient_id: target,
            ...(editorial ? {
              action: "reserve",
              conversation_id: editorialConversation
            } : {}),
            filename: file.name,
            file_size: file.size
          })
        }
      );

      const data = await reservation.json()
        .catch(() => null);

      if (
        !reservation.ok ||
        data?.ok !== true ||
        typeof data.attachment_id !== "string" ||
        typeof data.storage_path !== "string" ||
        typeof data.upload_token !== "string"
      ) {

        throw new Error(
          data?.error ||
          "Документът не може да бъде подготвен."
        );

      }

      attachmentId = data.attachment_id;

      if (
        !activeSession.current ||
        activeRecipient.current !== target
      ) {

        throw new Error("Разговорът е променен.");

      }

      const uploaded = await supabase.storage
        .from(editorial
          ? "forum-editorial-documents"
          : "forum-private-documents")
        .uploadToSignedUrl(
          data.storage_path,
          data.upload_token,
          new Blob(
            [file],
            { type: "application/octet-stream" }
          ),
          {
            contentType: "application/octet-stream",
            upsert: false
          }
        );

      if (uploaded.error) {

        throw new Error(
          "Документът не може да бъде качен."
        );

      }

      if (
        !activeSession.current ||
        activeRecipient.current !== target
      ) {

        throw new Error("Разговорът е променен.");

      }

      const completed = await fetch(
        editorial
          ? "/api/forum/editorial-files"
          : "/api/forum/messages/documents/complete",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            attachment_id: attachmentId,
            ...(editorial ? { action: "complete" } : {})
          })
        }
      );

      const verified = await completed.json()
        .catch(() => null);

      if (
        !completed.ok ||
        verified?.ok !== true ||
        verified.attachment_id !== attachmentId
      ) {

        throw new Error(
          verified?.error ||
          "Проверката на документа е неуспешна."
        );

      }

      if (
        !activeSession.current ||
        activeRecipient.current !== target
      ) {

        throw new Error("Разговорът е променен.");

      }

      return Response.json({
        ok: true,
        attachment_id: attachmentId
      });

    } catch (error) {

      if (attachmentId) {

        await fetch(
          (editorial
            ? "/api/forum/editorial-files/"
            : "/api/forum/messages/media/") +
            encodeURIComponent(attachmentId),
          {
            method: "DELETE",
            credentials: "same-origin"
          }
        ).catch(() => undefined);

      }

      return Response.json(
        {
          ok: false,
          error: error instanceof Error
            ? error.message
            : "Документът не може да бъде изпратен."
        },
        { status: 422 }
      );

    }

  }

  async function addPhotos(files: File[]) {
    if (
      isEditorial &&
      (
        !conversationId ||
        editorialClosed ||
        editorialBlocked ||
        !editorialBlockReady
      )
    ) return;

    if (
      photoLock.current ||
      sendLock.current ||
      pendingSend.current ||
      !recipient ||
      blocked
    ) return;

    photoLock.current = true;
    setPhotoBusy(true);
    setError("");

    const target = recipient;

    try {

      const available =
        MAX_CHAT_PHOTOS - photoRef.current.length;

      if (files.length > available) {

        setError(
          "Можеш да прикачиш до 4 файла."
        );

        return;

      }

      for (const file of files) {

        const document = isChatDocument(file);

        if (
          document &&
          (
            file.size < 1 ||
            file.size > MAX_CHAT_DOCUMENT_SIZE ||
            Array.from(file.name.normalize("NFC")).length > 255 ||
            /[\u0000-\u001f\u007f/\\\u202a-\u202e\u2066-\u2069]/u.test(file.name)
          )
        ) {

          throw new Error(
            "Невалидно име или документ над 20 MB."
          );

        }

        const prepared = document
          ? file
          : await prepareChatPhoto(file);

        if (
          activeRecipient.current !== target ||
          !activeSession.current
        ) return;

        updatePhotos([
          ...photoRef.current,
          {
            key: crypto.randomUUID(),
            editorial: isEditorial,
            file: prepared,
            kind: document ? "document" : "image",
            preview: document
              ? ""
              : URL.createObjectURL(prepared)
          }
        ]);

      }

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Снимката не може да бъде добавена."
      );

    } finally {

      photoLock.current = false;
      setPhotoBusy(false);

    }

  }

  async function discardPhoto(photo: PendingChatPhoto) {

    if (photo.attachmentId) {

      try {

        await fetch(
          (photo.editorial
            ? "/api/forum/editorial-files/"
            : "/api/forum/messages/media/") +
            encodeURIComponent(photo.attachmentId),
          {
            method: "DELETE",
            credentials: "same-origin"
          }
        );

      } catch {

        // The expiration worker removes unused reservations.

      }

    }

  }

  function removePhoto(key: string) {

    if (
      sendLock.current ||
      photoLock.current ||
      pendingSend.current
    ) return;

    const photo = photoRef.current.find(
      item => item.key === key
    );

    if (!photo) return;

    URL.revokeObjectURL(photo.preview);

    updatePhotos(
      photoRef.current.filter(item => item.key !== key)
    );

    void discardPhoto(photo);

  }

  function clearPhotos(cancelPending: boolean) {

    const previous = photoRef.current;

    updatePhotos([]);

    for (const photo of previous) {

      URL.revokeObjectURL(photo.preview);

      if (cancelPending) {
        void discardPhoto(photo);
      }

    }

  }

  useEffect(() => {

    return () => {

      for (const photo of photoRef.current) {
        URL.revokeObjectURL(photo.preview);
      }

    };

  }, []);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [moreHistory, setMoreHistory] = useState(false);
  const [unread, setUnread] = useState(0);
  const [emojiOpen, setEmojiOpen] = useState(false);

  const [inboxLimit, setInboxLimit] = useState(30);
  const [moreConversations, setMoreConversations] =
    useState(false);

  const [blocked, setBlocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  const editor = useRef<HTMLTextAreaElement>(null);
  const scrollBox = useRef<HTMLDivElement>(null);

  const sendLock = useRef(false);

  const pendingSend =
    useRef<PrivateSendAttempt | null>(null);

  const [sendUncertain, setSendUncertain] =
    useState(false);

  const conversationRoutes = useRef<
    Record<string, { kind: "private" | "editorial"; personaId: string }>
  >({});

  const inboxVersion = useRef(0);
  const historyVersion = useRef(0);

  const historyConversation =
    useRef<string | null>(null);

  const olderHistoryLoaded = useRef(false);

  const olderHistoryLock = useRef(false);
  const activeRecipient = useRef(recipient);
  const activeSession = useRef(true);

  useEffect(() => {

    function beforeUnload(event: BeforeUnloadEvent) {

      if (
        pendingSend.current ||
        sendLock.current ||
        photoLock.current
      ) {

        event.preventDefault();

        event.returnValue = "";

      }

    }

    window.addEventListener(
      "beforeunload",
      beforeUnload
    );

    return () => {

      window.removeEventListener(
        "beforeunload",
        beforeUnload
      );

    };

  }, []);

  function otherPerson(item: Conversation) {

    return item.other_user_id;

  }

  const activeConversation =
    conversations.find(item =>
      otherPerson(item) === recipient
    );

  const isEditorial =
    activeConversation?.conversation_kind === "editorial";

  const [editorialBlocked, setEditorialBlocked] =
    useState(false);

  const [editorialBlockReady, setEditorialBlockReady] =
    useState(false);

  const editorialClosed =
    isEditorial &&
    activeConversation?.conversation_status !== "open";

  const conversationId =
    activeConversation?.id ?? null;

  useEffect(() => {
    let cancelled = false;

    setEditorialBlocked(false);
    setEditorialBlockReady(false);

    if (!isEditorial || !conversationId) return;

    async function refreshEditorialBlock() {
      const result = await supabase.rpc(
        "forum_editorial_is_user_blocked",
        { p_conversation_id: conversationId }
      );

      if (cancelled || !activeSession.current) return;

      if (result.error) {
        setEditorialBlockReady(false);
        return;
      }

      setEditorialBlocked(result.data === true);
      setEditorialBlockReady(true);
    }

    void refreshEditorialBlock();

    const timer = setInterval(
      () => void refreshEditorialBlock(),
      15000
    );

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [supabase, isEditorial, conversationId]);

  const currentProfile =
    recipient ? profiles[recipient] : null;


  const loadInbox = useCallback(async () => {

    if (!activeSession.current) return;

    const version = ++inboxVersion.current;
    const selected = activeRecipient.current;

    const limit = Math.min(100, inboxLimit);

    const [inboxResult, counter] = await Promise.all([

      supabase.rpc(
        "forum_unified_inbox",
        {
          p_limit: Math.min(100, limit + 1),
          p_recipient_id: selected
        }
      ),

      supabase.rpc(
        "forum_unified_unread_count"
      )

    ]);

    if (
      version !== inboxVersion.current ||
      !activeSession.current
    ) return;

    if (inboxResult.error) {

      setError(
        "Разговорите временно не са достъпни."
      );

      setLoading(false);
      return;

    }

    const rows = (
      inboxResult.data ?? []
    ) as Conversation[];

    const routeKinds = new Map<string, string>();

    for (const row of rows) {
      const kind = row.conversation_kind ?? "private";
      const previous = routeKinds.get(row.other_user_id);

      if (previous && previous !== kind) {
        setError("Разговорът не може да бъде идентифициран безопасно.");
        setLoading(false);
        return;
      }

      routeKinds.set(row.other_user_id, kind);
    }

    const visible = rows.slice(0, limit);

    // Keep an explicitly selected older conversation.

    if (selected) {

      const chosen = rows.find(
        item => item.other_user_id === selected
      );

      if (
        chosen &&
        !visible.some(item => item.id === chosen.id)
      ) {

        visible.push(chosen);

      }

    }

    setMoreConversations(
      limit < 100 &&
      rows.length > limit
    );

    const nextProfiles: Record<string, Profile> = {};

    for (const row of visible) {

      if (!row.username && row.conversation_kind !== "editorial") continue;

      nextProfiles[row.other_user_id] = {

        user_id: row.other_user_id,

        username: row.username ?? "Потребител",
        editorial_avatar_url: row.avatar_url,
        conversation_kind: row.conversation_kind,

        has_avatar: row.has_avatar,

        updated_at:
          row.profile_updated_at ??
          row.last_message_at

      };

    }

    // A user without an existing conversation can
    // still be selected from a public forum profile.

    if (selected && !nextProfiles[selected]) {

      const person = await supabase
        .from("forum_profiles")
        .select(
          "user_id,username,has_avatar,updated_at"
        )
        .eq("user_id", selected)
        .maybeSingle();

      if (
        version !== inboxVersion.current ||
        !activeSession.current
      ) return;

      if (person.data) {

        nextProfiles[selected] =
          person.data as Profile;

      }

      if (person.error) {

        setError(
          "Профилът временно не е достъпен."
        );

      }

    }

    if (
      version !== inboxVersion.current ||
      !activeSession.current
    ) return;

    setProfiles(nextProfiles);

    conversationRoutes.current = Object.fromEntries(
      visible.map(row => [
        row.id,
        {
          kind: row.conversation_kind ?? "private",
          personaId: row.other_user_id
        }
      ])
    );

    setConversations(visible);

    if (!counter.error) {

      const value = Number(counter.data ?? 0);

      setUnread(
        Number.isFinite(value)
          ? Math.max(0, value)
          : 0
      );

    }

    setLoading(false);

  }, [supabase, userId, inboxLimit]);

  const loadHistory = useCallback(async (
    id: string,
    older?: Message
  ) => {

    if (!activeSession.current) return;

    if (
      !older &&
      olderHistoryLock.current
    ) return;

    if (
      historyConversation.current !== id
    ) {

      historyConversation.current = id;
      olderHistoryLoaded.current = false;

    }

    const version = ++historyVersion.current;

    const route = conversationRoutes.current[id];

    if (!route) {
      setError("Разговорът временно не е достъпен.");
      return;
    }
    const editorial = route?.kind === "editorial";

    let query = supabase
      .from(
        editorial
          ? "forum_editorial_messages"
          : "forum_private_messages"
      )
      .select(
        editorial
          ? "id,conversation_id,sender_type,body,created_at,read_at,ai_assisted"
          : "id,conversation_id,sender_id,body,created_at,read_at"
      )
      .eq("conversation_id", id);

    if (older) {

      query = query.or(
        "created_at.lt." + older.created_at +
        ",and(created_at.eq." + older.created_at +
        ",id.lt." + older.id + ")"
      );

    }

    const { data, error: loadError } = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE + 1);

    if (
      version !== historyVersion.current ||
      !activeSession.current
    ) return;

    if (loadError) {

      setError("Историята на разговора не може да бъде заредена.");
      return;

    }

    const rawRows = (data ?? []) as unknown as Array<
      Message & { sender_type?: string }
    >;

    const rows: Message[] = editorial
      ? rawRows.map(row => ({
          ...row,
          sender_id:
            row.sender_type === "user"
              ? userId
              : route.personaId
        }))
      : rawRows;


    const page = rows.slice(0, PAGE_SIZE).reverse();

    const incomingIds = page
      .filter(item => item.sender_id !== userId)
      .map(item => item.id);

    if (incomingIds.length) {

      try {

        const reported = await supabase.rpc(
          editorial
              ? "forum_editorial_reported_messages"
              : "forum_private_reported_messages",
          {
            p_message_ids: incomingIds
          }
        );

        if (
          version !== historyVersion.current ||
          !activeSession.current
        ) return;

        if (!reported.error) {

          setReportedMessages(previous => {

            const next = new Set(previous);

            for (const row of reported.data ?? []) {

              if (
                typeof row.message_id === "string" &&
                incomingIds.includes(row.message_id)
              ) {

                next.add(row.message_id);

              }

            }

            return next;

          });

        } else {

          console.warn(
            "FORUM_PRIVATE_REPORT_STATUS_LOAD_FAILED"
          );

        }

      } catch {

        // A report-status lookup failure must not
        // prevent the conversation from loading.

        if (
          version !== historyVersion.current ||
          !activeSession.current
        ) return;

      }

    }


    if (page.length) {

      const mediaResult = await supabase
        .from(editorial
          ? "forum_editorial_attachments"
          : "forum_private_attachments")
        .select("id,message_id,width,height,attachment_kind,original_filename,file_extension,file_size")
        .in("message_id", page.map(item => item.id))
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

      if (
        version !== historyVersion.current ||
        !activeSession.current
      ) return;

      if (!mediaResult.error) {

        const grouped: Record<string, ChatAttachment[]> = {};

        for (const item of page) {
          grouped[item.id] = [];
        }

        for (const item of mediaResult.data ?? []) {

          const photo = item as ChatAttachment;

          if (grouped[photo.message_id]) {
            grouped[photo.message_id].push(photo);
          }

        }

        setAttachments(previous => ({
          ...previous,
          ...grouped
        }));

      } else {

        setError("Снимките временно не могат да бъдат заредени.");

      }

    }


    if (older) {

      setMessages(previous => {

        const merged = new Map(
          [...page, ...previous].map(item => [
            item.id,
            item
          ])
        );

        return Array.from(merged.values()).sort(
          (a, b) =>
            a.created_at.localeCompare(b.created_at) ||
            a.id.localeCompare(b.id)
        );

      });

      olderHistoryLoaded.current = true;

      setMoreHistory(rows.length > PAGE_SIZE);

    } else {

      setMessages(previous => {

        const sameConversation =
          previous.filter(item =>
            item.conversation_id === id
          );

        const merged = new Map(
          [...sameConversation, ...page].map(item => [
            item.id,
            item
          ])
        );

        return Array.from(merged.values()).sort(
          (a, b) =>
            a.created_at.localeCompare(b.created_at) ||
            a.id.localeCompare(b.id)
        );

      });

      if (!olderHistoryLoaded.current) {

        setMoreHistory(
          rows.length > PAGE_SIZE
        );

      }

    }

  }, [supabase, userId]);

  function chooseRecipient(id: string | null) {

    if (
      sendLock.current ||
      photoLock.current ||
      olderHistoryLock.current ||
      id === activeRecipient.current
    ) return;

    if (pendingSend.current) {

      setError(
        "Първо провери изпращането на текущото съобщение."
      );

      return;

    }

    if (
      (photoRef.current.length || body.trim()) &&
      !window.confirm(
        "Да премахнем ли неизпратения текст и снимките?"
      )
    ) return;

    if (reportLock.current) return;

    setReportTarget(null);
    setReportReason("");
    setReportDetails("");
    setReportError("");
    setReportNotice("");
    setReportedMessages(new Set());

    clearPhotos(true);
    setAttachments({});
    setViewImage(null);

    activeRecipient.current = id;
    historyVersion.current++;
    inboxVersion.current++;

    historyConversation.current = null;
    olderHistoryLoaded.current = false;

    setRecipient(id);
    setMessages([]);
    setBody("");
    setError("");
    setBlocked(false);
    setMenuOpen(false);
    setEmojiOpen(false);
    setMoreHistory(false);

    const url = new URL(window.location.href);

    if (id) url.searchParams.set("to", id);
    else url.searchParams.delete("to");

    window.history.replaceState(
      window.history.state,
      "",
      url.pathname + url.search
    );

    void loadInbox();

  }

  useEffect(() => {

    activeSession.current = true;

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange(
        (_event, session) => {

          if (!session || session.user.id !== userId) {

            activeSession.current = false;
            inboxVersion.current++;
            historyVersion.current++;

            setConversations([]);
            setMessages([]);
            setProfiles({});
            setAttachments({});
            setViewImage(null);

            setReportTarget(null);
            setReportReason("");
            setReportDetails("");
            setReportNotice("");
            setReportError("");
            setReportedMessages(new Set());

            for (const photo of photoRef.current) {
              URL.revokeObjectURL(photo.preview);
            }

            photoRef.current = [];
            setPhotos([]);

            pendingSend.current = null;
            setSendUncertain(false);

            setUnread(0);
            setBody("");
            setRecipient(null);
            setSessionEnded(true);

          }

        }
      );

    return () => subscription.unsubscribe();

  }, [supabase, userId]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  useEffect(() => {

    if (!recipient) return;

    let active = true;

    void supabase
      .from("forum_private_blocks")
      .select("blocked_id")
      .eq("blocker_id", userId)
      .eq("blocked_id", recipient)
      .maybeSingle()
      .then(({ data, error }) => {

        if (active && !error) {
          setBlocked(!!data);
        }

      });

    return () => {
      active = false;
    };

  }, [recipient, supabase, userId]);

  useEffect(() => {

    if (!conversationId) return;

    void loadHistory(conversationId);

  }, [conversationId, loadHistory]);

  useEffect(() => {

    let timeout: ReturnType<typeof setTimeout> | null = null;

    let subscriptionActive = true;

    const expectedRecipient = activeRecipient.current;

    function refresh() {

      if (
        !subscriptionActive ||
        !activeSession.current ||
        activeRecipient.current !== expectedRecipient
      ) return;

      if (timeout) clearTimeout(timeout);

      timeout = setTimeout(() => {

        if (
          !subscriptionActive ||
          !activeSession.current ||
          activeRecipient.current !== expectedRecipient
        ) return;

        void loadInbox();

        if (conversationId) {
          void loadHistory(conversationId);
        }

      }, 250);

    }

    const channel = supabase
      .channel(
        "sondi-private-chat-" +
        userId + "-" +
        (conversationId ?? "inbox")
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "forum_private_messages"
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "forum_private_messages"
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "forum_editorial_messages"
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "forum_editorial_messages"
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "forum_editorial_conversations"
        },
        refresh
      )
      .subscribe(status => {

        if (!subscriptionActive) return;

        setConnected(status === "SUBSCRIBED");

        if (status === "SUBSCRIBED") {
          refresh();
        }

      });

    function onFocus() {
      if (!document.hidden) refresh();
    }

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    const fallback = setInterval(() => {
      if (!document.hidden) refresh();
    }, 20000);

    return () => {

      subscriptionActive = false;

      if (timeout) clearTimeout(timeout);

      clearInterval(fallback);

      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);

      void supabase.removeChannel(channel);

    };

  }, [
    supabase,
    userId,
    conversationId,
    loadInbox,
    loadHistory
  ]);


  useEffect(() => {

    const dialog = reportDialogRef.current;

    if (!reportTarget || !dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {

      if (dialog.open) {
        dialog.close();
      }

      reportReturnFocus.current?.focus();

    };

  }, [reportTarget]);


  function openReport(message: Message) {

    if (
      message.sender_id === userId ||
      !activeSession.current ||
      reportLock.current ||
      message.conversation_id !== conversationId
    ) return;

    reportReturnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    setReportReason("");
    setReportDetails("");
    setReportError("");
    setReportNotice("");

    setReportTarget(message);

  }


  function closeReport() {

    if (reportLock.current) return;

    setReportTarget(null);
    setReportReason("");
    setReportDetails("");
    setReportError("");

  }


  async function submitReport() {

    const target = reportTarget;

    if (
      !target ||
      reportLock.current ||
      !activeSession.current ||
      target.sender_id === userId ||
      target.conversation_id !== conversationId
    ) return;

    if (
      !PRIVATE_REPORT_REASONS.some(
        item => item.value === reportReason
      )
    ) {

      setReportError(
        "Избери причина за докладването."
      );

      return;

    }

    if (
      reportReason === "other" &&
      !reportDetails.trim()
    ) {

      setReportError(
        "Опиши причината за докладването."
      );

      return;

    }

    reportLock.current = true;
    setReportBusy(true);
    setReportError("");

    try {

      const { data, error } =
        await supabase.rpc(
          isEditorial
            ? "forum_editorial_report_message"
            : "forum_report_private_message",
          {
            p_message_id: target.id,
            p_reason: reportReason,
            p_details: reportDetails.trim()
          }
        );

      if (!activeSession.current) return;

      if (error || (isEditorial ? data !== true : data?.ok !== true)) {

        const code = error?.message ?? "";

        setReportError(
          code.includes("RATE_LIMIT") ||
          code.includes("DAILY_LIMIT")
            ? "Достигнат е лимитът за сигнали. Опитай по-късно."
            : "Сигналът не може да бъде изпратен. Опитай отново."
        );

        return;

      }

      setReportedMessages(previous => {

        const next = new Set(previous);
        next.add(target.id);

        return next;

      });

      setReportNotice(
        data.already_reported
          ? "Това съобщение вече е докладвано."
          : "Сигналът е изпратен до модераторите."
      );

      setReportTarget(null);
      setReportReason("");
      setReportDetails("");

    } catch {

      if (activeSession.current) {

        setReportError(
          "Връзката е прекъсната. Опитай отново."
        );

      }

    } finally {

      reportLock.current = false;
      setReportBusy(false);

    }

  }


  const newestMessage = messages[messages.length - 1];


  useEffect(() => {

    if (
      !conversationId ||
      !newestMessage ||
      newestMessage.conversation_id !== conversationId
    ) return;

    const box = scrollBox.current;

    function markRead() {

      if (
        !activeSession.current ||
        activeRecipient.current !== recipient ||
        !box ||
        box.scrollHeight -
          box.scrollTop -
          box.clientHeight > 80
      ) return;

      if (
        document.hidden ||
        !document.hasFocus() ||
        !messages.some(item =>
          item.sender_id !== userId &&
          !item.read_at
        )
      ) return;

      void supabase.rpc(
        (conversationId !== null &&
          conversationRoutes.current[conversationId]?.kind === "editorial")
          ? "forum_editorial_mark_read_through"
          : "forum_mark_private_messages_read",
        {
          p_conversation_id: conversationId,
          p_through_message_id: newestMessage.id
        }
      ).then(({ error }) => {

        if (!error) void loadInbox();

      });

    }

    markRead();

    window.addEventListener("focus", markRead);
    document.addEventListener("visibilitychange", markRead);

    box?.addEventListener(
      "scroll",
      markRead,
      { passive: true }
    );

    const initialCheck =
      requestAnimationFrame(markRead);

    return () => {

      cancelAnimationFrame(initialCheck);

      box?.removeEventListener(
        "scroll",
        markRead
      );

      window.removeEventListener("focus", markRead);
      document.removeEventListener("visibilitychange", markRead);

    };

  }, [
    messages,
    newestMessage,
    conversationId,
    recipient,
    supabase,
    userId,
    loadInbox
  ]);

  useEffect(() => {

    const box = scrollBox.current;

    if (box) box.scrollTop = box.scrollHeight;

  }, [newestMessage?.id, recipient]);


  function resetSendAttempt() {

    pendingSend.current = null;
    setSendUncertain(false);

  }


  async function finishSuccessfulSend(result: {
    conversation_id: string;
  }) {

    if (!activeSession.current) return;

    resetSendAttempt();

    setBody("");
    clearPhotos(false);
    setEmojiOpen(false);
    setError("");

    await loadInbox();
    await loadHistory(result.conversation_id);

  }


  async function checkDelivery(
    attempt: PrivateSendAttempt
  ) {

    const { data, error } =
      await supabase.rpc(
        attempt.kind === "editorial"
          ? "forum_editorial_send_status"
          : "forum_private_send_status",
        {
          p_request_id: attempt.requestId
        }
      );

    if (error || data?.ok !== true) {

      return {
        state: "unknown" as const
      };

    }

    if (data.found === false) {

      return {
        state: "not_found" as const
      };

    }

    if (
      data.found === true &&
      data.available === true &&
      data.result?.ok === true &&
      typeof data.result.conversation_id === "string"
    ) {

      return {
        state: "delivered" as const,
        result: data.result
      };

    }

    return {
      state: "unavailable" as const
    };

  }


  function setUncertainDelivery() {

    setSendUncertain(true);

    setError(
      "Няма потвърждение за изпращането. Натисни отново бутона, за да проверим съобщението безопасно."
    );

  }


  function abandonUncertainSend() {

    if (
      sendLock.current ||
      !pendingSend.current
    ) return;

    if (!window.confirm(
      "Възможно е съобщението вече да е изпратено. " +
      "Провери историята на разговора. " +
      "Да освободим ли текущата чернова без ново изпращане?"
    )) return;

    resetSendAttempt();

    setBody("");
    clearPhotos(true);
    setEmojiOpen(false);
    setError("");

    void loadInbox();

    if (conversationId) {
      void loadHistory(conversationId);
    }

  }


  async function send() {

    const existing = pendingSend.current;

    const text = existing
      ? existing.body
      : body.trim();

    const target = existing
      ? existing.recipientId
      : recipient;

    if (
      !activeSession.current ||
      !target ||
      sessionEnded ||
      sendLock.current ||
      photoLock.current
    ) return;

    if (
      !existing &&
      (
        !currentProfile ||
        blocked ||
        (!text && !photoRef.current.length)
      )
    ) return;

    sendLock.current = true;
    setBusy(true);
    setError("");

    try {

      let attempt = existing;

      // Before retrying, look for a committed receipt.

      if (attempt) {

        if (
          Date.now() - attempt.createdAt >
          MAX_SEND_RETRY_AGE
        ) {

          setError(
            "Срокът за безопасно повторение е изтекъл. Провери историята на разговора, преди да изпращаш ново съобщение."
          );

          setSendUncertain(true);
          return;

        }

        const delivery = await checkDelivery(
          attempt
        );

        if (!activeSession.current) return;

        if (delivery.state === "delivered") {

          await finishSuccessfulSend(
            delivery.result
          );

          return;

        }

        if (delivery.state === "unavailable") {

          setError(
            "Записът за изпращането съществува, но съобщението вече не е достъпно."
          );

          setSendUncertain(true);
          return;

        }

        // Even if no receipt is visible yet, reusing
        // the SAME request ID prevents a duplicate.

      } else {

        const attachmentIds: string[] = [];

        if (
          isEditorial &&
          (
            editorialClosed ||
            editorialBlocked ||
            !editorialBlockReady ||
            !conversationId
          )
        ) {
          setError("Съобщението не може да бъде изпратено.");
          return;
        }

        for (const photo of [...photoRef.current]) {

          if (!activeSession.current) return;

          if (activeRecipient.current !== target) {

            throw new Error(
              "Разговорът е променен."
            );

          }

          if (photo.attachmentId) {

            attachmentIds.push(
              photo.attachmentId
            );

            continue;

          }

          const form = new FormData();

          form.set("recipient_id", target);
          if (isEditorial && conversationId) {
            form.set("conversation_id", conversationId);
          }
          form.set("file", photo.file);

          const response = photo.kind === "document"
            ? await uploadChatDocument(photo.file, target)
            : await fetch(
            isEditorial
              ? "/api/forum/editorial-files"
              : "/api/forum/messages/media/upload",
            {
              method: "POST",
              credentials: "same-origin",
              body: form
            }
          );

          const uploaded =
            await response.json().catch(
              () => null
            );

          if (
            !response.ok ||
            uploaded?.ok !== true ||
            typeof uploaded.attachment_id !== "string"
          ) {

            throw new Error(
              uploaded?.error ||
              "Снимката не може да бъде качена."
            );

          }

          if (!activeSession.current) return;

          attachmentIds.push(
            uploaded.attachment_id
          );

          updatePhotos(
            photoRef.current.map(item =>
              item.key === photo.key
                ? {
                    ...item,
                    attachmentId:
                      uploaded.attachment_id
                  }
                : item
            )
          );

        }

        attempt = {

          requestId: crypto.randomUUID(),
          kind: isEditorial ? "editorial" : "private",
          conversationId: conversationId ?? undefined,

          recipientId: target,

          body: text,

          attachmentIds,

          createdAt: Date.now()

        };

        pendingSend.current = attempt;

      }


      // Text and photographs use one atomic RPC.

      const { data, error: sendError } =
        attempt.kind === "editorial"
          ? await supabase.rpc(
              "forum_editorial_send_with_attachments",
              {
                p_request_id: attempt.requestId,
                p_conversation_id: attempt.conversationId,
                p_body: attempt.body,
                p_attachment_ids: attempt.attachmentIds
              }
            )
          : await supabase.rpc(
              "forum_send_private_message_once",
              {
                p_request_id: attempt.requestId,
                p_recipient_id: attempt.recipientId,
                p_body: attempt.body,
                p_attachment_ids: attempt.attachmentIds
              }
            );

      if (!activeSession.current) return;

      if (
        !sendError &&
        data?.ok === true &&
        typeof data.conversation_id === "string"
      ) {

        await finishSuccessfulSend(data);

        return;

      }


      const code = sendError?.message ?? "";

      if (
        attempt.kind === "editorial" &&
        (
          code.includes("CONVERSATION_UNAVAILABLE") ||
          code.includes("EDITORIAL_MESSAGES_DISABLED") ||
          code.includes("EDITORIAL_USER_BLOCKED") ||
          code.includes("EDITORIAL_PERSONA_UNAVAILABLE") ||
          code.includes("INVALID_MESSAGE")
        )
      ) {
        resetSendAttempt();
        setError("Изпращането на съобщения в този разговор не е достъпно.");
        return;
      }

      if (
        attempt.kind === "editorial" &&
        (
          code.includes("REQUEST_CONTENT_MISMATCH") ||
          code.includes("REQUEST_MESSAGE_UNAVAILABLE")
        )
      ) {
        setUncertainDelivery();
        return;
      }

      // A definitive database rejection means that
      // the current transaction did not commit.

      if (
        (attempt.kind === "editorial" &&
          code.includes("INVALID_ATTACHMENT")) ||
        code.includes(
          "PRIVATE_ATTACHMENT_UNAVAILABLE"
        ) ||
        code.includes(
          "PRIVATE_IMAGE_NOT_UPLOADED"
        )
      ) {

        // The RPC has rejected the same request
        // after acquiring its request-level lock.
        // Old reservations can now be replaced.

        for (const photo of photoRef.current) {
          void discardPhoto(photo);
        }

        updatePhotos(
          photoRef.current.map(photo => ({
            ...photo,
            attachmentId: undefined
          }))
        );

        resetSendAttempt();

        setError(
          "Подготовката на снимките е изтекла. Снимките са запазени. Натисни Изпрати отново."
        );

        return;

      }

      if (
        code.includes("MESSAGING_UNAVAILABLE") ||
        code.includes("RATE_LIMIT") ||
        code.includes("DAILY_LIMIT")
      ) {

        resetSendAttempt();

        setError(chatError(code));

        return;

      }

      if (
        code.includes(
          "PRIVATE_REQUEST_MESSAGE_UNAVAILABLE"
        ) ||
        code.includes(
          "PRIVATE_REQUEST_CONTENT_MISMATCH"
        )
      ) {

        setSendUncertain(true);

        setError(
          "Изпращането не може да бъде повторено безопасно."
        );

        return;

      }


      // For uncertain transport or server errors,
      // never generate a replacement request ID.

      const delivery = await checkDelivery(
        attempt
      );

      if (!activeSession.current) return;

      if (delivery.state === "delivered") {

        await finishSuccessfulSend(
          delivery.result
        );

        return;

      }

      setUncertainDelivery();

    } catch (e) {

      if (!activeSession.current) return;

      const attempt = pendingSend.current;

      if (attempt) {

        try {

          const delivery =
            await checkDelivery(attempt);

          if (!activeSession.current) return;

          if (
            delivery.state === "delivered"
          ) {

            await finishSuccessfulSend(
              delivery.result
            );

            return;

          }

        } catch {

          // Retain the original request for retry.

        }

        setUncertainDelivery();

      } else {

        setError(
          e instanceof Error
            ? e.message
            : "Качването е прекъснато. Опитай отново."
        );

      }

    } finally {

      sendLock.current = false;
      setBusy(false);

      requestAnimationFrame(() =>
        editor.current?.focus()
      );

    }

  }

  async function loadOlder() {

    if (
      historyLoading ||
      olderHistoryLock.current ||
      !conversationId ||
      !messages.length
    ) return;

    const box = scrollBox.current;
    const previousHeight = box?.scrollHeight ?? 0;
    const previousTop = box?.scrollTop ?? 0;

    olderHistoryLock.current = true;

    setHistoryLoading(true);

    try {

      await loadHistory(
        conversationId,
        messages[0]
      );

      requestAnimationFrame(() => {

        if (box) {

          box.scrollTop =
            previousTop +
            box.scrollHeight -
            previousHeight;

        }

      });

    } finally {

      olderHistoryLock.current = false;

      setHistoryLoading(false);

    }

  }

  async function closeEditorialConversation() {
    if (
      !isEditorial ||
      !conversationId ||
      editorialClosed ||
      busy ||
      sendLock.current ||
      photoLock.current ||
      pendingSend.current ||
      !activeSession.current
    ) return;

    if (!window.confirm(
      "Да прекратим ли този разговор? Историята ще остане достъпна."
    )) return;

    sendLock.current = true;
    setBusy(true);

    try {
      const result = await supabase.rpc(
        "forum_editorial_close_conversation",
        { p_conversation_id: conversationId }
      );

      if (!activeSession.current) return;

      if (result.error || result.data !== true) {
        setError("Разговорът не може да бъде прекратен.");
        return;
      }

      clearPhotos(true);
      setBody("");
      setMenuOpen(false);
      await loadInbox();

    } finally {
      sendLock.current = false;
      setBusy(false);
    }
  }

  async function toggleEditorialConsent() {
    if (
      !isEditorial ||
      !conversationId ||
      !activeSession.current ||
      busy
    ) return;

    const allowed =
      activeConversation?.ai_processing_allowed === true;

    if (
      !allowed &&
      (
        editorialClosed ||
        editorialBlocked ||
        !editorialBlockReady
      )
    ) return;

    if (
      !allowed &&
      !window.confirm(
        "Разрешаваш ли обработване на прегледани откъси от съобщенията ти чрез OpenAI за подготовка на отговори? Разрешението е доброволно и може да бъде оттеглено."
      )
    ) return;

    setBusy(true);

    try {
      const response = await supabase.rpc(
        "forum_editorial_set_ai_consent",
        {
          p_conversation_id: conversationId,
          p_allowed: !allowed
        }
      );

      if (!activeSession.current) return;

      if (response.error || response.data !== true) {
        setError("Настройката не може да бъде променена.");
        return;
      }

      await loadInbox();
      setMenuOpen(false);

    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock() {
    if (isEditorial) {
      if (
        !conversationId ||
        !editorialBlockReady ||
        !activeSession.current ||
        busy ||
        sendLock.current
      ) return;

      const next = !editorialBlocked;

      if (
        next &&
        !window.confirm(
          "Искаш ли да блокираш този участник?"
        )
      ) return;

      setBusy(true);

      try {
        const response = await supabase.rpc(
          "forum_editorial_set_user_block",
          {
            p_conversation_id: conversationId,
            p_blocked: next
          }
        );

        if (!activeSession.current) return;

        if (response.error || response.data !== true) {
          setError("Настройката не може да бъде променена.");
          return;
        }

        setEditorialBlocked(next);
        await loadInbox();
        setMenuOpen(false);

      } finally {
        setBusy(false);
      }

      return;
    }

    if (
      !recipient ||
      !activeSession.current ||
      sendLock.current ||
      photoLock.current ||
      pendingSend.current
    ) return;

    if (
      !blocked &&
      !window.confirm(
        "Да блокираме ли личните съобщения от този потребител?"
      )
    ) return;

    sendLock.current = true;
    setBusy(true);
    setError("");

    try {

      const { error: blockError } =
        await supabase.rpc(
          "forum_set_private_block",
          {
            p_user_id: recipient,
            p_blocked: !blocked
          }
        );

      if (blockError) {

        setError(
          "Настройката не може да бъде променена."
        );

      } else {

        setBlocked(!blocked);
        setMenuOpen(false);

      }

    } finally {

      sendLock.current = false;
      setBusy(false);

    }

  }

  if (sessionEnded) {

    return (
      <div className="rounded-2xl bg-white p-5">
        Сесията е прекратена.{" "}
        <Link
          href="/login"
          className="font-bold text-[#177f98]"
        >
          Влез отново
        </Link>
      </div>
    );

  }

  return (



    <div data-clarity-mask="true" className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)]">

      {reportTarget && (

        <dialog
          ref={reportDialogRef}
          aria-labelledby="private-report-title"
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-2xl border border-[#d9e7e9] bg-white p-5 text-[#173f48] shadow-xl backdrop:bg-black/50"
          onCancel={event => {
            event.preventDefault();
            closeReport();
          }}
        >

          <form
            onSubmit={event => {
              event.preventDefault();
              void submitReport();
            }}
          >

            <div className="flex items-center justify-between gap-3">

              <h2
                id="private-report-title"
                className="text-xl font-bold text-[#14596a]"
              >
                Докладвай съобщение
              </h2>

              <button
                type="button"
                disabled={reportBusy}
                onClick={closeReport}
                aria-label="Затвори"
                className="rounded-lg p-2 text-xl text-[#60757b]"
              >
                ×
              </button>

            </div>

            <div className="mt-4 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-3">

              <p className="text-xs font-bold text-[#60757b]">
                Докладвано съобщение
              </p>

              {!!reportTarget.body && (

                <p className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-sm">
                  {reportTarget.body}
                </p>

              )}

              {!!attachments[reportTarget.id]?.length && (

                <p className="mt-2 text-xs text-[#177f98]">
                  Прикачени снимки:{" "}
                  {attachments[reportTarget.id].length}
                </p>

              )}

            </div>

            <fieldset
              disabled={reportBusy}
              className="mt-5 grid gap-2"
            >

              <legend className="mb-2 text-sm font-bold text-[#14596a]">
                Причина за докладването
              </legend>

              {PRIVATE_REPORT_REASONS.map(reason => (

                <label
                  key={reason.value}
                  className={
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm " +
                    (reportReason === reason.value
                      ? "border-[#90c6ce] bg-[#e5f3f5]"
                      : "border-[#d9e7e9] bg-white")
                  }
                >

                  <input
                    type="radio"
                    name="private-report-reason"
                    value={reason.value}
                    checked={reportReason === reason.value}
                    onChange={() => {
                      setReportReason(reason.value);
                      setReportError("");
                    }}
                    className="h-4 w-4 accent-[#177f98]"
                    required
                  />

                  {reason.label}

                </label>

              ))}

            </fieldset>

            <label className="mt-4 block text-sm font-bold text-[#14596a]">

              Допълнителна информация

              <textarea
                value={reportDetails}
                disabled={reportBusy}
                onChange={event =>
                  setReportDetails(event.target.value)
                }
                required={reportReason === "other"}
                maxLength={2000}
                rows={3}
                placeholder="Опиши какво се е случило..."
                className="mt-2 w-full resize-y rounded-xl border border-[#cbdedf] p-3 text-base font-normal leading-relaxed"
              />

            </label>

            <p className="mt-3 text-xs leading-relaxed text-[#60757b]">
              Модераторите ще получат докладвания текст,
              достъп до прикачените към него снимки,
              участниците и причината за сигнала.
              Останалата част от личния разговор
              няма да бъде предоставена автоматично.
            </p>

            {reportError && (

              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {reportError}
              </p>

            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">

              <button
                type="button"
                disabled={reportBusy}
                onClick={closeReport}
                className="rounded-xl border border-[#d9e7e9] px-4 py-3 text-sm font-bold text-[#14596a]"
              >
                Отказ
              </button>

              <button
                type="submit"
                disabled={
                  reportBusy ||
                  !reportReason ||
                  (
                    reportReason === "other" &&
                    !reportDetails.trim()
                  )
                }
                className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                {reportBusy
                  ? "Изпращане..."
                  : "Изпрати сигнал"}
              </button>

            </div>

          </form>

        </dialog>

      )}


      {viewImage && (

        <div
          role="dialog"
          aria-modal="true"
          aria-label="Преглед на снимка"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3"
          onClick={() => setViewImage(null)}
          onKeyDown={event => {
            if (event.key === "Escape") {
              setViewImage(null);
            }
          }}
        >

          <button
            autoFocus
            type="button"
            aria-label="Затвори снимката"
            onClick={() => setViewImage(null)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl text-[#14596a]"
          >
            ×
          </button>

          <img
            src={viewImage}
            alt="Снимка в пълен размер"
            onClick={event => event.stopPropagation()}
            className="max-h-[90dvh] max-w-full object-contain"
          />

        </div>

      )}


      <aside className={
        "overflow-hidden rounded-2xl border border-[#d9e7e9] bg-white " +
        (recipient ? "hidden md:block" : "block")
      }>

        <div className="flex items-center justify-between border-b border-[#d9e7e9] p-4">

          <h2 className="font-bold text-[#14596a]">
            Разговори
          </h2>

          {unread > 0 && (

            <span className="rounded-full bg-[#177f98] px-2.5 py-1 text-xs font-bold text-white">
              {unread}
            </span>

          )}

        </div>

        <div className="grid gap-2 p-3">

          <Link
            href="/forum/users"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white transition active:scale-95"
          >
            <span aria-hidden="true">＋</span>
            Ново съобщение
          </Link>

          {!recipient && error && (

            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>

          )}

          {loading && (

            <p className="p-3 text-sm text-[#60757b]">
              Зареждане...
            </p>

          )}

          {!loading && !conversations.length && (

            <p className="p-3 text-sm leading-relaxed text-[#60757b]">
              Все още нямаш разговори.
              Натисни „Ново съобщение“, намери
              потребител и започни личен разговор.
            </p>

          )}

          {conversations.map(item => {

            const personId = otherPerson(item);
            const person = profiles[personId];

            const unreadCount =
              Math.max(
                0,
                Number(item.unread_count ?? 0) || 0
              );

            const isUnread = unreadCount > 0;

            const ownLastMessage =
              item.last_message_sender_id === userId;

            const previewText =
              (item.last_message_body ?? "")
                .replace(/\s+/g, " ")
                .trim();

            return (

              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => chooseRecipient(personId)}
                className={
                  "flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors " +
                  (recipient === personId
                    ? "border-[#90c6ce] bg-[#e5f3f5]"
                    : isUnread
                      ? "border-[#b8dce2] bg-[#edf7f8]"
                      : "border-[#d9e7e9] bg-white hover:bg-[#edf5f6]")
                }
              >

                <ForumAvatar
                  userId={personId}
                  username={person?.username}
                  hasAvatar={!!person?.has_avatar}
                  editorialAvatarUrl={person?.editorial_avatar_url}
                  version={person?.updated_at}
                  size="small"
                />

                <span className="min-w-0 flex-1">

                  <span className="flex min-w-0 items-center justify-between gap-2">

                    <strong className={
                      "min-w-0 truncate text-sm " +
                      (isUnread
                        ? "font-bold text-[#123c48]"
                        : "font-semibold text-[#14596a]")
                    }>
                      {person?.username ?? "Потребител"}
                    </strong>

                    <span className={
                      "shrink-0 text-[11px] " +
                      (isUnread
                        ? "font-bold text-[#177f98]"
                        : "text-[#60757b]")
                    }>
                      {inboxTimeLabel(
                        item.last_message_created_at ??
                        item.last_message_at
                      )}
                    </span>

                  </span>

                  <span className="mt-1.5 flex min-w-0 items-center gap-1.5">

                    {ownLastMessage && (

                      <span
                        className={
                          "shrink-0 text-xs " +
                          (item.last_message_read_at
                            ? "text-[#177f98]"
                            : "text-[#82989d]")
                        }
                        title={
                          item.last_message_read_at
                            ? "Прочетено"
                            : "Изпратено"
                        }
                      >
                        {item.last_message_read_at
                          ? "✓✓"
                          : "✓"}
                      </span>

                    )}

                    {item.last_message_has_images && (

                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0 text-[#177f98]"
                        aria-hidden="true"
                      >
                        <rect
                          x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2"
                        />
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <path d="m21 15-5-5L5 21"/>
                      </svg>

                    )}

                    <span className={
                      "min-w-0 flex-1 truncate text-sm " +
                      (isUnread
                        ? "font-semibold text-[#173f48]"
                        : "text-[#60757b]")
                    }>

                      {ownLastMessage ? "Ти: " : ""}

                      {previewText ||
                        (item.last_message_has_images
                          ? "Прикачен файл"
                          : "Личен разговор")}

                    </span>

                    {isUnread && (

                      <span
                        className="flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#177f98] px-1.5 text-[11px] font-bold text-white"
                        aria-label={
                          unreadCount +
                          " непрочетени съобщения"
                        }
                      >
                        {unreadCount > 99
                          ? "99+"
                          : unreadCount}
                      </span>

                    )}

                  </span>

                </span>

              </button>

            );

          })}

          {moreConversations && (

            <button
              type="button"
              onClick={() => setInboxLimit(value => Math.min(100, value + 30))}
              className="p-3 text-sm font-bold text-[#177f98]"
            >
              Още разговори
            </button>

          )}

        </div>

      </aside>

      {recipient ? (

        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d9e7e9] bg-white">

          <header className="flex items-center gap-3 border-b border-[#d9e7e9] p-3 sm:p-4">

            <button
              type="button"
              disabled={busy}
              onClick={() => chooseRecipient(null)}
              aria-label="Към разговорите"
              className="rounded-lg p-2 text-xl font-bold text-[#177f98] md:hidden"
            >
              ←
            </button>

            <span className="flex min-w-0 flex-1 items-center gap-3">

              <ForumAvatar
                userId={recipient}
                username={currentProfile?.username}
                hasAvatar={!!currentProfile?.has_avatar}
                editorialAvatarUrl={currentProfile?.editorial_avatar_url}
                version={currentProfile?.updated_at}
              />

              <span className="min-w-0">

                <strong className="block truncate text-[#14596a]">
                  {currentProfile?.username ?? "Потребител"}
                </strong>

                <span className="text-xs text-[#60757b]">
                  {connected
                    ? "Личен разговор"
                    : "Свързване..."}
                </span>

              </span>

            </span>

            <div className="relative">

              <button
                type="button"
                aria-label="Настройки на разговора"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(value => !value)}
                className="rounded-lg px-3 py-2 font-bold text-[#14596a]"
              >
                •••
              </button>

              {menuOpen && (

                <div className="absolute right-0 top-full z-10 mt-2 w-52 rounded-xl border border-[#d9e7e9] bg-white p-2 shadow-lg">



                  {isEditorial ? (
                    <>
                      <p className="px-3 py-2 text-xs text-[#60757b]">
                        Разговор с редакционен профил
                      </p>
                      <button
                        type="button"
                        disabled={
                          busy ||
                          (
                            editorialClosed &&
                            !activeConversation?.ai_processing_allowed
                          )
                        }
                        onClick={() => void toggleEditorialConsent()}
                        className="block w-full rounded-lg p-3 text-left text-sm text-[#14596a] hover:bg-[#edf5f6]"
                      >
                        {activeConversation?.ai_processing_allowed
                          ? "Оттегли AI разрешението"
                          : "Разреши AI подпомагане"}
                      </button>
                      <button
                        type="button"
                        disabled={
                          busy ||
                          !editorialBlockReady
                        }
                        onClick={() => void toggleBlock()}
                        className="block w-full rounded-lg p-3 text-left text-sm text-red-700 hover:bg-red-50"
                      >
                        {editorialBlocked
                          ? "Отблокирай"
                          : "Блокирай"}
                      </button>
                      {!editorialClosed && (
                        <button
                          type="button"
                          disabled={busy || photoBusy || sendUncertain}
                          onClick={() => void closeEditorialConversation()}
                          className="block w-full rounded-lg p-3 text-left text-sm text-red-700 hover:bg-red-50"
                        >
                          Прекрати разговора
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleBlock()}
                      className="block w-full rounded-lg p-3 text-left text-sm text-red-700 hover:bg-red-50"
                    >
                      {blocked ? "Отблокирай" : "Блокирай"}
                    </button>
                  )}

                </div>

              )}

            </div>

          </header>

          <div
            ref={scrollBox}
            className="h-[50dvh] min-h-[220px] overflow-y-auto bg-[#f7fbfb] p-4 sm:h-[55vh]"
          >

            {moreHistory && (

              <button
                type="button"
                disabled={historyLoading}
                onClick={() => void loadOlder()}
                className="mx-auto mb-4 block rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#177f98]"
              >
                {historyLoading
                  ? "Зареждане..."
                  : "По-стари съобщения"}
              </button>

            )}

            {!messages.length && (

              <p className="mt-8 text-center text-sm text-[#60757b]">
                Започни разговор.
              </p>

            )}

            <div className="grid gap-3">

              {messages.map(item => {

                const own = item.sender_id === userId;

                return (

                  <div
                    key={item.id}
                    className={
                      "flex " +
                      (own ? "justify-end" : "justify-start")
                    }
                  >

                    <div className={
                      "min-w-0 max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 sm:min-w-0 max-w-[88%] sm:max-w-[75%] " +
                      (own
                        ? "rounded-br-sm bg-[#177f98] text-white"
                        : "rounded-bl-sm bg-[#e5eff1] text-[#173f48]")
                    }>


                      {!!item.body && (
                        <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed">
                          {item.body}
                        </p>
                      )}

                      {!!attachments[item.id]?.length && (

                        <div className="mt-2 flex w-full min-w-0 max-w-[340px] flex-col gap-2">

                          {attachments[item.id].map(photo => {

                            const url =
                              (isEditorial
                                ? "/api/forum/editorial-files/"
                                : "/api/forum/messages/media/") +
                              encodeURIComponent(photo.id);

                            if (
                              photo.attachment_kind === "document"
                            ) {

                              return (

                                <a
                                  key={photo.id}
                                  href={
                                    (isEditorial
                                      ? "/api/forum/editorial-files/"
                                      : "/api/forum/messages/documents/") +
                                    encodeURIComponent(photo.id)
                                  }
                                  download={
                                    photo.original_filename || "document"
                                  }
                                  onClick={event => {

                                    const native = (
                                      window as unknown as {
                                        SondiNativeDocument?: {
                                          postMessage: (value: string) => void;
                                        };
                                      }
                                    ).SondiNativeDocument;

                                    if (
                                      native &&
                                      typeof native.postMessage === "function"
                                    ) {

                                      event.preventDefault();

                                      native.postMessage(
                                        JSON.stringify({
                                          id: photo.id,
                                          filename:
                                            photo.original_filename || ""
                                        })
                                      );

                                    }

                                  }}
                                  data-clarity-mask="true"
                                  className="flex w-full min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-xl border border-[#cbdedf] bg-[#f5fafa] p-2.5 text-[#14596a]"
                                >

                                  <span
                                    aria-hidden="true"
                                    className="shrink-0 rounded-lg bg-[#dceff3] px-2 py-3 text-xs font-bold uppercase"
                                  >
                                    {photo.file_extension || "FILE"}
                                  </span>

                                  <span className="min-w-0 flex-1">

                                    <strong
                                      className="block truncate text-xs font-semibold"
                                      title={photo.original_filename || "Документ"}
                                    >
                                      {photo.original_filename || "Документ"}
                                    </strong>

                                    <span className="text-xs text-[#60757b]">
                                      {chatFileSize(photo.file_size)}
                                    </span>

                                  </span>

                                  <span
                                    className="shrink-0 text-xl"
                                    aria-label="Изтегли"
                                  >
                                    ↓
                                  </span>

                                </a>

                              );

                            }

                            return (

                              <button
                                key={photo.id}
                                type="button"
                                onClick={() => setViewImage(url)}
                                className="flex w-full min-w-0 max-w-full items-center justify-center overflow-hidden rounded-xl"
                                aria-label="Отвори снимката"
                              >

                                <img
                                  src={url}
                                  alt="Снимка в личния разговор"
                                  loading="lazy"
                                  width={photo.width}
                                  height={photo.height}
                                  className="h-auto max-h-[220px] w-auto max-w-full rounded-xl object-contain"
                                />

                              </button>

                            );

                          })}

                        </div>

                      )}


                      <p className={
                        "mt-1 text-right text-[11px] " +
                        (own
                          ? "text-[#d5edf1]"
                          : "text-[#60757b]")
                      }>
                        {item.ai_assisted && !own && (
                          <span className="mr-2">
                            AI подпомогнат отговор
                          </span>
                        )}
                        {dateLabel(item.created_at)}
                        {" · "}
                        {timeLabel(item.created_at)}
                        {own && (
                          <span
                            className="ml-1"
                            title={item.read_at
                              ? "Прочетено"
                              : "Изпратено"}
                          >
                            {item.read_at ? "✓✓" : "✓"}
                          </span>
                        )}
                      </p>

                      {!own && (

                        <div className="mt-1 flex justify-end">

                          <button
                            type="button"
                            disabled={
                              reportBusy ||
                              reportedMessages.has(item.id)
                            }
                            onClick={() => openReport(item)}
                            title={
                              reportedMessages.has(item.id)
                                ? "Вече си докладвал това съобщение"
                                : "Докладвай съобщението"
                            }
                            aria-label={
                              reportedMessages.has(item.id)
                                ? "Съобщението вече е докладвано"
                                : "Докладвай съобщението"
                            }
                            className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-[#60757b] hover:bg-white/70 hover:text-red-700 disabled:opacity-60"
                          >

                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M4 22V3"/>
                              <path d="M4 4c5-4 9 4 16 0v12c-7 4-11-4-16 0"/>
                            </svg>

                            {reportedMessages.has(item.id)
                              ? "Докладвано"
                              : "Докладвай"}

                          </button>

                        </div>

                      )}

                    </div>

                  </div>

                );

              })}

            </div>

          </div>


          {sendUncertain && (

            <div className="mx-3 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">

              <p className="text-sm font-bold text-amber-900">
                Изпращането не е потвърдено
              </p>

              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                Текстът и снимките са запазени.
                Повторната проверка няма да създаде
                второ копие на съобщението.
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={() => void send()}
                className="mt-3 rounded-lg bg-[#177f98] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"
              >
                {busy
                  ? "Проверка..."
                  : "Провери и изпрати"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={abandonUncertainSend}
                className="ml-2 mt-3 rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-bold text-amber-900 disabled:opacity-40"
              >
                Освободи черновата
              </button>

            </div>

          )}

          {reportNotice && (


            <p
              role="status"
              className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#edf7f8] p-3 text-sm text-[#14596a]"
            >

              <span>{reportNotice}</span>

              <button
                type="button"
                aria-label="Затвори известието"
                onClick={() => setReportNotice("")}
                className="font-bold text-[#177f98]"
              >
                ×
              </button>

            </p>

          )}

          {error && (

            <p
              role="alert"
              className="mx-3 mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>

          )}

          {isEditorial && !editorialBlockReady ? (
            <div className="p-4 text-center text-sm text-[#60757b]">
              Проверка на достъпа до разговора...
            </div>
          ) : isEditorial && editorialBlocked ? (
            <div className="p-4 text-center text-sm text-[#60757b]">
              Блокирал си този потребител.
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleBlock()}
                className="ml-2 font-bold text-[#177f98]"
              >
                Отблокирай
              </button>
            </div>
          ) : editorialClosed ? (
            <div className="p-4 text-center text-sm text-[#60757b]">
              Разговорът е затворен.
            </div>
          ) : blocked ? (

            <div className="p-4 text-center text-sm text-[#60757b]">
              Блокирал си този потребител.
            </div>

          ) : (

            <form
              className="border-t border-[#d9e7e9] p-3"
              onSubmit={event => {
                event.preventDefault();
                void send();
              }}
            >

              {emojiOpen && !sendUncertain && !busy && (

                <div className="mb-3 grid grid-cols-8 gap-1 rounded-xl bg-[#edf5f6] p-2">

                  {[
                    "😀","😃","😂","🙂","😉","😊","😍","🤩",
                    "🤔","🙄","😅","😢","😡","🤗","👍","👎",
                    "👏","🙌","🤝","🙏","💪","👌","❤️","💙",
                    "💧","🌊","🌍","🌱","☀️","☕","📍","👋"
                  ].map(emoji => (

                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {

                        const field = editor.current;

                        const start =
                          field?.selectionStart ?? body.length;

                        const end =
                          field?.selectionEnd ?? start;

                        const next =
                          body.slice(0, start) +
                          emoji +
                          body.slice(end);

                        if (next.length > 12000) return;

                        setBody(next);
                        setEmojiOpen(false);

                        requestAnimationFrame(() => {
                          field?.focus();
                          field?.setSelectionRange(
                            start + emoji.length,
                            start + emoji.length
                          );
                        });

                      }}
                      className="rounded-lg p-1 text-xl hover:bg-white"
                    >
                      {emoji}
                    </button>

                  ))}

                </div>

              )}


              {!!photos.length && (

                <div className="mb-3 flex flex-wrap gap-2 rounded-xl bg-[#f5fafa] p-2">

                  {photos.map(photo => (

                    <div
                      key={photo.key}
                      className={
                        "relative h-20 overflow-hidden rounded-lg border border-[#d9e7e9] " +
                        (photo.kind === "document"
                          ? "w-40 max-w-full"
                          : "w-20")
                      }
                    >

                      {photo.kind === "document" ? (

                        <div
                          data-clarity-mask="true"
                          className="flex h-full min-w-0 flex-col justify-center gap-1 bg-[#edf5f6] py-2 pl-2 pr-7 text-[#14596a]"
                        >

                          <strong className="text-xs uppercase">
                            {chatDocumentExtension(photo.file.name)}
                          </strong>

                          <span className="truncate text-[11px]">
                            {photo.file.name}
                          </span>

                          <span className="text-[10px]">
                            {chatFileSize(photo.file.size)}
                          </span>

                        </div>

                      ) : (

                        <img
                          src={photo.preview}
                          alt="Избрана снимка"
                          className="h-full w-full object-cover"
                        />

                      )}

                      <button
                        type="button"
                        disabled={busy || photoBusy || sendUncertain}
                        onClick={() => removePhoto(photo.key)}
                        aria-label="Премахни файла"
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-sm text-white"
                      >
                        ×
                      </button>

                    </div>

                  ))}

                </div>

              )}

              {photoBusy && (

                <p className="mb-2 text-xs text-[#60757b]">
                  Подготвяне на снимките...
                </p>

              )}

              {busy && !!photos.length && (

                <p className="mb-2 text-xs text-[#60757b]">
                  Изпращане на файловете...
                </p>

              )}

              {attachmentMenuOpen && !busy && !photoBusy && !sendUncertain && (

                <div
                  className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-2"
                  aria-label="Избор на прикачен файл"
                >

                  <button
                    type="button"
                    disabled={!currentProfile || photos.length >= MAX_CHAT_PHOTOS}
                    onClick={() => {
                      setAttachmentMenuOpen(false);
                      photoInput.current?.click();
                    }}
                    className="flex min-w-0 flex-col items-center gap-2 rounded-xl bg-white p-3 text-[#177f98] shadow-sm hover:bg-[#e5f5f8] disabled:opacity-40"
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="3"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <path d="m3 17 6-6 4 4 3-3 5 5"/>
                    </svg>
                    <strong className="text-sm">Галерия</strong>
                    <span className="text-[11px] text-[#60757b]">
                      Снимки
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!currentProfile || photos.length >= MAX_CHAT_PHOTOS}
                    onClick={() => {
                      setAttachmentMenuOpen(false);
                      documentInput.current?.click();
                    }}
                    className="flex min-w-0 flex-col items-center gap-2 rounded-xl bg-white p-3 text-[#177f98] shadow-sm hover:bg-[#e5f5f8] disabled:opacity-40"
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v2"/>
                      <path d="M3 8h19l-3 12H3Z"/>
                    </svg>
                    <strong className="text-sm">Файлове</strong>
                    <span className="text-[11px] text-[#60757b]">
                      PDF, DAT и други
                    </span>
                  </button>

                  <div className="col-span-2 text-center text-[11px] text-[#60757b]">
                    {photos.length} / {MAX_CHAT_PHOTOS} прикачени файла
                  </div>

                </div>

              )}

<input
                ref={photoInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={event => {

                  const files = Array.from(
                    event.currentTarget.files ?? []
                  );

                  const input = event.currentTarget;

                  if (files.length) {

                    void addPhotos(files).finally(() => {
                      input.value = "";
                    });

                  } else {

                    input.value = "";

                    setError(
                      "Не е получена снимка от устройството. Опитай отново."
                    );

                  }

                }}
              />

              <input
                ref={documentInput}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.dat,.kml,.kmz,.gpx,.geojson"
                multiple
                hidden
                onChange={event => {

                  const files = Array.from(
                    event.currentTarget.files ?? []
                  );

                  const input = event.currentTarget;

                  if (files.length) {

                    void addPhotos(files).finally(() => {
                      input.value = "";
                    });

                  } else {

                    input.value = "";

                    setError(
                      "Не е получен файл от устройството. Опитай отново."
                    );

                  }

                }}
              />

              <div className="flex items-end gap-2">

                <button
                  type="button"
                  disabled={
                    busy ||
                    photoBusy ||
                    sendUncertain ||
                    !currentProfile ||
                    photos.length >= MAX_CHAT_PHOTOS
                  }
                  onClick={() => {
                    setEmojiOpen(false);
                    setAttachmentMenuOpen(value => !value);
                  }}
                  aria-expanded={attachmentMenuOpen}
                  title="Прикачи снимки и файлове"
                  aria-label="Прикачи снимки и файлове"
                  className="shrink-0 rounded-xl bg-[#edf5f6] p-2.5 text-[#177f98] disabled:opacity-40"
                >

                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m21 11.5-9 9a5.5 5.5 0 0 1-7.8-7.8L15 1.9a3.7 3.7 0 0 1 5.2 5.2L9.4 17.9a1.8 1.8 0 0 1-2.6-2.6l9-9"/>
                  </svg>

                </button>


                <button
                  type="button"
                  disabled={busy || sendUncertain}
                  onClick={() => {
                    setAttachmentMenuOpen(false);
                    setEmojiOpen(value => !value);
                  }}
                  aria-label="Емотиконки"
                  className="rounded-xl bg-[#edf5f6] p-3 text-xl text-[#177f98]"
                >
                  ☺
                </button>

                <textarea
                  ref={editor}
                  value={body}
                  onChange={event => setBody(event.target.value)}
                  disabled={busy || sendUncertain || !currentProfile}
                  rows={2}
                  maxLength={12000}
                  placeholder="Напиши съобщение..."
                  aria-label="Лично съобщение"
                  className="min-w-0 flex-1 resize-none rounded-xl border border-[#cbdedf] p-3 text-[16px] leading-relaxed text-[#173f48]"
                  onKeyDown={event => {

                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {

                      event.preventDefault();

                      if (!busy && !photoBusy && (body.trim() || photos.length)) {
                        event.currentTarget.form?.requestSubmit();
                      }

                    }

                  }}
                />

                <button
                  type="submit"
                  disabled={
                    busy ||
                    photoBusy ||
                    (
                      !sendUncertain &&
                      (
                        (!body.trim() && !photos.length) ||
                        !currentProfile
                      )
                    )
                  }
                  title="Изпрати"
                  aria-label="Изпрати съобщение"
                  className="rounded-xl bg-[#177f98] p-3.5 text-white disabled:opacity-40"
                >

                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m22 2-7 20-4-9-9-4Z"/>
                    <path d="M22 2 11 13"/>
                  </svg>

                </button>

              </div>

            </form>

          )}

        </section>

      ) : (

        <section className="hidden min-h-[420px] items-center justify-center rounded-2xl border border-[#d9e7e9] bg-white p-8 text-center md:flex">

          <div>

            <div className="text-5xl">💬</div>

            <h2 className="mt-4 text-xl font-bold text-[#14596a]">
              Твоите лични разговори
            </h2>

            <p className="mt-2 text-[#60757b]">
              Избери разговор от списъка.
            </p>

          </div>

        </section>

      )}

    </div>

  );

}