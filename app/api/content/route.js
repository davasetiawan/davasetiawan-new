import { supabaseServer } from "../../../lib/supabase";
import { normalizeRow, SINGLE_ID, getServerContent } from "../../../lib/serverContent";
import SEED from "../../../lib/seed";
import { v2 as cloudinary } from "cloudinary";

export const dynamic = "force-dynamic";
export const revalidate = 0;

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
}

function toPayload(body = {}) {
  return {
    id: SINGLE_ID,
    profile: body.profile ?? SEED.profile,
    skills: body.skills ?? SEED.skills,
    marquee: body.marquee ?? SEED.marquee,
    tech_stack: body.techStack ?? body.tech_stack ?? SEED.techStack,
    projects: body.projects ?? SEED.projects,
    experience: body.experience ?? SEED.experience,
    certificates: body.certificates ?? SEED.certificates,
    gallery: Array.isArray(body.gallery) ? body.gallery : [],
    messages: body.messages ?? SEED.messages,
    settings: body.settings ?? SEED.settings,
    updated_at: new Date().toISOString(),
  };
}

export async function GET() {
  const result = await getServerContent();
  if (result.offline) {
    return json({ ...result.data, offline: true, error: result.error }, 503);
  }
  return json(result.data, 200);
}

async function extractAndUploadBase64(obj) {
  if (!obj) return obj;
  if (typeof obj === "string") {
    if (obj.startsWith("data:image/") && !obj.startsWith("data:image/svg+xml")) {
      try {
        const uploadResult = await cloudinary.uploader.upload(obj, {
          folder: "davasetiawan_portfolio",
          resource_type: "image",
          format: "webp",
          quality: "auto",
        });
        return uploadResult.secure_url;
      } catch (err) {
        console.error("Cloudinary auto upload error:", err.message);
      }
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return Promise.all(obj.map((item) => extractAndUploadBase64(item)));
  }

  if (typeof obj === "object") {
    const keys = Object.keys(obj);
    const values = await Promise.all(keys.map((k) => extractAndUploadBase64(obj[k])));
    const out = {};
    keys.forEach((k, idx) => {
      out[k] = values[idx];
    });
    return out;
  }

  return obj;
}

export async function PUT(req) {
  try {
    const supabase = supabaseServer();
    if (!supabase) {
      return json(
        {
          error: "Env vars Supabase (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) belum diatur di server.",
          offline: true,
        },
        503
      );
    }

    const body = await req.json();
    let payload = toPayload(body);

    // Otomatis ekstrak & upload semua gambar base64 ke Cloudinary secara paralel
    payload = await extractAndUploadBase64(payload);

    const { data: row, error } = await supabase
      .from("content")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      console.error("Supabase PUT error:", error.message);
      return json({ error: error.message }, 500);
    }

    return json(normalizeRow(row, "supabase"), 200);
  } catch (err) {
    console.error("PUT fatal error:", err.message);
    return json({ error: err.message }, 500);
  }
}

// Endpoint aman untuk mengirim pesan dari form Contact tanpa menimpa data lain
export async function POST(req) {
  try {
    const supabase = supabaseServer();
    if (!supabase) {
      return json({ error: "Database belum terkonfigurasi.", offline: true }, 503);
    }

    const body = await req.json();
    const msg = body?.message;
    if (!msg || !msg.name || !msg.email || !msg.message) {
      return json({ error: "Data pesan tidak lengkap." }, 400);
    }

    const { data: existing, error: fetchErr } = await supabase
      .from("content")
      .select("messages")
      .eq("id", SINGLE_ID)
      .single();

    if (fetchErr && fetchErr.code !== "PGRST116") {
      return json({ error: fetchErr.message }, 500);
    }

    const prevMessages = Array.isArray(existing?.messages) ? existing.messages : [];
    const nextMessages = [msg, ...prevMessages];
    const nowIso = new Date().toISOString();

    const { error: updateErr } = await supabase
      .from("content")
      .update({ messages: nextMessages, updated_at: nowIso })
      .eq("id", SINGLE_ID);

    if (updateErr) {
      return json({ error: updateErr.message }, 500);
    }

    return json({ ok: true, messages: nextMessages, updatedAt: new Date(nowIso).getTime() }, 200);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
}

export async function DELETE() {
  try {
    const supabase = supabaseServer();
    if (!supabase) {
      return json({ error: "Database belum terkonfigurasi.", offline: true }, 503);
    }

    const payload = toPayload(SEED);
    const { data: row, error } = await supabase
      .from("content")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      console.error("Supabase DELETE/reset error:", error.message);
      return json({ error: error.message }, 500);
    }

    return json(normalizeRow(row, "supabase"), 200);
  } catch (err) {
    console.error("DELETE fatal error:", err.message);
    return json({ error: err.message }, 500);
  }
}
