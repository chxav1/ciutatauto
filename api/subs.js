// Subtítulos en catalán: recibe un trozo de audio (WAV 16 kHz mono, lo prepara el navegador) y lo transcribe
// con Whisper large-v3 en Groq (plan gratuito). También guarda la lista de palabras del equipo (nombres propios…).
import { get, put } from "./_kv.js";

export const config = { maxDuration: 60 };
const GLOSS = "subs-glossary.json";

async function readGloss() { const r = await get(GLOSS, {}); return r ? JSON.parse(r.stream) : []; }

export async function GET() {
  try { return Response.json({ words: await readGloss(), ready: !!process.env.GROQ_API_KEY }, { headers: { "cache-control": "no-store" } }); }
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

export async function POST(request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "Falta configurar la clave de Groq (GROQ_API_KEY) en Vercel" }, { status: 503 });
  try {
    const audio = await request.arrayBuffer();
    if (!audio.byteLength) throw new Error("No ha llegado el audio");
    if (audio.byteLength > 4.4e6) throw new Error("Trozo de audio demasiado grande");
    // el «prompt» de Whisper ayuda a escribir bien nombres y a mantener el catalán (máx. ~224 tokens)
    let words = []; try { words = await readGloss(); } catch {}
    const prompt = ("Transcripció en català. " + (words.length ? words.join(", ") + "." : "")).slice(0, 700);
    const fd = new FormData();
    fd.append("file", new Blob([audio], { type: "audio/wav" }), "audio.wav");
    fd.append("model", "whisper-large-v3");
    fd.append("language", "ca");
    fd.append("response_format", "verbose_json");
    fd.append("timestamp_granularities[]", "word");
    fd.append("timestamp_granularities[]", "segment");
    fd.append("temperature", "0");
    fd.append("prompt", prompt);
    let r;
    for (let i = 0; i < 3; i++) {
      r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: fd });
      if (r.status !== 429 && r.status < 500) break;
      await new Promise(ok => setTimeout(ok, 1500 * (i + 1)));
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j?.error?.message || `Error ${r.status}`;
      throw new Error(r.status === 429 ? "Hemos llegado al límite gratuito de Groq por ahora. Prueba en unos minutos." : "Transcripción: " + msg);
    }
    return Response.json({
      words: (j.words || []).map(w => ({ w: w.word, s: w.start, e: w.end })),
      segments: (j.segments || []).map(s => ({ t: s.text, s: s.start, e: s.end, ns: s.no_speech_prob ?? 0 }))
    });
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
