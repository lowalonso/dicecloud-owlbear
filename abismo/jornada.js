// Aba Jornada: viagem, perseguição drow, loucura e companheiros. Tudo salvo nos metadados da sala e mostrado só ao mestre.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { cartaoNuvem, nuvemTranquila } from "./nuvem-painel.js?v=2.2.1";
import {
  CHAVES_JORNADA as K, AGUA_DIA, COMIDA_DIA, COMPANHEIROS_INICIAIS, LOUCURA, PERS_INICIO, PERS_MOTIVOS, PERS_TEXTO, RITMOS,
  anotar, efeitoLoucura, mudarNivel, passarDia, proximoNivelLoucura,
} from "./campanha.js?v=2.2.1";

const PADRAO = {
  viagem: { dia: 0, km: 0, ritmo: "normal", comida: 0, agua: 0, pjs: 4 },
  pers: { nivel: PERS_INICIO, hist: [] },
  loucura: [], // [{ n, nv, ef: [{ t (tabela 1 a 3), r (d100), dur, dia }] }]
  comp: COMPANHEIROS_INICIAIS.map((n) => ({ n, st: "preso", quem: "", nota: "" })),
};
const ESTADOS = [["preso", "⛓ Preso"], ["grupo", "🟢 Com o grupo"], ["separado", "↗ Separado"], ["morto", "💀 Morto"]];

let est = structuredClone(PADRAO);
let desfazer = null; // estado antes do último "passar dia"
let resumo = null;
let ui;              // { el, btn, aviso, rolar, render, nomesDeJogadores }

export const iniciarJornada = (pecas) => { ui = pecas; };

/** Lê o que está na sala. Devolve true se algo da jornada mudou. */
export function lerJornada(sala) {
  const novo = {};
  for (const k of Object.keys(K)) {
    const salvo = sala[K[k]], padrao = structuredClone(PADRAO[k]);
    novo[k] = salvo == null ? padrao : Array.isArray(padrao) ? salvo : { ...padrao, ...salvo };
  }
  if (JSON.stringify(novo) === JSON.stringify(est)) return false;
  est = novo;
  return true;
}

async function gravar(mudancas) {
  const antes = est;
  est = { ...est, ...mudancas };
  if (mudancas.viagem || mudancas.pers) { desfazer = null; resumo = null; } // desfazer só vale logo depois de passar o dia
  ui.render();
  if (!OBR.isAvailable) return true;
  try {
    await OBR.room.setMetadata(Object.fromEntries(Object.entries(mudancas).map(([k, v]) => [K[k], v])));
    return true;
  } catch (err) {
    est = antes;
    ui.render();
    ui.aviso(`Não salvei na sala: ${err?.message || err?.error?.message || "o espaço de dados da sala pode estar cheio"}.`, true);
    return false;
  }
}

const noGrupo = () => est.comp.filter((c) => c.st === "grupo").length;
const bocas = () => est.viagem.pjs + noGrupo();
const num = (v, min = 0) => Math.max(min, Number(String(v).replace(",", ".")) || 0);
const br = (n) => String(n).replace(".", ",");

// ---------- Viagem ----------

async function dia(viajou) {
  const antes = { viagem: est.viagem, pers: est.pers };
  const r = passarDia(est.viagem, est.pers, bocas(), viajou);
  if (!(await gravar({ viagem: r.viagem, pers: r.pers }))) return;
  desfazer = antes;
  resumo = r;
  ui.render();
}

function cartaoViagem() {
  const { el, btn } = ui;
  const v = est.viagem, ritmo = RITMOS[v.ritmo];
  const campo = (rot, k, inteiro) => {
    const i = el("input", { type: "number", min: "0", step: inteiro ? "1" : "0.5", value: v[k], "aria-label": rot });
    i.addEventListener("change", () => { const n = num(i.value); gravar({ viagem: { ...est.viagem, [k]: inteiro ? Math.round(n) : n } }); });
    return el("label", { class: "campo" }, el("span", { text: rot }), i);
  };
  const n = bocas();
  const dura = (tem, porPessoa) => (n ? Math.floor(tem / (n * porPessoa)) : 0);
  return el("div", { class: "card", id: "viagem" },
    el("div", { class: "linha-topo" }, el("h3", { text: "Viagem no Subterrâneo" }), el("span", { class: "nota", text: `${br(v.km)} km andados` })),
    el("div", { class: "campos" }, campo("Dia", "dia", true), campo("Personagens", "pjs", true), campo("Comida (kg)", "comida"), campo("Água (L)", "agua")),
    el("div", { class: "segmentado cheio", role: "group", "aria-label": "Ritmo" }, Object.entries(RITMOS).map(([k, r]) =>
      el("button", { class: k === v.ritmo ? "ativo" : "", "aria-pressed": String(k === v.ritmo), onclick: () => gravar({ viagem: { ...est.viagem, ritmo: k } }) }, `${r.nome} · ${r.km} km`))),
    el("p", { class: "nota", text: `Ritmo ${ritmo.nome.toLowerCase()}: ${ritmo.nota}.` }),
    el("p", { class: "nota", text: `${n} para alimentar (${v.pjs} personagens + ${noGrupo()} companheiros): ${br(n * COMIDA_DIA)} kg e ${n * AGUA_DIA} L por dia. Dias garantidos: ${dura(v.comida, COMIDA_DIA)} de comida, ${dura(v.agua, AGUA_DIA)} de água.` }),
    el("div", { class: "linha" },
      btn("Passar 1 dia de viagem", () => dia(true), "btn primario"),
      btn("Passar 1 dia parado", () => dia(false), "btn"),
      desfazer ? btn("Desfazer", async () => {
        const d = desfazer;
        if (await gravar(d)) { desfazer = null; resumo = null; ui.render(); }
      }, "btn fantasma") : null),
    resumo ? el("p", { class: `aviso-dia ${resumo.faltou ? "ruim" : ""}`, role: "status", text: resumo.linhas.join(" ") }) : null);
}

// ---------- Perseguição ----------

function mudarPers(nivel, motivo) {
  if (nivel === est.pers.nivel) return;
  gravar({ pers: { nivel, hist: anotar(est.pers.hist, est.viagem.dia, nivel, motivo) } });
}

function cartaoPerseguicao() {
  const { el, btn } = ui;
  const { nivel, hist } = est.pers;
  const motivos = (sinal) => el("div", { class: "chips" }, PERS_MOTIVOS.filter(([d]) => d === sinal).map(([d, nome, dica]) =>
    btn(`${d > 0 ? "+1" : "−1"} ${nome}`, () => mudarPers(mudarNivel(est.pers.nivel, d), nome), "chip", { title: dica, disabled: mudarNivel(nivel, d) === nivel })));
  return el("div", { class: "card", id: "perseguicao" },
    el("div", { class: "linha-topo" }, el("h3", { text: "Perseguição drow" }), el("b", { class: nivel >= 4 ? "ruim" : nivel === 0 ? "bom" : "", text: `${nivel} · ${PERS_TEXTO[nivel]}` })),
    el("div", { class: "trilha", role: "group", "aria-label": "Nível de perseguição" }, PERS_TEXTO.map((t, i) =>
      el("button", { class: `${i <= nivel ? "cheio" : ""} ${i === nivel ? "atual" : ""}`, title: t, "aria-pressed": String(i === nivel), onclick: () => mudarPers(i, "ajuste do mestre") }, String(i)))),
    motivos(-1), motivos(1),
    nivel === 0 ? btn("Os drows acharam o rastro de novo (volta para 1)", () => mudarPers(1, "rastro reencontrado"), "btn") : null,
    nivel === 5 ? btn("O grupo escapou (volta para 4)", () => mudarPers(4, "escaparam dos batedores"), "btn") : null,
    el("p", { class: "nota pequena", text: "O ritmo entra sozinho ao passar um dia de viagem: rápido −1, lento +1." }),
    hist?.length ? el("ul", { class: "historico" }, [...hist].reverse().map((h) => el("li", { text: `Dia ${h.dia}: foi para ${h.nivel} (${h.motivo})` }))) : null);
}

// ---------- Loucura ----------

const trocarEm = (lista, i, novo) => lista.map((x, j) => (j === i ? { ...x, ...novo } : x));

async function falhou(p) {
  const nv = proximoNivelLoucura(p.nv);
  const rotulo = `${p.n}: loucura`;
  const { total: r } = await ui.rolar("1d100", { rotulo: `${rotulo} (${LOUCURA[nv].nome.toLowerCase()})`, quem: "Mestre", secreto: true });
  const dur = nv === 3 ? 0 : (await ui.rolar("1d10", { rotulo: `${rotulo} (duração)`, quem: "Mestre", secreto: true })).total;
  const i = est.loucura.findIndex((x) => x.n === p.n); // a lista pode ter mudado enquanto os dados rolavam
  if (i < 0) return;
  await gravar({ loucura: trocarEm(est.loucura, i, { nv, ef: [...est.loucura[i].ef, { t: nv, r, dur, dia: est.viagem.dia }] }) });
}

const duracao = (e) => (e.t === 1 ? `${e.dur} min` : e.t === 2 ? `${e.dur * 10} horas, desde o dia ${e.dia}` : "até ser curada");

function linhaLoucura(p, i) {
  const { el, btn } = ui;
  const mudar = (novo) => gravar({ loucura: trocarEm(est.loucura, i, novo) });
  const falha = btn("Falhou no teste", async () => { falha.disabled = true; await falhou(p); falha.disabled = false; }, "mini primario");
  return el("div", { class: "pessoa" },
    el("div", { class: "linha-topo" },
      el("b", { text: p.n }),
      el("div", { class: "trilha curta", role: "group", "aria-label": `Nível de loucura de ${p.n}` }, [0, 1, 2, 3].map((nv) =>
        el("button", { class: `${nv <= p.nv ? "cheio" : ""} ${nv === p.nv ? "atual" : ""}`, "aria-pressed": String(nv === p.nv), title: nv ? LOUCURA[nv].nome : "São", onclick: () => mudar({ nv }) }, String(nv)))),
      falha,
      btn("✕", () => { if (confirm(`Tirar ${p.n} da lista de loucura?`)) gravar({ loucura: est.loucura.filter((_, j) => j !== i) }); }, "icone", { title: "Tirar da lista" })),
    p.ef.map((e, j) => el("div", { class: "efeito" },
      el("span", {}, el("small", { text: `${LOUCURA[e.t].nome} · ${duracao(e)} · d100: ${e.r}` }), el("br"), efeitoLoucura(e.t, e.r)),
      btn("Acabou", () => mudar({ ef: p.ef.filter((_, k) => k !== j) }), "mini", { title: "Tira o efeito; o nível continua" }))),
    p.nv || p.ef.length ? btn("Curar tudo (nível 0)", () => mudar({ nv: 0, ef: [] }), "btn fantasma", { title: "Restauração maior ou magia mais forte" }) : null);
}

/** Campo de nome com botão, usado em Loucura e Companheiros. */
function adicionar(dica, lista, criar) {
  const { el, btn, aviso } = ui;
  const nome = el("input", { type: "text", maxlength: "40", placeholder: dica, "aria-label": dica });
  const por = () => {
    const n = nome.value.trim();
    if (!n) return nome.focus();
    if (lista().some((x) => x.n.toLowerCase() === n.toLowerCase())) return aviso(`${n} já está na lista.`, true);
    nome.value = "";
    criar(n);
  };
  nome.addEventListener("keydown", (e) => { if (e.key === "Enter") por(); });
  return el("div", { class: "linha" }, nome, btn("Adicionar", por, "btn"));
}

function cartaoLoucura() {
  const { el, btn } = ui;
  const novo = (n) => ({ n: n.slice(0, 40), nv: 0, ef: [] });
  const ja = new Set(est.loucura.map((p) => p.n.toLowerCase()));
  const sugestoes = ui.nomesDeJogadores().filter((n) => !ja.has(n.toLowerCase()));
  return el("div", { class: "card", id: "loucura" },
    el("h3", { text: "Loucura" }),
    est.loucura.length ? est.loucura.map(linhaLoucura) : el("p", { class: "nota", text: "Adicione os personagens. Em cada falha, o painel sobe o nível e rola o efeito e a duração em segredo." }),
    sugestoes.length ? el("div", { class: "chips" }, sugestoes.map((n) => btn(`＋ ${n}`, () => gravar({ loucura: [...est.loucura, novo(n)] }), "chip"))) : null,
    adicionar("Nome do personagem", () => est.loucura, (n) => gravar({ loucura: [...est.loucura, novo(n)] })),
    el("p", { class: "nota pequena", text: "Quando um efeito acaba, o nível fica. Falhar no nível 3 volta para o 1 e os efeitos se somam." }));
}

// ---------- Companheiros ----------

function linhaCompanheiro(c, i) {
  const { el, btn } = ui;
  const mudar = (novo) => gravar({ comp: trocarEm(est.comp, i, novo) });
  const estado = el("select", { "aria-label": `Situação de ${c.n}`, onchange: (e) => mudar({ st: e.target.value }) }, ESTADOS.map(([v, t]) => el("option", { value: v, text: t })));
  estado.value = c.st;
  const texto = (k, dica, max) => el("input", { type: "text", maxlength: String(max), placeholder: dica, "aria-label": `${dica}: ${c.n}`, value: c[k] || "", onchange: (e) => mudar({ [k]: e.target.value.trim() }) });
  return el("div", { class: `pessoa ${c.st === "morto" ? "morto" : ""}` },
    el("div", { class: "companheiro" }, el("b", { text: c.n }), estado, texto("quem", "Quem controla", 40),
      btn("✕", () => { if (confirm(`Tirar ${c.n} da lista?`)) gravar({ comp: est.comp.filter((_, j) => j !== i) }); }, "icone", { title: "Tirar da lista" })),
    texto("nota", "Nota do mestre", 100));
}

function cartaoCompanheiros() {
  const { el } = ui;
  const vivos = est.comp.filter((c) => c.st !== "morto").length;
  return el("div", { class: "card", id: "companheiros" },
    el("div", { class: "linha-topo" }, el("h3", { text: "Companheiros" }), el("span", { class: "nota", text: `${noGrupo()} com o grupo · ${vivos} de ${est.comp.length} vivos` })),
    est.comp.map(linhaCompanheiro),
    adicionar("Novo companheiro", () => est.comp, (n) => gravar({ comp: [...est.comp, { n, st: "grupo", quem: "", nota: "" }] })),
    el("p", { class: "nota pequena", text: "Quem está com o grupo entra na conta de comida e água." }));
}

export function vistaJornada() {
  const nuvem = cartaoNuvem(ui), noFim = nuvemTranquila();
  return [noFim ? null : nuvem, cartaoViagem(), cartaoPerseguicao(), cartaoLoucura(), cartaoCompanheiros(), noFim ? nuvem : null,
    ui.el("p", { class: "nota pequena", text: "Tudo desta aba fica salvo na sala e só aparece neste painel do mestre." })];
}
