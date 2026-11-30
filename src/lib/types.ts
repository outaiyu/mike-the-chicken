export type Role = "fan" | "admin";
export type UploadStatus = "personal" | "pending" | "public";
export type TargetType = "update" | "upload" | "comment";

export type Person = {
  id: string;
  display_name: string;
  role: Role;
};

export type UpdatePost = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  author_id: string;
  profiles: Person | null;
};

export type UploadItem = {
  id: string;
  title: string;
  description: string;
  file_path: string;
  file_name: string;
  status: UploadStatus;
  owner_id: string;
  created_at: string;
  profiles: Person | null;
};

export type CommentItem = {
  id: string;
  target_type: TargetType;
  target_id: string;
  body: string;
  created_at: string;
  author_id: string;
  profiles: Person | null;
};

export type ReportItem = {
  id: string;
  target_type: TargetType;
  target_id: string;
  reason: string;
  status: "open" | "resolved";
  created_at: string;
  reporter_id: string;
  profiles: Person | null;
};

export type ActionResult = {
  error?: string;
  success?: string;
};
