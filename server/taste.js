// Gosto musical da pessoa -> instruções para a curadoria.

const TOTAL = 25;

const strList = (v, max, len) =>
  Array.isArray(v)
    ? v.filter((x) => typeof x === 'string' && x.trim()).slice(0, max).map((x) => x.trim().slice(0, len))
    : [];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50;
};

/** Valida o que veio do navegador. Devolve null se não houver nada útil. */
export function cleanTaste(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const taste = {
    discovery: num(raw.discovery),
    obscurity: num(raw.obscurity),
    language: ['mix', 'br', 'intl'].includes(raw.language) ? raw.language : 'mix',
    avoid: typeof raw.avoid === 'string' ? raw.avoid.replace(/\s+/g, ' ').trim().slice(0, 200) : '',
    artists: strList(raw.artists, 40, 80),
    tracks: strList(raw.tracks, 25, 140),
  };
  return taste;
}

const LANGUAGE = {
  mix: 'misture brasileiras e internacionais quando fizer sentido',
  br: 'priorize música brasileira (pelo menos 2/3 da lista), com internacionais só quando servirem muito bem à cena',
  intl: 'priorize música internacional (pelo menos 2/3 da lista), com brasileiras só quando servirem muito bem à cena',
};

/** Regra de idioma para o prompt de sistema. */
export function languageRule(taste) {
  return LANGUAGE[taste?.language || 'mix'];
}

/** Bloco com o gosto da pessoa para o prompt do usuário. Vazio se não houver perfil nem preferências. */
export function describeTaste(taste) {
  if (!taste) return '';
  const lines = [];
  const known = Math.round((TOTAL * (100 - taste.discovery)) / 100);

  if (taste.artists.length) {
    lines.push(`Artistas que a pessoa mais ouve (do mais ao menos ouvido): ${taste.artists.join('; ')}.`);
    if (taste.tracks.length) lines.push(`Faixas que ela tem ouvido: ${taste.tracks.join('; ')}.`);

    if (taste.discovery <= 15) {
      lines.push(
        `Modo "só o que eu conheço": praticamente todas as faixas devem ser de artistas da lista acima ` +
          '(pode repetir até 3 por artista e pode usar faixas que ela já ouve). Fuja da lista só se nada dela couber na cena.',
      );
    } else if (taste.discovery >= 85) {
      lines.push(
        'Modo "me surpreenda": no máximo 3 faixas de artistas da lista. O resto são descobertas: artistas que ela ' +
          'provavelmente não conhece, mas que conversam com esse gosto (mesma cena, época, sonoridade ou influência). ' +
          '(Quão conhecidas essas descobertas são é definido pela regra de popularidade abaixo.)',
      );
    } else {
      lines.push(
        `Proporção: cerca de ${known} das ${TOTAL} faixas de artistas da lista; as outras ${TOTAL - known} de artistas ` +
          'que ela provavelmente não conhece, mas que soam próximos desse gosto.',
      );
    }
    lines.push('A cena continua mandando: se um artista do gosto não combina com ela, não force.');
  } else {
    // Sem Spotify: só o nível de descoberta
    if (taste.discovery <= 15) lines.push('A pessoa quer artistas que ela provavelmente já conhece.');
    else if (taste.discovery >= 85) lines.push('A pessoa quer ser surpreendida com artistas novos para ela.');
  }

  const o = taste.obscurity;
  if (o <= 15) {
    lines.push(
      'Popularidade: só hits. Escolha as faixas mais famosas e tocadas de cada artista e artistas amplamente conhecidos. ' +
        'Aqui vale o óbvio, desde que combine com a cena.',
    );
  } else if (o <= 40) {
    lines.push('Popularidade: prefira faixas e artistas conhecidos, com poucas escolhas fora do óbvio.');
  } else if (o >= 85) {
    lines.push(
      'Popularidade: bem lado B. Evite os maiores sucessos de cada artista; prefira faixas de álbum, lados B e artistas de nicho. ' +
        'Tudo tem que existir no Spotify: na dúvida sobre o nome exato de uma faixa rara, escolha outra.',
    );
  } else if (o >= 60) {
    lines.push('Popularidade: mais lado B. Prefira faixas menos tocadas aos maiores sucessos, com alguns conhecidos no meio.');
  }

  if (taste.avoid) lines.push(`Nunca inclua (gêneros ou artistas): ${taste.avoid}.`);
  return lines.length ? `Gosto da pessoa:\n${lines.map((l) => `- ${l}`).join('\n')}` : '';
}
