import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

/** Platform switches an admin can change at runtime from /admin/settings. */
export interface AppSettings {
  maintenance_mode: boolean;
  maintenance_message: string;
  ai_enabled: boolean;
  demo_enabled: boolean;
  lecturer_signups: boolean;
  free_defenses: number;
  cap_multiplier: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  maintenance_mode: false,
  maintenance_message: "Brainiac Viva is getting an upgrade. We'll be back shortly.",
  ai_enabled: true,
  demo_enabled: true,
  lecturer_signups: true,
  free_defenses: 1,
  cap_multiplier: 1,
};

export const SETTINGS_TAG = "app-settings";

/** Read with the service role and cached for 30 s (busted immediately when an admin saves). Never throws. */
export const getSettings = unstable_cache(
  async (): Promise<AppSettings> => {
    try {
      const { data } = await createAdminClient().from("app_settings").select("key, value");
      const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
      for (const row of data ?? []) if (row.key in DEFAULT_SETTINGS) merged[row.key as string] = row.value;
      return merged as unknown as AppSettings;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
  ["app-settings"],
  { revalidate: 30, tags: [SETTINGS_TAG] },
);
