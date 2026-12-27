// Geometria das magias de área: a mesma conta desenha a mira, a marca no mapa e diz quem está dentro.
// Formas: circulo e quadrado (centro no ponto clicado); cone, cubo e linha (saem do conjurador na direção do clique).

/** Pés → pixels do mapa. A escala da cena pode estar em pés (5 ft) ou em metros (1,5 m) por quadrado. */
export function pesEmPixels(pes, dpi, escala) {
  const q = escala?.parsed?.multiplier || 5;
  return ((/^m/i.test(escala?.parsed?.unit || "") ? pes * 0.3 : pes) / q) * dpi;
}

/** Vértices da forma, relativos à origem do conjurador (ou ao ponto clicado, no quadrado). m = { forma, px, largura, borda, origem } */
export function pontosDaArea(m, p) {
  const L = m.px;
  if (m.forma === "quadrado") return [{ x: -L / 2, y: -L / 2 }, { x: L / 2, y: -L / 2 }, { x: L / 2, y: L / 2 }, { x: -L / 2, y: L / 2 }];
  const dx = p.x - m.origem.x, dy = p.y - m.origem.y, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d, nx = -uy, ny = ux, a = m.borda; // começa na borda do token
  const em = (ao, lado) => ({ x: ux * ao + nx * lado, y: uy * ao + ny * lado });
  if (m.forma === "cone") return [em(a, 0), em(a + L, L / 2), em(a + L, -L / 2)]; // largura no fim = comprimento
  const w = (m.forma === "linha" ? m.largura : L) / 2;
  return [em(a, w), em(a + L, w), em(a + L, -w), em(a, -w)];
}

/** Onde a forma é desenhada: o ponto clicado (circulo, quadrado) ou o conjurador. */
export const ancoraDaArea = (m, p) => (m.forma === "circulo" || m.forma === "quadrado" ? p : m.origem);
export function centroDaArea(m, p) {
  if (m.forma === "circulo" || m.forma === "quadrado") return p;
  const pts = pontosDaArea(m, p), n = pts.length;
  return { x: m.origem.x + pts.reduce((t, q) => t + q.x, 0) / n, y: m.origem.y + pts.reduce((t, q) => t + q.y, 0) / n };
}

function distanciaDoSegmento(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
/** Um token está na área se o centro de algum quadrado que ele ocupa está dentro (com uma folga pequena). */
export function tokenNaArea(m, p, posicao, tamanho, dpi) {
  const n = Math.max(1, Math.round(tamanho)), folga = dpi * 0.1, ancora = ancoraDaArea(m, p);
  const pts = m.forma === "circulo" ? null : pontosDaArea(m, p);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const c = { x: posicao.x + (i - (n - 1) / 2) * dpi - ancora.x, y: posicao.y + (j - (n - 1) / 2) * dpi - ancora.y };
    if (!pts) { if (Math.hypot(c.x, c.y) <= m.px + folga) return true; continue; }
    let dentro = false;
    for (let k = 0, q = pts.length - 1; k < pts.length; q = k++) {
      const a = pts[k], b = pts[q];
      if (distanciaDoSegmento(c, a, b) <= folga) return true;
      if (a.y > c.y !== b.y > c.y && c.x < ((b.x - a.x) * (c.y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro;
    }
    if (dentro) return true;
  }
  return false;
}

// Medidas em pés (regra de 2024). some: a área não fica no mapa depois de conjurar. escolha: o conjurador escolhe quem é afetado.
// sobe: pés a mais por círculo acima do da magia. texto: se a ficha traz a descrição, vale o raio dela (a regra de 2014 é diferente).
const AREAS = [
  [/^(shatter|despeda[cç]ar)$/i, "circulo", 10],
  [/^(fireball|bola de fogo)$/i, "circulo", 20],
  [/^(darkness|escurid[aã]o)$/i, "circulo", 15],
  [/^(fog cloud|n[eé]voa( obscurecente)?|nuvem de n[eé]voa)$/i, "circulo", 20, { sobe: 20 }],
  [/^(faerie fire|fogo das fadas)$/i, "quadrado", 20, { some: true }],
  [/^(entangle|constri[cç][aã]o|enredar)$/i, "quadrado", 20],
  [/^(web|teia)$/i, "quadrado", 20],
  [/^(grease|graxa|[aá]rea escorregadia)$/i, "quadrado", 10],
  [/^(sleep|sono)$/i, "circulo", 5, { some: true, escolha: true, texto: true }],
  [/^(moonbeam|raio lunar)$/i, "circulo", 5],
  [/^(call lightning|convocar rel[aâ]mpagos?)$/i, "circulo", 5, { some: true }],
  [/^(flaming sphere|esfera flamejante)$/i, "circulo", 7.5],
  [/^(silence|sil[eê]ncio)$/i, "circulo", 20],
  [/^(spike growth|crescer espinhos|crescimento de espinhos)$/i, "circulo", 20],
  [/^(cloud of daggers|nuvem de adagas)$/i, "quadrado", 5],
  [/^(stinking cloud|n[eé]voa f[eé]tida|nuvem f[eé]tida)$/i, "circulo", 20],
  [/^(cloudkill|n[eé]voa mortal|nuvem mortal)$/i, "circulo", 20],
  [/^(hunger of hadar|fome de hadar)$/i, "circulo", 20],
  [/^(hypnotic pattern|padr[aã]o hipn[oó]tico)$/i, "quadrado", 30, { some: true }],
  [/^(slow|lentid[aã]o)$/i, "quadrado", 40, { some: true, escolha: true }],
  [/^(confusion|confus[aã]o)$/i, "circulo", 10, { some: true }],
  [/^(calm emotions|acalmar emo[cç][oõ]es)$/i, "circulo", 20, { some: true }],
  [/^(sleet storm|tempestade de granizo|nevasca)$/i, "circulo", 20, { texto: true }],
  [/^(ice storm|tempestade de gelo)$/i, "circulo", 20, { some: true }],
  [/^(black tentacles|evard's black tentacles|tent[aá]culos negros( de evard)?)$/i, "quadrado", 20],
  [/^(flame strike|coluna de chamas|golpe flamejante)$/i, "circulo", 10],
  [/^(insect plague|praga de insetos)$/i, "circulo", 20],
  [/^(synaptic static|est[aá]tica sin[aá]ptica)$/i, "circulo", 20, { some: true }],
  [/^(vitriolic sphere|esfera vitri[oó]lica)$/i, "circulo", 20],
  [/^(circle of death|c[ií]rculo da morte)$/i, "circulo", 60],
  [/^(sunburst|explos[aã]o solar)$/i, "circulo", 60],
  [/^(acid splash|respingo [aá]cido|borrifo [aá]cido)$/i, "circulo", 5],
  [/^(burning hands|m[aã]os flamejantes)$/i, "cone", 15],
  [/^(color spray|leque crom[aá]tico|rajada de cores)$/i, "cone", 15, { some: true }],
  [/^(fear|medo)$/i, "cone", 30, { some: true }],
  [/^(cone of cold|cone de frio)$/i, "cone", 60],
  [/^(thunderwave|onda trovejante)$/i, "cubo", 15],
  [/^(lightning bolt|rel[aâ]mpago)$/i, "linha", 100, { largura: 5 }],
  [/^(gust of wind|lufada de vento)$/i, "linha", 60, { largura: 10 }],
  [/^(sunbeam|raio solar)$/i, "linha", 60, { largura: 5 }],
  [/^(arms of hadar|bra[cç]os de hadar)$/i, "eu", 10],
  [/^(thunderclap|trov[aã]o|estrondo)$/i, "eu", 5],
  [/^(sword burst|explos[aã]o de espadas|rajada de espadas)$/i, "eu", 5],
  [/^(word of radiance|palavra radiante|palavra de radi[aâ]ncia)$/i, "eu", 5, { escolha: true }],
  [/^(destructive wave|onda destrutiva)$/i, "eu", 30, { escolha: true }],
];
export function areaPeloNome(nome) {
  const [, forma, pes, extra] = AREAS.find(([re]) => re.test(String(nome || "").trim())) || [];
  return forma ? { forma, pes, ...extra } : null;
}

/** Lê a medida do texto da magia, em português ou inglês: { forma, pes, largura } ou null. Raio de luz não conta. */
export function areaPeloTexto(texto) {
  const t = String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const pes = (n, un) => (/^m/.test(un) ? Math.round(Number(n.replace(",", ".")) / 0.3) : Number(n));
  const deVoce = /parte de voce|a partir de voce|sai de voce|originating from you|de voce na direcao|blasts? from you/.test(t);
  let m = t.match(/linha[^.]*?(\d+(?:,\d+)?) (m)\b(?: de comprimento)?[^.]*?(\d+(?:,\d+)?) m de largura/);
  if (m) return { forma: "linha", pes: pes(m[1], "m"), largura: pes(m[3], "m") };
  m = t.match(/line (\d+) feet long and (\d+) feet wide|(\d+)-foot-long, (\d+)-foot-wide line/);
  if (m) return { forma: "linha", pes: Number(m[1] || m[3]), largura: Number(m[2] || m[4]) };
  m = t.match(/cone de (\d+(?:,\d+)?) (m)\b/) || t.match(/(\d+)[- ](foot)[- ]cone/);
  if (m) return { forma: "cone", pes: pes(m[1], m[2]) };
  m = t.match(/cubo de (\d+(?:,\d+)?) (m)\b/) || t.match(/(\d+)[- ](foot)[- ]cube/);
  if (m) return { forma: deVoce ? "cubo" : "quadrado", pes: pes(m[1], m[2]) };
  m = t.match(/emanacao de (\d+(?:,\d+)?) (m)\b/) || t.match(/(\d+)[- ](foot)[- ]emanation/);
  if (m) return { forma: "eu", pes: pes(m[1], m[2]) };
  m = t.match(/(?:esfera|cilindro|circulo)[^.]*? (\d+(?:,\d+)?) (m) de raio/) || t.match(/(?:esfera|cilindro)[^.]*? raio de (\d+(?:,\d+)?) (m)\b/) || t.match(/(\d+)[- ](foot)[- ]radius(?:,? \d+-foot-(?:high|tall))? (?:sphere|cylinder)/);
  if (m) return { forma: "circulo", pes: pes(m[1], m[2]) };
  return null;
}
