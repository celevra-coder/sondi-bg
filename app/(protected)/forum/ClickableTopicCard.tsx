"use client";

import {
  useEffect,
  useRef,
  useTransition,
  type MouseEvent,
  type ReactNode
} from "react";

import { useRouter } from "next/navigation";

export default function ClickableTopicCard({
  href,
  children
}: {
  href: string;
  children: ReactNode;
}) {

  const router = useRouter();
  const lock = useRef(false);

  const [pending, startTransition] =
    useTransition();

  useEffect(() => {
    if (!pending) {
      lock.current = false;
    }
  }, [pending]);

  function openTopic(
    event: MouseEvent<HTMLElement>
  ) {

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    const target = event.target;

    if (!(target instanceof Element)) return;

    if (
      target.closest(
        "a, button, input, textarea, select, " +
        "label, summary, [role='button'], " +
        "[contenteditable='true'], " +
        "[data-no-card-navigation]"
      )
    ) return;

    if (
      window.getSelection()?.toString().trim()
    ) return;

    if (lock.current || pending) return;

    lock.current = true;

    startTransition(() => {
      router.push(href);
    });
  }

  return (

    <article
      onClick={openTopic}
      aria-busy={pending}
      className={
        "sondi-topic-card relative border-b " +
        "border-[#e6eeee] p-5 last:border-0 " +
        (pending ? "sondi-topic-pending" : "")
      }
    >

      {children}

      {pending && (

        <div
          role="status"
          className="mt-3 flex items-center gap-2 text-xs font-bold text-[#177f98]"
        >

          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-[#dceff2] border-t-[#177f98]"
          />

          Отваряме темата...

        </div>

      )}

    </article>

  );
}