"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addComment, createReport } from "@/app/actions";
import type { ActionResult, CommentItem, TargetType } from "@/lib/types";

const card = "rounded-xl border border-amber-900/15 bg-white p-4 shadow-sm";
const input =
  "w-full rounded-lg border border-amber-900/20 bg-amber-50/50 px-3 py-2 text-sm outline-none focus:border-amber-600";
const button =
  "rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50";

function Notice({ result }: { result: ActionResult }) {
  if (!result.error && !result.success) return null;
  return (
    <p className={result.error ? "mt-2 text-sm text-red-700" : "mt-2 text-sm text-emerald-700"}>
      {result.error ?? result.success}
    </p>
  );
}

export function Comments({
  targetType,
  targetId,
  comments,
  signedIn,
}: {
  targetType: Extract<TargetType, "update" | "upload">;
  targetId: string;
  comments: CommentItem[];
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const next = await addComment({}, data);
      setResult(next);
      if (!next.error) {
        form.reset();
        setOpen(false);
      }
    });
  }

  return (
    <div className="mt-4 border-t border-amber-900/10 pt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-sm font-semibold text-amber-800 hover:underline"
      >
        {comments.length ? `${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Comment"}
      </button>

      <div className="mt-3 space-y-2">
        {comments.map((comment) => (
          <div key={comment.id} className={card}>
            <p className="text-xs font-semibold text-amber-900/60">
              {comment.profiles?.display_name ?? "Fan"}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p>
          </div>
        ))}
      </div>

      {open &&
        (signedIn ? (
          <form onSubmit={submit} className="mt-3 space-y-2">
            <input type="hidden" name="target_type" value={targetType} />
            <input type="hidden" name="target_id" value={targetId} />
            <textarea
              name="body"
              required
              maxLength={2000}
              placeholder="Write a comment..."
              className={input}
              rows={3}
            />
            <button type="submit" disabled={pending} className={button}>
              {pending ? "Posting..." : "Post comment"}
            </button>
            <Notice result={result} />
          </form>
        ) : (
          <p className="mt-2 text-sm text-amber-900/70">
            <a href="/login" className="font-semibold underline">
              Sign in
            </a>{" "}
            to comment.
          </p>
        ))}
    </div>
  );
}

export function ReportButton({
  targetType,
  targetId,
  signedIn,
}: {
  targetType: TargetType;
  targetId: string;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const next = await createReport({}, data);
      setResult(next);
      if (!next.error) {
        form.reset();
        setOpen(false);
      }
    });
  }

  if (!signedIn) return null;

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-xs text-amber-900/60 hover:text-red-700 hover:underline"
      >
        Report problem
      </button>
      {open && (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <input type="hidden" name="target_type" value={targetType} />
          <input type="hidden" name="target_id" value={targetId} />
          <textarea
            name="reason"
            required
            maxLength={2000}
            placeholder="What is wrong with this?"
            className={input}
            rows={2}
          />
          <button type="submit" disabled={pending} className={button}>
            {pending ? "Sending..." : "Send report"}
          </button>
          <Notice result={result} />
        </form>
      )}
    </div>
  );
}
