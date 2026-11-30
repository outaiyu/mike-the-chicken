import Link from "next/link";
import { UpdatesFeed } from "@/components/UpdatesFeed";
import { createClient } from "@/lib/supabase/server";
import type { CommentItem, UpdatePost } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: updatesData } = await supabase
    .from("updates")
    .select("id, title, body, created_at, author_id, profiles(id, display_name, role)")
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: commentsData } = await supabase
    .from("comments")
    .select("id, target_type, target_id, body, created_at, author_id, profiles(id, display_name, role)")
    .order("created_at", { ascending: false })
    .limit(300);

  const updates = (updatesData ?? []) as unknown as UpdatePost[];
  const comments = (commentsData ?? []) as unknown as CommentItem[];

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <section className="mb-10 rounded-3xl bg-gradient-to-br from-[#ffd166] via-[#ffb703] to-[#fb8500] p-8 shadow-sm sm:p-12">
        <p className="text-sm font-bold uppercase tracking-widest text-amber-900/70">
          The official fan hub
        </p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-amber-950 sm:text-5xl">
          Mike the Chicken
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-amber-950/80">
          New cartoon updates, fan projects, and a place to tell us when something needs fixing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/uploads"
            className="rounded-full bg-amber-950 px-5 py-3 text-sm font-bold text-amber-50 transition hover:bg-amber-900"
          >
            Browse fan projects
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-amber-950/30 px-5 py-3 text-sm font-bold text-amber-950 transition hover:bg-amber-950/10"
          >
            Join the community
          </Link>
        </div>
      </section>

      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-amber-950">Latest updates</h2>
          <p className="text-sm text-amber-900/70">Refreshes automatically as things change.</p>
        </div>
        <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live
        </span>
      </div>

      <UpdatesFeed updates={updates} comments={comments} signedIn={Boolean(user)} />
    </main>
  );
}
