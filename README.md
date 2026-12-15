# Cena

Monte uma cena (hora, céu, ar, lugar e humor) ou descreva em texto, e receba uma playlist do Spotify que combina com ela.

PWA em **React + Vite + TypeScript**, com uma API pequena em **Express** que conversa com a IA. O login no Spotify usa **PKCE**, direto do navegador, então não precisa de client secret.

## Rodando local

```bash
npm install
cp .env.example .env   # preencha as variáveis
npm run dev            # web em http://127.0.0.1:5173 e API em :8787
```

Abra **http://127.0.0.1:5173**, e não `localhost`: o redirect do Spotify precisa bater exatamente com o endereço.

## Variáveis (.env)

| Variável | Onde | O que é |
|---|---|---|
| `VITE_SPOTIFY_CLIENT_ID` | front | Client ID do app no dashboard do Spotify |
| `VITE_SPOTIFY_REDIRECT_URI` | front | `http://127.0.0.1:5173/callback` em dev |
| `LLM_PROVIDER` | API | `anthropic` (padrão) ou `groq` |
| `GROQ_API_KEY` | API | Chave do Groq, nível gratuito em https://console.groq.com/keys |
| `GROQ_MODEL` | API | Padrão `openai/gpt-oss-120b` |
| `ANTHROPIC_API_KEY` | API | Chave da API da Anthropic (fica só no servidor) |
| `ANTHROPIC_MODEL` | API | Padrão `claude-sonnet-5-5` |
| `PORT` / `HOST` | API | Padrão `8787` / `127.0.0.1` (em deploy use `HOST=0.0.0.0`) |

## Configurando o Spotify

1. Crie um app em https://developer.spotify.com/dashboard e marque **Web API**.
2. Em **Redirect URIs**, adicione `http://127.0.0.1:5173/callback`. Em produção, adicione também a URL https do seu domínio + `/callback`.
3. Em **User Management**, adicione o e-mail de cada pessoa que vai testar.

No modo de desenvolvimento, o Spotify exige que **a conta dona do app seja Premium**, e ele aceita no máximo **5 usuários autorizados**.

## Como funciona

1. **Escolher:** cada passo mostra 2 opções sorteadas de um conjunto de 4. "roletar" sorteia outra dupla e "tanto faz" deixa aquele eixo livre pra IA decidir.
2. **Descrever:** `POST /api/parse` transforma o texto em uma cena estruturada (os mesmos campos das escolhas) mais os `extras`, que são os detalhes sensoriais que não cabem nos campos.
3. **Trilha:** `POST /api/curate` recebe a cena e devolve título, descrição e cerca de 25 faixas (nome e artista).
4. **Spotify:** o app busca cada faixa (`/search`), cria a playlist privada (`POST /me/playlists`) e adiciona as músicas (`POST /playlists/{id}/items`). Esses são os endpoints que valem depois das mudanças da API em fev/2026.

Se você clicar em "Criar playlist" sem estar logado, a cena e a trilha ficam guardadas, você faz o login e o app continua a criação sozinho na volta.

## Produção

```bash
npm run build
HOST=0.0.0.0 npm start   # serve o PWA (dist/) e a API na mesma porta
```

Pra instalar como PWA no celular, o app precisa estar em **https**.

## Estrutura

```
server/            API (Express): parse, curate, health
src/scene/         eixos da cena + desenho em camadas
src/lib/spotify.ts PKCE, busca, criação da playlist
src/lib/api.ts     chamadas pra API
src/App.tsx        fluxo das telas
```

## Próximos passos

- STT no botão de microfone (Web Speech API ou Whisper), alimentando o mesmo `/api/parse`.
- Arte final da cena gerada por IA e um card pra compartilhar no story.
- Rate limit na API antes de abrir pra mais gente.
