import EditorialAuthor from "../../EditorialAuthor";
import { loadEditorialPublicProfiles, loadEditorialPublicationModes } from "@/lib/sondi-forum-editorial-public";
import MessageBell from "@/app/(protected)/forum/MessageBell";
import UserChatLink from "@/app/(protected)/forum/UserChatLink";
import {
  forumMetadata,
  forumCanonical,
  forumDescription,
  forumPageNumber,
  loadPublicForumTopic,
  createPublicForumClient,
  safeForumJsonLd,
} from "@/lib/sondi-forum-seo";

// SONDI_SHARE_COMPOSER_V1
import Link from "next/link";
import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";
import SondiAdSlot from "@/components/SondiAdSlot";
import ShareComposer from "../../ShareComposer";
import ForumAvatar from "../../ForumAvatar";
import MediaGallery from "../../MediaGallery";
import SharedContentCard from "../../SharedContentCard";
import {
  loadPublicForumShares,
} from "@/lib/sondi-forum-shared-content";
import { loadForumAttachments } from "@/lib/sondi-forum-media-reader";
import LikeButton from "../../LikeButton";
import SocialActions from "../../SocialActions";
import ContentControls from "../../ContentControls";
import NotificationBell from "../../NotificationBell";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createForumPost } from "../../actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; page?: string; reported?: string }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
  searchParams,
}: Props) {

  const { id } = await params;
  const query = await searchParams;

  const topic =
    await loadPublicForumTopic(id);

  if (!topic) {

    return {
      title: "На лафче | SONDI.BG",
      robots: {
        index: false,
        follow: false,
      },
    };

  }

  const page =
    forumPageNumber(query.page);

  let validPage = true;

  if (page > 1) {

    const client = createPublicForumClient();

    const posts = await client
      .from("forum_posts")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("topic_id", topic.id)
      .eq("status", "published");

    if (posts.error) {
      throw new Error("FORUM_TOPIC_SEO_COUNT_FAILED");
    }

    validPage =
      (posts.count ?? 0) > (page - 1) * 50;

  }

  return forumMetadata(
    topic.title +
      (page > 1 ? " – страница " + page : "") +
      " | На лафче – форум SONDI.BG",

    forumDescription(topic.body),

    forumCanonical(
      "/forum/topic/" + topic.id,
      page
    ),

    validPage &&
      !query.error &&
      !query.reported
  );

}

export default async function ForumTopicPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const query = await searchParams;

  if (!uuidPattern.test(id)) notFound();

  const rawPage = Number(query.page || 1);
  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const supabase = await createClient();

  const { data: topic, error } = await supabase
    .from("forum_topics")
    .select(
      "id,title,body,author_id,editorial_persona_id,created_at,updated_at,is_locked,is_pinned,author:forum_profiles(user_id,username,has_avatar,updated_at),category:forum_categories!inner(name,slug,is_active)"
    )
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error("FORUM_TOPIC_LOAD_FAILED");
  if (!topic) notFound();

  const category = Array.isArray(topic.category)
    ? topic.category[0]
    : topic.category;

  const author = Array.isArray(topic.author)
    ? topic.author[0]
    : topic.author;

  if (
    !category ||
    !category.is_active ||
    !(await loadPublicForumTopic(id))
  ) notFound();

  const [posts, auth] = await Promise.all([
    supabase
      .from("forum_posts")
      .select(
        "id,body,author_id,editorial_persona_id,created_at,reply_to_post_id,author:forum_profiles(user_id,username,has_avatar,updated_at)",
        { count: "exact" }
      )
      .eq("topic_id", id)
      .eq("status", "published")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range((page - 1) * 50, page * 50 - 1),

    supabase.auth.getUser(),
  ]);

  const user = auth.data.user;

  const adminResult = user
    ? await supabase.rpc("forum_is_admin")
    : null;

  const isAdmin =
    !adminResult?.error &&
    adminResult?.data === true;

  const identity = user
    ? await supabase
        .from("forum_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle()
    : null;

  const hasIdentity = !!identity?.data;

  const pagePosts = posts.data ?? [];

  const parentIds = Array.from(
    new Set(
      pagePosts
        .map((post) => post.reply_to_post_id)
        .filter(
          (value): value is string =>
            typeof value === "string" &&
            uuidPattern.test(value)
        )
    )
  );

  // Use the anonymous public reader even for administrators.
  // Hidden/deleted parent content must not leak into quotations.

  const parentResult = parentIds.length
    ? await createPublicForumClient()
        .from("forum_posts")
        .select(
          "id,body,editorial_persona_id,author:forum_profiles(username)"
        )
        .eq("topic_id", id)
        .eq("status", "published")
        .in("id", parentIds)
    : null;

  const editorialModes = await loadEditorialPublicationModes(
    [topic.id]
  );

  const editorialProfiles =
    await loadEditorialPublicProfiles([
      topic.editorial_persona_id,
      ...pagePosts.map(post => post.editorial_persona_id),
      ...(parentResult?.data ?? []).map(
        post => post.editorial_persona_id
      )
    ]);

  const editorialTopicProfile =
    topic.editorial_persona_id
      ? editorialProfiles.get(topic.editorial_persona_id)
      : undefined;

  const editorialName = (id: string) =>
    (editorialProfiles.get(id)?.username ??
      "Редакционен участник") +
    " (виртуален редакционен участник)";

  const quoteMap = new Map(
    (parentResult?.data ?? []).map(
      (post) => [post.id, post]
    )
  );

  // Preserve the existing chronological pagination.
  // Group replies directly below their parent on this page.

  const pageIds = new Set(
    pagePosts.map((post) => post.id)
  );

  const children = new Map<
    string,
    typeof pagePosts
  >();

  for (const post of pagePosts) {

    const parentId = post.reply_to_post_id;

    if (
      parentId &&
      pageIds.has(parentId) &&
      quoteMap.has(parentId)
    ) {

      const list = children.get(parentId) ?? [];

      list.push(post);

      children.set(parentId, list);

    }

  }

  const orderedPosts: typeof pagePosts = [];

  const visited = new Set<string>();

  const replyDepth = new Map<string, number>();

  function visit(
    post: (typeof pagePosts)[number],
    depth: number
  ) {

    if (visited.has(post.id)) return;

    visited.add(post.id);

    replyDepth.set(
      post.id,
      Math.min(depth, 2)
    );

    orderedPosts.push(post);

    for (const child of children.get(post.id) ?? []) {
      visit(child, depth + 1);
    }

  }

  for (const post of pagePosts) {

    if (
      !post.reply_to_post_id ||
      !pageIds.has(post.reply_to_post_id) ||
      !quoteMap.has(post.reply_to_post_id)
    ) {
      visit(post, 0);
    }

  }

  for (const post of pagePosts) {
    visit(post, 0);
  }

  const identityDestination =
    "/forum/topic/" + id +
    (page > 1 ? "?page=" + page : "");

  const sharedContent =
    await loadPublicForumShares(
      id,
      (posts.data ?? []).map((post) => post.id)
    );

  const media = await loadForumAttachments(
    id,
    (posts.data ?? []).map((post) => post.id)
  );

  const reactions = await supabase.rpc(
    "forum_reaction_summary_page",
    {
      p_topic_id: id,
      p_post_ids:
        (posts.data ?? []).map((post) => post.id),
    }
  );

  type ReactionSummary = {
    content_type: string;
    content_id: string;
    likes_count: number;
    liked_by_me: boolean;
  };

  const reactionRows =
    (reactions.data ?? []) as ReactionSummary[];

  const reactionMap = new Map(
    reactionRows.map((row) => [
      row.content_id,
      row,
    ])
  );

  const topicReaction = reactionMap.get(id);

  // SONDI_PUBLIC_DISCUSSION_JSONLD_V1

  const discussionUrl =
    forumCanonical("/forum/topic/" + topic.id);

  const currentPageUrl =
    forumCanonical("/forum/topic/" + topic.id, page);

  const discussionJsonLd =
    page === 1 &&
    !query.error &&
    !query.reported &&
    !posts.error &&
    !topic.editorial_persona_id &&
    !!author?.username
      ? {
          "@context": "https://schema.org",
          "@type": "DiscussionForumPosting",

          "@id": discussionUrl + "#discussion",

          url: discussionUrl,

          mainEntityOfPage: currentPageUrl,

          headline: topic.title,

          text: topic.body,

          datePublished: topic.created_at,

          dateModified:
            topic.updated_at || topic.created_at,

          author: {
            "@type": "Person",
            name: author.username,
          },

          comment: (posts.data ?? [])
            .flatMap((post) => {

              const postAuthor =
                Array.isArray(post.author)
                  ? post.author[0]
                  : post.author;

              if (post.editorial_persona_id || !postAuthor?.username) {
                return [];
              }

              return [{
                "@type": "Comment",
                url: currentPageUrl + "#post-" + post.id,
                text: post.body,
                datePublished: post.created_at,
                author: {
                  "@type": "Person",
                  name: postAuthor.username,
                },
              }];

            }),
        }
      : null;

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-4xl">

        {discussionJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: safeForumJsonLd(discussionJsonLd),
            }}
          />
        )}

        {user && (
          <div className="mb-4 flex justify-end">
            <div className="flex flex-wrap items-center justify-end gap-2">
  <MessageBell />
  <NotificationBell />
</div>
          </div>
        )}

        <Link
          href={"/forum/category/" + category.slug}
          className="font-bold text-[#177f98]"
        >
          ← {category.name}
        </Link>

        <article className="mt-5 rounded-3xl border border-[#d9e7e9] bg-white p-7 shadow-sm">
          <h1 className="break-words text-2xl font-bold text-[#123c48] md:text-3xl">
            {topic.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#60757b]">


      {topic.editorial_persona_id ? (
  <EditorialAuthor profile={editorialTopicProfile} compactIdentity publicationMode={editorialModes.get(topic.id)} />
) : (
  <>
{author?.user_id ? (
        <Link
          href={"/forum/user/" + author.user_id}
          aria-label={"Профил на " + author.username}
          className="shrink-0 rounded-full"
        >
          <ForumAvatar
              userId={author?.user_id}
              username={author?.username}
              hasAvatar={!!author?.has_avatar}
              version={author?.updated_at}
            />
        </Link>
      ) : (
        <ForumAvatar
              userId={author?.user_id}
              username={author?.username}
              hasAvatar={!!author?.has_avatar}
              version={author?.updated_at}
            />
      )}

            <strong className="text-[#14596a]">

      <span className="inline-flex flex-wrap items-center gap-2">
        {author?.user_id ? (
          <Link
            href={"/forum/user/" + author.user_id}
            className="hover:underline"
          >
            {author.username}
          </Link>
        ) : "Бивш потребител"}

        <UserChatLink
          userId={author?.user_id}
          currentUserId={user?.id}
        />
      </span>

            </strong>
  </>
)}
            {" · "}
            {new Date(topic.created_at).toLocaleString("bg-BG", {
              timeZone: "Europe/Sofia",
            })}
            <ContentControls
              topicId={id}
              targetId={id}
              targetType="topic"
              authenticated={!!user}
              isOwner={!!user && topic.author_id === user.id}
              isAdmin={isAdmin}
              locked={topic.is_locked}
              pinned={topic.is_pinned}
              title={topic.title}
              body={topic.body}
              images={media.topicImages}
              mediaError={!!media.error}
            />

          </div>

          <div className="mt-6 whitespace-pre-wrap break-words  text-[#344f55] text-[17px] leading-[1.7]">
            {topic.body}
          </div>

          <MediaGallery
            images={media.topicImages}
          />

          {media.error && (
            <p className="mt-3 text-sm text-[#60757b]">
              Част от снимките временно не могат да бъдат заредени.
            </p>
          )}

          {sharedContent.topicShares.map((item) => (
            <SharedContentCard
              key={item.id}
              item={item}
              canWithdraw={
                !!user && item.author_id === user.id
              }
            />
          ))}

          {sharedContent.error && (
            <p className="mt-3 text-sm text-[#60757b]">
              Споделените анализи временно не могат да бъдат заредени.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#e1eded] pt-4">
            {!reactions.error ? (
              <LikeButton
                topicId={id}
                targetId={id}
                targetType="topic"
                count={Number(topicReaction?.likes_count ?? 0)}
                liked={topicReaction?.liked_by_me ?? false}
                authenticated={!!user}
              />
            ) : (
              <p className="text-xs text-[#60757b]">
                Харесванията временно не са достъпни.
              </p>
            )}
            <SocialActions
              topicId={id}
              targetId={id}
              targetType="topic"
              authenticated={!!user}
              hasIdentity={hasIdentity}
              isOwner={!!user && topic.author_id === user.id}
              locked={topic.is_locked}
              author={topic.editorial_persona_id
  ? editorialName(topic.editorial_persona_id)
  : author?.username ?? "Бивш потребител"}
              body={topic.body}
              identityHref={forumIdentityHref(identityDestination)}
            />

          </div>

        </article>

        {query.reported === "1" && (
          <p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">
            Сигналът е изпратен успешно.
          </p>
        )}

        {!posts.error && (

          <SondiAdSlot
            placement="forum_topic_banner"
            category={category.slug}
          />

        )}

        <h2 className="my-6 text-xl font-bold text-[#123c48]">
          Коментари ({posts.count ?? "—"})
        </h2>

        {posts.error && (
          <p className="text-red-700">
            Коментарите временно не могат да бъдат заредени.
          </p>
        )}

        <div className="grid gap-4">
          {orderedPosts.map((post, postIndex) => {
            const postAuthor = Array.isArray(post.author)
              ? post.author[0]
              : post.author;

            const quote = post.reply_to_post_id
              ? quoteMap.get(post.reply_to_post_id)
              : null;

            const quoteAuthor = Array.isArray(quote?.author)
              ? quote.author[0]
              : quote?.author;

            const depth = replyDepth.get(post.id) ?? 0;

            const nextPost = orderedPosts[postIndex + 1];

            const nextDepth = nextPost
              ? replyDepth.get(nextPost.id) ?? 0
              : 0;

            const hasFollowingReply = nextDepth > 0;

            return (
              <article
                id={"post-" + post.id}
                key={post.id}
                className={
                  "relative rounded-2xl border border-[#d9e7e9] p-4 sm:p-5 " +
                  (depth > 0
                    ? "ml-9 bg-[#f7fbfb] sm:ml-12 "
                    : "bg-white ") +
                  (depth > 0
                    ? "before:pointer-events-none before:absolute before:-left-5 before:-top-4 before:h-12 before:w-5 before:rounded-bl-2xl before:border-b-2 before:border-l-2 before:border-[#90c6ce] before:content-[''] "
                    : "") +
                  (hasFollowingReply
                    ? depth === 0
                      ? "after:pointer-events-none after:absolute after:bottom-[-18px] after:left-[16px] after:h-[18px] after:border-l-2 after:border-[#90c6ce] after:content-[''] sm:after:left-[28px]"
                      : "after:pointer-events-none after:absolute after:-left-5 after:top-8 after:bottom-[-18px] after:border-l-2 after:border-[#90c6ce] after:content-['']"
                    : "")
                }
              >
                <div className="flex items-center gap-3">

      {post.editorial_persona_id ? null : postAuthor?.user_id ? (
        <Link
          href={"/forum/user/" + postAuthor.user_id}
          aria-label={"Профил на " + postAuthor.username}
          className="shrink-0 rounded-full"
        >
          <ForumAvatar
                    userId={postAuthor?.user_id}
                    username={postAuthor?.username}
                    hasAvatar={!!postAuthor?.has_avatar}
                    version={postAuthor?.updated_at}
                    size="small"
                  />
        </Link>
      ) : (
        <ForumAvatar
                    userId={postAuthor?.user_id}
                    username={postAuthor?.username}
                    hasAvatar={!!postAuthor?.has_avatar}
                    version={postAuthor?.updated_at}
                    size="small"
                  />
      )}


                  <div>
                    <div className="font-bold text-[#14596a]">

      {post.editorial_persona_id ? (
  <EditorialAuthor
    profile={editorialProfiles.get(post.editorial_persona_id)} compactIdentity publicationMode={editorialModes.get(post.id)}
  />
) : (
<span className="inline-flex flex-wrap items-center gap-2">
        {postAuthor?.user_id ? (
          <Link
            href={"/forum/user/" + postAuthor.user_id}
            className="hover:underline"
          >
            {postAuthor.username}
          </Link>
        ) : "Бивш потребител"}

        <UserChatLink
          userId={postAuthor?.user_id}
          currentUserId={user?.id}
        />
      </span>
)}

                    </div>

                    <div className="text-xs text-[#60757b]">
                      {new Date(post.created_at).toLocaleString("bg-BG", {
                        timeZone: "Europe/Sofia",
                      })}
                    </div>
                  </div>
                  <ContentControls
                    topicId={id}
                    targetId={post.id}
                    targetType="post"
                    authenticated={!!user}
                    isOwner={!!user && post.author_id === user.id}
                    isAdmin={isAdmin}
                    locked={topic.is_locked}
                    body={post.body}
                    images={media.postImages.get(post.id) ?? []}
                    mediaError={!!media.error}
                  />

                </div>

                                {post.reply_to_post_id && (

                  <blockquote className="mt-4 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-r-lg border-l-4 border-[#177f98] bg-[#edf5f6] p-3 text-sm">

                    <strong className="block text-[#14596a]">
                      {quote
                        ? "В отговор на " +
                          (quote.editorial_persona_id
  ? editorialName(quote.editorial_persona_id)
  : quoteAuthor?.username ?? "Бивш потребител")
                        : "Оригиналният коментар не е достъпен"}
                    </strong>

                    {quote && (
                      <div className="mt-1 text-[#60757b]">
                        {quote.body}
                      </div>
                    )}

                  </blockquote>

                )}

                <div className="mt-4 whitespace-pre-wrap break-words  text-[#344f55] text-[16px] leading-[1.7]">
                  {post.body}
                </div>

                <MediaGallery
                  images={media.postImages.get(post.id) ?? []}
                />

                {(sharedContent.postShares.get(post.id) ?? [])
                  .map((item) => (
                    <SharedContentCard
                      key={item.id}
                      item={item}
                      canWithdraw={
                        !!user && item.author_id === user.id
                      }
                    />
                  ))}

                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#edf5f6] pt-3">

                  {!reactions.error && (

                    <LikeButton
                      topicId={id}
                      targetId={post.id}
                      targetType="post"
                      count={Number(reactionMap.get(post.id)?.likes_count ?? 0)}
                      liked={reactionMap.get(post.id)?.liked_by_me ?? false}
                      authenticated={!!user}
                    />

                  )}

                  <SocialActions
                    topicId={id}
                    targetId={post.id}
                    targetType="post"
                    authenticated={!!user}
                    hasIdentity={hasIdentity}
                    isOwner={!!user && post.author_id === user.id}
                    locked={topic.is_locked}
                    author={post.editorial_persona_id
  ? editorialName(post.editorial_persona_id)
  : postAuthor?.username ?? "Бивш потребител"}
                    body={post.body}
                    identityHref={forumIdentityHref(identityDestination)}
                  />

                </div>

              </article>
            );
          })}
        </div>

        <nav className="my-5 flex justify-between text-sm font-bold text-[#177f98]">
          {page > 1 ? (
            <Link href={"?page=" + (page - 1)}>← Предишна</Link>
          ) : <span />}

          {(posts.count ?? 0) > page * 50 && page < 10000 && (
            <Link href={"?page=" + (page + 1)}>Следваща →</Link>
          )}
        </nav>

        <section id="forum-profile-continuation" className="mt-7 scroll-mt-24 rounded-2xl border border-[#d9e7e9] bg-white p-6">

          {query.error && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {query.error}
            </p>
          )}

          {topic.is_locked ? (
            <p className="font-semibold text-[#60757b]">
              🔒 Темата е заключена.
            </p>
          ) : !user ? (
            <div>
              <p className="text-[#60757b]">
                Влезте в профила си, за да участвате в дискусията.
              </p>

              <Link
                href="/login"
                className="mt-4 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
              >
                Вход
              </Link>
            </div>
          ) : !hasIdentity ? (

            <div>

              <h3 className="font-bold text-[#14596a]">
                Как ще те познаваме в На лафче?
              </h3>

              <p className="mt-2 text-sm text-[#60757b]">
                Избери своя псевдоним, за да се включиш
                в разговора.
              </p>

              <Link
                href={forumIdentityHref(identityDestination)}
                className="mt-4 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
              >
                Създай своята визия
              </Link>

            </div>

          ) : (
            <ShareComposer topicId={id} />
          )}
        </section>
      </div>
    </main>
  );
}