"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { toggleForumLike } from "./actions";

type Props = {
  topicId: string;
  targetId: string;
  targetType: "topic" | "post";
  count: number;
  liked: boolean;
  authenticated: boolean;
};

function SubmitLike({
  count,
  liked,
}: {
  count: number;
  liked: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-pressed={liked}
      aria-label={
        liked
          ? "Премахни харесването"
          : "Харесай публикацията"
      }
      className={
        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 " +
        (
          liked
            ? "border-[#177f98] bg-[#177f98] text-white"
            : "border-[#d9e7e9] bg-[#f5fafa] text-[#14596a] hover:border-[#177f98]"
        )
      }
    >
      <span aria-hidden="true">👍</span>
      <span>{liked ? "Харесано" : "Харесвам"}</span>
      <span>{count}</span>
    </button>
  );
}

export default function LikeButton(props: Props) {
  if (!props.authenticated) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 rounded-full border border-[#d9e7e9] bg-[#f5fafa] px-4 py-2 text-sm font-semibold text-[#14596a]"
      >
        👍 Харесвам {props.count}
      </Link>
    );
  }

  return (
    <form action={toggleForumLike}>
      <input type="hidden" name="topic_id" value={props.topicId} />
      <input type="hidden" name="target_id" value={props.targetId} />
      <input type="hidden" name="target_type" value={props.targetType} />
      <input type="hidden" name="desired" value={props.liked ? "0" : "1"} />

      <SubmitLike count={props.count} liked={props.liked} />
    </form>
  );
}