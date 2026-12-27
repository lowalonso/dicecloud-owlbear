// Mesa do Mestre de Fora do Abismo — painel do Owlbear Rodeo. Nasceu de ../mestre, mas é independente dela.
// Mestre: combate, bestiário, ataques e danos (Dice+), efeitos do Embers, jornada (jornada.js) e marcadores no mapa.
// Jogadores: veem a ordem de iniciativa e de quem é a vez.
import OBR, { buildImage } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import {
  ID, K_MEUS, K_FICHA, K_COMBATE, K_MARCADOR, K_FOCO, K_PENDENTE, FERRAMENTA, TIPOS_MARCADOR, criarMarcadorEm, idsDoMarcador, bibliotecaNotas, salvarBibliotecaNotas,
  tokensSalvos, salvarToken, porTokens, CANAL_ROLAGENS, CANAL_AVISO, ATRS, CONDICOES, EMOJI_COND,
  norm, modDe, fmtMod, ndTexto, todosMonstros, monstroPorId, meusMonstros, salvarMeus, bonusSalv,
  fichaDe, setFicha, nomeDoItem, aplicarPV, tokenDoCompanheiro, combateVazio, lerCombate, mudarCombate, ordenar, novaChave, adicionarAoCombate,
} from "./comum.js?v=2.4.1";
import { paragrafoPt } from "../pt.js?v=2.4.1";
import { iniciarDados, aoRolar, rolar, rolarD20, dobrarDados, media, rolarLocal, temDicePlus, limpar } from "./dados.js?v=2.4.1";
import { lerFicha } from "../mestre/parser.js?v=2.4.1";
import { FORA_DO_SRD, EXPANDED, entraNaIniciativa } from "./campanha.js?v=2.4.1";
import { companheiros, iniciarJornada, lerJornada, vistaJornada } from "./jornada.js?v=2.4.1";
import { botaoIniciativaDoGrupo, fecharFichaNPC, iniciarNPCs, vidaDoCompanheiro, vistaNPCs } from "./npcs.js?v=2.4.1";
import { receitaPara, instrucoes, instrucoesResultado, enviar, embersAtivo, setEmbersAtivo, tamanhoToken } from "../embers.js?v=2.4.1";

const $ = (id) => document.getElementById(id);
const PREF = `${ID}/prefs`;
const prefs = { modo: "normal", secreto: false, pvRolado: false, focarTurno: true, autoAplicar: false, ...lerJSON(PREF, {}) };
const salvarPrefs = () => localStorage.setItem(PREF, JSON.stringify(prefs));
function lerJSON(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }

let papel = "GM";
let aba = "combate";
let combate = combateVazio();
let itens = new Map();          // id -> item (camada de personagens)
let selecao = [];
let monstros = [];
let filtro = { busca: "", grupo: "abismo" };
let aberto = null;              // { monstro, itemId } ficha aberta no bestiário
let expandidos = new Set();
let alvoEscolhido = "sel";      // "sel" = seleção no mapa, ou chave de um combatente
let resultado = null;           // último resultado de ataque / efeito
let log = [];
let marcadores = [];
let marcadorAberto = null;     // id do marcador com as notas abertas na aba Mapa
const NOMES_ATR = { FOR: "Força", DES: "Destreza", CON: "Constituição", INT: "Inteligência", SAB: "Sabedoria", CAR: "Carisma" };

// ---------- DOM ----------

function el(tag, props = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "value") n.value = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) n.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return n;
}
const trocar = (no, ...filhos) => no.replaceChildren(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
const btn = (texto, onclick, cls = "btn", extra = {}) => el("button", { class: cls, onclick, ...extra }, texto);
let avisoTimer;
function aviso(texto, erro = false) {
  const s = $("status");
  s.textContent = texto;
  s.className = `snackbar${erro ? " erro" : ""}`;
  s.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => { s.hidden = true; }, 4500);
}

// ---------- Utilidades de combate ----------

const combatenteDoItem = (itemId) => combate.ordem.find((e) => e.itemId === itemId);
const itemDe = (e) => (e?.itemId ? itens.get(e.itemId) : null);
/** Vida e ficha de uma linha do combate: { f, mudar }. Companheiro sem token usa a ficha da aba NPCs. */
function vidaDaLinha(e) {
  const item = itemDe(e), f = fichaDe(item);
  if (f || papel !== "GM" || !e?.comp) return { f, mudar: (fn) => setFicha([item.id], fn) };
  return vidaDoCompanheiro(e.comp) || { f: null };
}
const nomeAlvo = (item) => combatenteDoItem(item.id)?.nome || fichaDe(item)?.n || nomeDoItem(item);
function caDe(item) {
  const f = fichaDe(item);
  const daFicha = item.metadata?.["dicecloud-roller/ca"]; // CA que a ficha do DiceCloud do jogador grava no token
  return f?.ca ?? combatenteDoItem(item.id)?.ca ?? (typeof daFicha === "number" ? daFicha : null);
}
function alvosAtuais(atacanteId) {
  if (alvoEscolhido !== "sel") {
    const e = combate.ordem.find((x) => x.k === alvoEscolhido);
    const it = itemDe(e);
    return it ? [it] : [];
  }
  return selecao.map((id) => itens.get(id)).filter((i) => i && i.id !== atacanteId);
}

async function aplicarNoToken(itemId, valor) {
  await setFicha([itemId], (f) => aplicarPV(f, valor));
}

// ---------- Ataques e efeitos ----------

function infoDaAcao(acao, magia = false) {
  return {
    nome: acao.en || acao.n, tipoDano: acao.dano?.[0]?.tipo || acao.tipo || "", ataque: acao.atk != null,
    distancia: !!acao.dist, magia, area: acao.area || null,
  };
}

async function animar(acao, atacante, alvos, magia = false) {
  if (!embersAtivo()) return;
  let r = receitaPara({ ...infoDaAcao(acao, magia), nome: acao.en || acao.n });
  if (!r) r = receitaPara({ ...infoDaAcao(acao, magia), nome: acao.n });
  try { await enviar(instrucoes(r, atacante, alvos), acao.n); } catch { /* o efeito é enfeite */ }
}

/** Rola os danos de uma ação; no crítico dobra os dados. Devolve [{ total, tipo }]. */
async function rolarDanos(acao, quem, avatar, critico, so = null) {
  const lista = so ? [so] : danosAutomaticos(acao);
  const out = [];
  for (const d of lista) {
    const not = critico ? dobrarDados(d.dado) : limpar(d.dado);
    const r = await rolar(not, { rotulo: `${acao.n}: dano${d.tipo ? " " + d.tipo : ""}${critico ? " (crítico)" : ""}`, quem, avatar, secreto: prefs.secreto });
    out.push({ total: r.total, tipo: d.tipo });
  }
  return out;
}
// Ação com ataque e CD (ex.: veneno do grung): o dano extra depende do teste e vira botão à parte.
const danosAutomaticos = (a) => (a.atk != null && a.cd && a.dano?.length > 1 ? [a.dano[0]] : a.dano || []);
const danosCondicionais = (a) => (a.atk != null && a.cd && a.dano?.length > 1 ? a.dano.slice(1) : []);

/** Cartão de ACERTOU/ERROU/CRÍTICO com o dano total, igual ao das fichas. Rolagem secreta: só na tela do mestre. */
async function publicarResultadoAtaque({ quem, avatar, label, res, total, sub }) {
  const entrada = { player: "Mestre", character: quem, avatar, at: Date.now(), kind: "resultado", res, label, total, sub };
  try { await OBR.broadcast.sendMessage(CANAL_ROLAGENS, entrada, { destination: prefs.secreto ? "LOCAL" : "ALL" }); } catch { /* sem sala */ }
}

async function atacar(m, acao, atacanteId, { semAnimar = false, modo = null } = {}) {
  const atacante = atacanteId ? itens.get(atacanteId) : null;
  const quem = atacante ? (combatenteDoItem(atacanteId)?.nome || m.n) : m.n;
  const avatar = atacante?.image?.url || "";
  const alvos = alvosAtuais(atacanteId);
  const linhas = [];
  if (!semAnimar) animar(acao, atacante, alvos);

  if (acao.atk != null) {
    const lista = alvos.length ? alvos : [null];
    for (const alvo of lista) {
      const nomeA = alvo ? nomeAlvo(alvo) : "";
      const r = await rolarD20(acao.atk, modo || prefs.modo, { rotulo: `${acao.n}${nomeA ? " → " + nomeA : ""} (ataque)`, quem, avatar, secreto: prefs.secreto });
      const ca = alvo ? caDe(alvo) : null;
      const crit = r.nat === 20, falha = r.nat === 1;
      const acertou = crit || (!falha && (ca == null || r.total >= ca));
      const veredito = crit ? "CRÍTICO!" : falha ? "falha crítica" : ca == null ? "" : acertou ? "acertou" : "errou";
      linhas.push({ texto: `${nomeA || "Ataque"}: ${r.total}${ca != null ? ` vs CA ${ca}` : ""} ${veredito}`.trim(), cls: crit ? "crit" : acertou && ca != null ? "bom" : !acertou ? "ruim" : "" });
      if (embersAtivo() && alvo) enviar(instrucoesResultado(crit ? "critico" : falha ? "falha" : !acertou ? "erro" : null, atacante, alvo)).catch(() => {});
      if (!acertou) await publicarResultadoAtaque({ quem, avatar, label: `${acao.n}${nomeA ? " → " + nomeA : ""}`, res: "erro", total: r.total, sub: falha ? "1 natural" : `ataque ${r.total}` });
      if (acertou && acao.dano?.length) {
        const danos = await rolarDanos(acao, quem, avatar, crit);
        const total = danos.reduce((s, d) => s + d.total, 0);
        await publicarResultadoAtaque({ quem, avatar, label: `${acao.n}${nomeA ? " → " + nomeA : ""}${ca == null ? ` (ataque ${r.total})` : ""}`, res: crit ? "critico" : ca == null ? "dano" : "acerto", total, sub: danos.map((d) => `${d.total}${d.tipo ? " " + d.tipo : ""}`).join(" + ") });
        linhas.push({ texto: `  dano: ${danos.map((d) => `${d.total}${d.tipo ? " " + d.tipo : ""}`).join(" + ")}${danos.length > 1 ? ` = ${total}` : ""}`, aplicar: alvo && fichaDe(alvo) ? { itemId: alvo.id, valor: total, nome: nomeA } : null });
        for (const d of danosCondicionais(acao)) {
          linhas.push({ texto: `  se falhar no teste de ${NOMES_ATR[acao.cd.atr] || acao.cd.atr} CD ${acao.cd.v}: +${d.dado} ${d.tipo}`, extra: { acao, d, crit, quem, avatar, alvo } });
        }
      }
    }
  } else if (acao.cd) {
    await efeitoComTeste(m, acao, atacante, alvos, quem, avatar, linhas);
  } else if (acao.dano?.length) {
    const danos = await rolarDanos(acao, quem, avatar, false);
    const total = danos.reduce((s, d) => s + d.total, 0);
    await publicarResultadoAtaque({ quem, avatar, label: acao.n, res: "dano", total, sub: danos.map((d) => `${d.total}${d.tipo ? " " + d.tipo : ""}`).join(" + ") });
    linhas.push({ texto: `Dano: ${total}`, aplicar: alvos[0] && fichaDe(alvos[0]) ? { itemId: alvos[0].id, valor: total, nome: nomeAlvo(alvos[0]) } : null });
  } else {
    await OBR.broadcast.sendMessage(CANAL_ROLAGENS, { player: "Mestre", character: quem, avatar, at: Date.now(), kind: "use", label: `usa ${acao.n}`, sub: "", text: (acao.d || "").slice(0, 280) }, { destination: "ALL" });
    linhas.push({ texto: `${quem} usa ${acao.n}.` });
  }
  mostrarResultado(`${quem}: ${acao.n}`, linhas);
}

/** Ação com teste de resistência: rola o dano uma vez; monstros alvo rolam o teste sozinhos; jogadores são avisados. */
async function efeitoComTeste(m, acao, atacante, alvos, quem, avatar, linhas) {
  const { v, atr, meia } = acao.cd;
  const danos = acao.dano?.length ? await rolarDanos(acao, quem, avatar, false) : [];
  const total = danos.reduce((s, d) => s + d.total, 0);
  linhas.push({ texto: `CD ${v} ${NOMES_ATR[atr] || atr}${total ? ` · dano ${total}${meia ? " (metade se passar)" : ""}` : ""}` });
  if (total) await publicarResultadoAtaque({ quem, avatar, label: `${acao.n} (CD ${v} ${NOMES_ATR[atr] || atr})`, res: "dano", total, sub: `${danos.map((d) => `${d.total}${d.tipo ? " " + d.tipo : ""}`).join(" + ")}${meia ? " · metade se passar" : ""}` });
  for (const alvo of alvos) {
    const f = fichaDe(alvo);
    const nomeA = nomeAlvo(alvo);
    if (f?.m) {
      const mm = await monstroPorId(f.m);
      const bonus = mm ? bonusSalv(mm, atr) : 0;
      const r = await rolarD20(bonus, "normal", { rotulo: `${nomeA}: resistência de ${NOMES_ATR[atr]}`, quem: nomeA, secreto: true });
      const passou = r.total >= v;
      const dano = passou ? (meia ? Math.floor(total / 2) : 0) : total;
      linhas.push({ texto: `${nomeA}: ${r.total} ${passou ? "passou" : "falhou"}${total ? ` → ${dano}` : ""}`, cls: passou ? "ruim" : "bom", aplicar: dano ? { itemId: alvo.id, valor: dano, nome: nomeA } : null });
    } else {
      linhas.push({ texto: `${nomeA}: rola resistência de ${NOMES_ATR[atr]} CD ${v}${total ? ` (falhou ${total}, passou ${meia ? Math.floor(total / 2) : 0})` : ""}` });
      OBR.broadcast.sendMessage(CANAL_AVISO, { texto: `${nomeA}: teste de resistência de ${NOMES_ATR[atr]} CD ${v}!`, para: alvo.createdUserId, tipo: "WARNING" }, { destination: "ALL" });
    }
  }
  if (!alvos.length) linhas.push({ texto: "Sem alvos selecionados: aplique o dano pela vida de cada token." });
}

async function rolarRecarga(acao, quem) {
  const r = await rolar("1d6", { rotulo: `${acao.n}: recarga`, quem, secreto: true });
  aviso(r.total >= (acao.recarga || 6) ? `${acao.n} recarregou (${r.total})!` : `${acao.n} não recarregou (${r.total}).`);
}

async function conjurar(m, sp, atacanteId) {
  const nv = sp.nv;
  const chaves = Object.keys(sp.dano || sp.cura || {});
  const dado = sp.dano ? sp.dano[String(nv)] || sp.dano[chaves[0]] : null;
  const acao = {
    n: sp.n, en: sp.n, d: "", tipo: sp.tipo,
    atk: sp.atk ? sp.mod : undefined, dist: sp.atk === "ranged",
    cd: sp.cd ? { v: sp.cdc, atr: sp.cd, meia: sp.meia } : undefined,
    area: sp.area ? { tipo: sp.area.type, pes: sp.area.size } : undefined,
    dano: dado ? [{ dado: dado.replace(/\s/g, ""), tipo: sp.tipo || "" }] : undefined,
  };
  if (sp.cura && !dado) {
    const c = sp.cura[String(nv)] || sp.cura[chaves[0]];
    const r = await rolar(String(c).replace("MOD", String(m.prof)).replace(/\s/g, ""), { rotulo: `${sp.n}: cura`, quem: m.n, secreto: prefs.secreto });
    const alvo = alvosAtuais(atacanteId)[0];
    animar({ n: sp.n, en: sp.n, tipo: "healing" }, atacanteId ? itens.get(atacanteId) : null, alvo ? [alvo] : [], true);
    return mostrarResultado(`${m.n}: ${sp.n}`, [{ texto: `Cura: ${r.total}`, aplicar: alvo && fichaDe(alvo) ? { itemId: alvo.id, valor: -r.total, nome: nomeAlvo(alvo) } : null }]);
  }
  const atacante = atacanteId ? itens.get(atacanteId) : null;
  animar(acao, atacante, alvosAtuais(atacanteId), true);
  await atacar(m, acao, atacanteId, { semAnimar: true });
}

function mostrarResultado(titulo, linhas) {
  resultado = { titulo, linhas, at: Date.now() };
  render();
}

// ---------- Fichas: vincular ----------

async function vincular(m, ids, rolarPV = prefs.pvRolado) {
  if (!ids.length) return aviso("Selecione os tokens no mapa primeiro.", true);
  await setFicha(ids, () => {
    const pv = rolarPV && m.dv ? Math.max(1, rolarLocal(m.dv).total) : m.pv;
    return { m: m.id, n: m.n, pv, max: pv, tmp: 0, ca: m.ca, cond: [] };
  });
  aviso(`${m.n} vinculado a ${ids.length} token${ids.length > 1 ? "s" : ""}.`);
}

// ---------- Iniciativa ----------

async function rolarIniciativaMonstros() {
  const lista = combate.ordem.filter((e) => !e.jog && (e.itemId || e.comp));
  for (const e of lista) {
    const { f } = vidaDaLinha(e);
    const m = f?.m ? await monstroPorId(f.m) : null;
    const des = m ? modDe(m.atr[1]) : e.des || 0;
    const r = await rolarD20(des, "normal", { rotulo: `${e.nome}: iniciativa`, quem: e.nome, secreto: true });
    e.ini = r.total; e.des = des;
  }
  await mudarCombate((c) => {
    for (const e of lista) { const x = c.ordem.find((y) => y.k === e.k); if (x) { x.ini = e.ini; x.des = e.des; } }
    c.ordem = ordenar(c.ordem);
    return c;
  });
}

async function passarTurno(dir = 1) {
  const c = await mudarCombate((c) => {
    const vivos = ordenar(c.ordem).filter((e) => !estaMorto(e));
    if (!vivos.length) return c;
    let i = vivos.findIndex((e) => e.k === c.atual);
    if (i < 0) { c.atual = vivos[0].k; c.ativo = true; return c; }
    i += dir;
    if (i >= vivos.length) { i = 0; c.rodada += 1; }
    if (i < 0) { i = vivos.length - 1; c.rodada = Math.max(1, c.rodada - 1); }
    c.atual = vivos[i].k;
    return c;
  });
  const e = c.ordem.find((x) => x.k === c.atual);
  const it = itemDe(e);
  if (it && prefs.focarTurno) focar(it);
  if (vidaDaLinha(e).f?.m && !expandidos.has(e.k)) { expandidos = new Set([e.k]); render(); }
}

function estaMorto(e) {
  if (e.morto) return true;
  const { f } = vidaDaLinha(e);
  return !e.jog && f && f.max && f.pv <= 0;
}

async function focar(item) {
  const dpi = await OBR.scene.grid.getDpi();
  const t = tamanhoToken(item) * dpi * 4;
  OBR.viewport.animateToBounds({
    min: { x: item.position.x - t, y: item.position.y - t }, max: { x: item.position.x + t, y: item.position.y + t },
    width: t * 2, height: t * 2, center: item.position,
  });
}

// ---------- Render ----------

function render() {
  document.querySelectorAll("[data-aba]").forEach((b) => b.classList.toggle("ativo", b.dataset.aba === aba));
  const main = $("main");
  const scroll = main.scrollTop;
  trocar(main, ...(papel !== "GM" ? vistaJogador() : aba === "combate" ? vistaCombate() : aba === "bestiario" ? vistaBestiario() : aba === "jornada" ? vistaJornada() : aba === "npcs" ? vistaNPCs() : aba === "mapa" ? vistaMapa() : vistaLog()));
  main.scrollTop = scroll;
  $("modo").querySelectorAll("button").forEach((b) => b.classList.toggle("ativo", b.dataset.modo === prefs.modo));
  $("secreto").classList.toggle("ativo", prefs.secreto);
  $("secreto").title = prefs.secreto ? "Rolagens secretas (só o mestre vê)" : "Rolagens abertas (todos veem)";
  $("embers").classList.toggle("ativo", embersAtivo());
}

function cartaoResultado() {
  if (!resultado) return null;
  return el("div", { class: "resultado" },
    el("div", { class: "linha-topo" }, el("b", { text: resultado.titulo }), btn("✕", () => { resultado = null; render(); }, "icone")),
    resultado.linhas.map((l) => el("div", { class: `res ${l.cls || ""}` },
      el("span", { text: l.texto }),
      l.aplicar && btn(l.aplicar.valor < 0 ? `Curar ${-l.aplicar.valor}` : `Aplicar ${l.aplicar.valor}`, async (ev) => {
        ev.target.disabled = true;
        await aplicarNoToken(l.aplicar.itemId, l.aplicar.valor);
        ev.target.textContent = "✓";
      }, "mini"),
      l.extra && btn("Rolar", async (ev) => {
        ev.target.disabled = true;
        const [d] = await rolarDanos(l.extra.acao, l.extra.quem, l.extra.avatar, l.extra.crit, l.extra.d);
        ev.target.replaceWith(el("b", { text: ` ${d.total}` }),
          l.extra.alvo && fichaDe(l.extra.alvo) ? btn(`Aplicar ${d.total}`, async (e2) => { e2.target.disabled = true; await aplicarNoToken(l.extra.alvo.id, d.total); e2.target.textContent = "✓"; }, "mini") : "");
      }, "mini"))));
}

function seletorAlvo(atacanteId) {
  const opcoes = [el("option", { value: "sel", text: `Alvo: seleção no mapa${selecao.length ? ` (${selecao.filter((i) => i !== atacanteId).length})` : ""}` })];
  for (const e of ordenar(combate.ordem)) if (e.itemId && e.itemId !== atacanteId) opcoes.push(el("option", { value: e.k, text: `Alvo: ${e.nome}` }));
  const s = el("select", { class: "alvo", onchange: (ev) => { alvoEscolhido = ev.target.value; } }, opcoes);
  s.value = combate.ordem.some((e) => e.k === alvoEscolhido) ? alvoEscolhido : "sel";
  return s;
}

function barraPV(f, mudar, compacto = false) {
  const frac = f.max ? Math.max(0, Math.min(1, f.pv / f.max)) : 0;
  const cor = frac > 0.5 ? "var(--good)" : frac > 0.25 ? "var(--warn)" : "var(--bad)";
  const input = el("input", { class: "pv-input", type: "number", placeholder: "±", title: "Número e Enter = dano. Use - para curar." });
  const aplicar = async (sinal) => {
    const v = Number(input.value);
    if (!v) { input.focus(); return aviso("Digite quantos PV no campo ± antes de clicar em − ou +.", true); }
    input.value = "";
    await mudar((x) => aplicarPV(x, sinal * v));
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") aplicar(1); });
  return el("div", { class: `pv ${compacto ? "compacto" : ""}` },
    el("div", { class: "barra", title: `${f.pv}/${f.max}${f.tmp ? ` (+${f.tmp} temp.)` : ""}` },
      el("div", { class: "fill", style: `width:${frac * 100}%;background:${cor}` }),
      el("span", { text: `${f.pv}/${f.max}${f.tmp ? ` +${f.tmp}` : ""}` })),
    input,
    btn("−", () => aplicar(1), "mini perigo", { title: "Dano" }),
    btn("+", () => aplicar(-1), "mini bom", { title: "Cura" }));
}

function chipsCondicoes(f, mudar) {
  const tem = new Set(f?.cond || []);
  return el("div", { class: "conds" }, CONDICOES.map(([c, emoji]) =>
    el("button", {
      class: `cond ${tem.has(c) ? "ativo" : ""}`, title: c,
      onclick: () => mudar((x) => {
        const s = new Set(x.cond || []);
        s.has(c) ? s.delete(c) : s.add(c);
        return { ...x, cond: [...s] };
      }),
    }, emoji)));
}

function vistaCombate() {
  const out = [];
  const lista = ordenar(combate.ordem);
  out.push(el("div", { class: "barra-combate" },
    el("div", { class: "rodada" }, el("small", { text: "Rodada" }), el("b", { text: combate.ativo ? String(combate.rodada) : "—" })),
    btn("◀", () => passarTurno(-1), "btn icone-btn", { title: "Turno anterior" }),
    btn(combate.atual ? "Próximo ▶" : "Começar ▶", () => passarTurno(1), "btn primario"),
    btn("🎲 Iniciativa", rolarIniciativaMonstros, "btn", { title: "Rola a iniciativa dos monstros (secreta)" }),
    btn("＋ Selecionados", async () => {
      const its = selecao.map((id) => itens.get(id)).filter(Boolean);
      if (!its.length) return aviso("Selecione tokens no mapa.", true);
      await adicionarAoCombate(its);
    }, "btn"),
    botaoIniciativaDoGrupo(),
  ));
  if (!lista.length) {
    out.push(el("div", { class: "vazio" },
      el("b", { text: "Nenhum combate" }),
      "Selecione os tokens no mapa e clique em ＋ Selecionados (ou clique com o botão direito no token → Adicionar ao combate). ",
      "Monstros entram com a iniciativa rolada; a iniciativa rolada na ficha do DiceCloud entra sozinha."));
    out.push(btn("＋ Todos os tokens visíveis do mapa", async () => {
      const deFora = new Set(companheiros().filter((c) => !entraNaIniciativa(c)).map((c) => tokenDoCompanheiro(c.n, itens.values())?.id));
      await adicionarAoCombate([...itens.values()].filter((i) => i.visible && i.layer === "CHARACTER" && !deFora.has(i.id)));
    }, "btn largo"));
    return out;
  }
  out.push(cartaoResultado());
  out.push(el("div", { class: "lista-combate" }, lista.map(linhaCombatente)));
  out.push(el("div", { class: "rodape-combate" },
    btn("Adicionar linha sem token", async () => {
      const nome = prompt("Nome (ex.: Ação de covil, PJ sem token):");
      if (nome) await mudarCombate((c) => { c.ordem = ordenar([...c.ordem, { k: novaChave(), nome, ini: 20, des: -99, jog: true }]); return c; });
    }, "btn fantasma"),
    btn("Encerrar combate", async () => {
      if (!confirm("Encerrar o combate e limpar a ordem de iniciativa?")) return;
      resultado = null;
      await mudarCombate(() => combateVazio());
    }, "btn fantasma perigo")));
  return out;
}

function linhaCombatente(e) {
  const item = itemDe(e);
  const { f, mudar } = vidaDaLinha(e);
  const atual = combate.atual === e.k;
  const morto = estaMorto(e);
  const aberto = expandidos.has(e.k);
  const ini = el("input", { class: "ini", type: "number", value: e.ini ?? "", placeholder: "—", title: "Iniciativa" });
  ini.addEventListener("change", () => mudarCombate((c) => {
    const x = c.ordem.find((y) => y.k === e.k);
    if (x) x.ini = ini.value === "" ? null : Number(ini.value);
    c.ordem = ordenar(c.ordem);
    return c;
  }));
  const ca = f?.ca ?? e.ca;
  const linha = el("div", { class: `combatente ${atual ? "atual" : ""} ${morto ? "morto" : ""} ${e.oculto ? "oculto" : ""}` },
    el("div", { class: "topo" },
      ini,
      el("button", { class: "nome", onclick: () => { aberto ? expandidos.delete(e.k) : expandidos.add(e.k); render(); } },
        el("b", { text: `${morto ? "💀 " : ""}${e.nome}` }),
        el("small", { text: [e.jog ? "jogador" : f?.n && f.n !== e.nome ? f.n : "", ca != null ? `CA ${ca}` : "", (f?.cond || []).map((c) => EMOJI_COND[c]).join("")].filter(Boolean).join(" · ") })),
      f?.max ? barraPV(f, mudar, true) : null,
      el("div", { class: "acoes-linha" },
        item && btn("◎", () => focar(item), "icone", { title: "Mostrar no mapa" }),
        btn(e.oculto ? "🙈" : "👁", () => mudarCombate((c) => { const x = c.ordem.find((y) => y.k === e.k); if (x) x.oculto = !x.oculto; return c; }), "icone", { title: e.oculto ? "Escondido dos jogadores" : "Visível para os jogadores" }),
        btn("✕", () => mudarCombate((c) => { c.ordem = c.ordem.filter((y) => y.k !== e.k); if (c.atual === e.k) c.atual = null; return c; }), "icone", { title: "Tirar do combate" }))));
  if (aberto) linha.append(detalheCombatente(e, item, f, mudar));
  return linha;
}

function detalheCombatente(e, item, f, mudar) {
  const box = el("div", { class: "detalhe" });
  if (!item && !f) {
    box.append(el("p", { class: "nota", text: e.comp ? "Sem token e sem ficha. Escolha a ficha na aba NPCs." : "Linha sem token." }));
    return box;
  }
  if (!f) {
    const caIn = el("input", { type: "number", class: "ini", value: e.ca ?? "", placeholder: "CA" });
    caIn.addEventListener("change", () => mudarCombate((c) => { const x = c.ordem.find((y) => y.k === e.k); if (x) x.ca = caIn.value === "" ? null : Number(caIn.value); return c; }));
    box.append(el("div", { class: "linha" }, el("span", { text: "CA (para os ataques dos monstros):" }), caIn));
    box.append(el("p", { class: "nota", text: "Sem ficha de monstro. Vincule uma pelo Bestiário, se for um monstro." }));
    box.append(chipsCondicoes(f, mudar));
    return box;
  }
  box.append(chipsCondicoes(f, mudar));
  const mPromise = monstroPorId(f.m);
  const acoesBox = el("div", { class: "acoes-monstro" }, el("p", { class: "nota", text: "Carregando ficha…" }));
  const id = item?.id || null;
  box.append(seletorAlvo(id), acoesBox);
  mPromise.then((achado) => {
    const m = achado && e.comp ? { ...achado, n: e.nome } : achado;
    if (!m) { trocar(acoesBox, el("p", { class: "nota", text: "Ficha não encontrada no bestiário." })); return; }
    trocar(acoesBox, ...blocoAcoes(m, id), el("div", { class: "salvs" },
      ATRS.map((a) => btn(`${a} ${fmtMod(bonusSalv(m, a))}`, () => rolarD20(bonusSalv(m, a), prefs.modo, { rotulo: `${e.nome}: resistência de ${NOMES_ATR[a]}`, quem: e.nome, secreto: prefs.secreto }), "chip", { title: `Teste de resistência de ${NOMES_ATR[a]}` }))),
    btn("Abrir ficha completa", () => { aberto = { monstro: achado, itemId: id }; aba = "bestiario"; render(); }, "btn fantasma"));
  });
  return box;
}

function blocoAcoes(m, atacanteId) {
  const out = [];
  const linhaAcao = (a, tipo = "") => el("div", { class: "acao" },
    el("div", { class: "acao-topo" },
      el("b", { text: `${a.n}${a.recarga ? ` (Recarga ${a.recarga}${a.recarga < 6 ? "–6" : ""})` : ""}${a.dia ? ` (${a.dia}/dia)` : ""}` }),
      el("span", { class: "resumo", text: resumoAcao(a) }),
      a.atk != null || a.dano?.length || a.cd ? btn(a.atk != null ? "⚔ Atacar" : a.cd ? "✦ Usar" : "🎲 Rolar", () => atacar(m, a, atacanteId), "mini primario") : btn("Mostrar", () => atacar(m, a, atacanteId), "mini"),
      a.atk != null ? btn("V", () => atacar(m, a, atacanteId, { modo: "adv" }), "mini", { title: "Atacar com vantagem" }) : null,
      a.atk != null ? btn("D", () => atacar(m, a, atacanteId, { modo: "dis" }), "mini", { title: "Atacar com desvantagem" }) : null,
      a.recarga ? btn("d6", () => rolarRecarga(a, m.n), "mini", { title: "Rolar recarga" }) : null),
    el("details", {}, el("summary", { text: "texto" }), paragrafoPt(a.d || "")));
  if (m.acoes?.length) out.push(el("h4", { text: "Ações" }), ...m.acoes.map((a) => linhaAcao(a)));
  if (m.magias?.length) {
    out.push(el("h4", { text: "Magias com dano ou cura" }), ...m.magias.map((sp) => el("div", { class: "acao" },
      el("div", { class: "acao-topo" },
        el("b", { text: `${sp.n} ${sp.nv ? `(${sp.nv}º)` : "(truque)"}` }),
        el("span", { class: "resumo", text: [sp.atk ? `${fmtMod(sp.mod)} ataque` : "", sp.cd ? `CD ${sp.cdc} ${sp.cd}` : "", sp.dano ? (sp.dano[String(sp.nv)] || Object.values(sp.dano)[0]) + " " + (sp.tipo || "") : "cura"].filter(Boolean).join(" · ") }),
        btn("✦ Conjurar", () => conjurar(m, sp, atacanteId), "mini primario")))));
  }
  if (m.reacoes?.length) out.push(el("h4", { text: "Reações" }), ...m.reacoes.map((a) => linhaAcao(a)));
  if (m.lend?.length) out.push(el("h4", { text: "Ações lendárias" }), ...m.lend.map((a) => linhaAcao(a)));
  return out;
}

function resumoAcao(a) {
  return [
    a.atk != null ? `${fmtMod(a.atk)}` : "",
    a.cd ? `CD ${a.cd.v} ${a.cd.atr}` : "",
    (a.dano || []).map((d) => `${d.dado} ${d.tipo}`.trim()).join(" + "),
    a.area ? `${a.area.tipo} ${Math.round(a.area.pes * 0.3 * 10) / 10} m` : "",
  ].filter(Boolean).join(" · ");
}

// ---------- Bestiário ----------

function vistaBestiario() {
  if (aberto) return fichaCompleta(aberto.monstro, aberto.itemId);
  const out = [];
  const busca = el("input", { class: "busca", type: "search", placeholder: "Buscar monstro (português ou inglês)…", value: filtro.busca });
  busca.addEventListener("input", () => { filtro.busca = busca.value; desenharLista(); });
  const grupos = el("div", { class: "filtro" }, [["abismo", "Abismo"], ["todos", "Todos"], ["meus", "Meus"]].map(([g, t]) =>
    el("button", { class: filtro.grupo === g ? "ativo" : "", onclick: () => { filtro.grupo = g; render(); } }, t)));
  const lista = el("div", { class: "lista-monstros" });
  const desenharLista = () => {
    const q = norm(filtro.busca);
    const achados = q ? monstros.filter((m) => norm(m.n).includes(q) || norm(m.en).includes(q) || m.ap?.some((a) => norm(a).includes(q)) || norm(m.tipo).includes(q)) : [...monstros];
    achados.sort((a, b) => a.n.localeCompare(b.n, "pt"));
    const noFiltro = (m) => filtro.grupo === "todos" || (filtro.grupo === "meus" ? m.meu : m.camp || m.meu);
    const ms = achados.filter(noFiltro);
    const fora = q ? achados.filter((m) => !noFiltro(m)) : []; // buscou pelo nome: mostra também o que o filtro esconde
    const linha = (m) => el("button", { class: "monstro", onclick: () => { aberto = { monstro: m, itemId: null }; render(); } },
      el("div", {}, el("b", { text: m.n }), m.en && m.en !== m.n ? el("small", { text: ` ${m.en}` }) : null, m.meu ? el("span", { class: "tag", text: "meu" }) : null),
      el("span", { class: "nd", text: `ND ${ndTexto(m.nd)}` }));
    const LIMITE = 120, LIMITE_FORA = 40;
    trocar(lista, ...ms.slice(0, LIMITE).map(linha),
      ms.length > LIMITE ? el("p", { class: "nota", text: `Mais ${ms.length - LIMITE}… refine a busca.` }) : null,
      fora.length ? el("p", { class: "nota", text: `${ms.length ? "Também" : "Nada neste filtro, mas"} há ${fora.length} em “Todos”:` }) : null,
      ...fora.slice(0, LIMITE_FORA).map(linha),
      fora.length > LIMITE_FORA ? el("p", { class: "nota", text: `Mais ${fora.length - LIMITE_FORA}… refine a busca.` }) : null,
      !ms.length && !fora.length ? el("p", { class: "nota", text: "Nada encontrado." }) : null);
  };
  desenharLista();
  out.push(el("div", { class: "linha" }, busca), grupos,
    el("div", { class: "linha" },
      btn("📋 Colar ficha", () => abrirImportar(""), "btn"),
      btn("Exportar meus", exportarMeus, "btn fantasma"),
      btn("Importar arquivo", importarArquivo, "btn fantasma"),
      btn("Colar lista (JSON)", abrirColarLista, "btn fantasma")),
    lista,
    blocoExclusivos("Criaturas da campanha que não são do SRD", FORA_DO_SRD, "Essas fichas são dos livros (Fora do Abismo, Manual dos Monstros) e não vêm na extensão. Clique no nome, copie a ficha do seu livro e cole: os ataques e danos viram botões e o token com esse nome passa a ligar sozinho."),
    blocoExclusivos("Criaturas do OotA Expanded", EXPANDED, "Mesma ideia, com as fichas do suplemento. O nome é igual ao do token."));
  return out;
}

function blocoExclusivos(titulo, criaturas, explicacao) {
  const existentes = new Set(monstros.map((m) => norm(m.en || m.n)).concat(monstros.map((m) => norm(m.n))));
  const faltam = criaturas.filter((x) => !existentes.has(norm(x.en)) && !existentes.has(norm(x.pt)));
  if (!faltam.length) return null;
  return el("details", { class: "card" },
    el("summary", { text: `${titulo} (${faltam.length})` }),
    el("p", { class: "nota", text: explicacao }),
    el("div", { class: "chips" }, faltam.map((x) => btn(x.pt, () => abrirImportar(x.pt), "chip", { title: x.en }))));
}

function corpoDaFicha(m) {
  return el("div", { class: "ficha" },
    el("h2", { text: m.n }), m.en && m.en !== m.n ? el("div", { class: "en", text: m.en }) : null,
    el("div", { class: "sub", text: [m.tam, m.tipo, m.ali].filter(Boolean).join(" · ") }),
    el("div", { class: "stats" },
      stat("CA", `${m.ca}`, m.caT), stat("PV", `${m.pv}`, m.dv),
      stat("ND", ndTexto(m.nd), m.xp ? `${m.xp} XP` : ""), stat("Prof.", fmtMod(m.prof || 2))),
    el("div", { class: "linha-info", text: `Deslocamento: ${m.desl || "—"}` }),
    el("div", { class: "atrs" }, ATRS.map((a, i) => el("button", {
      class: "atr", title: `Teste de ${NOMES_ATR[a]} (clique) · resistência: botão abaixo`,
      onclick: () => rolarD20(modDe(m.atr[i]), prefs.modo, { rotulo: `${m.n}: ${NOMES_ATR[a]}`, quem: m.n, secreto: prefs.secreto }),
    }, el("small", { text: a }), el("b", { text: String(m.atr[i]) }), el("span", { text: fmtMod(modDe(m.atr[i])) })))),
    el("div", { class: "salvs" }, ATRS.map((a) => btn(`Res. ${a} ${fmtMod(bonusSalv(m, a))}`, () => rolarD20(bonusSalv(m, a), prefs.modo, { rotulo: `${m.n}: resistência de ${NOMES_ATR[a]}`, quem: m.n, secreto: prefs.secreto }), `chip ${m.salv?.[a] != null ? "forte" : ""}`))),
    m.peric ? el("div", { class: "salvs" }, Object.entries(m.peric).map(([p, v]) => btn(`${p} ${fmtMod(v)}`, () => rolarD20(v, prefs.modo, { rotulo: `${m.n}: ${p}`, quem: m.n, secreto: prefs.secreto }), "chip"))) : null,
    info("Vulnerável", m.vuln), info("Resistente", m.resist), info("Imune", m.imun), info("Imune a condições", m.imunC),
    info("Sentidos", m.sentidos), info("Idiomas", m.idiomas),
    m.tracos?.length ? el("div", { class: "tracos" }, m.tracos.map((t) => el("p", {}, el("b", { text: `${t.n}. ` }), paragrafoPt(t.d, { tag: "span", classe: "" })))) : null,
  );
}

function fichaCompleta(m, itemIdFixo) {
  const out = [];
  const selComFicha = selecao.map((id) => itens.get(id)).filter((i) => i && fichaDe(i)?.m === m.id);
  const atacanteId = itemIdFixo || selComFicha[0]?.id || null;
  const atacante = atacanteId ? itens.get(atacanteId) : null;
  out.push(el("div", { class: "linha" }, btn("← Bestiário", () => { aberto = null; render(); }, "btn fantasma"),
    atacante ? el("span", { class: "nota", text: `Agindo como: ${combatenteDoItem(atacante.id)?.nome || nomeDoItem(atacante)}` }) : null));
  out.push(cartaoResultado(), corpoDaFicha(m));
  out.push(el("div", { class: "card" },
    el("div", { class: "linha" },
      btn("Vincular aos selecionados", () => vincular(m, selecao.filter((id) => itens.has(id))), "btn primario"),
      btn("Vincular e pôr no combate", async () => {
        const ids = selecao.filter((id) => itens.has(id));
        await vincular(m, ids);
        await adicionarAoCombate((await OBR.scene.items.getItems(ids)));
        aba = "combate"; render();
      }, "btn")),
    el("label", { class: "check" }, el("input", { type: "checkbox", ...(prefs.pvRolado ? { checked: true } : {}), onchange: (ev) => { prefs.pvRolado = ev.target.checked; salvarPrefs(); } }), `PV rolados (${m.dv || "—"}) em vez da média (${m.pv})`)));
  out.push(cartaoPorNoMapa(m));
  out.push(seletorAlvo(atacanteId));
  out.push(el("div", { class: "acoes-monstro" }, blocoAcoes(m, atacanteId)));
  out.push(el("div", { class: "linha" },
    m.meu ? btn("Editar", () => abrirEditor(m), "btn fantasma") : btn("Copiar para Meus e editar", () => abrirEditor({ ...m, id: `meu-${novaChave()}`, camp: undefined, ap: undefined }), "btn fantasma"),
    m.meu ? btn("Apagar", () => {
      if (!confirm(`Apagar ${m.n} dos seus monstros?`)) return;
      salvarMeus(meusMonstros().filter((x) => x.id !== m.id));
      recarregarMonstros(); aberto = null;
    }, "btn fantasma perigo") : null));
  if (!m.meu) out.push(el("p", { class: "nota pequena", text: "Ficha do SRD 5.1 (licença CC-BY 4.0, Wizards of the Coast). Textos especiais podem estar em inglês." }));
  return out;
}

/** Pôr tokens do monstro no mapa: usa a imagem já escolhida antes, ou abre a biblioteca já buscando pelo nome. */
function cartaoPorNoMapa(m) {
  const salvo = tokensSalvos()[m.id];
  const qtd = el("input", { type: "number", class: "ini", value: "1", min: "1", max: "20" });
  const esconder = el("input", { type: "checkbox" });
  const combateCk = el("input", { type: "checkbox", checked: true });
  const por = async (trocar) => {
    let imagem = trocar ? null : salvo;
    if (!imagem) {
      const busca = m.id === "deep-gnome-svirfneblin" ? "svirfneblin" : norm(m.n).replace(/\s*\(.*\)/, "");
      const [escolhida] = await OBR.assets.downloadImages(false, busca, "CHARACTER");
      if (!escolhida) return;
      imagem = escolhida;
      salvarToken(m.id, imagem);
    }
    const [w, h] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    const centro = await OBR.viewport.inverseTransformPoint({ x: w / 2, y: h / 2 });
    const n = Math.min(20, Math.max(1, Number(qtd.value) || 1));
    const itensNovos = await porTokens(m, imagem, n, centro, { escondido: esconder.checked, rolarPV: prefs.pvRolado, rolarDV: (dv) => rolarLocal(dv).total });
    if (combateCk.checked) await adicionarAoCombate(itensNovos);
    aviso(`${n} × ${m.n} no centro da tela${combateCk.checked ? ", já no combate" : ""}.`);
    render();
  };
  return el("div", { class: "card" },
    el("h3", { text: "Pôr no mapa" }),
    el("div", { class: "linha" },
      el("span", { text: "Quantos:" }), qtd,
      btn(salvo ? `Pôr ${m.n}` : "Escolher token e pôr", () => por(false), "btn primario"),
      salvo ? btn("Trocar imagem", () => por(true), "btn fantasma") : null),
    el("label", { class: "check" }, combateCk, "Já pôr no combate (iniciativa rolada)"),
    el("label", { class: "check" }, esconder, "Escondidos dos jogadores (revele depois)"),
    el("p", { class: "nota pequena", text: salvo
      ? "Usa a imagem escolhida da última vez. Arrastar esse token da biblioteca também liga a ficha sozinho."
      : "Na primeira vez abre a sua biblioteca já buscando pelo nome; a escolha fica guardada para as próximas." }));
}

const stat = (rot, v, sub) => el("div", { class: "stat" }, el("small", { text: rot }), el("b", { text: v }), sub ? el("span", { text: sub }) : null);
const info = (rot, v) => (v && (!Array.isArray(v) || v.length) ? el("div", { class: "linha-info" }, el("b", { text: `${rot}: ` }), Array.isArray(v) ? v.join(", ") : v) : null);

// ---------- Importar / editar monstros ----------

function abrirModal(titulo, corpo) {
  const fundo = el("div", { class: "modal-fundo" });
  const fechar = () => fundo.remove();
  fundo.append(el("div", { class: "modal" }, el("div", { class: "linha-topo" }, el("b", { text: titulo }), btn("✕", fechar, "icone")), corpo(fechar)));
  document.body.append(fundo);
}

/** Ao colar a ficha embaixo do nome já preenchido, o nome do livro vira uma segunda linha: tira, para o tipo ser lido certo. */
function semNomeRepetido(texto, nome) {
  const linhas = texto.split("\n").filter((l) => l.trim());
  if (nome && linhas[0]?.trim() === nome && !linhas[1]?.includes(",") && linhas[2]?.includes(",") && !/armadura|armor/i.test(linhas[2])) linhas.splice(1, 1);
  return linhas.join("\n");
}

function abrirImportar(nome) {
  abrirModal("Colar ficha de monstro", (fechar) => {
    const ta = el("textarea", { rows: "14", placeholder: `${nome || "Nome do monstro"}\nHumanoide Pequeno, leal e mau\nClasse de Armadura 12\nPontos de Vida 11 (2d6 + 4)\nDeslocamento 7,5 m\nFOR DES CON INT SAB CAR\n7 (-2) 14 (+2) 15 (+2) 10 (+0) 11 (+0) 10 (+0)\n…\nAções\nAdaga. Ataque Corpo a Corpo com Arma: +4 para atingir…` });
    if (nome) ta.value = `${nome}\n`;
    const previa = el("div", { class: "previa" });
    let lido = null;
    let lista = null; // JSON colado aqui (lista de fichas ou uma ficha só)
    const ler = () => {
      lista = null;
      const bruto = ta.value.trim();
      if (bruto.startsWith("[") || bruto.startsWith("{")) {
        lido = null;
        try {
          const j = JSON.parse(bruto);
          const fichas = (Array.isArray(j) ? j : [j]).filter((m) => m && m.n && m.ca && m.pv);
          if (!fichas.length) throw new Error("O JSON não tem nenhuma ficha com n, ca e pv.");
          lista = fichas;
          trocar(previa, el("b", { text: `JSON com ${fichas.length} ficha${fichas.length > 1 ? "s" : ""}:` }),
            el("ul", {}, fichas.map((m) => el("li", { text: `${m.n}: CA ${m.ca}, PV ${m.pv}, ND ${ndTexto(m.nd)}` }))));
        } catch (err) { previa.textContent = `JSON inválido: ${err.message}`; }
        return;
      }
      try {
        lido = lerFicha(semNomeRepetido(ta.value, nome));
        trocar(previa, el("b", { text: `${lido.n}: CA ${lido.ca}, PV ${lido.pv}, ND ${ndTexto(lido.nd)}` }),
          el("ul", {}, lido.acoes.map((a) => el("li", { text: `${a.n} — ${resumoAcao(a) || "sem rolagem"}` }))));
      } catch (err) { lido = null; previa.textContent = err.message; }
    };
    ta.addEventListener("input", ler);
    return el("div", {},
      el("p", { class: "nota", text: "Copie a ficha do livro (PDF), D&D Beyond ou 5etools e cole abaixo. Funciona em português e em inglês. Também aceita JSON (uma ficha ou uma lista)." }),
      ta, previa,
      el("div", { class: "linha" },
        btn("Salvar em Meus", () => {
          ler();
          if (lista) {
            const fichas = lista.map((m) => ({ ...m, id: m.id || `meu-${novaChave()}` }));
            aviso(importarListaMonstros(fichas));
            fechar();
            if (fichas.length === 1) { aberto = { monstro: { ...fichas[0], meu: 1 }, itemId: null }; aba = "bestiario"; render(); }
            return;
          }
          if (!lido) return;
          salvarMeus([...meusMonstros(), lido]);
          recarregarMonstros();
          fechar();
          aberto = { monstro: { ...lido, meu: 1 }, itemId: null };
          aba = "bestiario"; render();
        }, "btn primario"),
        btn("Editar como JSON", () => { ler(); if (lido) { fechar(); abrirEditor(lido); } }, "btn fantasma")));
  });
}

function abrirEditor(m) {
  abrirModal(`Editar ${m.n}`, (fechar) => {
    const limpo = { ...m }; delete limpo.meu;
    const ta = el("textarea", { rows: "20", class: "mono" });
    ta.value = JSON.stringify(limpo, null, 1);
    const erro = el("p", { class: "nota" });
    return el("div", {},
      el("p", { class: "nota", text: "Campos: n (nome), ca, pv, dv (dado de vida), atr [FOR..CAR], salv, acoes [{ n, atk, dano: [{ dado, tipo }], cd: { v, atr, meia } }]…" }),
      ta, erro,
      btn("Salvar", () => {
        try {
          const novo = JSON.parse(ta.value);
          if (!novo.n || !novo.ca || !novo.pv) throw new Error("Precisa de n, ca e pv.");
          novo.id = String(novo.id || `meu-${novaChave()}`).startsWith("meu-") ? novo.id : `meu-${novaChave()}`;
          novo.atr = novo.atr?.length === 6 ? novo.atr : [10, 10, 10, 10, 10, 10];
          novo.acoes = novo.acoes || [];
          salvarMeus([...meusMonstros().filter((x) => x.id !== novo.id), novo]);
          recarregarMonstros(); fechar();
          aberto = { monstro: { ...novo, meu: 1 }, itemId: null }; render();
        } catch (err) { erro.textContent = `Não salvei: ${err.message}`; }
      }, "btn primario"));
  });
}

function exportarMeus() {
  const blob = new Blob([JSON.stringify(meusMonstros(), null, 1)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: "meus-monstros.json" });
  document.body.append(a); a.click(); a.remove();
}
function importarListaMonstros(lista) {
  if (!Array.isArray(lista)) throw new Error("O arquivo deve ser uma lista de monstros.");
  const validos = lista.filter((m) => m && m.n && m.ca && m.pv);
  const ids = new Set(validos.map((m) => m.id));
  salvarMeus([...meusMonstros().filter((m) => !ids.has(m.id)), ...validos]);
  recarregarMonstros();
  return `${validos.length} monstros importados.`;
}
function importarArquivo() {
  const inp = el("input", { type: "file", accept: ".json,application/json" });
  inp.addEventListener("change", async () => {
    try { aviso(importarListaMonstros(JSON.parse(await inp.files[0].text()))); } catch (err) { aviso(`Não importei: ${err.message}`, true); }
  });
  inp.click();
}
function abrirColarLista() {
  abrirModal("Colar lista de monstros (JSON)", (fechar) => {
    const ta = el("textarea", { rows: "12", class: "mono", id: "colarLista", placeholder: '[{ "n": "Nome", "ca": 13, "pv": 22, ... }]' });
    const res = el("p", { class: "nota", id: "colarListaResultado" });
    return el("div", {},
      el("p", { class: "nota", text: "Cole aqui o conteúdo de um arquivo exportado (lista de fichas). Fichas com o mesmo id são substituídas." }),
      ta, res,
      btn("Importar", () => {
        try { res.textContent = importarListaMonstros(JSON.parse(ta.value)); aviso(res.textContent); setTimeout(fechar, 900); } catch (err) { res.textContent = `Não importei: ${err.message}`; }
      }, "btn primario", { id: "colarListaImportar" }));
  });
}

async function recarregarMonstros() {
  monstros = await todosMonstros();
  render();
}

// ---------- Mapa: marcadores, ferramentas ----------

async function criarMarcador(tipo, nota, noToken, soMestre) {
  let pos;
  const sel = selecao.length ? await OBR.scene.items.getItems(selecao) : [];
  if (noToken && sel[0]) pos = sel[0].position;
  else {
    const [w, h] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    pos = await OBR.viewport.inverseTransformPoint({ x: w / 2, y: h / 2 });
  }
  await criarMarcadorEm(pos, { tipo, nota, soMestre });
  aviso(soMestre ? "Marcador criado e escondido dos jogadores. Arraste no mapa para posicionar." : "Marcador criado. Arraste no mapa para posicionar.");
}

async function marcadorNoClique(tipo, nota, soMestre) {
  localStorage.setItem(K_PENDENTE, JSON.stringify({ tipo, nota, soMestre, at: Date.now() }));
  await OBR.tool.activateTool(FERRAMENTA);
  aviso("Clique no mapa onde o marcador deve ficar.");
}

function vistaMapa() {
  const out = [];
  let tipo = "puzzle";
  const nota = el("input", { type: "text", placeholder: "Texto do marcador (ex.: Ponte de teia, Fosso com espinhos)" });
  const soMestre = el("input", { type: "checkbox", checked: true });
  const tipos = el("div", { class: "chips" }, TIPOS_MARCADOR.map(([t, emoji, rot]) => el("button", {
    class: `chip ${t === tipo ? "ativo" : ""}`, onclick: (ev) => { tipo = t; tipos.querySelectorAll("button").forEach((b) => b.classList.remove("ativo")); ev.currentTarget.classList.add("ativo"); },
  }, `${emoji} ${rot}`)));
  out.push(el("div", { class: "card" }, el("h3", { text: "Marcadores no mapa" }), tipos, nota,
    el("label", { class: "check" }, soMestre, "Só o mestre vê (revele quando os jogadores descobrirem)"),
    el("div", { class: "linha" },
      btn("📍 Clicar no mapa", () => marcadorNoClique(tipo, nota.value.trim(), soMestre.checked), "btn primario"),
      btn("Centro da tela", () => criarMarcador(tipo, nota.value.trim(), false, soMestre.checked), "btn"),
      btn("Pôr no token selecionado", () => criarMarcador(tipo, nota.value.trim(), true, soMestre.checked), "btn")),
    el("div", { class: "linha" },
      btn("📥 Importar notas de puzzles", abrirImportarNotas, "btn fantasma"),
      Object.keys(bibliotecaNotas()).length ? el("span", { class: "nota pequena", text: `${Object.keys(bibliotecaNotas()).length} notas guardadas esperando marcador` }) : null),
    marcadores.length ? el("div", { class: "lista-marcadores" }, marcadores.map((m) => el("div", { class: `marcador ${m.id === marcadorAberto ? "ativo" : ""}` },
      el("button", { class: "nome-marcador", title: "Ver as notas do mestre", onclick: () => { marcadorAberto = marcadorAberto === m.id ? null : m.id; render(); } },
        `${m.metadata[K_MARCADOR]?.explica ? "📜 " : ""}${m.metadata[K_MARCADOR]?.texto || m.text?.plainText || m.name}`),
      btn("◎", () => focar(m), "icone", { title: "Ir até" }),
      btn(m.visible ? "👁" : "🙈", async () => {
        const ids = await idsDoMarcador(m.id);
        await OBR.scene.items.updateItems(ids, (xs) => xs.forEach((x) => { x.visible = !m.visible; }));
      }, "icone", { title: m.visible ? "Visível (clique para esconder)" : "Escondido (clique para revelar)" }),
      btn("✕", async () => OBR.scene.items.deleteItems(await idsDoMarcador(m.id)), "icone", { title: "Apagar" })))) : el("p", { class: "nota", text: "Nenhum marcador nesta cena." })));

  const mk = marcadores.find((m) => m.id === marcadorAberto);
  if (mk) out.unshift(cartaoNotas(mk));

  const livre = el("input", { type: "text", placeholder: "Ex.: 3d6+2, 1d100, 2d20kh1+5" });
  livre.addEventListener("keydown", (e) => { if (e.key === "Enter") rolarLivre(); });
  const rolarLivre = () => livre.value.trim() && rolar(livre.value, { rotulo: livre.value.trim(), quem: "Mestre", secreto: prefs.secreto });
  out.push(el("div", { class: "card" }, el("h3", { text: "Ferramentas" }),
    el("div", { class: "linha" }, livre, btn("🎲", rolarLivre, "btn primario")),
    el("div", { class: "linha" },
      btn("Esconder selecionados", () => selecao.length && OBR.scene.items.updateItems(selecao, (xs) => xs.forEach((x) => { x.visible = false; })), "btn"),
      btn("Revelar selecionados", () => selecao.length && OBR.scene.items.updateItems(selecao, (xs) => xs.forEach((x) => { x.visible = true; })), "btn")),
    el("label", { class: "check" }, el("input", { type: "checkbox", ...(prefs.focarTurno ? { checked: true } : {}), onchange: (ev) => { prefs.focarTurno = ev.target.checked; salvarPrefs(); } }), "Levar a câmera ao token da vez quando passar o turno"),
    el("label", { class: "check" }, el("input", { type: "checkbox", ...(embersAtivo() ? { checked: true } : {}), onchange: (ev) => { setEmbersAtivo(ev.target.checked); render(); } }), "Animar ataques e magias com o Embers"),
    el("p", { class: "nota pequena", id: "statusDice" })));
  temDicePlus().then((ok) => { const s = $("statusDice"); if (s) s.textContent = ok ? "Dice+ conectado: as rolagens saem em 3D." : "Dice+ não respondeu: as rolagens usam o sorteio interno."; });
  return out;
}

// ---------- Notas do mestre nos marcadores (puzzles e armadilhas) ----------

const CAMPOS_NOTA = [
  ["resumo", "Resumo", "O que é, em uma ou duas frases."],
  ["funcionamento", "Como funciona", "O que os jogadores veem, o que acontece quando mexem."],
  ["pistas", "Pistas", "Uma por linha."],
  ["solucao", "Solução", "Como resolver."],
  ["testes", "Testes e CDs", "Um por linha. Ex.: Sabedoria (Percepção) CD 15: nota as placas soltas"],
  ["consequencias", "Consequências / falha", "Ex.: 4d10 de dano de concussão, metade com Destreza CD 15"],
  ["recompensa", "Recompensa", ""],
  ["obs", "Notas extras", ""],
];
const LISTAS_NOTA = new Set(["pistas", "testes"]);

/** Converte o formato do JSON importado (aceita listas ou texto) para o formato guardado. */
function normalizarNota(n) {
  const out = {};
  if (n.titulo) out.titulo = String(n.titulo);
  for (const [k] of CAMPOS_NOTA) {
    let v = n[k];
    if (v == null || v === "") continue;
    if (LISTAS_NOTA.has(k)) {
      if (!Array.isArray(v)) v = String(v).split("\n");
      v = v.map((x) => (typeof x === "object" ? [x.teste, x.cd ? `CD ${x.cd}` : "", x.efeito ? `: ${x.efeito}` : ""].filter(Boolean).join(" ").replace(" :", ":") : String(x)).trim()).filter(Boolean);
      if (v.length) out[k] = v;
    } else out[k] = String(v).trim();
  }
  if (n.imagem) out.imagem = typeof n.imagem === "string" ? { url: n.imagem } : n.imagem;
  return out;
}

/** Texto com botões para rolar os dados que aparecem nele (ex.: 4d10, 2d6+3). */
function textoComDados(txt, rotulo) {
  const partes = [];
  let ultimo = 0;
  for (const m of txt.matchAll(/\b(\d*d\d+(?:\s*[+-]\s*\d+)?)\b/gi)) {
    partes.push(txt.slice(ultimo, m.index));
    const not = m[1].replace(/\s+/g, "");
    partes.push(el("button", { class: "dado-inline", title: `Rolar ${not}`, onclick: () => rolar(not, { rotulo: `${rotulo}: ${not}`, quem: "Mestre", secreto: prefs.secreto }) }, `🎲 ${m[1]}`));
    ultimo = m.index + m[0].length;
  }
  partes.push(txt.slice(ultimo));
  return partes;
}

async function salvarNota(m, explica) {
  await OBR.scene.items.updateItems([m.id], (xs) => { xs[0].metadata[K_MARCADOR] = { ...xs[0].metadata[K_MARCADOR], explica }; });
}

function cartaoNotas(m) {
  const meta = m.metadata[K_MARCADOR] || {};
  const n = meta.explica || {};
  const titulo = n.titulo || meta.nota || meta.texto || m.name;
  const secoes = CAMPOS_NOTA.filter(([k]) => n[k]?.length).map(([k, rot]) => {
    const corpo = LISTAS_NOTA.has(k)
      ? el("ul", {}, n[k].map((l) => el("li", {}, textoComDados(l, titulo))))
      : el("p", {}, textoComDados(n[k], titulo));
    if (k === "solucao") return el("details", { class: "secao-nota" }, el("summary", { text: "Solução (clique para ver)" }), corpo);
    return el("div", { class: "secao-nota" }, el("b", { text: rot }), corpo);
  });
  const img = n.imagem?.url ? el("div", { class: "img-nota" },
    el("img", { src: n.imagem.url, alt: titulo, onclick: () => window.open(n.imagem.url, "_blank") }),
    el("div", { class: "linha" },
      btn("Pôr imagem no mapa (escondida)", () => imagemNoMapa(m, n.imagem, titulo), "btn"),
      btn("Trocar", () => escolherImagem(m, n), "btn fantasma"))) : null;
  return el("div", { class: "card notas-marcador" },
    el("div", { class: "linha-topo" }, el("h3", { text: `${meta.texto?.split(" ")[0] || "📍"} ${titulo}` }), btn("✕", () => { marcadorAberto = null; render(); }, "icone", { title: "Fechar" })),
    el("p", { class: "nota pequena", text: `${m.visible ? "Visível para os jogadores" : "Escondido dos jogadores"} · as notas só aparecem neste painel do mestre.` }),
    secoes.length ? secoes : el("p", { class: "nota", text: "Sem notas ainda. Escreva como o puzzle funciona, as pistas, a solução e as CDs para ter tudo à mão na hora." }),
    img,
    el("div", { class: "linha" },
      btn(secoes.length ? "Editar notas" : "Escrever notas", () => abrirEditorNotas(m), "btn primario"),
      n.imagem?.url ? null : btn("🖼 Anexar imagem", () => escolherImagem(m, n), "btn"),
      btn("◎ Ir até", () => focar(m), "btn fantasma")));
}

function abrirEditorNotas(m) {
  const meta = m.metadata[K_MARCADOR] || {};
  const n = meta.explica || {};
  abrirModal(`Notas: ${meta.nota || meta.texto || m.name}`, (fechar) => {
    const campos = {};
    const tit = el("input", { type: "text", value: n.titulo || meta.nota || "", placeholder: "Título" });
    const img = el("input", { type: "text", value: n.imagem?.url || "", placeholder: "Link da imagem (opcional)" });
    const linhas = CAMPOS_NOTA.map(([k, rot, dica]) => {
      const ta = el("textarea", { rows: k === "funcionamento" || k === "solucao" ? "4" : "2", placeholder: dica });
      ta.value = LISTAS_NOTA.has(k) ? (n[k] || []).join("\n") : n[k] || "";
      campos[k] = ta;
      return el("label", { class: "campo" }, el("b", { text: rot }), ta);
    });
    return el("div", {},
      el("label", { class: "campo" }, el("b", { text: "Título" }), tit),
      linhas,
      el("label", { class: "campo" }, el("b", { text: "Imagem" }), img),
      el("p", { class: "nota pequena", text: "Fica salvo no marcador desta cena. Dados como 4d10 viram botões de rolar." }),
      btn("Salvar", async () => {
        const bruto = { titulo: tit.value.trim() };
        for (const [k] of CAMPOS_NOTA) bruto[k] = campos[k].value;
        const nova = normalizarNota(bruto);
        if (img.value.trim()) nova.imagem = img.value.trim() === n.imagem?.url ? n.imagem : { url: img.value.trim() };
        await salvarNota(m, nova);
        fechar(); marcadorAberto = m.id; render();
      }, "btn primario"));
  });
}

async function escolherImagem(m, n) {
  const baixadas = await OBR.assets.downloadImages(false, n.titulo || m.metadata[K_MARCADOR]?.nota || "", "PROP").catch(() => []);
  const im = baixadas?.[0]?.image;
  if (!im) return;
  await salvarNota(m, { ...n, imagem: { url: im.url, width: im.width, height: im.height, mime: im.mime } });
  aviso("Imagem anexada ao marcador.");
}

function medidas(url) {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok([1000, 1000]); i.src = url; });
}

async function imagemNoMapa(m, imagem, titulo) {
  const [w, h] = imagem.width ? [imagem.width, imagem.height] : await medidas(imagem.url);
  const mime = imagem.mime || (/\.png(\?|$)/i.test(imagem.url) ? "image/png" : /\.webp(\?|$)/i.test(imagem.url) ? "image/webp" : /\.gif(\?|$)/i.test(imagem.url) ? "image/gif" : "image/jpeg");
  const dpi = await OBR.scene.grid.getDpi();
  const it = buildImage({ url: imagem.url, width: w, height: h, mime }, { dpi: w / 4, offset: { x: 0, y: 0 } })
    .position({ x: m.position.x, y: m.position.y + (m.height || dpi) + dpi * 0.3 })
    .layer("PROP").visible(false).locked(false).name(`Imagem: ${titulo}`).build();
  await OBR.scene.items.addItems([it]);
  aviso("Imagem posta no mapa, escondida. Selecione e revele quando quiser mostrar aos jogadores.");
}

/** Importa notas em lote: liga aos marcadores da cena pelo nome; as que não acharem marcador ficam guardadas. */
async function importarListaNotas(lista) {
  if (!Array.isArray(lista)) lista = [lista];
  const bib = bibliotecaNotas();
  const porNome = new Map(marcadores.map((mk) => [norm(mk.metadata[K_MARCADOR]?.nota || mk.name), mk]));
  let ligadas = 0, guardadas = 0;
  for (const bruto of lista) {
    const nome = bruto?.nome || bruto?.titulo;
    if (!nome) continue;
    const nota = normalizarNota(bruto);
    bib[norm(nome)] = nota; guardadas++;
    const mk = porNome.get(norm(nome));
    if (mk) { await salvarNota(mk, nota); ligadas++; }
  }
  salvarBibliotecaNotas(bib);
  return `${guardadas} notas lidas, ${ligadas} ligadas a marcadores desta cena.`;
}

function abrirImportarNotas() {
  abrirModal("Importar notas de puzzles", (fechar) => {
    const ta = el("textarea", { rows: "10", class: "mono", id: "colarNotas", placeholder: '[\n {\n  "nome": "Porta de pedra",\n  "titulo": "Porta de pedra",\n  "resumo": "...",\n  "funcionamento": "...",\n  "pistas": ["...", "..."],\n  "solucao": "...",\n  "testes": [{ "teste": "Inteligência (Religião)", "cd": 15, "efeito": "..." }],\n  "consequencias": "4d10 de dano...",\n  "recompensa": "...",\n  "imagem": "https://..."\n }\n]' });
    const url = el("input", { type: "text", placeholder: "https://… (link de um arquivo .json)" });
    const res = el("p", { class: "nota" });
    const fazer = async (obter) => {
      try {
        res.textContent = "Importando…";
        res.textContent = await importarListaNotas(await obter());
        aviso(res.textContent);
        setTimeout(() => { fechar(); render(); }, 900);
      } catch (err) { res.textContent = `Não importei: ${err.message}`; }
    };
    const arquivo = () => {
      const inp = el("input", { type: "file", accept: ".json,application/json" });
      inp.addEventListener("change", () => inp.files[0] && fazer(async () => JSON.parse(await inp.files[0].text())));
      inp.click();
    };
    return el("div", {},
      el("p", { class: "nota", text: "O campo nome deve ser igual ao texto do marcador. As notas sem marcador nesta cena ficam guardadas e entram sozinhas quando você criar um marcador com esse nome." }),
      btn("📂 Escolher arquivo .json", arquivo, "btn primario"),
      el("div", { class: "linha" }, url, btn("🔗 Importar da URL", () => url.value.trim() && fazer(async () => {
        const r = await fetch(url.value.trim(), { cache: "no-store" });
        if (!r.ok) throw new Error(`o link respondeu ${r.status}`);
        return r.json();
      }), "btn")),
      el("details", {}, el("summary", { text: "Ou colar o JSON" }), ta,
        btn("Importar o texto colado", () => fazer(async () => JSON.parse(ta.value)), "btn importar-colado", { id: "colarNotasImportar" })),
      res);
  });
}

function vistaLog() {
  if (!log.length) return [el("div", { class: "vazio" }, el("b", { text: "Sem rolagens ainda" }), "As rolagens do mestre (inclusive as secretas) aparecem aqui.")];
  return [el("div", { class: "log" }, [...log].reverse().map((e) => el("div", { class: `log-linha ${e.nat === 20 ? "crit" : e.nat === 1 ? "ruim" : ""}` },
    el("small", { text: `${new Date(e.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${e.secreto ? " · 🔒" : ""}` }),
    el("span", { text: `${e.quem ? e.quem + " — " : ""}${e.label}` }),
    el("b", { text: String(e.total) }),
    el("small", { class: "detalhe-rolagem", text: e.detail }))))];
}

// ---------- Jogadores ----------

function estadoPV(f) {
  if (!f?.max) return "";
  const r = f.pv / f.max;
  return f.pv <= 0 ? "caído" : r >= 1 ? "ileso" : r > 0.5 ? "ferido" : r > 0.25 ? "muito ferido" : "à beira da morte";
}

function vistaJogador() {
  const lista = ordenar(combate.ordem).filter((e) => !e.oculto);
  const out = [];
  if (!combate.ativo || !lista.length) {
    out.push(el("div", { class: "vazio" }, el("b", { text: "Nenhum combate agora" }), "Quando o mestre começar um combate, a ordem de iniciativa aparece aqui."));
  } else {
    out.push(el("div", { class: "barra-combate" }, el("div", { class: "rodada" }, el("small", { text: "Rodada" }), el("b", { text: String(combate.rodada) }))));
    out.push(el("div", { class: "lista-combate" }, lista.map((e) => {
      const f = fichaDe(itemDe(e));
      return el("div", { class: `combatente ${combate.atual === e.k ? "atual" : ""} ${estaMorto(e) ? "morto" : ""}` },
        el("div", { class: "topo" }, el("span", { class: "ini-fixa", text: e.ini ?? "—" }),
          el("div", { class: "nome" }, el("b", { text: e.nome }), el("small", { text: [e.jog ? "" : estadoPV(f), (f?.cond || []).map((c) => EMOJI_COND[c]).join("")].filter(Boolean).join(" · ") }))));
    })));
  }
  const mod = el("input", { type: "number", class: "ini", value: lerJSON(`${ID}/mod-ini`, 0) });
  out.push(el("div", { class: "card" }, el("h3", { text: "Rolar minha iniciativa" }),
    el("p", { class: "nota", text: "Quem usa a ficha do DiceCloud não precisa disto: a iniciativa rolada lá entra sozinha." }),
    el("div", { class: "linha" }, el("span", { text: "Bônus:" }), mod, btn("🎲 Rolar", async () => {
      localStorage.setItem(`${ID}/mod-ini`, JSON.stringify(Number(mod.value) || 0));
      const nome = await nomeDoJogador();
      const r = await rolarD20(Number(mod.value) || 0, "normal", { rotulo: "Iniciativa", quem: nome });
      aviso(`Iniciativa: ${r.total}`);
    }, "btn primario"))));
  return out;
}

async function nomeDoJogador() {
  const euId = await OBR.player.getId();
  const meus = [...itens.values()].filter((i) => i.createdUserId === euId && i.layer === "CHARACTER");
  return meus[0] ? nomeDoItem(meus[0]) : await OBR.player.getName();
}

// ---------- Inicialização ----------

async function abrirFoco() {
  const foco = lerJSON(K_FOCO, null);
  if (!foco || Date.now() - foco.at > 15000) return;
  localStorage.removeItem(K_FOCO);
  const [item] = await OBR.scene.items.getItems(foco.ids.slice(0, 1));
  if (item?.metadata?.[K_MARCADOR]) { marcadorAberto = item.id; aba = "mapa"; render(); return; }
  const f = fichaDe(item);
  if (f?.m) {
    const m = await monstroPorId(f.m);
    if (m) { aberto = { monstro: m, itemId: item.id }; aba = "bestiario"; render(); return; }
  }
  aba = "bestiario"; aberto = null; render();
  aviso("Escolha a ficha no bestiário e clique em Vincular aos selecionados.");
}

function abrirAba(nome) {
  aba = nome;
  render();
  $("main").scrollTop = 0;
}

function ligarCabecalho() {
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => {
    if (aba === "bestiario" && b.dataset.aba === "bestiario") aberto = null; // clicar de novo volta para a lista
    if (aba === "npcs" && b.dataset.aba === "npcs") fecharFichaNPC();
    aba = b.dataset.aba;
    render();
  }));
  $("modo").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { prefs.modo = b.dataset.modo; salvarPrefs(); render(); }));
  $("secreto").addEventListener("click", () => { prefs.secreto = !prefs.secreto; salvarPrefs(); render(); });
  $("embers").addEventListener("click", () => { setEmbersAtivo(!embersAtivo()); render(); aviso(embersAtivo() ? "Efeitos do Embers ligados." : "Efeitos do Embers desligados."); });
}

/** Personagens dos jogadores: quem está no combate como jogador ou tem token ligado à ficha do DiceCloud. */
function nomesDeJogadores() {
  const dosTokens = [...itens.values()].filter((i) => Object.keys(i.metadata || {}).some((k) => k.startsWith("dicecloud-roller/")) && !i.metadata["dicecloud-roller/eco"]).map(nomeDoItem);
  return [...new Set([...combate.ordem.filter((e) => e.jog && e.itemId).map((e) => e.nome), ...dosTokens])];
}

/** Redesenha, menos quando o mestre está digitando. */
function renderSemFoco() {
  if (!document.activeElement?.matches("input, textarea, select")) render();
}

async function iniciar() {
  iniciarJornada({ el, btn, aviso, rolar, render, nomesDeJogadores, abrirModal, abrirAba });
  iniciarNPCs({
    el, btn, aviso, rolarD20, render, abrirModal, barraPV, chipsCondicoes, cartaoResultado, corpoDaFicha, seletorAlvo, blocoAcoes,
    itens: () => itens, monstros: () => monstros, combate: () => combate, cenaPronta: async () => OBR.isAvailable && OBR.scene.isReady(),
  });
  // O segundo plano traz dados do Firebase pelo armazenamento do navegador.
  window.addEventListener("storage", (e) => {
    if (papel !== "GM" || !e.key?.startsWith(`${ID}/`)) return;
    if (e.key === K_MEUS) todosMonstros().then((ms) => { monstros = ms; if (aba === "npcs") renderSemFoco(); });
    if (/nuvem|firebase/.test(e.key) && aba === "jornada" && !document.activeElement?.matches("input, textarea, select")) render();
  });
  ligarCabecalho();
  if (!OBR.isAvailable) {
    papel = "GM";
    monstros = await todosMonstros();
    aba = "bestiario";
    render();
    aviso("Fora do Owlbear: só o bestiário e as rolagens locais funcionam.");
    return;
  }
  OBR.onReady(async () => {
    const tema = (t) => (document.documentElement.dataset.theme = t.mode === "LIGHT" ? "light" : "dark");
    tema(await OBR.theme.getTheme());
    OBR.theme.onChange(tema);
    iniciarDados();
    aoRolar((e) => { log.push(e); log = log.slice(-80); if (aba === "log") render(); });
    papel = await OBR.player.getRole();
    document.body.classList.toggle("jogador", papel !== "GM");
    selecao = (await OBR.player.getSelection()) || [];
    OBR.player.onChange((p) => {
      const nova = p.selection || [];
      const mudouPapel = p.role !== papel;
      papel = p.role;
      document.body.classList.toggle("jogador", papel !== "GM");
      if (mudouPapel || nova.join() !== selecao.join()) {
        selecao = nova;
        const mk = papel === "GM" && nova.length === 1 && marcadores.find((m) => m.id === nova[0]);
        if (mk) { marcadorAberto = mk.id; aba = "mapa"; }
        if (!document.activeElement?.matches("input, textarea, select")) render();
      }
    });
    if (papel === "GM") monstros = await todosMonstros();

    const carregarCena = async () => {
      const [its, meta, sala] = await Promise.all([OBR.scene.items.getItems(), OBR.scene.getMetadata(), OBR.room.getMetadata()]);
      aplicarItens(its);
      combate = { ...combateVazio(), ...(meta[K_COMBATE] || {}) };
      lerJornada(sala);
      render();
    };
    const aplicarItens = (its) => {
      itens = new Map(its.filter((i) => i.layer === "CHARACTER" || i.layer === "MOUNT").map((i) => [i.id, i]));
      marcadores = its.filter((i) => i.metadata?.[K_MARCADOR]);
    };
    if (await OBR.scene.isReady()) await carregarCena();
    else { lerJornada(await OBR.room.getMetadata()); render(); }
    OBR.scene.onReadyChange((ok) => { if (ok) carregarCena(); });
    OBR.scene.items.onChange((its) => { aplicarItens(its); if (!document.activeElement?.matches("input, textarea, select")) render(); });
    OBR.scene.onMetadataChange((meta) => { combate = { ...combateVazio(), ...(meta[K_COMBATE] || {}) }; if (!document.activeElement?.matches("input.ini, textarea")) render(); });
    OBR.room.onMetadataChange((sala) => { if (lerJornada(sala) && ["jornada", "npcs", "combate"].includes(aba)) renderSemFoco(); });
    OBR.broadcast.onMessage(`${ID}/foco`, abrirFoco);
    abrirFoco();
  });
}

iniciar();
