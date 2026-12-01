// Tareas del equipo: una columna por persona y una de promos. Una tarea puede ser de varias personas a la vez
// (cols) y cada una la marca como hecha por su cuenta (doneBy). Un único archivo tasks.json.
import { get, put, BlobPreconditionFailedError } from "./_kv.js";

const PATH = "tasks.json";
let cache = { etag: null, rows: [], at: 0 };

// formato antiguo (col/done) -> nuevo (cols/doneBy)
const norm = t => {
  if (!Array.isArray(t.cols)) t.cols = t.col ? [t.col] : [];
  if (!t.doneBy || typeof t.doneBy != "object") t.doneBy = {};
  if (t.done && t.col && !t.doneBy[t.col]) t.doneBy[t.col] = t.doneAt || Date.now();
  delete t.col; delete t.done; delete t.doneAt;
  return t;
};
async function read(fresh) {
  if (!fresh && Date.now() - cache.at < 3000) return cache;
  const r = await get(PATH, { ifNoneMatch: !fresh && cache.etag ? cache.etag : undefined });
  if (!r) cache = { etag: null, rows: [], at: Date.now() };
  else if (r.statusCode === 304) cache.at = Date.now();
  else cache = { etag: r.blob.etag, rows: JSON.parse(r.stream).map(norm), at: Date.now() };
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
const colsOf = v => { const a = [...new Set((Array.isArray(v) ? v : [v]).map(x => str(x, 40)).filter(Boolean))].slice(0, 20); if (!a.length) throw new Error("Elige al menos una persona"); return a; };
function clean(p) {
  const o = {};
  if ("text" in p) { o.text = str(p.text, 600); if (!o.text) throw new Error("Escribe la tarea"); }
  if ("cols" in p) o.cols = colsOf(p.cols);
  if ("due" in p) o.due = okDay(p.due) ? p.due : "";
  if ("ord" in p) o.ord = Number.isFinite(+p.ord) ? +p.ord : Date.now();
  return o;
}
const out = c => Response.json({ v: c.etag, tasks: c.rows }, { headers: { "cache-control": "no-store" } });
const find = (rows, id) => { const r = rows.find(x => x.id === id); if (!r) throw new Error("Esa tarea ya no existe"); return r; };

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
      const t = { id: "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), doneBy: {}, due: "", by: str(op.by, 40), at: Date.now(), ord: Date.now(),
        ...clean({ text: op.text, cols: op.cols ?? op.col, due: op.due || "" }) };
      c = await write(rows => { rows.push(t); return rows.slice(-2000); });
    } else if (op.type === "update") {
      const patch = clean(op.patch || {});
      c = await write(rows => { const r = find(rows, op.id); Object.assign(r, patch);
        if (patch.cols) for (const k of Object.keys(r.doneBy)) if (!r.cols.includes(k)) delete r.doneBy[k]; return rows; });
    } else if (op.type === "toggle") {
      // cada persona marca su parte
      const col = str(op.col, 40);
      c = await write(rows => { const r = find(rows, op.id); if (op.done) r.doneBy[col] = Date.now(); else delete r.doneBy[col]; return rows; });
    } else if (op.type === "move") {
      // arrastrar de una columna a otra (y ordenar)
      const from = str(op.from, 40), to = str(op.to, 40);
      c = await write(rows => { const r = find(rows, op.id);
        if (from && to && from !== to) { r.cols = r.cols.filter(x => x !== from); if (!r.cols.includes(to)) r.cols.push(to); if (r.doneBy[from]) { r.doneBy[to] = r.doneBy[from]; delete r.doneBy[from]; } }
        if (Number.isFinite(+op.ord)) r.ord = +op.ord; return rows; });
    } else if (op.type === "delete") {
      c = await write(rows => rows.filter(x => x.id !== op.id));
    } else if (op.type === "clearDone") {
      // quita de esta columna lo que ya está hecho; si la tarea se queda sin nadie, se borra
      const col = str(op.col, 40);
      c = await write(rows => rows.map(r => { if (r.cols.includes(col) && r.doneBy[col]) { r.cols = r.cols.filter(x => x !== col); delete r.doneBy[col]; } return r; }).filter(r => r.cols.length));
    } else throw new Error("Operación no válida");
    return out(c);
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
