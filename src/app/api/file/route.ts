import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path");
  if (!path) return new Response("Missing file path", { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploads")
    .select("id")
    .eq("file_path", path)
    .limit(1);

  if (error) return new Response(error.message, { status: 500 });
  if (!data?.length) return new Response("File not found", { status: 404 });

  const signed = await supabase.storage
    .from("fan-uploads")
    .createSignedUrl(path, 60 * 60);

  if (signed.error || !signed.data) {
    return new Response(signed.error?.message ?? "Could not open file", { status: 404 });
  }

  return Response.redirect(signed.data.signedUrl, 302);
}
