# Artes das cenas (pixel art)

O app monta a cena com **uma imagem de base por lugar e hora** e anima por cima, em código, tudo o que
muda com as outras escolhas: céu (nuvens, chuva, tempestade, estrelas), ar (neblina, vento, calor),
humor (cor e partículas) e as luzes piscando.
Por isso a base é sempre a cena **parada, com céu limpo e sem chuva nem neblina**.

## O que gerar: 16 imagens

| lugar \ hora | madrugada | por (pôr do sol) | tarde | noite (meia-noite) |
| --- | --- | --- | --- | --- |
| quarto  | `quarto-madrugada` | `quarto-por` | `quarto-tarde` | `quarto-noite` |
| estrada | `estrada-madrugada` | `estrada-por` | `estrada-tarde` | `estrada-noite` |
| praia   | `praia-madrugada` | `praia-por` | `praia-tarde` | `praia-noite` |
| cidade  | `cidade-madrugada` | `cidade-por` | `cidade-tarde` | `cidade-noite` |

Salve cada uma em `art/src/` com esse nome e qualquer extensão (`.png`, `.jpg` ou `.webp`), em qualquer
tamanho. Depois rode `npm run art`: o script corta, reduz para a grade de pixels e grava em `public/art/`.

## Regras para todas

- **Formato:** quadrado (1:1) ou retrato 4:5. O script recorta no formato da cena (200×216 pixels de arte)
  pelo centro: deixe o assunto principal nos **85% do meio** e nada importante colado nas bordas.
- **Mesmo enquadramento nas 4 horas de um lugar.** As horas trocam com uma transição suave entre as
  imagens; se a câmera mudar, a cena "pula". Dica: gere primeiro uma hora e use variação ou
  imagem-para-imagem (mesma semente) para repintar as outras três.
- **Céu limpo, sem chuva, sem neblina, sem raios.** O código desenha isso. Pôr do sol pode ter as cores
  do pôr do sol e algumas nuvens finas.
- **Céu visível:** nas cenas externas, pelo menos o terço de cima. No quarto, uma janela grande com céu.
- **Fontes de luz claras:** postes, janelas, abajur, letreiros, faróis. São elas que o código faz
  brilhar e piscar; quanto mais nítidas, melhor.
- **Sem texto legível, marcas ou logos** (letreiros podem ter formas de letra que não formem palavras).
- **Sem pessoas em primeiro plano** (uma silhueta pequena ao longe tudo bem).
- **Pixel art limpa:** sem borrão, sem desfoque de profundidade, sem granulado, sem anti-aliasing.
- Use só imagens que você tem direito de usar no app (confira os termos da ferramenta).

## Modelo de prompt

> pixel art, detailed 16-bit style scene, [LUGAR], [HORA], clear sky, no rain, no fog,
> cozy lo-fi atmosphere, rich small details, visible light sources (street lamps, lit windows),
> limited color palette, crisp pixels, no text, no people in foreground, wide establishing shot,
> square format

Troque `[LUGAR]` e `[HORA]` por:

- **quarto:** `cozy bedroom at night seen from inside, big open window showing the sky, bed, desk lamp, plants, records`
  (ajuste o "at night" para a hora)
- **estrada:** `empty two-lane country road going to the horizon, power poles with wires, fields, distant hills`
- **praia:** `quiet beach with gentle waves, palm trees, small lifeguard hut, wet sand reflections`
- **cidade:** `city street corner with small shops, apartment windows, street lamps, overhead wires`

- **madrugada:** `blue hour before dawn, 4am, dark blue sky with first light on the horizon, moon`
- **por:** `sunset, orange and pink sky, sun low on the horizon, long shadows`
- **tarde:** `bright mid-afternoon, soft blue sky, warm daylight`
- **noite:** `midnight, deep navy sky, moon, stars, lights on`

## Depois de gerar

1. Coloque as imagens em `art/src/` e rode `npm run art`.
2. Veja no app com `?arte=pixel` no endereço (ex.: `http://127.0.0.1:5173/?arte=pixel`). Sem esse
   parâmetro, o app só usa a pixel art quando as 16 estiverem prontas.
3. Os pontos de luz, a linha do horizonte e a área do céu de cada imagem ficam em `art/hotspots.json`
   (coordenadas na grade 200×216). Sem isso a cena funciona, mas as luzes não piscam e o céu é
   estimado como a metade de cima. Dá para pedir ao Claude para marcar olhando as imagens.
