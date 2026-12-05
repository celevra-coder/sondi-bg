
import Link from "next/link";

export default function UserChatLink({
  userId,
  currentUserId,
  expanded = false,
  editorial = false
}: {
  userId?: string | null;
  currentUserId?: string | null;
  expanded?: boolean;
  editorial?: boolean;
}) {

  if (!userId || (!editorial && userId === currentUserId)) {
    return null;
  }

  return (
    <Link
      href={
        (editorial
          ? "/forum/editorial-messages?persona="
          : "/forum/messages?to=") +
        encodeURIComponent(userId)
      }
      title={editorial ? "Разговор с виртуален редакционен участник" : "Изпрати лично съобщение"}
      aria-label={editorial ? "Разговор с виртуален редакционен участник" : "Изпрати лично съобщение"}
      className={
        expanded
          ? "flex w-full items-center justify-center gap-2 rounded-xl bg-[#177f98] px-4 py-3 font-bold text-white"
          : "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e5f3f5] text-[#177f98] hover:bg-[#cce7eb]"
      }
    >
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z"/>
        <path d="M8 10h8M8 14h5"/>
      </svg>

      {expanded && "Изпрати лично съобщение"}

    </Link>
  );
}
