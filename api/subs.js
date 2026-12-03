// Subtítulos en catalán: recibe un trozo de audio (WAV 16 kHz mono, lo prepara el navegador) y lo transcribe.
// También guarda la lista de palabras del equipo (nombres propios…).
import { get, put } from "./_kv.js";

export const config = { maxDuration: 60 };
const GLOSS = "subs-glossary.json";

async function readGloss() { const r = await get(GLOSS, {}); return r ? JSON.parse(r.stream) : []; }

export async function GET() {
  try { return Response.json({ words: await readGloss(), ready: true }, { headers: { "cache-control": "no-store" } }); }
  catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}

export async function PUT(request) {
  try {
    const j = await request.json();
    const words = [...new Set((j.words || []).map(w => String(w).trim().slice(0, 60)).filter(Boolean))].slice(0, 150);
    await put(GLOSS, JSON.stringify(words), {});
    return Response.json({ words });
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}

// Transcripción sin claves: AI Gateway de Vercel (se autentica sola con el token OIDC del propio despliegue)
// usando ElevenLabs Scribe v2, el mejor en catalán. Si algún día hay GROQ_API_KEY, se puede usar Whisper en Groq.
async function viaGateway(audio, request) {
  const tok = request.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!tok) throw new Error("La transcripción no está disponible en este entorno");
  let r;
  for (let i = 0; i < 3; i++) {
    r = await fetch("https://ai-gateway.vercel.sh/v4/ai/transcription-model", {
      method: "POST",
      headers: { authorization: `Bearer ${tok}`, "ai-gateway-protocol-version": "0.0.1", "ai-transcription-model-specification-version": "4", "ai-model-id": "elevenlabs/scribe-v2", "content-type": "application/json" },
      body: JSON.stringify({ audio: Buffer.from(audio).toString("base64"), mediaType: "audio/wav", providerOptions: { elevenlabs: { languageCode: "ca", tagAudioEvents: false, diarize: false } } })
    });
    if (r.status !== 429 && r.status < 500) break;
    await new Promise(ok => setTimeout(ok, 1500 * (i + 1)));
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.error?.message || j?.message || `Error ${r.status}`;
    if (r.status === 402 || /credit|quota|balance/i.test(msg)) throw new Error("Se ha acabado el crédito gratuito de transcripción de este mes. (" + msg + ")");
    throw new Error("Transcripción: " + msg);
  }
  const segs = (j.segments || []).map(x => ({ w: String(x.text ?? ""), s: +x.startSecond || 0, e: +x.endSecond || 0 })).filter(x => x.w.trim());
  // Scribe devuelve palabra a palabra (con su puntuación); si viniera por frases, el navegador las reparte
  const words = segs.every(x => !/\s/.test(x.w.trim())) ? segs : [];
  return { words, segments: words.length ? [] : segs.map(x => ({ t: x.w, s: x.s, e: x.e, ns: 0 })), text: j.text || "" };
}

async function viaGroq(audio, key, words) {
  const prompt = ("Transcripció en català. " + (words.length ? words.join(", ") + "." : "")).slice(0, 700);
  const fd = new FormData();
  fd.append("file", new Blob([audio], { type: "audio/wav" }), "audio.wav");
  fd.append("model", "whisper-large-v3"); fd.append("language", "ca"); fd.append("response_format", "verbose_json");
  fd.append("timestamp_granularities[]", "word"); fd.append("timestamp_granularities[]", "segment"); fd.append("temperature", "0"); fd.append("prompt", prompt);
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 429 ? "Límite gratuito de Groq alcanzado. Prueba en unos minutos." : "Transcripción: " + (j?.error?.message || r.status));
  return { words: (j.words || []).map(w => ({ w: w.word, s: w.start, e: w.end })), segments: (j.segments || []).map(s => ({ t: s.text, s: s.start, e: s.end, ns: s.no_speech_prob ?? 0 })) };
}

// las palabras del equipo se escriben siempre igual que en la lista (mayúsculas, acentos…)
function fixWords(out, gloss) {
  if (!gloss.length) return out;
  const plain = x => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const map = new Map(gloss.filter(g => !/\s/.test(g)).map(g => [plain(g), g]));
  const fix = t => t.replace(/[\p{L}·'’-]+/gu, m => map.get(plain(m)) || m);
  out.words.forEach(w => w.w = fix(w.w)); out.segments.forEach(s => s.t = fix(s.t));
  const multi = gloss.filter(g => /\s/.test(g));
  if (multi.length) out.segments.forEach(s => { for (const g of multi) s.t = s.t.replace(new RegExp(g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), g); });
  return out;
}

export async function POST(request) {
  try {
    const audio = await request.arrayBuffer();
    if (!audio.byteLength) throw new Error("No ha llegado el audio");
    if (audio.byteLength > 4.4e6) throw new Error("Trozo de audio demasiado grande");
    let gloss = []; try { gloss = await readGloss(); } catch {}
    const out = process.env.GROQ_API_KEY ? await viaGroq(audio, process.env.GROQ_API_KEY, gloss) : await viaGateway(audio, request);
    return Response.json(fixWords(out, gloss));
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
