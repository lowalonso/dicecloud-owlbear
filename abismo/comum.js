// Peças compartilhadas da Mesa do Mestre de Fora do Abismo: chaves, bestiário, fichas nos tokens e estado do combate.
import OBR, { buildText, buildImage, buildShape } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { SRD_ABISMO, APELIDOS, ehOCompanheiro, personagemDoCompanheiro } from "./campanha.js?v=2.4.0";

export const ID = "mesa-abismo";
// A ficha do DiceCloud lê do token e da cena estas duas chaves (CA, condições, turno). Por isso elas mantêm o nome
// da Mesa do Mestre original; todo o resto (navegador, sala, menus, ferramenta) usa o ID próprio acima.
const ID_FICHA = "mesa-do-mestre";
export const K_FICHA = `${ID_FICHA}/ficha`;        // metadado do token: { m, n, pv, max, tmp, ca, cond[] }
export const K_COMBATE = `${ID_FICHA}/combate`;    // metadado da cena: { ativo, rodada, atual, ordem: [...] }
export const K_MARCADOR = `${ID}/marcador`;  // metadado de marcadores no mapa: { tipo, nota }
export const K_MEUS = `${ID}/meus-monstros`; // localStorage do mestre
export const K_FOCO = `${ID}/foco`;
export const K_NOTAS = `${ID}/notas-puzzles`; // localStorage: notas importadas esperando um marcador com o mesmo nome
export const K_PENDENTE = `${ID}/marcador-pendente`; // localStorage: marcador esperando o clique no mapa
export const K_TOKENS = `${ID}/tokens`;      // localStorage: imagem escolhida para cada monstro
export const FERRAMENTA = `${ID}/ferramenta-marcador`;
export const MODO_FERRAMENTA = `${ID}/modo-marcador`;          // localStorage: tokens que o menu de contexto pediu para abrir
export const CANAL_ROLAGENS = "dicecloud-roller/roll"; // mesmo cartão de rolagem da ficha do DiceCloud
export const CANAL_AVISO = `${ID}/aviso`;

export const ATRS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
export const CONDICOES = [
  ["agarrado", "🤼"], ["amedrontado", "😱"], ["atordoado", "💫"], ["caído", "⤵️"], ["cego", "🙈"], ["contido", "⛓️"],
  ["enfeitiçado", "💘"], ["envenenado", "🤢"], ["incapacitado", "🚫"], ["inconsciente", "💤"], ["invisível", "👻"],
  ["paralisado", "🧊"], ["petrificado", "🗿"], ["surdo", "🙉"], ["concentrando", "🔮"], ["marcado", "🎯"], ["exaustão", "🥵"],
  // Status que a ficha do DiceCloud lê do token e soma nas rolagens (acumulam entre si).
  ["bênção", "✨"], ["perdição", "🔻"], ["orientação", "🧭"], ["vigilante", "👁️"], ["eco", "👥"], ["fogo das fadas", "🎆"], ["forma selvagem", "🐾"],
];
export const EMOJI_COND = Object.fromEntries(CONDICOES);

export const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const modDe = (v) => Math.floor((Number(v) - 10) / 2);
export const fmtMod = (n) => (n >= 0 ? `+${n}` : `${n}`);
export const ndTexto = (nd) => (nd === 0.125 ? "1/8" : nd === 0.25 ? "1/4" : nd === 0.5 ? "1/2" : String(nd));

// ---------- Bestiário ----------

let srd = null;
export async function carregarSRD() {
  if (!srd) srd = await fetch(new URL("../mestre/bestiario-srd.json?v=2.4.0", import.meta.url)).then((r) => r.json())
    .then((ms) => ms.map(({ toa, ...m }) => ({ ...m, camp: SRD_ABISMO.has(m.id) ? 1 : 0, ap: APELIDOS[m.id] }))); // "toa" marca a campanha da Tumba
  return srd;
}
export function meusMonstros() {
  try { return JSON.parse(localStorage.getItem(K_MEUS)) || []; } catch { return []; }
}
export function salvarMeus(lista) {
  localStorage.setItem(K_MEUS, JSON.stringify(lista));
}
export async function todosMonstros() {
  return [...meusMonstros().map((m) => ({ ...m, meu: 1 })), ...(await carregarSRD())];
}
export async function monstroPorId(id) {
  if (!id) return null;
  return meusMonstros().find((m) => m.id === id) || (await carregarSRD()).find((m) => m.id === id) || null;
}

/** Bônus de resistência e perícias de um monstro. */
export function bonusSalv(m, atr) {
  const i = ATRS.indexOf(atr);
  return m.salv?.[atr] ?? modDe(m.atr?.[i] ?? 10);
}

// ---------- Fichas nos tokens ----------

export const fichaDe = (item) => item?.metadata?.[K_FICHA] || null;

export async function setFicha(ids, fn) {
  if (!ids.length) return;
  await OBR.scene.items.updateItems(ids, (items) => {
    for (const it of items) {
      const atual = it.metadata[K_FICHA] || {};
      const novo = fn(atual, it);
      if (novo === null) delete it.metadata[K_FICHA];
      else it.metadata[K_FICHA] = novo;
    }
  });
}

export function nomeDoItem(item) {
  return (item?.text?.plainText || item?.name || "").trim() || "Sem nome";
}

/** Dano (positivo) ou cura (negativo) respeitando vida temporária. */
export function aplicarPV(f, valor) {
  const r = { ...f };
  if (valor > 0) {
    const tmp = Math.min(r.tmp || 0, valor);
    r.tmp = (r.tmp || 0) - tmp;
    r.pv = Math.max(0, (r.pv ?? 0) - (valor - tmp));
  } else if (valor < 0) {
    r.pv = Math.min(r.max ?? Infinity, (r.pv ?? 0) - valor);
  }
  return r;
}

// ---------- Companheiros de viagem ----------

/** "Gnomo das Profundezas (Svirfneblin)" atende pelo nome inteiro, pelo de fora e pelo de dentro dos parênteses. */
const nomesDaFicha = (m) => [m.n, m.en, ...(m.ap || [])].filter(Boolean).flatMap((n) => [n, n.replace(/\(.*\)/, ""), n.match(/\(([^)]+)\)/)?.[1]]).map(norm);
/** Ficha do companheiro: a escolhida pelo mestre, a que tem o nome dele ou a da criatura dele. */
export function fichaDoCompanheiro(c, monstros) {
  if (c.m) return monstros.find((m) => m.id === c.m) || null;
  const [completo, criatura] = personagemDoCompanheiro(c.n) || [];
  for (const nome of [c.n, completo, criatura].filter(Boolean).map(norm)) {
    const m = monstros.find((x) => nomesDaFicha(x).includes(nome));
    if (m) return m;
  }
  return null;
}
/** Token do companheiro na cena, menos os ligados à ficha do DiceCloud (são de jogador). Com dois de mesmo nome, vale o que já tem ficha. */
export function tokenDoCompanheiro(n, itens) {
  const iguais = [...itens].filter((i) => i.layer === "CHARACTER" && !Object.keys(i.metadata || {}).some((k) => k.startsWith("dicecloud-roller/")) && (ehOCompanheiro(i.name, n) || ehOCompanheiro(i.text?.plainText, n)));
  return iguais.find((i) => fichaDe(i)?.max) || iguais[0] || null;
}
export const gravavelDaFicha = ({ pv, max, tmp = 0, cond = [] }) => ({ pv, max, tmp, cond });
export const fichaSemToken = (c, m) => ({ m: m.id, n: c.n, pv: m.pv, max: m.pv, tmp: 0, ca: m.ca, cond: [], ...c.v });
export const combatenteDoCompanheiro = (combate, n, token) =>
  combate.ordem.find((e) => e.comp === n || (token && e.itemId === token.id)) || combate.ordem.find((e) => !e.itemId && ehOCompanheiro(e.nome, n)) || null;

// ---------- Combate (metadado da cena) ----------

export const combateVazio = () => ({ ativo: false, rodada: 1, atual: null, ordem: [] });

export async function lerCombate() {
  const meta = await OBR.scene.getMetadata();
  return { ...combateVazio(), ...(meta[K_COMBATE] || {}) };
}
export async function gravarCombate(c) {
  await OBR.scene.setMetadata({ [K_COMBATE]: c });
}
export async function mudarCombate(fn) {
  const c = await lerCombate();
  const novo = fn(c) || c;
  await gravarCombate(novo);
  return novo;
}

/** Tira a ficha de monstro dos tokens (as condições ficam) e, no combate, a linha volta a ter o nome do token e a ser de jogador. */
export async function tirarFichaDeMonstro(itens) {
  if (!itens.length) return;
  await setFicha(itens.map((i) => i.id), (f) => (f.cond?.length ? { cond: f.cond } : null));
  const nomes = new Map(itens.map((i) => [i.id, nomeDoItem(i)]));
  const c = await lerCombate();
  if (c.ordem.some((e) => nomes.has(e.itemId))) {
    await mudarCombate((x) => { for (const e of x.ordem) if (nomes.has(e.itemId)) { e.nome = nomes.get(e.itemId); e.jog = true; } return x; });
  }
}

/** Ordem de iniciativa: maior primeiro; desempate pela Destreza; sem iniciativa vai para o fim. */
export function ordenar(ordem) {
  return [...ordem].sort((a, b) => (b.ini ?? -99) - (a.ini ?? -99) || (b.des ?? 0) - (a.des ?? 0) || String(a.k).localeCompare(String(b.k)));
}

export function novaChave() {
  return Math.random().toString(36).slice(2, 9);
}

/** Põe tokens no combate; monstros com ficha já entram com iniciativa rolada (em segredo). */
export async function adicionarAoCombate(itens, rolarIni = true) {
  const linhas = [];
  for (const item of itens) {
    const f = fichaDe(item);
    const m = f?.m ? await monstroPorId(f.m) : null;
    const des = m ? modDe(m.atr[1]) : 0;
    const base = (item.text?.plainText || "").trim() || f?.n || nomeDoItem(item);
    linhas.push({ k: novaChave(), itemId: item.id, nome: base, ini: m && rolarIni ? Math.floor(Math.random() * 20) + 1 + des : null, des, jog: !f?.m, oculto: !item.visible });
  }
  await mudarCombate((c) => {
    const ja = new Set(c.ordem.map((e) => e.itemId).filter(Boolean));
    const novas = linhas.filter((l) => !ja.has(l.itemId));
    // Nomes repetidos viram "Grung 1", "Grung 2"...
    const todos = [...c.ordem, ...novas];
    for (const base of new Set(novas.map((l) => l.nome))) {
      const iguais = todos.filter((x) => x.nome === base);
      if (iguais.length < 2) continue;
      let n = 1;
      for (const x of iguais) {
        while (todos.some((y) => y.nome === `${base} ${n}`)) n++;
        x.nome = `${base} ${n}`;
      }
    }
    c.ordem = ordenar(todos);
    if (!c.ativo) { c.ativo = true; c.rodada = 1; c.atual = null; }
    return c;
  });
}


// ---------- Marcadores no mapa ----------

export const TIPOS_MARCADOR = [["puzzle", "🧩", "Quebra-cabeça"], ["armadilha", "⚠️", "Armadilha"], ["segredo", "🚪", "Porta secreta"], ["tesouro", "💰", "Tesouro"], ["perigo", "💀", "Perigo"], ["nota", "📜", "Nota"]];

/**
 * Cria o marcador: uma caixa escura (o item que se arrasta, com o metadado) e o texto preso nela.
 * O tamanho sai da grade da cena, para ficar legível em mapas de qualquer resolução.
 */
export async function criarMarcadorEm(pos, { tipo = "puzzle", nota = "", soMestre = true } = {}) {
  const [, emoji, rot] = TIPOS_MARCADOR.find((t) => t[0] === tipo) || TIPOS_MARCADOR[0];
  const dpi = await OBR.scene.grid.getDpi();
  const texto = `${emoji} ${nota || rot}`;
  const explica = notaDaBiblioteca(nota);
  const fs = Math.round(dpi * 0.42);
  const pad = Math.round(fs * 0.45);
  const larguraMax = dpi * 5;
  const larguraTexto = Math.min(larguraMax, Math.ceil([...texto].length * fs * 0.56));
  const linhas = Math.max(1, Math.ceil(([...texto].length * fs * 0.56) / larguraMax));
  const alturaTexto = Math.ceil(linhas * fs * 1.3);
  const borda = tipo === "perigo" || tipo === "armadilha" ? "#ff6b5a" : tipo === "tesouro" ? "#ffcc4d" : "#c9a7ff";
  const x = Math.round(pos.x - larguraTexto / 2 - pad), y = Math.round(pos.y - alturaTexto / 2 - pad);
  const caixa = buildShape().shapeType("RECTANGLE")
    .width(larguraTexto + pad * 2).height(alturaTexto + pad * 2).position({ x, y })
    .fillColor("#15121f").fillOpacity(0.92).strokeColor(borda).strokeWidth(Math.max(3, Math.round(dpi * 0.03))).strokeOpacity(1)
    .layer("TEXT").visible(!soMestre).locked(false).name(`${rot}${nota ? ": " + nota : ""}`)
    .metadata({ [K_MARCADOR]: { tipo, nota, texto, ...(explica ? { explica } : {}) } })
    .build();
  const letras = buildText()
    .textType("PLAIN").plainText(texto).richText([{ type: "paragraph", children: [{ text: texto }] }])
    .fontSize(fs).fontWeight(700).fillColor("#ffffff").fillOpacity(1).strokeWidth(0).lineHeight(1.25)
    .width(larguraTexto + pad).height(alturaTexto).textAlign("CENTER").textAlignVertical("MIDDLE")
    .position({ x: x + Math.round(pad / 2), y: y + pad })
    .attachedTo(caixa.id).disableHit(true).locked(true)
    .layer("TEXT").visible(!soMestre).name(texto)
    .build();
  await OBR.scene.items.addItems([caixa, letras]);
  return caixa;
}

/** Biblioteca local de notas de puzzle (importadas antes de existir o marcador), por nome normalizado. */
export function bibliotecaNotas() { try { return JSON.parse(localStorage.getItem(K_NOTAS)) || {}; } catch { return {}; } }
export function salvarBibliotecaNotas(b) { localStorage.setItem(K_NOTAS, JSON.stringify(b)); }
export function notaDaBiblioteca(nome) { return nome ? bibliotecaNotas()[norm(nome)] || null : null; }

/** Mostra/esconde ou apaga um marcador junto com o texto preso nele. */
export async function idsDoMarcador(id) {
  const anexos = await OBR.scene.items.getItemAttachments([id]).catch(() => []);
  return [...new Set([id, ...anexos.map((a) => a.id)])];
}

// ---------- Tokens dos monstros ----------

export function tokensSalvos() {
  try { return JSON.parse(localStorage.getItem(K_TOKENS)) || {}; } catch { return {}; }
}
export function salvarToken(monstroId, imagem) {
  const t = tokensSalvos();
  t[monstroId] = imagem;
  localStorage.setItem(K_TOKENS, JSON.stringify(t));
}

/** Põe N tokens do monstro na cena, perto de "centro", já com a ficha vinculada. */
export async function porTokens(m, imagem, qtd, centro, { escondido = false, rolarPV = false, rolarDV = null } = {}) {
  const dpi = await OBR.scene.grid.getDpi();
  const lado = Math.ceil(Math.sqrt(qtd));
  const tam = Math.max(1, (imagem.scale?.x || 1) * (imagem.image.width / (imagem.grid.dpi || imagem.image.width))) * dpi;
  const itens = [];
  for (let i = 0; i < qtd; i++) {
    const pv = rolarPV && rolarDV ? Math.max(1, rolarDV(m.dv)) : m.pv;
    const x = centro.x + ((i % lado) - (lado - 1) / 2) * tam;
    const y = centro.y + (Math.floor(i / lado) - (lado - 1) / 2) * tam;
    itens.push(buildImage(imagem.image, imagem.grid)
      .scale(imagem.scale || { x: 1, y: 1 }).rotation(imagem.rotation || 0)
      .text(imagem.text).textItemType(imagem.textItemType || "LABEL")
      .name(m.n).layer("CHARACTER").visible(!escondido).locked(false)
      .position({ x: Math.round(x), y: Math.round(y) })
      .metadata({ [K_FICHA]: { m: m.id, n: m.n, pv, max: pv, tmp: 0, ca: m.ca, cond: [] } })
      .build());
  }
  await OBR.scene.items.addItems(itens);
  return itens;
}
