import EditorialWorkspace from "./EditorialWorkspace";
import EditorialInboxAlert from "@/components/EditorialInboxAlert";

import EditorialRuntime from "./EditorialRuntime";
import type { Metadata } from "next";
import EditorialSettings from "./EditorialSettings";
import PersonaRegistry from "./PersonaRegistry";
import PersonaGeneration from "./PersonaGeneration";
import EditorialDrafts from "./EditorialDrafts";
import EditorialDraftGeneration from "./EditorialDraftGeneration";
import EditorialCommentGeneration from "./EditorialCommentGeneration";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Форумни персонажи | SONDI.BG",
  robots: { index: false, follow: false }
};

export default async function ForumPersonasPage() {
  const supabase = await createClient();
  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) notFound();

  const db = createAdminClient();

  const verified = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) notFound();

  const [settings, personas, active, drafts, registry, proposals] =
    await Promise.all([
      db.from("forum_editorial_settings")
        .select("*").eq("id", 1).single(),

      db.from("forum_editorial_personas")
        .select("id", { count: "exact", head: true }),

      db.from("forum_editorial_personas")
        .select("id", { count: "exact", head: true })
        .eq("enabled", true),

      db.from("forum_editorial_drafts")
        .select("id", { count: "exact", head: true }),

      db.from("forum_editorial_personas")
        .select("id,username,avatar_url,bio,enabled,operation_mode,public_identity,daily_topic_limit,daily_comment_limit,personality,writing_style,interests,knowledge_level")
        .order("created_at", { ascending: false })
        .limit(100),

      db.from("forum_editorial_persona_proposals")
        .select("id,username,avatar_url,bio,personality,writing_style,interests,knowledge_level,status,created_at")
        .order("created_at", { ascending: false })
        .limit(50)
    ]);

  const failed =
    settings.error || personas.error ||
    active.error || drafts.error || registry.error || proposals.error;

  const cfg = settings.data;

  const dayFormatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  const todayKey = dayFormatter.format(new Date());

  const midnightCandidates = ["+02:00", "+03:00"]
    .map(offset =>
      new Date(todayKey + "T00:00:00" + offset)
    )
    .filter(date =>
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Europe/Sofia",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).format(date) === todayKey + " 00:00"
    );

  const dayStart =
    midnightCandidates.length === 1
      ? midnightCandidates[0].toISOString()
      : null;

  const [
    runtimeDrafts,
    publicationHistory,
    todayTopicCount,
    todayCommentCount
  ] = await Promise.all([

    db.from("forum_editorial_drafts")
      .select("id,persona_id,content_type,title,body,status,scheduled_at,published_at,last_error")
      .eq("status", "approved")
      .is("published_at", null)
      .order("scheduled_at", {
        ascending: true,
        nullsFirst: false
      })
      .limit(200),

    db.from("forum_editorial_publication_log")
      .select("id,persona_id,content_type,publication_mode,topic_id,post_id,published_at")
      .order("published_at", { ascending: false })
      .limit(50),

    dayStart
      ? db.from("forum_editorial_publication_log")
          .select("id", { count: "exact", head: true })
          .eq("content_type", "topic")
          .gte("published_at", dayStart)
      : Promise.resolve({ count: null, error: true }),

    dayStart
      ? db.from("forum_editorial_publication_log")
          .select("id", { count: "exact", head: true })
          .eq("content_type", "comment")
          .gte("published_at", dayStart)
      : Promise.resolve({ count: null, error: true })
  ]);

  const runtimeError =
    runtimeDrafts.error ||
    publicationHistory.error ||
    todayTopicCount.error ||
    todayCommentCount.error ||
    registry.error;

  const [topicDrafts, commentDrafts, categoryRows, topicRows] =
    await Promise.all([

      db.from("forum_editorial_drafts")
        .select("id,persona_id,content_type,category_id,topic_id,reply_to_post_id,title,body,editorial_notes,status,ai_generated,created_at,published_at,scheduled_at,last_error")
        .eq("content_type","topic")
        .order("published_at",{ascending:false,nullsFirst:true})
        .order("created_at",{ascending:false})
        .limit(200),

      db.from("forum_editorial_drafts")
        .select("id,persona_id,content_type,category_id,topic_id,reply_to_post_id,title,body,editorial_notes,status,ai_generated,created_at,published_at,scheduled_at,last_error")
        .eq("content_type","comment")
        .order("published_at",{ascending:false,nullsFirst:true})
        .order("created_at",{ascending:false})
        .limit(200),

      supabase.from("forum_categories")
        .select("*")
        .eq("is_active", true)
        .limit(200),

      supabase.from("forum_topics")
        .select("id,title")
        .eq("status", "published")
        .eq("is_locked", false)
        .order("created_at", { ascending: false })
        .limit(200)
    ]);

  const draftCategories = (categoryRows.data ?? [])
    .map(row => ({
      id: String(row.id),
      title: String(
        row.title ?? row.name ?? row.slug ?? row.id
      )
    }));

  const draftDataError =
    topicDrafts.error ||
    commentDrafts.error ||
    categoryRows.error ||
    topicRows.error ||
    registry.error;

  const cards = [
    {
      label: "Общо персонажи",
      value: personas.count ?? "—"
    },
    {
      label: "Активни персонажи",
      value: active.count ?? "—"
    },
    {
      label: "Редакционни чернови",
      value: drafts.count ?? "—"
    },
    {
      label: "Автоматизация",
      value: cfg
        ? (cfg.automation_enabled ? "Включена" : "Изключена")
        : "—"
    }
  ];



  return (
    <main
      data-clarity-mask="true"
      className="min-h-screen bg-[#f2f8f8] px-4 py-8"
    >
      <EditorialInboxAlert />

      <div className="mx-auto mb-4 max-w-6xl">
        <a
          href="/admin/forum-avatars"
          className="inline-flex items-center gap-2 rounded-xl border border-[#cbdedf] bg-white px-4 py-3 text-sm font-bold text-[#14596a] shadow-sm hover:bg-[#e5f2f4]"
        >
          🎨 Библиотека с аватари
        </a>
      </div>

      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          prefetch={false}
          className="mb-5 inline-block font-bold text-[#177f98]"
        >
          ← Административен център
        </Link>

        <header className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-8 text-white">
          <div className="text-xs font-bold tracking-widest">
            SONDI.BG / FORUM EDITORIAL
          </div>

          <h1 className="mt-3 text-3xl font-bold">
            Форумни персонажи
          </h1>

          <p className="mt-3 text-sm text-[#d9eef2]">
            Управление на виртуални редакционни участници,
            съдържание и автоматизация.
          </p>
        </header>

        {failed && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            Част от данните не могат да бъдат заредени.
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(card => (
            <div
              key={card.label}
              className="rounded-2xl border border-[#d9e7e9] bg-white p-5"
            >
              <div className="text-sm text-[#60757b]">
                {card.label}
              </div>

              <div className="mt-2 text-2xl font-bold text-[#14596a]">
                {card.value}
              </div>
            </div>
          ))}
        </div>

        <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6">
          <h2 className="text-xl font-bold text-[#14596a]">
            Текущи настройки
          </h2>

          {cfg ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <div className="text-sm">Модул</div>
                <strong>
                  {cfg.enabled ? "Включен" : "Изключен"}
                </strong>
              </div>
              <div>
                <div className="text-sm">Дневен лимит за теми</div>
                <strong>{cfg.daily_topic_limit}</strong>
              </div>
              <div>
                <div className="text-sm">Дневен лимит за коментари</div>
                <strong>{cfg.daily_comment_limit}</strong>
              </div>
              <div>
                <div className="text-sm">Дневен AI бюджет</div>
                <strong>{cfg.daily_ai_budget_eur} EUR</strong>
              </div>
            </div>
          ) : (
            <p className="mt-3">Настройките не са достъпни.</p>
          )}
        </section>

        <EditorialWorkspace

          topics={
            <>
              {cfg && !draftDataError ? (
                <>
                  <EditorialDraftGeneration
                    personas={registry.data ?? []}
                    categories={draftCategories}
                    dailyBudget={Number(cfg.daily_ai_budget_eur)}
                  />

                  <EditorialDrafts
                    contentType="topic"
                    personas={registry.data ?? []}
                    categories={draftCategories}
                    topics={topicRows.data ?? []}
                    drafts={topicDrafts.data ?? []}
                    enabled={cfg.enabled===true}
                    automationEnabled={cfg.automation_enabled===true}
                  />
                </>
              ) : (
                <p className="mt-5 text-red-700">
                  Данните за темите не са достъпни.
                </p>
              )}
            </>
          }

          comments={
            <>
              {cfg && !draftDataError ? (
                <>
                  <EditorialCommentGeneration
                    personas={registry.data ?? []}
                    topics={topicRows.data ?? []}
                    dailyBudget={Number(cfg.daily_ai_budget_eur)}
                  />

                  <EditorialDrafts
                    contentType="comment"
                    personas={registry.data ?? []}
                    categories={draftCategories}
                    topics={topicRows.data ?? []}
                    drafts={commentDrafts.data ?? []}
                    enabled={cfg.enabled===true}
                    automationEnabled={cfg.automation_enabled===true}
                  />
                </>
              ) : (
                <p className="mt-5 text-red-700">
                  Данните за коментарите не са достъпни.
                </p>
              )}
            </>
          }

          schedule={
            <>
              {cfg && (
                <EditorialRuntime
                  enabled={cfg.enabled===true}
                  automationEnabled={cfg.automation_enabled===true}
                  topicLimit={Number(cfg.daily_topic_limit)}
                  commentLimit={Number(cfg.daily_comment_limit)}
                  todayTopics={todayTopicCount.count ?? 0}
                  todayComments={todayCommentCount.count ?? 0}
                  personas={registry.data ?? []}
                  drafts={runtimeDrafts.data ?? []}
                  publications={publicationHistory.data ?? []}
                />
              )}

              {runtimeError && (
                <p className="mt-4 text-red-700">
                  Част от данните за графика не са достъпни.
                </p>
              )}
            </>
          }

          personas={
            <>
              {cfg && !proposals.error && (
                <PersonaGeneration
                  proposals={proposals.data ?? []}
                  batchSize={Number(cfg.ai_batch_size)}
                  dailyBudget={Number(cfg.daily_ai_budget_eur)}
                  model={String(cfg.ai_model)}
                />
              )}

              {proposals.error && (
                <p className="mt-4 text-red-700">
                  AI предложенията не могат да бъдат заредени.
                </p>
              )}

              {!registry.error ? (
                <PersonaRegistry personas={registry.data ?? []}/>
              ) : (
                <p className="mt-4 text-red-700">
                  Регистърът не може да бъде зареден.
                </p>
              )}
            </>
          }

          settings={
            <>
              {cfg && (
                <EditorialSettings
                  settings={{
                    daily_topic_limit:cfg.daily_topic_limit,
                    daily_comment_limit:cfg.daily_comment_limit,
                    daily_ai_budget_eur:Number(cfg.daily_ai_budget_eur)
                  }}
                />
              )}
            </>
          }

        />

        <p className="mt-4 text-xs text-slate-500">
          До 200 записа от всеки тип, с приоритет на непубликуваните.
        </p>
      </div>
    </main>
  );
}