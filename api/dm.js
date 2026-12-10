// Mensajes directos en tiempo real (panel privado). Cada mensaje se guarda como mucho 24 h.
// El servidor solo devuelve a cada navegador los mensajes en los que participa su propio perfil,
// así nadie del equipo ve los mensajes de los demás.
import { get, put, BlobPreconditionFailedError } from "./_kv.js";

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
const H = { "cache-control": "no-store" };

export async function GET(request) {
  try {
    const me = str(new URL(request.url).searchParams.get("me"), 40);
    const { rows } = await read();
    const mine = me ? rows.filter(r => r.to === me || r.from === me) : [];
    return Response.json({ items: mine.sort((a, b) => a.at - b.at) }, { headers: H });
  } catch (e) { return Response.json({ error: e.message, items: [] }, { status: 500, headers: H }); }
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
