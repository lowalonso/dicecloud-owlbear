// Aba NPCs: os companheiros de viagem, com ficha, vida e iniciativa. A lista fica com a Jornada, nos metadados da sala.
// A vida vem do token, se ele estiver na cena; sem token, vem da própria lista (o segundo plano mantém as duas iguais).
import { companheiros, mudarCompanheiros } from "./jornada.js?v=2.3.0";
import { entraNaIniciativa } from "./campanha.js?v=2.3.0";
import { fichaDe, fichaDoCompanheiro, fichaSemToken, gravavelDaFicha, modDe, mudarCombate, novaChave, norm, ordenar, setFicha, tokenDoCompanheiro, combatenteDoCompanheiro } from "./comum.js?v=2.3.0";

const ESTADOS = [["preso", "⛓ Preso"], ["grupo", "🟢 Com o grupo"], ["separado", "↗ Separado"], ["morto", "💀 Morto"]];
let ui;               // peças do painel (ver iniciar() em mestre.js)
let fichaAberta = null; // nome do companheiro com a ficha aberta

export const iniciarNPCs = (pecas) => { ui = pecas; };
export const fecharFichaNPC = () => { fichaAberta = null; };

const semVazios = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const mudar = (nome, novo) => mudarCompanheiros(companheiros().map((c) => (c.n === nome ? semVazios({ ...c, ...novo }) : c)));

/** Ficha de um companheiro e como mudá-la, esteja ele no mapa ou não. */
export function vidaDoCompanheiro(nome) {
  const c = companheiros().find((x) => x.n === nome);
  if (!c) return null;
  const m = fichaDoCompanheiro(c, ui.monstros());
  const token = tokenDoCompanheiro(c.n, ui.itens().values());
  const doToken = fichaDe(token);
  if (doToken?.max) return { c, m, token, f: doToken, mudar: (fn) => setFicha([token.id], fn) };
  const f = m && fichaSemToken(c, m);
  return { c, m, token, f, mudar: (fn) => mudar(c.n, { v: gravavelDaFicha(fn(vidaDoCompanheiro(nome)?.f || f)) }) };
}

// ---------- Iniciativa ----------

const doGrupo = () => companheiros().filter((c) => c.st === "grupo");
const noCombate = (c) => combatenteDoCompanheiro(ui.combate(), c.n, tokenDoCompanheiro(c.n, ui.itens().values()));
/** Quem vai com o grupo, participa da iniciativa e ainda não está no combate. */
export const faltamNoCombate = () => doGrupo().filter((c) => entraNaIniciativa(c) && !noCombate(c));

/** Rola a iniciativa em segredo e põe no combate. Quem já está lá só recebe o valor novo. */
export async function iniciativaDosNPCs(lista) {
  if (!(await ui.cenaPronta())) return ui.aviso("Abra uma cena no Owlbear para usar o combate.", true);
  const feitos = [], semFicha = [];
  for (const c of lista) {
    const { m, token, f } = vidaDoCompanheiro(c.n);
    if (!m) semFicha.push(c.n);
    if (m && token && !fichaDe(token)?.m) await setFicha([token.id], (x) => ({ ...f, cond: x.cond || f.cond }));
    const des = m ? modDe(m.atr[1]) : 0;
    const r = await ui.rolarD20(des, "normal", { rotulo: `${c.n}: iniciativa`, quem: c.n, secreto: true });
    feitos.push({ c, token, des, ini: r.total });
  }
  await mudarCombate((x) => {
    for (const { c, token, des, ini } of feitos) {
      const linha = { comp: c.n, ...(token ? { itemId: token.id } : {}), ini, des, jog: false };
      const ja = combatenteDoCompanheiro(x, c.n, token);
      if (ja) { if (!token) delete ja.itemId; Object.assign(ja, linha); }
      else x.ordem.push({ k: novaChave(), nome: c.n, oculto: token ? !token.visible : false, ...linha });
    }
    x.ordem = ordenar(x.ordem);
    if (!x.ativo) Object.assign(x, { ativo: true, rodada: 1, atual: null });
    return x;
  });
  const texto = feitos.map(({ c, ini }) => `${c.n} ${ini}`).join(", ");
  ui.aviso(`Iniciativa: ${texto}.${semFicha.length ? ` Sem ficha, rolei sem bônus: ${semFicha.join(", ")}.` : ""}`);
}

export function botaoIniciativaDoGrupo(cls = "btn") {
  const faltam = faltamNoCombate();
  if (!faltam.length) return null;
  const b = ui.btn(`🎲 Iniciativa dos NPCs (${faltam.length})`, async () => { b.disabled = true; await iniciativaDosNPCs(faltamNoCombate()); b.disabled = false; }, cls,
    { title: `Rola a iniciativa e põe no combate: ${faltam.map((c) => c.n).join(", ")}` });
  return b;
}

// ---------- Escolher ficha ----------

function escolherFicha(c) {
  const { el, btn } = ui;
  ui.abrirModal(`Ficha de ${c.n}`, (fechar) => {
    const lista = el("div", { class: "lista-monstros escolher" });
    const usar = (id) => { mudar(c.n, { m: id, v: undefined }); fechar(); };
    const busca = el("input", { class: "busca", type: "search", placeholder: "Buscar no bestiário…", "aria-label": "Buscar no bestiário" });
    const desenhar = () => {
      const q = norm(busca.value);
      const ms = ui.monstros().filter((m) => (q ? norm(m.n).includes(q) || norm(m.en).includes(q) : m.meu || m.camp)).sort((a, b) => a.n.localeCompare(b.n, "pt"));
      lista.replaceChildren(...ms.slice(0, 60).map((m) => el("button", { class: "monstro", onclick: () => usar(m.id) }, el("b", { text: m.n }), el("span", { class: "nd", text: `CA ${m.ca} · PV ${m.pv}` }))),
        ...(ms.length ? [] : [el("p", { class: "nota", text: "Nada encontrado." })]));
    };
    busca.addEventListener("input", desenhar);
    desenhar();
    return el("div", { class: "coluna" },
      el("p", { class: "nota", text: "Trocar a ficha volta a vida para o máximo. Um token que já está no mapa continua com a ficha dele." }),
      busca, lista, c.m ? btn("Voltar para a ficha padrão", () => usar(undefined), "btn fantasma") : null);
  });
}

// ---------- Lista ----------

function cartaoNPC(c) {
  const { el, btn } = ui;
  const { m, f, mudar: mudarFicha } = vidaDoCompanheiro(c.n);
  const estado = el("select", { "aria-label": `Situação de ${c.n}`, onchange: (e) => mudar(c.n, { st: e.target.value }) }, ESTADOS.map(([v, t]) => el("option", { value: v, text: t })));
  estado.value = c.st;
  const texto = (k, dica, max) => el("input", { type: "text", maxlength: String(max), placeholder: dica, "aria-label": `${dica}: ${c.n}`, value: c[k] || "", onchange: (e) => mudar(c.n, { [k]: e.target.value.trim() }) });
  const linha = noCombate(c);
  const rolarIni = btn(linha ? `🎲 Iniciativa: ${linha.ini ?? "—"}` : "🎲 Iniciativa", async () => { rolarIni.disabled = true; await iniciativaDosNPCs([c]); rolarIni.disabled = false; }, "mini",
    { "aria-label": `Rolar iniciativa de ${c.n}`, title: linha ? "Já está no combate: rola de novo" : "Rola em segredo e põe no combate" });
  return el("div", { class: `pessoa ${c.st === "morto" ? "morto" : ""}`, "data-npc": c.n },
    el("div", { class: "companheiro" }, el("b", { text: c.n }), estado, texto("quem", "Quem controla", 40),
      btn("✕", () => { if (confirm(`Tirar ${c.n} da lista?`)) mudarCompanheiros(companheiros().filter((x) => x.n !== c.n)); }, "icone", { title: "Tirar da lista" })),
    m ? el("div", { class: "npc-ficha" },
      btn("📖 Ficha", () => { fichaAberta = c.n; ui.render(); document.getElementById("main").scrollTop = 0; }, "mini primario", { "aria-label": `Ficha de ${c.n}` }),
      el("span", { class: "nota", text: `${m.n} · CA ${f.ca ?? m.ca}` }),
      ui.barraPV(f, mudarFicha, true))
      : el("div", { class: "npc-ficha" }, el("span", { class: "nota", text: "Sem ficha. Importe o arquivo de fichas no Bestiário ou escolha outra." }), btn("Escolher ficha", () => escolherFicha(c), "mini")),
    c.st === "grupo" ? el("div", { class: "npc-ficha" }, rolarIni,
      el("label", { class: "check" }, el("input", { type: "checkbox", "aria-label": `${c.n} entra com o grupo na iniciativa`, ...(entraNaIniciativa(c) ? { checked: true } : {}), onchange: (e) => mudar(c.n, { ini: e.target.checked }) }), "Entra com o grupo")) : null,
    texto("nota", "Nota do mestre", 100));
}

function fichaDoNPC(nome) {
  const { el, btn } = ui;
  const { c, m, token, f, mudar: mudarFicha } = vidaDoCompanheiro(nome);
  const mm = { ...m, n: c.n, en: m.n };
  return [
    el("div", { class: "linha" }, btn("← NPCs", () => { fichaAberta = null; ui.render(); }, "btn fantasma"), btn("Trocar ficha", () => escolherFicha(c), "btn fantasma"),
      el("span", { class: "nota", text: token ? "Token no mapa" : "Sem token nesta cena" })),
    ui.cartaoResultado(),
    el("div", { class: "card" }, ui.barraPV(f, mudarFicha), ui.chipsCondicoes(f, mudarFicha)),
    ui.corpoDaFicha(mm),
    ui.seletorAlvo(token?.id || null),
    el("div", { class: "acoes-monstro" }, ui.blocoAcoes(mm, token?.id || null)),
  ];
}

export function vistaNPCs() {
  const { el, btn } = ui;
  if (fichaAberta && vidaDoCompanheiro(fichaAberta)?.m) return fichaDoNPC(fichaAberta);
  fichaAberta = null;
  const todos = companheiros(), grupo = doGrupo(), outros = todos.filter((c) => c.st !== "grupo");
  const vivos = todos.filter((c) => c.st !== "morto").length;
  const nome = el("input", { type: "text", maxlength: "40", placeholder: "Novo companheiro", "aria-label": "Novo companheiro" });
  const por = () => {
    const n = nome.value.trim();
    if (!n) return nome.focus();
    if (companheiros().some((x) => norm(x.n) === norm(n))) return ui.aviso(`${n} já está na lista.`, true);
    mudarCompanheiros([...companheiros(), { n, st: "grupo", quem: "", nota: "" }]);
  };
  nome.addEventListener("keydown", (e) => { if (e.key === "Enter") por(); });
  return [
    el("div", { class: "card", id: "npcs-grupo" },
      el("div", { class: "linha-topo" }, el("h3", { text: "Com o grupo" }), el("span", { class: "nota", text: `${grupo.length} com o grupo · ${vivos} de ${todos.length} vivos` })),
      botaoIniciativaDoGrupo("btn primario"),
      grupo.length ? grupo.map(cartaoNPC) : el("p", { class: "nota", text: "Ninguém ainda. Mude a situação de quem viaja com eles para “Com o grupo”." })),
    outros.length ? el("div", { class: "card", id: "npcs-outros" }, el("h3", { text: "Os outros" }), outros.map(cartaoNPC)) : null,
    el("div", { class: "linha" }, nome, btn("Adicionar", por, "btn")),
    el("p", { class: "nota pequena", text: "Quem está com o grupo entra na conta de comida e água da Jornada. Esta aba só aparece para o mestre; a iniciativa é rolada em segredo." }),
  ];
}
