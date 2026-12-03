// Historial de subtítulos del equipo: cada transcripción se guarda 24 horas (palabras + frases corregidas) y se borra sola.
import { get, put, BlobPreconditionFailedError } from "./_kv.js";

const PATH = "subs-history.json", KEEP = 864e5;
const fresh = rows => rows.filter(r => Date.now() - r.at < KEEP);

async function read() { const r = await get(PATH, {}); return r ? { etag: r.blob.etag, rows: fresh(JSON.parse(r.stream)) } : { etag: null, rows: [] }; }
async function write(fn) {
  for (let i = 0; i < 6; i++) {
    const c = await read(), rows = fn(c.rows);
    try { await put(PATH, JSON.stringify(rows), c.etag && i < 4 ? { ifMatch: c.etag } : {}); return rows; }
    catch (e) { if (e instanceof BlobPreconditionFailedError) continue; throw e; }
  }
  throw new Error("Mucha actividad a la vez, prueba otra vez");
}
const str = (v, n) => String(v ?? "").slice(0, n);
const cleanCues = c => (Array.isArray(c) ? c : []).slice(0, 3000).map(x => ({ s: +x.s || 0, e: +x.e || 0, text: str(x.text, 400) }));
const cleanWords = w => (Array.isArray(w) ? w : []).slice(0, 20000).map(x => ({ t: str(x.t, 80), s: +x.s || 0, e: +x.e || 0 }));
const list = rows => rows.map(({ id, name, by, at, dur, cues }) => ({ id, name, by, at, dur, n: (cues || []).length, first: (cues || []).find(c => c.text && c.text.trim())?.text.slice(0, 70) || "" })).sort((a, b) => b.at - a.at);
const H = { "cache-control": "no-store" };

export async function GET(request) {
  try {
    const id = new URL(request.url).searchParams.get("id"), { rows } = await read();
    if (id) { const r = rows.find(x => x.id === id); return r ? Response.json(r, { headers: H }) : Response.json({ error: "Este archivo ya no está en el historial" }, { status: 404 }); }
    return Response.json({ items: list(rows), keepHours: 24 }, { headers: H });
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}

export async function POST(request) {
  let op;
  try { op = await request.json(); } catch { return Response.json({ error: "JSON no válido" }, { status: 400 }); }
  try {
    if (op.type === "add") {
      const e = { id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: str(op.name, 120) || "subtítols", by: str(op.by, 40), at: Date.now(), dur: +op.dur || 0, words: cleanWords(op.words), cues: cleanCues(op.cues), opt: op.opt || {} };
      await write(rows => [...rows, e].slice(-60));
      return Response.json({ id: e.id });
    }
    if (op.type === "update") {
      await write(rows => { const r = rows.find(x => x.id === op.id); if (!r) throw new Error("Este archivo ya no está en el historial"); if (op.cues) r.cues = cleanCues(op.cues); if (op.opt) r.opt = op.opt; return rows; });
      return Response.json({ ok: true });
    }
    if (op.type === "delete") { await write(rows => rows.filter(x => x.id !== op.id)); return Response.json({ ok: true }); }
    throw new Error("Operación no válida");
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
