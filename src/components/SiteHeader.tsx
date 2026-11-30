import Link from "next/link";
import { signOut } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let displayName: string | null = null;
  let isAdmin = false;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, role")
      .eq("id", user.id)
      .maybeSingle();
    displayName = data?.display_name ?? user.email ?? "Fan";
    isAdmin = data?.role === "admin";
  }

  const link = "text-sm font-semibold text-amber-950/70 transition hover:text-amber-800";

  return (
    <header className="sticky top-0 z-10 border-b border-amber-900/10 bg-[#fff8e7]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Link href="/" className="text-lg font-black tracking-tight text-amber-950">
          Mike the Chicken <span className="text-amber-600">Fan Hub</span>
        </Link>
        <nav className="flex items-center gap-5">
          <Link href="/" className={link}>
            Updates
          </Link>
          <Link href="/uploads" className={link}>
            Fan Projects
          </Link>
          {isAdmin && (
            <Link href="/admin" className={link}>
              Admin
            </Link>
          )}
          {user ? (
            <>
              <span className="hidden text-xs text-amber-900/60 sm:inline">{displayName}</span>
              <form action={signOut}>
                <button type="submit" className={link}>
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className={link}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
