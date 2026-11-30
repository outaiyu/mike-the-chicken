import Link from "next/link";
import { AdminPanel } from "@/components/AdminPanel";
import { createClient } from "@/lib/supabase/server";
import type { ReportItem, UploadItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin | Mike the Chicken",
};

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  if (profile?.role !== "admin") {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-20 text-center">
        <h1 className="text-3xl font-black text-amber-950">Admins only</h1>
        <p className="mt-3 text-amber-900/70">This page is for the Mike the Chicken team.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-amber-800 underline">
          Back to updates
        </Link>
      </main>
    );
  }

  const { data: uploadsData } = await supabase
    .from("uploads")
    .select("id, title, description, file_path, file_name, status, owner_id, created_at, profiles(id, display_name, role)")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  const { data: reportsData } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, status, created_at, reporter_id, profiles(id, display_name, role)")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-amber-950">Team dashboard</h1>
        <p className="mt-2 text-amber-900/70">
          Publish new updates, review fan projects, and clear problem reports.
        </p>
      </div>

      <AdminPanel
        pendingUploads={(uploadsData ?? []) as unknown as UploadItem[]}
        openReports={(reportsData ?? []) as unknown as ReportItem[]}
      />
    </main>
  );
}
