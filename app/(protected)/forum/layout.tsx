import type { ReactNode } from "react";
import "./forum-interactions.css";

export default function ForumLayout({
  children
}: {
  children: ReactNode;
}) {

  return (
    <div className="sondi-forum-ui">
      {children}
    </div>
  );
}