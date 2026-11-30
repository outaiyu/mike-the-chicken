"use client";

import { useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { deleteUpload, createUploadRecord, submitUpload } from "@/app/actions";
import { Comments, ReportButton } from "@/components/Social";
import { useRealtime } from "@/components/useRealtime";
import { createClient } from "@/lib/supabase/client";
import type { ActionResult, CommentItem, UploadItem } from "@/lib/types";

const allowedTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
];
const maxBytes = 25 * 1024 * 1024;

const input =
  "w-full rounded-lg border border-amber-900/20 bg-amber-50/50 px-3 py-2 text-sm outline-none focus:border-amber-600";
const button =
  "rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50";
const smallButton =
  "rounded-lg border border-amber-900/20 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50";

function previewUrl(path: string) {
  return `/api/file?path=${encodeURIComponent(path)}`;
}

function UploadCard({
  item,
  comments,
  userId,
  signedIn,
  personal,
}: {
  item: UploadItem;
  comments: CommentItem[];
  userId: string | null;
  signedIn: boolean;
  personal: boolean;
}) {
  const router = useRouter();
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();
  const url = previewUrl(item.file_path);

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      setResult(await action());
      router.refresh();
    });
  }

  return (
    <article className="rounded-2xl border border-amber-900/15 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-amber-950">{item.title}</h3>
          <p className="text-xs text-amber-900/60">
            by {item.profiles?.display_name ?? "Fan"} ·{" "}
            {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            item.status === "public"
              ? "bg-emerald-100 text-emerald-800"
              : item.status === "pending"
                ? "bg-amber-100 text-amber-800"
                : "bg-zinc-100 text-zinc-700"
          }`}
        >
          {item.status === "public" ? "Public" : item.status === "pending" ? "Under review" : "Personal"}
        </span>
      </div>

      {item.description && <p className="mt-3 whitespace-pre-wrap text-sm">{item.description}</p>}

      <div className="mt-4 overflow-hidden rounded-xl bg-amber-50">
        {item.file_name.match(/\.(png|jpe?g|webp|gif)$/i) ? (
          <Image
            unoptimized
            width={1200}
            height={900}
            src={url}
            alt={item.title}
            className="max-h-96 w-full object-contain"
          />
        ) : item.file_name.match(/\.(mp4|webm)$/i) ? (
          <video src={url} controls className="max-h-96 w-full" />
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="block p-4 text-sm underline">
            Open {item.file_name}
          </a>
        )}
      </div>

      {personal && userId === item.owner_id && (
        <div className="mt-4 flex flex-wrap gap-2">
          {item.status === "personal" && (
            <button
              type="button"
              disabled={pending}
              onClick={() => act(() => submitUpload(item.id))}
              className={button}
            >
              Submit for public review
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => act(() => deleteUpload(item.id))}
            className={smallButton}
          >
            Delete
          </button>
        </div>
      )}

      {!personal && item.status === "public" && (
        <>
          <Comments
            targetType="upload"
            targetId={item.id}
            comments={comments.filter((comment) => comment.target_id === item.id)}
            signedIn={signedIn}
          />
          <ReportButton targetType="upload" targetId={item.id} signedIn={signedIn} />
        </>
      )}

      {result.error && <p className="mt-2 text-sm text-red-700">{result.error}</p>}
      {result.success && <p className="mt-2 text-sm text-emerald-700">{result.success}</p>}
    </article>
  );
}

export function UploadsBoard({
  uploads,
  comments,
  userId,
  signedIn,
}: {
  uploads: UploadItem[];
  comments: CommentItem[];
  userId: string | null;
  signedIn: boolean;
}) {
  useRealtime();
  const router = useRouter();
  const [tab, setTab] = useState<"public" | "personal">("public");
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");

    if (!(file instanceof File) || file.size === 0) {
      setResult({ error: "Choose a file first." });
      return;
    }
    if (!allowedTypes.includes(file.type) || file.size > maxBytes) {
      setResult({ error: "Use an image, video, or PDF under 25 MB." });
      return;
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;

    startTransition(async () => {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from("fan-uploads")
        .upload(path, file, { contentType: file.type, upsert: false });

      if (uploadError) {
        setResult({ error: uploadError.message });
        return;
      }

      const record = await createUploadRecord({
        title: String(data.get("title") ?? ""),
        description: String(data.get("description") ?? ""),
        path,
        fileName: file.name,
      });
      setResult(record);
      if (!record.error) {
        form.reset();
        setTab("personal");
        router.refresh();
      }
    });
  }

  const visible =
    tab === "public"
      ? uploads.filter((item) => item.status === "public")
      : uploads.filter((item) => item.owner_id === userId);

  return (
    <div className="space-y-8">
      {signedIn && (
        <section className="rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-amber-950">Upload a fan project</h2>
          <p className="mt-1 text-sm text-amber-900/70">
            It starts private in your Personal tab. Send it for review and the team can make it public.
          </p>
          <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input name="title" required maxLength={200} placeholder="Project title" className={input} />
            <input name="file" type="file" required className={input} />
            <input
              name="description"
              maxLength={2000}
              placeholder="Short description"
              className={`${input} sm:col-span-2`}
            />
            <button type="submit" disabled={pending} className={`${button} sm:col-span-2`}>
              {pending ? "Uploading..." : "Save to personal tab"}
            </button>
          </form>
          {result.error && <p className="mt-2 text-sm text-red-700">{result.error}</p>}
          {result.success && <p className="mt-2 text-sm text-emerald-700">{result.success}</p>}
        </section>
      )}

      <div className="flex gap-2 border-b border-amber-900/15">
        {(["public", "personal"] as const).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`px-4 py-3 text-sm font-semibold capitalize transition ${
              tab === name
                ? "border-b-2 border-amber-600 text-amber-800"
                : "text-amber-900/50 hover:text-amber-800"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {!signedIn && tab === "personal" ? (
        <p className="rounded-2xl border border-dashed border-amber-900/25 p-8 text-center text-amber-900/70">
          <a href="/login" className="font-semibold underline">
            Sign in
          </a>{" "}
          to see your personal uploads.
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-amber-900/25 p-8 text-center text-amber-900/70">
          Nothing here yet.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {visible.map((item) => (
            <UploadCard
              key={item.id}
              item={item}
              comments={comments}
              userId={userId}
              signedIn={signedIn}
              personal={tab === "personal"}
            />
          ))}
        </div>
      )}
    </div>
  );
}
