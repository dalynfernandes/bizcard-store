"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type CardRow = {
  id: string;
  created_at: string;
  file_url: string | null;
  file_path: string;
  name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
};

export default function Home() {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<CardRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");

  async function load() {
    const { data, error } = await supabase
      .from("business_cards")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      setStatus(`Load error: ${error.message}`);
      return;
    }
    setRows((data ?? []) as CardRow[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function upload() {
    if (!file) {
      setStatus("Pick a photo first.");
      inputRef.current?.click();
      return;
    }

    setBusy(true);
    setStatus("Uploading...");
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/cards/upload", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Show the actual server error (super important for debugging)
        throw new Error(json?.error || json?.message || "Upload failed");
      }

      setFile(null);
      setStatus("Upload complete.");
      await load();
    } catch (e: any) {
      setStatus(`Upload error: ${e?.message || "Unknown error"}`);
    } finally {
      setBusy(false);
    }
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) => {
      const hay = [r.name, r.company, r.email, r.phone, r.notes, r.file_path]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [rows, q]);

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
        Business Card Store
      </h1>

      <section
        style={{
          border: "1px solid #ddd",
          borderRadius: 12,
          padding: 12,
          marginBottom: 16,
        }}
      >
        {/* Hidden file input (we trigger it with the button) */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setFile(f);
            setStatus(f ? `Selected: ${f.name} (${Math.round(f.size / 1024)} KB)` : "No file selected");
          }}
        />

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #222",
              background: "#fff",
              fontWeight: 700,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            Choose Photo
          </button>

          <button
            type="button"
            onClick={upload}
            disabled={busy}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #222",
              background: busy ? "#eee" : "#111",
              color: busy ? "#111" : "#fff",
              fontWeight: 700,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {busy ? "Uploading..." : "Upload"}
          </button>

          <button
            type="button"
            onClick={() => {
              setFile(null);
              setStatus("Cleared selection.");
              if (inputRef.current) inputRef.current.value = "";
            }}
            disabled={busy}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #aaa",
              background: "#fff",
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            Clear
          </button>
        </div>

        {status && <p style={{ marginTop: 10, color: "#555" }}>{status}</p>}
      </section>

      <section style={{ marginBottom: 12 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, company, email, phone..."
          style={{
            width: "100%",
            padding: 10,
            borderRadius: 10,
            border: "1px solid #ddd",
          }}
        />
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        {filtered.map((r) => (
          <article
            key={r.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: 12,
              padding: 12,
              display: "grid",
              gridTemplateColumns: "96px 1fr",
              gap: 12,
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 96,
                height: 72,
                borderRadius: 10,
                border: "1px solid #eee",
                overflow: "hidden",
                background: "#fafafa",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {r.file_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={r.file_url}
                  alt="business card"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <span style={{ color: "#888", fontSize: 12 }}>No image</span>
              )}
            </div>

            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ fontWeight: 800 }}>{r.name || "Untitled card"}</div>
              <div style={{ color: "#555", fontSize: 14 }}>{r.company || "—"}</div>
              <div style={{ color: "#777", fontSize: 12 }}>
                {new Date(r.created_at).toLocaleString()}
              </div>
              {r.file_url && (
                <a href={r.file_url} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>
                  Open image
                </a>
              )}
            </div>
          </article>
        ))}

        {filtered.length === 0 && <div style={{ color: "#777" }}>No cards found.</div>}
      </section>
    </main>
  );
}