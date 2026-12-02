import { supabaseServer } from "./supabase";
import SEED from "../data/content.json";

export const SINGLE_ID = 1;

export function normalizeRow(row, source = "supabase") {
  if (!row) return null;
  return {
    profile: row.profile ?? SEED.profile,
    skills: row.skills ?? SEED.skills,
    marquee: row.marquee ?? SEED.marquee,
    techStack: row.tech_stack ?? row.techStack ?? SEED.techStack,
    projects: row.projects ?? SEED.projects,
    experience: row.experience ?? SEED.experience,
    certificates: row.certificates ?? SEED.certificates,
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    messages: row.messages ?? SEED.messages,
    settings: row.settings ?? SEED.settings,
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : 0,
    source,
  };
}

export async function getServerContent() {
  try {
    const supabase = supabaseServer();
    if (!supabase) {
      return {
        data: normalizeRow(SEED, "offline"),
        offline: true,
        error: "Env vars Supabase (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) belum diatur di server.",
      };
    }

    const { data: row, error } = await supabase
      .from("content")
      .select("*")
      .eq("id", SINGLE_ID)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return {
          data: normalizeRow(SEED, "seed"),
          offline: false,
          error: null,
        };
      }
      return {
        data: normalizeRow(SEED, "offline"),
        offline: true,
        error: error.message,
      };
    }

    return {
      data: normalizeRow(row, "supabase"),
      offline: false,
      error: null,
    };
  } catch (err) {
    return {
      data: normalizeRow(SEED, "offline"),
      offline: true,
      error: err?.message || "Gagal terhubung ke server database.",
    };
  }
}
