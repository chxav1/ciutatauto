// Tareas del equipo: una columna por persona y una de promos. Un único archivo tasks.json.
import { get, put, BlobPreconditionFailedError } from "./_kv.js";

const PATH = "tasks.json";
let cache = { etag: null, rows: [], at: 0 };

async function read(fresh) {
  if (!fresh && Date.now() - cache.at < 3000) return cache;
  const r = await get(PATH, { ifNoneMatch: !fresh && cache.etag ? cache.etag : undefined });
  if (!r) cache = { etag: null, rows: [], at: Date.now() };
  else if (r.statusCode === 304) cache.at = Date.now();
  else cache = { etag: r.blob.etag, rows: JSON.parse(r.stream), at: Date.now() };
  return cache;
}
async function write(fn) {
  for (let i = 0; i < 6; i++) {
    const c = await read(true), rows = fn(structuredClone(c.rows));
    try {
      const r = await put(PATH, JSON.stringify(rows), c.etag && i < 4 ? { ifMatch: c.etag } : {});
      cache = { etag: r.etag, rows, at: Date.now() };
      return cache;
    } catch (e) { if (e instanceof BlobPreconditionFailedError) continue; throw e; }
  }
  throw new Error("Mucha actividad a la vez, prueba otra vez");
}

const str = (v, n) => String(v ?? "").trim().slice(0, n);
const okDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
function clean(p) {
  const o = {};
  if ("text" in p) { o.text = str(p.text, 600); if (!o.text) throw new Error("Escribe la tarea"); }
  if ("col" in p) { o.col = str(p.col, 40); if (!o.col) throw new Error("Falta la columna"); }
  if ("done" in p) { o.done = !!p.done; o.doneAt = o.done ? Date.now() : 0; }
  if ("due" in p) o.due = okDay(p.due) ? p.due : "";
  if ("ord" in p) o.ord = Number.isFinite(+p.ord) ? +p.ord : Date.now();
  return o;
}
const out = c => Response.json({ v: c.etag, tasks: c.rows }, { headers: { "cache-control": "no-store" } });

export async function GET(request) {
  try {
    const v = new URL(request.url).searchParams.get("v"), c = await read(false);
    if (v && c.etag && v === c.etag) return Response.json({ v, same: true }, { headers: { "cache-control": "no-store" } });
    return out(c);
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}

export async function POST(request) {
  let op;
  try { op = await request.json(); } catch { return Response.json({ error: "JSON no válido" }, { status: 400 }); }
  try {
    let c;
    if (op.type === "add") {
      const t = { id: "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), done: false, doneAt: 0, due: "", by: str(op.by, 40), at: Date.now(), ord: Date.now(), ...clean({ text: op.text, col: op.col, due: op.due || "" }) };
      c = await write(rows => { rows.push(t); return rows.slice(-2000); });
    } else if (op.type === "update") {
      const patch = clean(op.patch || {});
      c = await write(rows => { const r = rows.find(x => x.id === op.id); if (!r) throw new Error("Esa tarea ya no existe"); Object.assign(r, patch); return rows; });
    } else if (op.type === "delete") {
      c = await write(rows => rows.filter(x => x.id !== op.id));
    } else if (op.type === "clearDone") {
      const col = str(op.col, 40);
      c = await write(rows => rows.filter(x => !(x.done && x.col === col)));
    } else throw new Error("Operación no válida");
    return out(c);
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
