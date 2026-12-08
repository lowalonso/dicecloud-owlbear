// Rolagens do mestre: pelo Dice+ (dados 3D, igual à ficha do DiceCloud) e, sem ele, sorteio interno.
// Rolagem aberta vai para o cartão de rolagens da mesa; rolagem secreta só aparece para o mestre.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CANAL_ROLAGENS } from "./comum.js?v=2.1.37";

const SOURCE = "mesa-do-mestre";
const pendentes = new Map();
let dicePlusPronto = false;
let semDicePlusAte = 0;
let ouvintes = [];

export function iniciarDados() {
  OBR.broadcast.onMessage(`${SOURCE}/roll-result`, (e) => aoResultado(e.data));
  OBR.broadcast.onMessage(`${SOURCE}/roll-error`, (e) => {
    const p = pendentes.get(e.data?.rollId);
    if (!p) return;
    if (/in progress|andamento/i.test(String(e.data.error || "")) && (p.tentativas || 0) < 15) {
      p.tentativas = (p.tentativas || 0) + 1;
      setTimeout(p.enviar, 1200); // os dados anteriores ainda estão rolando
      return;
    }
    clearTimeout(p.timer);
    pendentes.delete(e.data.rollId);
    p.resolve(rolarLocal(p.notacao, p.d20)); // o Dice+ recusou: rola aqui mesmo
  });
}

/** Avisa quem quiser (o painel) de cada rolagem feita, secreta ou não. */
export function aoRolar(fn) {
  ouvintes.push(fn);
  return () => { ouvintes = ouvintes.filter((f) => f !== fn); };
}

export function temDicePlus() {
  if (dicePlusPronto) return Promise.resolve(true);
  if (Date.now() < semDicePlusAte) return Promise.resolve(false);
  return new Promise((resolve) => {
    const requestId = crypto.randomUUID();
    const fim = (ok) => {
      clearTimeout(timer); sair(); dicePlusPronto = ok;
      if (!ok) semDicePlusAte = Date.now() + 30000;
      resolve(ok);
    };
    const sair = OBR.broadcast.onMessage("dice-plus/isReady", (e) => {
      if (e.data?.requestId === requestId && "ready" in e.data) fim(true);
    });
    const timer = setTimeout(() => fim(false), 1000);
    OBR.broadcast.sendMessage("dice-plus/isReady", { requestId, timestamp: Date.now() }, { destination: "ALL" });
  });
}

// ---------- Notação ----------

const TERMO = /([+-]?)\s*(?:(\d*)d(\d+)(k[hl]\d+)?|(\d+))/gi;

/** "2d6 + 3" -> "2d6+3" (o Dice+ e o sorteio interno usam a forma compacta). */
export const limpar = (n) => String(n || "").replace(/\s+/g, "").replace(/^\+/, "");

/** Crítico: dobra a quantidade de dados ("2d6+3" -> "4d6+3"). */
export function dobrarDados(notacao) {
  return limpar(notacao).replace(/(\d*)d(\d+)/gi, (_, q, f) => `${(Number(q) || 1) * 2}d${f}`);
}

export function media(notacao) {
  let total = 0;
  for (const m of limpar(notacao).matchAll(TERMO)) {
    const s = m[1] === "-" ? -1 : 1;
    total += s * (m[3] ? (Number(m[2]) || 1) * (Number(m[3]) + 1) / 2 : Number(m[5]));
  }
  return Math.floor(total);
}

function d(f) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % f) + 1;
}

export function rolarLocal(notacao, ehD20 = false) {
  const n = limpar(notacao);
  let total = 0;
  const partes = [];
  let nat = null;
  for (const m of n.matchAll(TERMO)) {
    const s = m[1] === "-" ? -1 : 1;
    if (m[3]) {
      const q = Number(m[2]) || 1, f = Number(m[3]);
      let vals = Array.from({ length: Math.min(q, 100) }, () => d(f));
      let usados = vals;
      if (m[4]) {
        const k = Number(m[4].slice(2)) || 1;
        const ord = [...vals].sort((a, b) => (m[4][1].toLowerCase() === "h" ? b - a : a - b));
        usados = ord.slice(0, k);
      }
      const soma = usados.reduce((a, b) => a + b, 0);
      if (f === 20 && ehD20 && nat === null) nat = usados[0] === 20 ? 20 : usados[0] === 1 ? 1 : 0;
      total += s * soma;
      partes.push(`${s < 0 ? "−" : partes.length ? "+" : ""}[${vals.join(", ")}${m[4] ? ` → ${usados.join(", ")}` : ""}]`);
    } else {
      total += s * Number(m[5]);
      partes.push(`${s < 0 ? "−" : "+"}${m[5]}`);
    }
  }
  return { total, detalhe: partes.join(" "), nat: nat || null };
}

// ---------- Rolar ----------

/**
 * Rola uma notação. opts: { rotulo, quem (nome do monstro), avatar, secreto, d20 }
 * Devolve { total, detalhe, nat }.
 */
export async function rolar(notacao, opts = {}) {
  const n = limpar(notacao);
  let res;
  if (OBR.isAvailable && (await temDicePlus())) {
    res = await viaDicePlus(n, opts);
  } else {
    res = rolarLocal(n, opts.d20);
  }
  const entrada = { label: opts.rotulo || n, detail: res.detalhe, total: res.total, nat: res.nat, secreto: !!opts.secreto, quem: opts.quem || "", at: Date.now() };
  ouvintes.forEach((f) => f(entrada));
  if (!opts.secreto && OBR.isAvailable) {
    await OBR.broadcast.sendMessage(CANAL_ROLAGENS, {
      player: "Mestre", character: opts.quem || "Mestre", avatar: opts.avatar || "", at: entrada.at,
      label: entrada.label, detail: res.detalhe, total: res.total, nat: res.nat,
    }, { destination: "ALL" });
  }
  return res;
}

/** d20 + bônus com vantagem/desvantagem ("adv"/"dis"/"normal"). */
export function rolarD20(bonus, modo = "normal", opts = {}) {
  const dado = modo === "adv" ? "2d20kh1" : modo === "dis" ? "2d20kl1" : "1d20";
  const sufixo = modo === "adv" ? " (vantagem)" : modo === "dis" ? " (desvantagem)" : "";
  return rolar(`${dado}${bonus >= 0 ? "+" : "-"}${Math.abs(bonus)}`, { ...opts, d20: true, rotulo: (opts.rotulo || "d20") + sufixo });
}

let dadosLivresEm = 0; // o Dice+ ainda anima os dados por um tempo depois do resultado
async function viaDicePlus(notacao, opts) {
  const espera = dadosLivresEm - Date.now();
  if (espera > 0) await new Promise((r) => setTimeout(r, espera));
  return new Promise((resolve) => {
    const rollId = crypto.randomUUID();
    const timer = setTimeout(() => {
      if (pendentes.delete(rollId)) resolve(rolarLocal(notacao, opts.d20));
    }, 30000);
    const enviar = () => Promise.all([OBR.player.getId(), OBR.player.getName()]).then(([playerId, playerName]) =>
      OBR.broadcast.sendMessage("dice-plus/roll-request", {
        rollId, playerId, playerName,
        rollTarget: opts.secreto ? "gm_only" : "everyone",
        diceNotation: notacao,
        showResults: false, // o resultado aparece no cartão da mesa (ou só no painel, se secreto)
        timestamp: Date.now(),
        source: SOURCE,
      }, { destination: "ALL" }));
    pendentes.set(rollId, { notacao, d20: !!opts.d20, timer, resolve, enviar, tentativas: 0 });
    enviar();
  });
}

function aoResultado(data) {
  const p = pendentes.get(data?.rollId);
  if (!p) return;
  dadosLivresEm = Date.now() + 1800;
  clearTimeout(p.timer);
  pendentes.delete(data.rollId);
  const r = data.result || {};
  const resumo = String(r.rollSummary || "");
  const corte = resumo.lastIndexOf(" = ");
  let nat = null;
  if (p.d20) {
    const d20s = (r.groups || []).filter((g) => g.diceType === "d20").flatMap((g) => g.dice || []);
    const v = (d20s.find((x) => x.kept) || d20s[0])?.value;
    nat = v === 20 ? 20 : v === 1 ? 1 : null;
  }
  p.resolve({ total: r.totalValue, detalhe: corte > 0 ? resumo.slice(0, corte) : resumo || p.notacao, nat });
}
