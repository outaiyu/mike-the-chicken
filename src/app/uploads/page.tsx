import { UploadsBoard } from "@/components/UploadsBoard";
import { createClient } from "@/lib/supabase/server";
import type { CommentItem, UploadItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Fan Projects | Mike the Chicken",
};

export default async function UploadsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: uploadsData } = await supabase
    .from("uploads")
    .select("id, title, description, file_path, file_name, status, owner_id, created_at, profiles(id, display_name, role)")
    .order("created_at", { ascending: false })
    .limit(100);

  const { data: commentsData } = await supabase
    .from("comments")
    .select("id, target_type, target_id, body, created_at, author_id, profiles(id, display_name, role)")
    .order("created_at", { ascending: false })
    .limit(300);

  const uploads = (uploadsData ?? []) as unknown as UploadItem[];
  const comments = (commentsData ?? []) as unknown as CommentItem[];

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-amber-950">Fan projects</h1>
        <p className="mt-2 max-w-2xl text-amber-900/70">
          Keep your work in Personal until it is ready. Submit it for review and the team can move it
          to Public for everyone to see.
        </p>
      </div>

      <UploadsBoard
        uploads={uploads}
        comments={comments}
        userId={user?.id ?? null}
        signedIn={Boolean(user)}
      />
    </main>
  );
}
