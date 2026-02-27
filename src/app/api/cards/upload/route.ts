import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const form = await req.formData();
  const file = form.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  // basic safety
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "File must be an image" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : "jpg";
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `cards/${fileName}`;

  // upload to Storage
  const up = await supabase.storage
    .from("business-cards")
    .upload(filePath, bytes, { contentType: file.type, upsert: false });

  if (up.error) {
    return NextResponse.json({ error: up.error.message }, { status: 500 });
  }

  // get a URL (public or signed). If your bucket is private, use createSignedUrl instead.
  const pub = supabase.storage.from("business-cards").getPublicUrl(filePath);

  const ins = await supabase
    .from("business_cards")
    .insert({
      file_path: filePath,
      file_url: pub.data.publicUrl,
    })
    .select("*")
    .single();

  if (ins.error) {
    return NextResponse.json({ error: ins.error.message }, { status: 500 });
  }

  return NextResponse.json({ card: ins.data });
}