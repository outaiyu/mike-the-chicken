"use client";

import { useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const tables = ["updates", "uploads", "comments", "reports"];

export function useRealtime() {
  const router = useRouter();
  const channelName = `live-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(channelName);

    tables.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => router.refresh(),
      );
    });

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, channelName]);
}
