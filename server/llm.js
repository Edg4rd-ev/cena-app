// Provedor de IA escolhido por LLM_PROVIDER no .env: "anthropic" (padrão) ou "groq".

export class LlmError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

const PROVIDERS = {
  anthropic: {
    keyVar: 'ANTHROPIC_API_KEY',
    async complete({ key, system, user, maxTokens }) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
          max_tokens: maxTokens,
          system,
          messages: [{ role: 'user', content: user }],
        }),
      });
      const data = await readJson(res);
      return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    },
  },

  // API compatível com OpenAI. Nível gratuito em https://console.groq.com/keys
  groq: {
    keyVar: 'GROQ_API_KEY',
    async complete({ key, system, user, maxTokens }) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          // gpt-oss raciocina antes de responder e isso consome tokens: folga extra
          max_completion_tokens: maxTokens + 2000,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      });
      const data = await readJson(res);
      return data.choices?.[0]?.message?.content || '';
    },
  },
};

function provider() {
  const name = (process.env.LLM_PROVIDER || 'anthropic').toLowerCase();
  const p = PROVIDERS[name];
  if (!p) throw new LlmError(`LLM_PROVIDER desconhecido: "${name}" (use anthropic ou groq)`, 500);
  return p;
}

/** true se o provedor escolhido tem chave configurada. */
export function aiConfigured() {
  try {
    return Boolean(process.env[provider().keyVar]);
  } catch {
    return false;
  }
}

async function readJson(res) {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new LlmError(`Erro da API de IA (${res.status}): ${body.slice(0, 300)}`);
  }
  return res.json();
}

/** Chama o modelo e devolve o primeiro objeto JSON da resposta. */
export async function askJson({ system, user, maxTokens = 2000 }) {
  const p = provider();
  const key = process.env[p.keyVar];
  if (!key) throw new LlmError(`${p.keyVar} não configurada no .env`, 500);

  const text = await p.complete({ key, system, user, maxTokens });
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new LlmError('A IA não devolveu JSON');
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new LlmError('JSON inválido vindo da IA');
  }
}
