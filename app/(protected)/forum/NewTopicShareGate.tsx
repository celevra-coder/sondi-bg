import type { ReactNode } from "react";

import { createClient } from "@/lib/supabase-server";

import NewTopicShareComposer
  from "./NewTopicShareComposer";

export default async function NewTopicShareGate({
  children,
}: {
  children: ReactNode;
}) {

  const supabase = await createClient();

  const { data } = await supabase
    .from("forum_categories")
    .select("id,name,parent_id")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");

  const categories = data ?? [];

  const activeIds = new Set(
    categories.map((item) => item.id)
  );

  return (
    <NewTopicShareComposer
      categories={
        categories.filter(
          (item) =>
            !item.parent_id ||
            activeIds.has(item.parent_id)
        )
      }
    >
      {children}
    </NewTopicShareComposer>
  );
}