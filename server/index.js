import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { AXES, cleanScene, describeScene } from './scene.js';
import { aiConfigured, askJson, LlmError } from './llm.js';
import { cleanTaste, describeTaste, languageRule } from './taste.js';

const app = express();
app.use(express.json({ limit: '20kb' }));

const axesSpec = Object.entries(AXES)
  .map(([k, v]) => `"${k}": ${v.map((x) => `"${x}"`).join(' | ')} | null`)
  .join(',\n  ');

// Texto livre -> cena estruturada
app.post('/api/parse', async (req, res, next) => {
  try {
    const text = String(req.body?.text || '').trim().slice(0, 600);
    if (!text) return res.status(400).json({ error: 'Descreva a cena.' });

    const out = await askJson({
      maxTokens: 400,
      system:
        'Você traduz a descrição de uma cena imaginada em campos estruturados. ' +
        'Responda SOMENTE com JSON, sem comentários. Use null quando o texto não disser nada sobre o campo. ' +
        'Em "extras", resuma em até 140 caracteres os detalhes sensoriais que não cabem nos campos (cheiros, sons, objetos, pessoas).',
      user: `Formato:\n{\n  ${axesSpec},\n  "extras": string\n}\n\nDescrição da pessoa:\n"""${text}"""`,
    });

    res.json({ scene: cleanScene(out), extras: String(out.extras || '').slice(0, 200) });
  } catch (err) {
    next(err);
  }
});

// Cena -> título + lista de faixas
app.post('/api/curate', async (req, res, next) => {
  try {
    const scene = cleanScene(req.body?.scene);
    const extras = String(req.body?.extras || '').slice(0, 200);
    const taste = cleanTaste(req.body?.taste);
    const tasteBlock = describeTaste(taste);

    const out = await askJson({
      maxTokens: 2500,
      system:
        'Você é um curador musical com ouvido de diretor de fotografia. A partir de uma cena imaginada, ' +
        'monta a trilha que tocaria nela. Regras: 25 músicas reais, que existam no Spotify, com o nome exato da faixa ' +
        'e do artista principal; no máximo 2 músicas por artista; ordem pensada como uma sequência (abre suave, ' +
        `tem um ponto alto, fecha bem); ${languageRule(taste)}; evite o óbvio ` +
        'quando houver opção melhor. Título em português, curto e poético, que soe como a própria cena (sem aspas, ' +
        'sem emojis, até 48 caracteres). Descrição em uma frase, até 120 caracteres. ' +
        'Se vier um bloco "Gosto da pessoa", as regras dele valem acima destas (exceto as de formato). ' +
        'Responda SOMENTE com JSON.',
      user:
        `Cena:\n${describeScene(scene, extras)}\n\n` +
        (tasteBlock ? `${tasteBlock}\n\n` : '') +
        'Formato:\n{"title": string, "description": string, "tracks": [{"title": string, "artist": string}]}',
    });

    const tracks = Array.isArray(out.tracks)
      ? out.tracks
          .filter((t) => t && t.title && t.artist)
          .slice(0, 30)
          .map((t) => ({ title: String(t.title).slice(0, 120), artist: String(t.artist).slice(0, 120) }))
      : [];
    if (!tracks.length) throw new LlmError('A IA não devolveu faixas');

    res.json({
      title: String(out.title || 'Sua cena').slice(0, 60),
      description: String(out.description || '').slice(0, 160),
      tracks,
    });
  } catch (err) {
    next(err);
  }
});

// Áudio do microfone -> texto (Whisper no Groq, nível gratuito)
app.post('/api/transcribe', express.raw({ type: ['audio/*', 'video/webm'], limit: '4mb' }), async (req, res, next) => {
  try {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new LlmError('GROQ_API_KEY não configurada no .env', 500);
    if (!req.body?.length) return res.status(400).json({ error: 'Áudio vazio.' });

    const type = (req.headers['content-type'] || 'audio/webm').split(';')[0];
    const ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : type.includes('wav') ? 'wav' : 'webm';
    const form = new FormData();
    form.append('file', new Blob([req.body], { type }), `fala.${ext}`);
    form.append('model', process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo');
    form.append('language', 'pt');
    form.append('response_format', 'json');

    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}` },
      body: form,
    });
    if (!r.ok) throw new LlmError(`Erro na transcrição (${r.status}): ${(await r.text().catch(() => '')).slice(0, 300)}`);
    const data = await r.json();
    res.json({ text: String(data.text || '').trim() });
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, ai: aiConfigured() }));

// Em produção (npm run build && npm start) serve o PWA também
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Áudio longo demais: grave um trecho mais curto.' });
  const status = err instanceof LlmError ? err.status : 500;
  console.error('[api]', err.message);
  res.status(status).json({ error: err.message || 'Erro inesperado' });
});

// Na Vercel o app vira uma função (api/index.js) e não abre porta própria
export default app;

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || '127.0.0.1';
  app.listen(port, host, () => console.log(`API em http://${host}:${port}`));
}
