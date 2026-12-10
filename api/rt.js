// /api/rt
//  GET            -> datos públicos para conectarse al aviso instantáneo (Supabase Realtime). La clave anon es pública por diseño.
//  GET ?dm=<id>   -> mensajes directos en los que participa ese perfil (los demás no ven nada ajeno).
//  POST           -> enviar / marcar / responder un mensaje directo. Cada mensaje se guarda como mucho 24 h.
import { TOPIC, get, put, BlobPreconditionFailedError } from "./_kv.js";

const PATH = "dm.json", KEEP = 864e5, MAX = 60;
const fresh = rows => rows.filter(r => Date.now() - r.at < KEEP);
async function read() { const r = await get(PATH, {}); return r ? { etag: r.blob.etag, rows: fresh(JSON.parse(r.stream)) } : { etag: null, rows: [] }; }
async function write(fn) {
  for (let i = 0; i < 6; i++) {
    const c = await read(); let out;
    const rows = fn(c.rows, v => { out = v; });
    try { await put(PATH, JSON.stringify(rows.slice(-MAX)), c.etag && i < 4 ? { ifMatch: c.etag } : {}); return out; }
    catch (e) { if (e instanceof BlobPreconditionFailedError) continue; throw e; }
  }
  throw new Error("Mucha actividad a la vez, prueba otra vez");
}
const str = (v, n) => String(v ?? "").slice(0, n);
const NS = { "cache-control": "no-store" };

export async function GET(request) {
  const me = str(new URL(request.url).searchParams.get("dm"), 40);
  if (me !== null && me !== "") {
    try { const { rows } = await read(); return Response.json({ items: rows.filter(r => r.to === me || r.from === me).sort((a, b) => a.at - b.at) }, { headers: NS }); }
    catch (e) { return Response.json({ error: e.message, items: [] }, { status: 500, headers: NS }); }
  }
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "";
  const ver = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "";
  return Response.json({ url, key, topic: TOPIC, ver }, { headers: { "cache-control": "private, max-age=3600" } });
}

export async function POST(request) {
  let op;
  try { op = await request.json(); } catch { return Response.json({ error: "JSON no válido" }, { status: 400 }); }
  try {
    if (op.type === "send") {
      const text = str(op.text, 1000).trim();
      if (!text || !op.from || !op.to) throw new Error("Faltan datos");
      const m = { id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), from: str(op.from, 40), to: str(op.to, 40), text, at: Date.now(), status: "sent", reply: "" };
      await write(rows => { rows.push(m); return rows; });
      return Response.json({ id: m.id });
    }
    const id = str(op.id, 40), by = str(op.by, 40);
    if (op.type === "seen" || op.type === "ack" || op.type === "reply") {
      await write((rows, done) => {
        const m = rows.find(r => r.id === id && r.to === by); // solo el destinatario cambia su estado
        if (m) {
          if (op.type === "seen") { if (m.status === "sent") { m.status = "seen"; m.seenAt = Date.now(); } }
          else if (op.type === "ack") { m.status = "done"; m.seenAt = m.seenAt || Date.now(); }
          else { m.reply = str(op.text, 1000).trim(); m.status = "replied"; m.seenAt = m.seenAt || Date.now(); m.replyAt = Date.now(); }
        }
        done({ ok: true }); return rows;
      });
      return Response.json({ ok: true });
    }
    if (op.type === "clear") { // el remitente retira un mensaje de su panel
      await write((rows, done) => { done({ ok: true }); return rows.filter(r => !(r.id === id && r.from === by)); });
      return Response.json({ ok: true });
    }
    throw new Error("Operación no válida");
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
