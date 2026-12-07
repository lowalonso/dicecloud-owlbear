// Peças compartilhadas da Mesa do Mestre: chaves, bestiário, fichas nos tokens e estado do combate.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";

export const ID = "mesa-do-mestre";
export const K_FICHA = `${ID}/ficha`;        // metadado do token: { m, n, pv, max, tmp, ca, cond[] }
export const K_COMBATE = `${ID}/combate`;    // metadado da cena: { ativo, rodada, atual, ordem: [...] }
export const K_MARCADOR = `${ID}/marcador`;  // metadado de marcadores no mapa: { tipo, nota }
export const K_CUBOS = `${ID}/cubos`;        // metadado da sala: cubos dos deuses trapaceiros
export const K_MEUS = `${ID}/meus-monstros`; // localStorage do mestre
export const K_FOCO = `${ID}/foco`;          // localStorage: tokens que o menu de contexto pediu para abrir
export const CANAL_ROLAGENS = "dicecloud-roller/roll"; // mesmo cartão de rolagem da ficha do DiceCloud
export const CANAL_AVISO = `${ID}/aviso`;

export const ATRS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
export const CONDICOES = [
  ["agarrado", "🤼"], ["amedrontado", "😱"], ["atordoado", "💫"], ["caído", "⤵️"], ["cego", "🙈"], ["contido", "⛓️"],
  ["enfeitiçado", "💘"], ["envenenado", "🤢"], ["incapacitado", "🚫"], ["inconsciente", "💤"], ["invisível", "👻"],
  ["paralisado", "🧊"], ["petrificado", "🗿"], ["surdo", "🙉"], ["concentrando", "🔮"], ["marcado", "🎯"], ["exaustão", "🥵"],
];
export const EMOJI_COND = Object.fromEntries(CONDICOES);

export const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const modDe = (v) => Math.floor((Number(v) - 10) / 2);
export const fmtMod = (n) => (n >= 0 ? `+${n}` : `${n}`);
export const ndTexto = (nd) => (nd === 0.125 ? "1/8" : nd === 0.25 ? "1/4" : nd === 0.5 ? "1/2" : String(nd));

// ---------- Bestiário ----------

let srd = null;
export async function carregarSRD() {
  if (!srd) srd = await fetch(new URL("./bestiario-srd.json", import.meta.url)).then((r) => r.json());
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

