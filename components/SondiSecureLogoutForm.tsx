"use client";

import {
  useRef,
  useState,
  type ReactNode,
  type ComponentProps
} from "react";

import {
  prepareMobilePushLogout
} from "@/lib/sondi-mobile-push-logout";

type Props = Omit<
  ComponentProps<"form">,
  "action" | "onSubmit"
> & {
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
};

export default function SondiSecureLogoutForm({
  action,
  children,
  ...props
}: Props) {

  const approved = useRef(false);
  const running = useRef(false);
  const [error, setError] = useState(false);

  return (
    <form
      {...props}
      action={action}
      onSubmit={async event => {

        if (approved.current) {
          approved.current = false;
          return;
        }

        let nativeMobile = false;

        try {
          nativeMobile = Boolean(
            ((window.top || window) as any).SondiNativePush
          );
        } catch {
          nativeMobile = false;
        }

        if (!nativeMobile) return;

        event.preventDefault();

        if (running.current) return;

        const form = event.currentTarget;

        running.current = true;
        setError(false);

        try {

          await prepareMobilePushLogout();

          approved.current = true;
          form.requestSubmit();

        } catch {

          approved.current = false;
          setError(true);

        } finally {
          running.current = false;
        }
      }}
    >
      {children}

      {error && (
        <span role="alert" className="text-xs text-red-600">
          Неуспешен изход. Опитайте отново.
        </span>
      )}
    </form>
  );
}