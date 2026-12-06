import UserChatLink from "./UserChatLink";
import type {
  EditorialPublicProfile
} from "@/lib/sondi-forum-editorial-public";

type Props = {
  profile?: EditorialPublicProfile | null;
  compact?: boolean;
  showAvatar?: boolean;
  linkProfile?: boolean;
  compactIdentity?: boolean;
  publicationMode?: "manual" | "scheduled";
};

const AVATAR =
  /^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export default function EditorialAuthor({
  profile,
  compact = false,
  showAvatar = true,
  compactIdentity = false,
  publicationMode
}: Props) {

  const username =
    profile?.username || "Редакционен участник";

  const avatar =
    profile?.avatar_url &&
    AVATAR.test(profile.avatar_url)
      ? profile.avatar_url
      : null;

  const initial =
    Array.from(username.trim())[0]
      ?.toUpperCase() || "Р";

  const size =
    compact
      ? "h-7 w-7"
      : "h-10 w-10";

  return (
    <span className="inline-flex max-w-full items-center gap-2">

      {showAvatar && (
        <span
          className={`${size} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e6f3f5] text-sm font-bold text-[#14596a]`}
        >

          {avatar ? (
            <img
              src={avatar}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span aria-hidden="true">
              {initial}
            </span>
          )}

        </span>
      )}

      <span className="min-w-0">

        <span
          className={
            compact
              ? "block break-words text-xs font-semibold text-[#14596a]"
              : "block break-words text-sm font-bold text-[#14596a]"
          }
        >
          {username}
          {compactIdentity && (
            <span className="ml-1 inline-flex items-center gap-1 align-middle text-[10px] font-medium text-slate-500">

              {publicationMode !== "manual" && (
                <span title="Автоматично или непотвърдено публикуване">
                  AI
                </span>
              )}
            </span>
          )}
        </span>

        {!compactIdentity && (
          <span className="block text-[10px] leading-tight text-slate-500">
            Виртуален редакционен участник
          </span>
        )}

      </span>

      {compactIdentity && profile?.id && (
        <UserChatLink
          userId={profile.id}
          editorial
        />
      )}

    </span>
  );
}