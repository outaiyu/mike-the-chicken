"use client";

import { useState, useTransition, type FormEvent } from "react";
import { signIn, signUp } from "@/app/actions";
import type { ActionResult } from "@/lib/types";

const input =
  "w-full rounded-lg border border-amber-900/20 bg-amber-50/50 px-3 py-2 text-sm outline-none focus:border-amber-600";
const button =
  "rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50";

export function AuthForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      setResult(mode === "signin" ? await signIn({}, data) : await signUp({}, data));
    });
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-amber-900/15 bg-white p-6 shadow-sm">
      <div className="mb-5 flex gap-4">
        {(["signin", "signup"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setMode(value);
              setResult({});
            }}
            className={`text-sm font-semibold capitalize ${
              mode === value ? "text-amber-800 underline" : "text-amber-900/50"
            }`}
          >
            {value === "signin" ? "Sign in" : "Join the fan club"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <input name="display_name" placeholder="Display name" className={input} />
        )}
        <input name="email" type="email" required placeholder="Email" className={input} />
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="Password (6+ characters)"
          className={input}
        />
        <button type="submit" disabled={pending} className={`${button} w-full`}>
          {pending ? "One moment..." : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      {result.error && <p className="mt-3 text-sm text-red-700">{result.error}</p>}
      {result.success && <p className="mt-3 text-sm text-emerald-700">{result.success}</p>}
    </div>
  );
}
