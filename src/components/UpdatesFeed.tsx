"use client";

import { Comments, ReportButton } from "@/components/Social";
import { useRealtime } from "@/components/useRealtime";
import type { CommentItem, UpdatePost } from "@/lib/types";

export function UpdatesFeed({
  updates,
  comments,
  signedIn,
}: {
  updates: UpdatePost[];
  comments: CommentItem[];
  signedIn: boolean;
}) {
  useRealtime();

  return (
    <div className="space-y-6">
      {updates.length === 0 && (
        <p className="rounded-2xl border border-dashed border-amber-900/25 p-8 text-center text-amber-900/70">
          No updates yet. Check back soon.
        </p>
      )}

      {updates.map((update) => (
        <article
          key={update.id}
          className="rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-amber-950">{update.title}</h2>
            <time className="text-xs text-amber-900/60">
              {new Date(update.created_at).toLocaleDateString()}
            </time>
          </div>
          <p className="mt-1 text-xs font-semibold text-amber-700">
            {update.profiles?.display_name ?? "The team"}
          </p>
          <p className="mt-4 whitespace-pre-wrap leading-relaxed text-amber-950/90">
            {update.body}
          </p>
          <Comments
            targetType="update"
            targetId={update.id}
            comments={comments.filter((comment) => comment.target_id === update.id)}
            signedIn={signedIn}
          />
          <ReportButton targetType="update" targetId={update.id} signedIn={signedIn} />
        </article>
      ))}
    </div>
  );
}
