"use client";

import { useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createUpdate, resolveReport, reviewUpload } from "@/app/actions";
import { useRealtime } from "@/components/useRealtime";
import type { ActionResult, ReportItem, UploadItem } from "@/lib/types";

const input =
  "w-full rounded-lg border border-amber-900/20 bg-amber-50/50 px-3 py-2 text-sm outline-none focus:border-amber-600";
const button =
  "rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50";
const smallButton =
  "rounded-lg border border-amber-900/20 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50";

export function AdminPanel({
  pendingUploads,
  openReports,
}: {
  pendingUploads: UploadItem[];
  openReports: ReportItem[];
}) {
  useRealtime();
  const router = useRouter();
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();

  function post(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const next = await createUpdate({}, data);
      setResult(next);
      if (!next.error) form.reset();
      router.refresh();
    });
  }

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      setResult(await action());
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-amber-950">Post an update</h2>
        <form onSubmit={post} className="mt-4 space-y-3">
          <input name="title" required maxLength={200} placeholder="Title" className={input} />
          <textarea name="body" required rows={5} placeholder="What is new?" className={input} />
          <button type="submit" disabled={pending} className={button}>
            {pending ? "Posting..." : "Publish update"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-amber-950">
          Projects under review ({pendingUploads.length})
        </h2>
        {pendingUploads.length === 0 ? (
          <p className="mt-3 text-sm text-amber-900/70">Nothing waiting right now.</p>
        ) : (
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            {pendingUploads.map((item) => (
              <article key={item.id} className="rounded-xl border border-amber-900/15 p-4">
                <h3 className="font-bold text-amber-950">{item.title}</h3>
                <p className="text-xs text-amber-900/60">
                  by {item.profiles?.display_name ?? "Fan"}
                </p>
                {item.description && <p className="mt-2 text-sm">{item.description}</p>}
                <div className="mt-3 overflow-hidden rounded-lg bg-amber-50">
                  {item.file_name.match(/\.(png|jpe?g|webp|gif)$/i) ? (
                    <Image
                      unoptimized
                      width={1200}
                      height={900}
                      src={`/api/file?path=${encodeURIComponent(item.file_path)}`}
                      alt={item.title}
                      className="max-h-72 w-full object-contain"
                    />
                  ) : (
                    <a
                      href={`/api/file?path=${encodeURIComponent(item.file_path)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block p-3 text-sm underline"
                    >
                      Open {item.file_name}
                    </a>
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => act(() => reviewUpload(item.id, "public"))}
                    className={button}
                  >
                    Make public
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => act(() => reviewUpload(item.id, "personal"))}
                    className={smallButton}
                  >
                    Send back
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-amber-950">Open reports ({openReports.length})</h2>
        {openReports.length === 0 ? (
          <p className="mt-3 text-sm text-amber-900/70">No open reports.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {openReports.map((report) => (
              <div key={report.id} className="rounded-xl border border-amber-900/15 p-4">
                <p className="text-xs font-semibold text-amber-800">
                  {report.target_type} · by {report.profiles?.display_name ?? "Fan"}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{report.reason}</p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => act(() => resolveReport(report.id))}
                  className={`${smallButton} mt-3`}
                >
                  Mark resolved
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {result.error && <p className="text-sm text-red-700">{result.error}</p>}
      {result.success && <p className="text-sm text-emerald-700">{result.success}</p>}
    </div>
  );
}
