"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Person, TargetType } from "@/lib/types";

async function viewer() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };

  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    profile: (data as Person | null) ?? null,
  };
}

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function signIn(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const email = text(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  redirect("/");
}

export async function signUp(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const email = text(formData, "email");
  const password = String(formData.get("password") ?? "");
  const displayName = text(formData, "display_name");
  if (!email || password.length < 6) {
    return { error: "Use a valid email and a password of at least 6 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName || email.split("@")[0] } },
  });
  if (error) return { error: error.message };
  if (!data.session) return { success: "Check your email to confirm your account." };

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function createUpdate(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const { supabase, user, profile } = await viewer();
  if (!user || profile?.role !== "admin") return { error: "Admins only." };

  const title = text(formData, "title");
  const body = text(formData, "body");
  if (!title || !body) return { error: "Add a title and some text." };

  const { error } = await supabase
    .from("updates")
    .insert({ title, body, author_id: user.id });
  if (error) return { error: error.message };

  revalidatePath("/");
  return { success: "Update posted." };
}

export async function addComment(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const { supabase, user } = await viewer();
  if (!user) return { error: "Sign in to comment." };

  const targetType = text(formData, "target_type");
  const targetId = text(formData, "target_id");
  const body = text(formData, "body");
  if (targetType !== "update" && targetType !== "upload") {
    return { error: "Invalid comment target." };
  }
  if (!targetId || !body || body.length > 2000) {
    return { error: "Write a comment under 2000 characters." };
  }

  const { error } = await supabase.from("comments").insert({
    author_id: user.id,
    target_type: targetType as TargetType,
    target_id: targetId,
    body,
  });
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/uploads");
  return { success: "Comment added." };
}

export async function createReport(_: ActionResult, formData: FormData): Promise<ActionResult> {
  const { supabase, user } = await viewer();
  if (!user) return { error: "Sign in to report something." };

  const targetType = text(formData, "target_type");
  const targetId = text(formData, "target_id");
  const reason = text(formData, "reason");
  if (!["update", "upload", "comment"].includes(targetType)) {
    return { error: "Invalid report target." };
  }
  if (!targetId || !reason || reason.length > 2000) {
    return { error: "Explain the problem in under 2000 characters." };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: targetType as TargetType,
    target_id: targetId,
    reason,
  });
  if (error) return { error: error.message };

  return { success: "Report sent to the team." };
}

export async function createUploadRecord(input: {
  title: string;
  description: string;
  path: string;
  fileName: string;
}): Promise<ActionResult> {
  const { supabase, user } = await viewer();
  if (!user) return { error: "Sign in to upload." };

  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || title.length > 200 || description.length > 2000) {
    return { error: "Add a title under 200 characters." };
  }

  const { error } = await supabase.from("uploads").insert({
    owner_id: user.id,
    title,
    description,
    file_path: input.path,
    file_name: input.fileName,
    status: "personal",
  });
  if (error) return { error: error.message };

  revalidatePath("/uploads");
  return { success: "Saved to your personal tab." };
}

export async function submitUpload(id: string): Promise<ActionResult> {
  const { supabase, user } = await viewer();
  if (!user) return { error: "Sign in first." };

  const { error } = await supabase
    .from("uploads")
    .update({ status: "pending" })
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("status", "personal");
  if (error) return { error: error.message };

  revalidatePath("/uploads");
  return { success: "Sent for review." };
}

export async function reviewUpload(id: string, status: "public" | "personal"): Promise<ActionResult> {
  const { supabase, profile } = await viewer();
  if (profile?.role !== "admin") return { error: "Admins only." };

  const { error } = await supabase
    .from("uploads")
    .update({ status })
    .eq("id", id)
    .eq("status", "pending");
  if (error) return { error: error.message };

  revalidatePath("/uploads");
  revalidatePath("/admin");
  return { success: status === "public" ? "Published." : "Sent back to the creator." };
}

export async function resolveReport(id: string): Promise<ActionResult> {
  const { supabase, profile } = await viewer();
  if (profile?.role !== "admin") return { error: "Admins only." };

  const { error } = await supabase
    .from("reports")
    .update({ status: "resolved" })
    .eq("id", id)
    .eq("status", "open");
  if (error) return { error: error.message };

  revalidatePath("/admin");
  return { success: "Report resolved." };
}

export async function deleteUpload(id: string): Promise<ActionResult> {
  const { supabase, user, profile } = await viewer();
  if (!user) return { error: "Sign in first." };

  const query = supabase.from("uploads").select("file_path").eq("id", id);
  if (profile?.role !== "admin") query.eq("owner_id", user.id);

  const { data, error: fetchError } = await query;
  if (fetchError) return { error: fetchError.message };
  if (!data?.length) return { error: "Upload not found." };

  const { error } = await supabase.from("uploads").delete().eq("id", id);
  if (error) return { error: error.message };

  await supabase.storage.from("fan-uploads").remove([data[0].file_path as string]);

  revalidatePath("/uploads");
  return { success: "Upload deleted." };
}
