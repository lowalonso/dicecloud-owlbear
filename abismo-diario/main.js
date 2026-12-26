import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import * as db from "./db.js?v=1.4.0";
import {
  ID, META_CONFIG, ITEM_KEY, CH_MOSTRAR, CH_AVISO, CH_MISSAO, CH_ABRIR, PENDENTE_KEY,
  TIPOS_DIARIO, ATITUDES, STATUS_NPC, STATUS_MISSAO, GRUPOS,
  esc, formatar, resumo, iniciais, corDoNome, quando, ms, sha256, lerConfig, normalizar,
  GRUPOS_NEUTROS, CATEGORIAS_MISSAO, categoriaDa, encerrada, xpGanho, xpTotal, xpTexto, TIPOS_LUGAR, MESA_VIAGEM, MESA_FIREBASE, CAMPANHA_PADRAO,
} from "./util.js?v=1.4.0";
import { versaoNova, trocarPara } from "./versao.js?v=1.4.0";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CHAVE_LS = `${ID}/chave-mestre`;
const CFG_LS = `${ID}/config-local`;
const NOME_LS = `${ID}/nome-local`;

const st = {
  obr: false,
  eu: { nome: "Visitante", papel: "PLAYER", id: "local" },
  cfg: null, // { firebase, campanha, dia }
  conectado: false,
  conectando: null,
  tab: "diario",
  busca: "",
  filtro: "",
  diario: [],
  missoes: [],
  npcs: [],
  historico: [],
  cat: { npcs: [], lugares: [], missoes: [] }, // catálogo do mestre
  catAba: "npcs",
  notas: [],
  chave: localStorage.getItem(CHAVE_LS) || "",
  sheet: null, // { tipo: 'diario'|'missao'|'npc'|'cat', id, editar }
  subs: [],
  subCat: [],
  subNotas: null,
  sheetPendente: false,
  sala: {}, // metadados da sala (a Mesa do Mestre guarda lá o dia da viagem)
};

const ehMestre = () => st.eu.papel === "GM";
const diaDaMesa = () => st.sala[MESA_VIAGEM]?.dia;
const diaAtual = () => diaDaMesa() ?? st.cfg?.dia ?? 1;
// Retrato que veio dentro do arquivo de NPCs (data:) fica fora do token: pesaria na cena, e o token já tem a própria imagem.
const vinculo = (n) => ({ id: n.id, nome: n.nome, papel: n.papel || "", retrato: n.retrato?.startsWith("data:") ? "" : n.retrato || "", local: n.local || "" });

/** O que a Mesa do Mestre deixou neste navegador para esta sala: { firebase, campanha, chave }. Só o mestre tem. */
function conexaoDaMesa() {
  if (!st.obr || !ehMestre()) return null;
  try { return JSON.parse(localStorage.getItem(`${MESA_FIREBASE}/${OBR.room.id}`)); } catch { return null; }
}

// ---------- Utilidades de interface ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
}

function retratoStyle(n) {
  return n?.retrato
    ? `background-image:url('${esc(n.retrato)}')`
    : `background:linear-gradient(150deg, ${corDoNome(n?.nome || "?")}, rgba(0,0,0,.55))`;
}

function chipCor(nome, cor) {
  return `<span class="chip"><i style="background:${cor}"></i>${esc(nome)}</span>`;
}

function vazio(icone, titulo, texto) {
  return `<div class="vazio">${icone}<p><b>${esc(titulo)}</b></p><p>${texto}</p></div>`;
}
const ICONE_LIVRO = `<svg viewBox="0 0 24 24"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20"/></svg>`;
const ICONE_PESSOA = `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`;
const ICONE_BANDEIRA = `<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>`;

function aviso(texto) {
  if (st.obr) OBR.broadcast.sendMessage(CH_AVISO, { texto }).catch(() => {});
}

// Botão que pede um segundo toque (window.confirm não funciona dentro do Owlbear).
function duploToque(btn, rotulo, acao) {
  btn.addEventListener("click", async () => {
    if (btn.dataset.armado) { btn.disabled = true; await acao(); return; }
    const original = btn.textContent;
    btn.dataset.armado = "1";
    btn.textContent = rotulo;
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armado; btn.textContent = original; } }, 3500);
  });
}

// ---------- Inicialização ----------
async function iniciar() {
  const nova = await versaoNova();
  if (nova && trocarPara(nova)) return;
  setInterval(avisarVersao, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", () => !document.hidden && avisarVersao());
  if (OBR.isAvailable) {
    st.obr = true;
    document.body.classList.add("in-obr");
    await new Promise((r) => OBR.onReady(r));
    const [nome, papel, tema, meta] = await Promise.all([
      OBR.player.getName(), OBR.player.getRole(), OBR.theme.getTheme(), OBR.room.getMetadata(),
    ]);
    st.eu = { nome, papel, id: OBR.player.id };
    aplicarTema(tema);
    OBR.theme.onChange(aplicarTema);
    OBR.player.onChange((p) => {
      const mudouPapel = p.role !== st.eu.papel;
      st.eu.nome = p.name;
      st.eu.papel = p.role;
      if (mudouPapel) { atualizarTopo(); render(); }
    });
    OBR.room.onMetadataChange((m) => { st.sala = m; aplicarConfig(m[META_CONFIG]); });
    OBR.broadcast.onMessage(CH_ABRIR, (e) => abrirNpc(e.data?.id));
    st.sala = meta;
    aplicarConfig(meta[META_CONFIG]);
    const pend = localStorage.getItem(PENDENTE_KEY);
    if (pend) {
      localStorage.removeItem(PENDENTE_KEY);
      try {
        const p = JSON.parse(pend);
        if (Date.now() - p.t < 15000) st.abrirDepois = p.id;
      } catch { /* ignora */ }
    }
  } else {
    // Fora do Owlbear (para testar no navegador): ?mestre=1 vira mestre.
    const q = new URLSearchParams(location.search);
    st.eu = { nome: localStorage.getItem(NOME_LS) || "Visitante", papel: q.has("mestre") ? "GM" : "PLAYER", id: "local" };
    try { aplicarConfig(JSON.parse(localStorage.getItem(CFG_LS) || "null")); } catch { aplicarConfig(null); }
  }
  ligarEventos();
  atualizarTopo();
  render();
}

// Com o painel aberto não troca sozinho, para não apagar o que alguém está escrevendo.
async function avisarVersao() {
  const nova = await versaoNova();
  if (!nova) return;
  const b = $("#versao");
  b.hidden = false;
  b.onclick = () => { if (!trocarPara(nova)) toast("Recarregue a página do Owlbear para usar a versão nova."); };
}

function aplicarTema(t) {
  document.documentElement.dataset.theme = t?.mode === "LIGHT" ? "light" : "dark";
}

function aplicarConfig(c) {
  const antes = st.cfg;
  st.cfg = c || null;
  const mudouDia = $("#diaNum").textContent !== String(diaAtual());
  $("#diaNum").textContent = diaAtual();
  const mudouConexao = antes?.firebase?.projectId !== st.cfg?.firebase?.projectId || antes?.campanha !== st.cfg?.campanha;
  if (st.cfg?.firebase && (mudouConexao || !st.conectado)) conectar();
  // A sala muda o tempo todo (a Mesa do Mestre grava nela): só mexe na tela se for com o diário, para não apagar o que está sendo digitado.
  if (!st.cfg?.firebase) { if ($("#setup").hidden) mostrarSetup(); }
  else if (mudouConexao) $("#setup").hidden = true;
  if (st.tab === "mestre" && (mudouConexao || mudouDia)) render();
}

async function salvarConfig(patch) {
  const novo = { ...(st.cfg || {}), ...patch };
  if (st.obr) await OBR.room.setMetadata({ [META_CONFIG]: novo });
  else { localStorage.setItem(CFG_LS, JSON.stringify(novo)); aplicarConfig(novo); }
}

async function conectar() {
  if (st.conectando) return st.conectando;
  st.conectando = (async () => {
    $("#syncDot").className = "dot";
    try {
      st.subs.forEach((u) => u());
      st.subs = [];
      await db.conectar(st.cfg.firebase, st.cfg.campanha || CAMPANHA_PADRAO);
      const erro = (e) => { console.error(e); $("#syncDot").className = "dot erro"; toast("Sem acesso ao Firebase. Veja as regras e o login anônimo."); };
      st.subs.push(db.ouvir("diario", (l) => { st.diario = l; atualizar(); }, erro));
      st.subs.push(db.ouvir("missoes", (l) => { st.missoes = l; atualizar(); }, erro));
      st.subs.push(db.ouvir("npcs", (l) => { st.npcs = l; atualizar(); if (st.abrirDepois) { abrirNpc(st.abrirDepois); st.abrirDepois = null; } }, erro));
      if (ehMestre()) st.subs.push(db.ouvir("historico", (l) => { st.historico = l; if (st.tab === "mestre") atualizar(); }, erro));
      st.conectado = true;
      $("#syncDot").className = "dot ok";
      $("#btnSync").title = `Conectado: ${st.cfg.firebase.projectId}`;
      // Mesma campanha na Mesa do Mestre: a senha já foi digitada lá, neste navegador. "" quer dizer que o mestre saiu do catálogo.
      const mesa = conexaoDaMesa();
      if (localStorage.getItem(CHAVE_LS) === null && mesa?.chave && mesa.campanha === (st.cfg.campanha || CAMPANHA_PADRAO)) st.chave = mesa.chave;
      if (ehMestre() && st.chave) ouvirCatalogo();
    } catch (e) {
      console.error(e);
      st.conectado = false;
      $("#syncDot").className = "dot erro";
      toast("Não consegui conectar ao Firebase.");
    } finally {
      st.conectando = null;
    }
  })();
  return st.conectando;
}

function ouvirCatalogo() {
  fecharCatalogo();
  const faltam = new Set(Object.keys(st.cat));
  st.subCat = Object.keys(st.cat).map((tipo) => db.ouvirCatalogo(st.chave, tipo, (l) => {
    st.cat[tipo] = l;
    faltam.delete(tipo);
    st.catalogoPronto = !faltam.size;
    atualizar();
  }, () => toast("Não consegui abrir o catálogo do mestre.")));
}

function fecharCatalogo() {
  st.subCat.forEach((u) => u());
  st.subCat = [];
  st.cat = { npcs: [], lugares: [], missoes: [] };
  st.catalogoPronto = false;
}

// ---------- Itens do catálogo ----------
const ROTULOS = {
  npcs: { um: "NPC", varios: "NPCs", ganhou: "Novo NPC no diário" },
  lugares: { um: "lugar", varios: "lugares", ganhou: "Novo lugar no diário" },
  missoes: { um: "missão", varios: "missões", ganhou: "Nova missão no diário" },
};
const publicos = (tipo) => st[db.CATALOGOS[tipo].publica];
const nomeDo = (tipo, x) => (tipo === "npcs" ? x.nome : tipo === "missoes" ? x.titulo : x.titulo && x.titulo !== x.lugar ? `${x.lugar}: ${x.titulo}` : x.lugar) || "Sem nome";

/** O item como está valendo: se foi revelado, com o que os jogadores já mudaram nele. */
function vista(tipo, c) {
  const pub = c.revelado && publicos(tipo).find((x) => x.id === c.id);
  return pub ? { ...c, ...db.camposPublicos(tipo, pub), revelado: !pub.apagado } : c;
}

async function revelarItem(tipo, id) {
  const x = vista(tipo, st.cat[tipo].find((c) => c.id === id));
  if (tipo === "lugares") x.dia ??= diaAtual();
  await db.revelar(st.chave, tipo, x, st.eu.nome);
  aviso(`${ROTULOS[tipo].ganhou}: ${nomeDo(tipo, x)}`);
  toast(`${nomeDo(tipo, x)} agora aparece para os jogadores.`);
}

async function ocultarItem(tipo, id) {
  const pub = publicos(tipo).find((x) => x.id === id);
  await db.ocultar(st.chave, tipo, id, pub, st.eu.nome);
  toast(`${nomeDo(tipo, pub)} saiu da vista dos jogadores. O que eles escreveram continua guardado.`);
}

const lerXp = (v) => { const n = Math.round(Number(v)); return String(v).trim() !== "" && n >= 0 ? n : null; };

/** Encerra a missão e grava o XP que cada personagem ganhou. O total é sempre somado das missões, nunca acumulado. */
async function encerrarMissao(id, status, xp) {
  const m = st.missoes.find((x) => x.id === id);
  await db.salvar("missoes", id, { status, xpGanho: xp }, m, st.eu.nome);
  const ganho = xp ? ` +${xpTexto(xp)} para cada um.` : "";
  // O cartão abre na tela de todos, com o Diário fechado ou não. "ALL" inclui o mestre.
  if (st.obr) OBR.broadcast.sendMessage(CH_MISSAO, { titulo: m.titulo, status, xp }, { destination: "ALL" }).catch(console.error);
  toast(`${status === "concluida" ? "Concluída" : "Falhou"}.${ganho || " Sem XP."}`);
}

async function reabrirMissao(id) {
  const m = st.missoes.find((x) => x.id === id);
  await db.salvar("missoes", id, { status: "ativa", xpGanho: null }, m, st.eu.nome);
  toast(m.xpGanho ? `Missão reaberta. Os ${xpTexto(m.xpGanho)} saíram do total.` : "Missão reaberta.");
}

/** XP e encerramento, só para o mestre. Os jogadores veem antes o XP de completar; o de falha, só depois que ela falha. */
function blocoXp(id) {
  if (!ehMestre()) return "";
  const pub = st.missoes.find((x) => x.id === id && !x.apagado);
  const c = st.cat.missoes.find((x) => x.id === id);
  if (pub && encerrada(pub)) {
    return `<div class="painel xp"><h3>${STATUS_MISSAO[pub.status].nome}</h3>
      <label class="campo"><span>XP que cada personagem ganhou</span><input class="input" id="fXpGanho" type="number" min="0" step="1" inputmode="numeric" value="${esc(pub.xpGanho ?? "")}" placeholder="0"></label>
      <div class="acoes"><button class="btn mini" id="btnReabrir">Reabrir missão</button></div>
      <p>Reabrir tira esse XP do total.</p></div>`;
  }
  return `<div class="painel xp"><h3>XP da missão</h3>
    <label class="campo"><span>Para cada personagem, ao concluir</span><input class="input" id="fXp" type="number" min="0" step="1" inputmode="numeric" value="${esc(pub?.xp ?? c?.xp ?? "")}" placeholder="0">
      <small class="dica">Os jogadores veem este valor assim que a missão é revelada.</small></label>
    ${pub ? `<div class="acoes"><button class="btn mini pri" id="btnConcluir">✓ Concluir</button><button class="btn mini perigo" id="btnFalhar">✗ Falhou</button></div>
    <div id="falha" hidden><label class="campo"><span>XP para cada um, mesmo falhando (eles só veem depois)</span><input class="input" id="fXpFalha" type="number" min="0" step="1" inputmode="numeric" value="0"></label>
      <div class="acoes"><button class="btn mini perigo" id="btnConfirmaFalha">Confirmar falha</button></div></div>` : `<p>Revele a missão para poder concluir ou falhar.</p>`}</div>`;
}

function ligarBlocoXp(id) {
  const pub = st.missoes.find((x) => x.id === id);
  const c = st.cat.missoes.find((x) => x.id === id);
  const tentar = (b, fn) => $(b)?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await fn(); } catch (err) { console.error(err); toast("Não consegui salvar. Verifique a conexão."); }
    if (e.target.isConnected) e.target.disabled = false;
  });
  const valido = (sel) => {
    const el = $(sel), n = el.value.trim() === "" && !el.validity.badInput ? 0 : lerXp(el.value);
    if (n === null) toast("Use um número de XP, a partir de zero.");
    return n;
  };
  $("#fXp")?.addEventListener("change", async () => {
    const xp = valido("#fXp");
    if (xp === null) return;
    if (c) await db.salvarCatalogo(st.chave, "missoes", id, { xp });
    if (pub && !pub.apagado) await db.salvar("missoes", id, { xp }, pub, st.eu.nome);
    toast("XP salvo.");
  });
  $("#fXpGanho")?.addEventListener("change", async () => {
    const xp = valido("#fXpGanho");
    if (xp === null) return;
    await db.salvar("missoes", id, { xpGanho: xp }, pub, st.eu.nome);
    toast("XP corrigido.");
  });
  tentar("#btnConcluir", async () => { const xp = valido("#fXp"); if (xp !== null) await encerrarMissao(id, "concluida", xp); });
  $("#btnFalhar")?.addEventListener("click", () => abrirFalha());
  tentar("#btnConfirmaFalha", async () => { const xp = valido("#fXpFalha"); if (xp !== null) await encerrarMissao(id, "falhou", xp); });
  tentar("#btnReabrir", () => reabrirMissao(id));
  if (st.sheet.falhar) { delete st.sheet.falhar; abrirFalha(); }
}

function abrirFalha() {
  $("#falha").hidden = false;
  $("#fXpFalha").focus();
  $("#fXpFalha").select();
}

/** Segredo e Ocultar, nas fichas públicas de lugares e missões que vieram do catálogo. */
function blocoMestre(tipo, id) {
  const c = ehMestre() && st.chave && st.cat[tipo].find((x) => x.id === id);
  if (!c) return "";
  return `<label class="campo segredo"><span>🔒 Segredo do mestre</span><textarea id="fSegredo" rows="6" placeholder="Só você vê isto.">${esc(c.segredo || "")}</textarea><small class="dica">Fica no catálogo protegido pela sua senha.</small></label>
    ${c.revelado ? `<div class="acoes"><button class="btn mini" id="btnOcultar">🙈 Ocultar dos jogadores</button></div>` : ""}`;
}

function ligarBlocoMestre(tipo, id) {
  $("#fSegredo")?.addEventListener("change", async (e) => {
    try {
      await db.salvarCatalogo(st.chave, tipo, id, { segredo: e.target.value });
      toast("Segredo salvo.");
    } catch (err) { console.error(err); toast("Não consegui salvar o segredo."); }
  });
  $("#btnOcultar")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    await ocultarItem(tipo, id);
    fecharSheet();
  });
}

/** Os jogadores só veem os nomes de grupo que não entregam a história e os de quem já foi revelado. */
function gruposVisiveis(atual) {
  if (ehMestre()) return GRUPOS;
  const vistos = new Set([...GRUPOS_NEUTROS, atual, ...st.npcs.filter((n) => !n.apagado).map((n) => n.grupo)]);
  return GRUPOS.filter((g) => vistos.has(g));
}

function atualizarTopo() {
  $("#tabMestre").hidden = !ehMestre();
  $("#dia").classList.toggle("editavel", ehMestre());
  if (!ehMestre() && st.tab === "mestre") trocarAba("diario");
  $("#sub").textContent = `${st.eu.nome} · ${ehMestre() ? "Mestre" : "Jogador"}`;
}

// Re-renderiza a lista e a folha aberta sem atrapalhar quem está digitando.
function atualizar() {
  render();
  if (st.sheet) {
    const foco = document.activeElement;
    if (foco && $("#sheet").contains(foco) && /INPUT|TEXTAREA|SELECT/.test(foco.tagName)) st.sheetPendente = true;
    else if (st.sheet.tipo !== "pdf") renderSheet();
  }
}

// ---------- Eventos ----------
function ligarEventos() {
  $$(".tabs button").forEach((b) => b.addEventListener("click", () => trocarAba(b.dataset.tab)));
  $("#busca").addEventListener("input", (e) => { st.busca = normalizar(e.target.value); render(); });
  $("#filtro").addEventListener("change", (e) => { st.filtro = e.target.value; render(); });
  $("#fab").addEventListener("click", novo);
  $("#btnPdf").addEventListener("click", () => abrirSheet({ tipo: "pdf" }));
  $("#sheetBack").addEventListener("click", fecharSheet);
  $("#dia").addEventListener("click", () => { if (ehMestre()) trocarAba("mestre"); });
  $("#btnSync").addEventListener("click", () => {
    if (!st.cfg?.firebase) return mostrarSetup();
    toast(st.conectado ? `Conectado ao Firebase (${st.cfg.firebase.projectId}).` : "Reconectando...");
    if (!st.conectado) conectar();
  });
  $("#sheet").addEventListener("focusout", () => {
    setTimeout(() => {
      if (st.sheetPendente && !$("#sheet").contains(document.activeElement)) { st.sheetPendente = false; renderSheet(); }
    }, 50);
  });
  document.addEventListener("click", (e) => {
    const link = e.target.closest(".npc-link");
    if (link) { e.preventDefault(); abrirNpcPorNome(link.dataset.npc); }
    const menu = $(".menu");
    if (menu && !menu.contains(e.target) && !e.target.closest("[data-menu]")) menu.remove();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && st.sheet && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) fecharSheet();
  });
}

function trocarAba(tab) {
  st.tab = tab;
  st.filtro = "";
  $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("#busca").placeholder = { diario: "Buscar no diário...", npcs: "Buscar NPC...", lugares: "Buscar lugar...", missoes: "Buscar missão...", mestre: "Buscar no catálogo..." }[tab];
  montarFiltro();
  render();
  $("#lista").scrollTop = 0;
}

function montarFiltro() {
  const op = {
    diario: [["", "Tudo"], ...Object.entries(TIPOS_DIARIO).map(([k, v]) => [k, k === "lugar" ? "Lugares" : k === "sessao" ? "Sessões" : v.nome + "s"])],
    npcs: [["", "Todos"], ...gruposVisiveis().map((g) => [`g:${g}`, g]), ["a:aliado", "Aliados"], ["a:hostil", "Hostis"], ["s:morto", "Mortos"]],
    lugares: [["", "Todos os lugares"], ...Object.entries(TIPOS_LUGAR)],
    missoes: [["", "Todas"], ["c:principal", "Principais"], ["c:secundaria", "Secundárias"], ...Object.entries(STATUS_MISSAO).map(([k, v]) => [k, v.nome])],
    mestre: [["", "Catálogo inteiro"], ["ocultos", "Só ocultos"], ["revelados", "Só revelados"], ...(st.catAba === "npcs" ? GRUPOS.map((g) => [`g:${g}`, g]) : [])],
  }[st.tab];
  const html = op.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
  if (html !== st.filtroHtml) $("#filtro").innerHTML = st.filtroHtml = html;
  $("#filtro").value = st.filtro;
}

// ---------- Listas ----------
function bate(...campos) {
  if (!st.busca) return true;
  return normalizar(campos.join(" ")).includes(st.busca);
}

function render() {
  const el = $("#lista");
  if (st.tab === "npcs") montarFiltro(); // os grupos aparecem conforme os NPCs são revelados
  $("#btnPdf").hidden = !st.conectado;
  $("#fab").hidden = !st.conectado || (st.tab === "mestre" && !st.chave);
  if (!st.cfg?.firebase) { el.innerHTML = ""; return; }
  if (!st.conectado) { el.innerHTML = vazio(ICONE_LIVRO, "Conectando ao diário...", "Se demorar, toque no ponto no canto de cima."); return; }
  if (st.tab === "diario") renderDiario(el);
  else if (st.tab === "npcs") renderNpcs(el);
  else if (st.tab === "lugares") renderLugares(el);
  else if (st.tab === "missoes") renderMissoes(el);
  else renderMestre(el);
}

function renderDiario(el) {
  const itens = st.diario
    .filter((d) => !d.apagado)
    .filter((d) => !st.filtro || d.tipo === st.filtro)
    .filter((d) => bate(d.titulo, d.texto, d.autor))
    .sort((a, b) => (b.fixado ? 1 : 0) - (a.fixado ? 1 : 0) || (b.sessao || 0) - (a.sessao || 0) || ms(b.criado) - ms(a.criado));
  if (!itens.length) {
    el.innerHTML = vazio(ICONE_LIVRO, st.busca || st.filtro ? "Nada encontrado" : "O diário está em branco",
      st.busca || st.filtro ? "Tente outra busca." : "Toque em + para registrar a primeira sessão, uma pista ou um rumor.");
    return;
  }
  el.innerHTML = itens.map((d) => {
    const t = TIPOS_DIARIO[d.tipo] || TIPOS_DIARIO.nota;
    const ed = d.editadoPor && d.editadoPor !== d.autor ? ` · editado por ${esc(d.editadoPor)}` : "";
    return `<button class="card ${d.fixado ? "fixado" : ""}" data-id="${d.id}">
      <div class="linha">${chipCor(t.nome, t.cor)}${d.sessao ? `<span>Sessão ${esc(d.sessao)}</span>` : ""}${d.dia != null ? `<span>· Dia ${esc(d.dia)}</span>` : ""}${d.fixado ? "<span>· 📌</span>" : ""}</div>
      <h4>${esc(d.titulo || "Sem título")}</h4>
      <p class="res">${esc(resumo(d.texto, 220))}</p>
      <div class="meta">${esc(d.autor || "?")} · ${quando(d.criado)}${ed}</div>
    </button>`;
  }).join("");
  $$(".card", el).forEach((c) => c.addEventListener("click", () => abrirSheet({ tipo: "diario", id: c.dataset.id })));
}

// ---------- Lugares ----------
function renderLugares(el) {
  const todos = st.diario.filter((d) => !d.apagado && d.tipo === "lugar");
  const itens = todos
    .filter((d) => !st.filtro || d.tipoLugar === st.filtro)
    .filter((d) => bate(d.lugar, d.titulo, d.texto, TIPOS_LUGAR[d.tipoLugar]));
  if (!itens.length) {
    el.innerHTML = vazio(ICONE_BANDEIRA, st.busca || st.filtro ? "Nada encontrado" : "Nenhum lugar registrado",
      st.busca || st.filtro ? "Tente outra busca." : "Toque em + ao chegar a um lugar novo e anote o que vocês encontraram e como chegaram.");
    return;
  }
  // O mesmo lugar escrito com outra acentuação ou caixa fica no mesmo grupo, na ordem em que o grupo passou por eles.
  const grupos = new Map();
  for (const d of itens.sort((a, b) => (a.dia ?? 0) - (b.dia ?? 0) || ms(a.criado) - ms(b.criado))) {
    const k = normalizar(d.lugar).trim();
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(d);
  }
  el.innerHTML = [...grupos.values()].map((lista) => `<div class="grupo-titulo">${esc(lista[0].lugar)}</div>
    ${lista.map((d) => `<button class="card" data-id="${d.id}">
      <div class="linha">${d.tipoLugar ? chipCor(TIPOS_LUGAR[d.tipoLugar] || d.tipoLugar, TIPOS_DIARIO.lugar.cor) : ""}${d.dia != null ? `<span>Dia ${esc(d.dia)}</span>` : ""}${d.sessao ? `<span>· Sessão ${esc(d.sessao)}</span>` : ""}</div>
      <h4>${esc(d.titulo)}</h4>
      <p class="res">${esc(resumo(d.texto, 200))}</p>
      <div class="meta">${esc(d.autor || "?")} · ${quando(d.criado)}</div>
    </button>`).join("")}`).join("");
  $$(".card", el).forEach((c) => c.addEventListener("click", () => abrirSheet({ tipo: "diario", id: c.dataset.id })));
}

function filtroNpc(n) {
  const f = st.filtro;
  if (!f) return true;
  if (f.startsWith("g:")) return (n.grupo || "Outros") === f.slice(2);
  if (f.startsWith("a:")) return f === "a:aliado" ? ["aliado", "amigavel"].includes(n.atitude) : n.atitude === "hostil";
  if (f.startsWith("s:")) return n.status === f.slice(2);
  return true;
}

function cardNpc(n, extraClasse = "") {
  const a = ATITUDES[n.atitude] || ATITUDES.neutro;
  const morto = n.status === "morto";
  return `<button class="npc-card ${morto ? "morto" : ""} ${extraClasse}" data-id="${n.id}">
    <div class="retrato" style="${retratoStyle(n)}">${n.retrato ? "" : esc(iniciais(n.nome))}</div>
    <div class="badges">${chipCor(a.nome, a.cor)}${morto ? '<span class="chip">✝ Morto</span>' : n.status && n.status !== "vivo" ? `<span class="chip">${esc(STATUS_NPC[n.status] || n.status)}</span>` : ""}</div>
    <div class="info"><b>${esc(n.nome)}</b><small>${esc(n.papel || "")}</small><small>${esc(n.local || "")}</small></div>
  </button>`;
}

function renderNpcs(el) {
  const itens = st.npcs
    .filter((n) => !n.apagado)
    .filter(filtroNpc)
    .filter((n) => bate(n.nome, n.papel, n.local, n.faccao, n.texto, n.grupo));
  if (!itens.length) {
    el.innerHTML = vazio(ICONE_PESSOA, st.busca || st.filtro ? "Ninguém encontrado" : "Ainda não conhecemos ninguém",
      st.busca || st.filtro ? "Tente outra busca." : "O mestre revela os NPCs conforme vocês os encontram. Vocês também podem criar um com o +.");
    return;
  }
  const porGrupo = new Map();
  for (const g of GRUPOS) porGrupo.set(g, []);
  for (const n of itens) {
    const g = GRUPOS.includes(n.grupo) ? n.grupo : "Outros";
    porGrupo.get(g).push(n);
  }
  let html = "";
  for (const [g, lista] of porGrupo) {
    if (!lista.length) continue;
    lista.sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || a.nome.localeCompare(b.nome));
    html += `<div class="grupo-titulo">${esc(g)} · ${lista.length}</div><div class="npc-grid">${lista.map((n) => cardNpc(n)).join("")}</div>`;
  }
  el.innerHTML = html;
  $$(".npc-card", el).forEach((c) => c.addEventListener("click", () => abrirNpc(c.dataset.id)));
}

function renderMissoes(el) {
  const ordem = { ativa: 0, pausada: 1, concluida: 2, falhou: 3 };
  // Em aberto: principais e depois secundárias. As encerradas vão para o fim, pela situação.
  const secao = (m) => ((ordem[m.status] ?? 0) < 2 ? (categoriaDa(m) === "principal" ? 0 : 1) : ordem[m.status]);
  const titulos = ["Principais", "Secundárias", "Concluídas", "Falharam"];
  const itens = st.missoes
    .filter((m) => !m.apagado)
    .filter((m) => !st.filtro || (st.filtro.startsWith("c:") ? categoriaDa(m) === st.filtro.slice(2) : (m.status || "ativa") === st.filtro))
    .filter((m) => bate(m.titulo, m.texto, m.origem, m.recompensa))
    .sort((a, b) => secao(a) - secao(b) || (ordem[a.status] ?? 0) - (ordem[b.status] ?? 0) || ms(b.criado) - ms(a.criado));
  if (!itens.length) {
    el.innerHTML = vazio(ICONE_BANDEIRA, st.busca || st.filtro ? "Nada encontrado" : "Nenhuma missão ainda",
      st.busca || st.filtro ? "Tente outra busca." : "Toque em + para anotar um objetivo, um contrato ou uma promessa.");
    return;
  }
  let atual = null;
  const total = xpTotal(st.missoes);
  const placar = total ? `<div class="xp-total"><span>XP ganho em missões</span><b>${xpTexto(total)}</b><small>por personagem</small></div>` : "";
  el.innerHTML = placar + itens.map((m) => {
    const s = STATUS_MISSAO[m.status] || STATUS_MISSAO.ativa;
    const sec = secao(m);
    const cab = atual !== sec ? `<div class="grupo-titulo">${titulos[sec]}</div>` : "";
    atual = sec;
    return `${cab}<button class="card ${sec === 0 ? "principal" : ""}" data-id="${m.id}">
      <div class="linha">${chipCor(s.nome, s.cor)}${sec > 1 ? `<span>${CATEGORIAS_MISSAO[categoriaDa(m)]}</span>` : ""}${m.origem ? `<span>de ${esc(m.origem)}</span>` : ""}${encerrada(m) ? `<span class="chip xp-chip">+${xpTexto(xpGanho(m))}</span>` : m.xp ? `<span class="chip">vale ${xpTexto(m.xp)}</span>` : ""}</div>
      <h4>${esc(m.titulo || "Sem título")}</h4>
      ${m.recompensa ? `<p class="res">💰 ${esc(m.recompensa)}</p>` : ""}
      ${m.texto ? `<p class="res">${esc(resumo(m.texto, 160))}</p>` : ""}
      <div class="meta">${esc(m.editadoPor || m.autor || "?")} · ${quando(m.editado || m.criado)}</div>
    </button>`;
  }).join("");
  $$(".card", el).forEach((c) => c.addEventListener("click", () => abrirSheet({ tipo: "missao", id: c.dataset.id })));
}

// ---------- Aba do mestre ----------
function htmlCatalogo() {
  const tipo = st.catAba, r = ROTULOS[tipo], todos = st.cat[tipo].map((c) => vista(tipo, c));
  const vazioTudo = !Object.values(st.cat).some((l) => l.length);
  const itens = todos
    .filter((x) => st.filtro !== "ocultos" || !x.revelado)
    .filter((x) => st.filtro !== "revelados" || x.revelado)
    .filter((x) => !st.filtro.startsWith("g:") || (x.grupo || "Outros") === st.filtro.slice(2))
    .filter((x) => bate(nomeDo(tipo, x), x.papel, x.local, x.grupo, x.origem, x.capitulo, x.texto, x.segredo))
    .sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || nomeDo(tipo, a).localeCompare(nomeDo(tipo, b)));
  const detalhe = {
    npcs: (n) => [n.grupo, n.papel],
    lugares: (l) => [TIPOS_LUGAR[l.tipoLugar]],
    missoes: (m) => [CATEGORIAS_MISSAO[categoriaDa(m)], m.revelado && encerrada(m) ? `ganharam ${xpTexto(xpGanho(m))}` : m.xp != null && xpTexto(m.xp), m.revelado && STATUS_MISSAO[m.status]?.nome, m.origem && `de ${m.origem}`],
  }[tipo];
  let capitulo = "";
  const linha = (x) => {
    const cab = x.capitulo && x.capitulo !== capitulo ? `<div class="grupo-titulo">${esc(x.capitulo)}</div>` : "";
    capitulo = x.capitulo || capitulo;
    return `${cab}<div class="linha-cat ${x.revelado ? "revelado" : ""}" data-id="${x.id}">
      ${tipo === "npcs" ? `<div class="mini-ret" style="${retratoStyle(x)}">${x.retrato ? "" : esc(iniciais(x.nome))}</div>` : ""}
      <div class="txt" data-abrir="${x.id}"><b>${esc(nomeDo(tipo, x))}</b><small>${esc(detalhe(x).filter(Boolean).join(" · "))}</small></div>
      ${x.revelado && tipo === "missoes"
        ? encerrada(x)
          ? `<button class="btn mini" data-reabrir="${x.id}">Reabrir</button>`
          : `<div class="par"><button class="btn mini pri" data-concluir="${x.id}">✓ Concluir</button><button class="btn mini perigo" data-falhar="${x.id}">✗ Falhou</button></div>`
        : x.revelado ? `<button class="btn mini" data-ocultar="${x.id}">Ocultar</button>` : `<button class="btn mini pri" data-revelar="${x.id}">Revelar</button>`}
    </div>`;
  };
  return `<div class="painel">
      <h3>Catálogo do mestre</h3>
      <div class="seg">${Object.entries(ROTULOS).map(([k, x]) => `<button data-cat="${k}" class="${k === tipo ? "on" : ""}">${x.varios[0].toUpperCase()}${x.varios.slice(1)} <small>${st.cat[k].length}</small></button>`).join("")}</div>
      <p>${todos.length} ${todos.length === 1 ? r.um : r.varios}, ${todos.filter((x) => x.revelado).length} à vista dos jogadores. O texto aparece ao tocar em <b>Revelar</b>; o segredo continua só com você.${tipo === "missoes" ? ` O XP é para cada personagem. Ganho até agora: <b>${xpTexto(xpTotal(st.missoes))}</b>.` : ""}</p>
      <div class="acoes">
        <label class="btn mini ${vazioTudo ? "pri" : ""}">Importar arquivo<input type="file" id="importar" accept=".json,application/json" hidden></label>
        ${tipo === "npcs" && st.obr && todos.length ? `<button class="btn mini" id="retratosCena">Usar retratos dos tokens da cena</button>` : ""}
        <button class="btn mini" id="sairMestre">Sair do catálogo</button>
      </div>
    </div>
    ${itens.map(linha).join("") || `<p class="vazio">${todos.length ? "Nada com esse filtro." : "Nada aqui ainda. Importe o arquivo ou crie com o +."}</p>`}`;
}

function renderMestre(el) {
  let html = `<div class="painel">
      <h3>Dia da campanha</h3>
      <p>Aparece no topo para todos e entra nas novas entradas do diário.${diaDaMesa() != null ? " Ele acompanha o dia da aba Jornada da Mesa do Mestre; mude por lá." : ""}</p>
      <div class="contador">${diaDaMesa() != null ? `<b>${esc(diaAtual())}</b>` : `<button class="btn" data-dia="-1">−</button><b>${esc(diaAtual())}</b><button class="btn" data-dia="1">+</button>`}</div>
    </div>`;

  if (!st.chave) {
    html += `<div class="painel">
      <h3>Senha do mestre</h3>
      <p>A senha guarda os NPCs, lugares e missões ainda ocultos e os segredos de cada um. Use a mesma senha em todos os seus aparelhos. Quem não souber a senha não consegue ler esse catálogo.</p>
      <div class="nota-nova"><input id="senha" class="input" type="password" placeholder="Senha do mestre" autocomplete="off"><button class="btn pri" id="entrar">Entrar</button></div>
    </div>`;
  } else {
    html += htmlCatalogo();
  }

  // Histórico de edições
  const hist = [...st.historico].sort((a, b) => ms(b.quando) - ms(a.quando)).slice(0, 25);
  html += `<div class="painel"><h3>Últimas edições</h3>${hist.length ? "" : "<p>Nenhuma edição ainda.</p>"}
    ${hist.map((h) => `<div class="nota"><div class="meta"><span><b>${esc(h.por)}</b> mudou ${esc(h.campos)} em <b>${esc(h.titulo || h.col)}</b></span><span>${quando(h.quando)}</span></div>
      <div class="acoes" style="margin:6px 0 0"><button class="btn mini" data-desfazer="${h.id}">Desfazer</button></div></div>`).join("")}
  </div>`;

  // Lixeira (o que o mestre ocultou volta pelo catálogo, não por aqui)
  const lixo = [["diario", "Diário", "lugares"], ["missoes", "Missão", "missoes"], ["npcs", "NPC", "npcs"]].flatMap(([col, tipo, cat]) =>
    st[col].filter((d) => d.apagado && !st.cat[cat].some((c) => c.id === d.id && !c.revelado)).map((d) => ({ col, id: d.id, nome: d.titulo || d.nome, tipo })));
  html += `<div class="painel"><h3>Lixeira</h3>${lixo.length ? "" : "<p>Vazia.</p>"}
    ${lixo.map((l) => `<div class="linha-cat"><div class="txt"><b>${esc(l.nome || "Sem título")}</b><small>${l.tipo}</small></div><button class="btn mini" data-restaurar="${l.col}:${l.id}">Restaurar</button></div>`).join("")}
  </div>`;

  html += `<div class="painel"><h3>Firebase</h3>
    <p>Projeto <b>${esc(st.cfg?.firebase?.projectId)}</b>, campanha <b>${esc(st.cfg?.campanha || CAMPANHA_PADRAO)}</b>.</p>
    <button class="btn mini" id="trocarCfg">Trocar configuração</button></div>`;

  el.innerHTML = html;

  $$("[data-dia]", el).forEach((b) => b.addEventListener("click", () => {
    const d = Math.max(0, diaAtual() + Number(b.dataset.dia));
    salvarConfig({ dia: d });
    if (!st.obr) render();
  }));
  $("#entrar", el)?.addEventListener("click", entrarMestre);
  $("#senha", el)?.addEventListener("keydown", (e) => e.key === "Enter" && entrarMestre());
  $("#sairMestre", el)?.addEventListener("click", () => {
    localStorage.setItem(CHAVE_LS, ""); st.chave = ""; fecharCatalogo(); render();
  });
  $("#importar", el)?.addEventListener("change", importar);
  $("#retratosCena", el)?.addEventListener("click", (e) => {
    e.target.disabled = true;
    retratosDaCena().catch((err) => { console.error(err); toast("Não consegui ler os tokens da cena."); }).finally(() => (e.target.disabled = false));
  });
  $("#trocarCfg", el)?.addEventListener("click", () => mostrarSetup(true));
  $$("[data-cat]", el).forEach((b) => b.addEventListener("click", () => { st.catAba = b.dataset.cat; st.filtro = ""; montarFiltro(); render(); }));
  $$("[data-abrir]", el).forEach((b) => b.addEventListener("click", () => {
    if (st.catAba === "npcs") abrirNpc(b.dataset.abrir);
    else abrirSheet({ tipo: "cat", col: st.catAba, id: b.dataset.abrir });
  }));
  $$("[data-falhar]", el).forEach((b) => b.addEventListener("click", () => abrirSheet({ tipo: "cat", col: "missoes", id: b.dataset.falhar, falhar: true })));
  const concluir = (_, id) => encerrarMissao(id, "concluida", vista("missoes", st.cat.missoes.find((x) => x.id === id)).xp || 0);
  for (const [attr, fn] of [["revelar", revelarItem], ["ocultar", ocultarItem], ["concluir", concluir], ["reabrir", (_, id) => reabrirMissao(id)]]) {
    $$(`[data-${attr}]`, el).forEach((b) => b.addEventListener("click", () => {
      b.disabled = true;
      fn(st.catAba, b.dataset[attr]).catch((err) => { console.error(err); b.disabled = false; toast("Não deu certo. Verifique a conexão."); });
    }));
  }
  $$("[data-desfazer]", el).forEach((b) => b.addEventListener("click", async () => {
    const h = st.historico.find((x) => x.id === b.dataset.desfazer);
    await db.restaurarVersao(h, st.eu.nome);
    toast("Versão anterior restaurada.");
  }));
  $$("[data-restaurar]", el).forEach((b) => b.addEventListener("click", async () => {
    const [col, id] = b.dataset.restaurar.split(":");
    const antes = [...st.diario, ...st.missoes, ...st.npcs].find((x) => x.id === id);
    await db.salvar(col, id, { apagado: false }, antes, st.eu.nome);
    toast("Restaurado.");
  }));
}

async function entrarMestre() {
  const senha = $("#senha").value.trim();
  if (senha.length < 6) return toast("Use uma senha com pelo menos 6 caracteres.");
  st.chave = await sha256(`${st.cfg?.campanha || CAMPANHA_PADRAO}::${senha}`);
  localStorage.setItem(CHAVE_LS, st.chave);
  ouvirCatalogo();
  render();
}

// Só grava o que ainda não está no catálogo, para importar de novo não desfazer edições do mestre.
// No que já está, só completa o que falta: o retrato dos NPCs (também na ficha que os jogadores veem) e o XP das missões.
async function gravarNovos(dados) {
  if (!st.catalogoPronto) return toast("O catálogo ainda está abrindo. Tente de novo em instantes.");
  const entrou = [];
  for (const tipo of Object.keys(ROTULOS)) {
    const existentes = new Set(st.cat[tipo].map((x) => x.id));
    const novos = (dados[tipo] || [])
      .map((x, i) => ({ ...x, id: x.id || db.slug(tipo === "lugares" ? `${x.lugar} ${x.titulo || ""}` : nomeDo(tipo, x)), ordem: x.ordem ?? i }))
      .filter((x) => !existentes.has(x.id));
    if (!novos.length) continue;
    const n = await db.importarCatalogo(st.chave, tipo, novos);
    entrou.push(`${n} ${n === 1 ? ROTULOS[tipo].um : ROTULOS[tipo].varios}`);
  }
  let retratos = 0;
  for (const x of (dados.npcs || []).filter((n) => n.retrato)) {
    const c = st.cat.npcs.find((n) => n.id === (x.id || db.slug(x.nome)));
    if (c && !c.retrato && await completarRetrato(c, x.retrato)) retratos++;
  }
  if (retratos) entrou.push(`${retratos} retratos`);
  let xps = 0;
  for (const x of (dados.missoes || []).filter((m) => m.xp != null)) {
    const c = st.cat.missoes.find((m) => m.id === (x.id || db.slug(x.titulo)));
    if (!c || c.xp != null) continue;
    const pub = st.missoes.find((m) => m.id === c.id);
    const xp = pub?.xp ?? x.xp;
    await db.salvarCatalogo(st.chave, "missoes", c.id, { xp });
    if (pub && pub.xp == null) await db.salvar("missoes", c.id, { xp }, pub, st.eu.nome); // já revelada: os jogadores também passam a ver
    xps++;
  }
  if (xps) entrou.push(`XP de ${xps} missões`);
  toast(entrou.length ? `Entraram no catálogo: ${entrou.join(", ")}. Nada foi revelado.` : "O catálogo já tem tudo o que está no arquivo.");
}

/** Põe o retrato onde faltar (catálogo e ficha pública), sem trocar o que alguém já escolheu. */
async function completarRetrato(n, retrato) {
  const pub = st.npcs.find((x) => x.id === n.id);
  const valor = pub?.retrato || n.retrato || retrato;
  if (n.retrato && (!pub || pub.retrato)) return false;
  if (!n.retrato) await db.salvarCatalogo(st.chave, "npcs", n.id, { retrato: valor });
  if (pub && !pub.retrato) await db.salvar("npcs", n.id, { retrato: valor }, pub, st.eu.nome);
  return true;
}

// Usa a imagem dos tokens da cena como retrato de quem está sem, e liga esses tokens às fichas já reveladas.
async function retratosDaCena() {
  if (!(await OBR.scene.isReady())) return toast("Abra uma cena com os tokens antes.");
  const tokens = await OBR.scene.items.getItems((i) => i.layer === "CHARACTER" && i.type === "IMAGE");
  const nomesDo = (t) => [t.text?.plainText, t.name].map((x) => normalizar(x).trim()).filter(Boolean);
  const palavras = (s) => normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);
  // "Sarith" serve para "Sarith Kzekarit", mas "Drow" não serve para dois NPCs diferentes.
  const parecidos = (t) => st.cat.npcs.filter((n) => nomesDo(t).some((x) => palavras(x).every((p) => palavras(n.nome).includes(p))));
  const donos = new Map();
  for (const t of tokens) {
    const exato = st.cat.npcs.filter((n) => nomesDo(t).includes(normalizar(n.nome).trim()));
    const achados = exato.length ? exato : parecidos(t);
    if (achados.length === 1) donos.set(t.id, achados[0]);
  }
  const url = (n) => tokens.find((t) => donos.get(t.id) === n)?.image?.url;
  const comRetrato = new Set();
  for (const n of new Set(donos.values())) {
    if (await completarRetrato(n, url(n))) comRetrato.add(n.id);
  }
  // Só os revelados: os dados do token chegam ao navegador dos jogadores.
  const ligar = tokens.filter((t) => donos.get(t.id)?.revelado && !t.metadata[ITEM_KEY]).map((t) => t.id);
  if (ligar.length) {
    await OBR.scene.items.updateItems(ligar, (xs) => {
      for (const it of xs) it.metadata[ITEM_KEY] = vinculo({ ...donos.get(it.id), retrato: donos.get(it.id).retrato || it.image.url });
    });
  }
  toast(donos.size ? `${comRetrato.size} retratos novos e ${ligar.length} tokens ligados às fichas.` : "Nenhum token da cena tem o nome de um NPC do catálogo.");
}

async function importar(e) {
  const arq = e.target.files?.[0];
  if (!arq) return;
  try {
    const dados = JSON.parse(await arq.text());
    const partes = Array.isArray(dados) ? { npcs: dados } : dados;
    const presentes = Object.keys(ROTULOS).filter((k) => partes?.[k] !== undefined);
    if (!presentes.length || !presentes.every((k) => Array.isArray(partes[k]))) throw new Error("formato");
    const chaves = { npcs: "nome", lugares: "lugar", missoes: "titulo" };
    if (!presentes.every((k) => partes[k].every((x) => x?.[chaves[k]]))) throw new Error("item sem nome");
    await gravarNovos(partes);
  } catch (err) {
    console.error(err);
    toast("Não consegui importar. O arquivo precisa ser um JSON de NPCs, lugares ou missões.");
  }
}

// ---------- Criar ----------
async function novo() {
  if (!st.conectado) return;
  const quem = st.eu.nome;
  if (st.tab === "diario") {
    abrirSheet({ tipo: "diario", id: null, editar: true });
  } else if (st.tab === "lugares") {
    abrirSheet({ tipo: "diario", id: null, editar: true, novoTipo: "lugar" });
  } else if (st.tab === "missoes") {
    const id = await db.criar("missoes", { titulo: "Nova missão", categoria: "secundaria", status: "ativa", texto: "", origem: "", recompensa: "" }, quem);
    aviso(`${quem} anotou uma nova missão.`);
    abrirSheet({ tipo: "missao", id, foco: "titulo" });
  } else if (st.tab === "npcs") {
    const id = await db.criar("npcs", { nome: "Novo NPC", papel: "", local: "", grupo: "Outros", atitude: "neutro", status: "vivo", texto: "", retrato: "" }, quem);
    if (ehMestre() && st.chave) await db.salvarCatalogo(st.chave, "npcs", id, { nome: "Novo NPC", grupo: "Outros", revelado: true });
    abrirSheet({ tipo: "npc", id, foco: "nome" });
  } else if (st.tab === "mestre" && st.chave) {
    const id = db.novoId();
    if (st.catAba !== "npcs") {
      const base = st.catAba === "lugares" ? { lugar: "Lugar secreto", titulo: "", tipoLugar: "" } : { titulo: "Missão secreta", categoria: "secundaria", status: "ativa", origem: "", recompensa: "" };
      await db.salvarCatalogo(st.chave, st.catAba, id, { ...base, texto: "", segredo: "", revelado: false, ordem: 999 });
      return abrirSheet({ tipo: "cat", col: st.catAba, id, foco: st.catAba === "lugares" ? "lugar" : "titulo" });
    }
    await db.salvarCatalogo(st.chave, "npcs", id, { nome: "NPC secreto", grupo: "Outros", atitude: "neutro", status: "vivo", texto: "", segredo: "", revelado: false, ordem: 999 });
    abrirSheet({ tipo: "cat", id, foco: "nome" });
  }
}

// ---------- Folha de detalhe ----------
function abrirSheet(s) {
  st.sheet = s;
  st.subNotas?.();
  st.subNotas = null;
  st.notas = [];
  if (s.tipo === "npc" && s.id) {
    st.subNotas = db.ouvirNotas(s.id, (l) => { st.notas = l; atualizar(); });
  }
  $("#sheet").hidden = false;
  renderSheet();
  if (s.foco) setTimeout(() => { const f = $(`#sheet [data-campo="${s.foco}"]`); f?.focus(); f?.select?.(); }, 60);
}

function fecharSheet() {
  st.sheet = null;
  st.subNotas?.();
  st.subNotas = null;
  $("#sheet").hidden = true;
  $(".menu")?.remove();
}

function abrirNpc(id) {
  if (!id) return;
  const pub = st.npcs.find((n) => n.id === id && !n.apagado);
  if (pub) return abrirSheet({ tipo: "npc", id });
  if (ehMestre() && st.cat.npcs.some((n) => n.id === id)) return abrirSheet({ tipo: "cat", id });
  if (st.conectado) toast("Esse NPC ainda não está no diário.");
  else st.abrirDepois = id;
}

function abrirNpcPorNome(nome) {
  const alvo = normalizar(nome);
  const achar = (l) => l.find((n) => normalizar(n.nome) === alvo) || l.find((n) => normalizar(n.nome).includes(alvo));
  const pub = achar(st.npcs.filter((n) => !n.apagado));
  if (pub) return abrirSheet({ tipo: "npc", id: pub.id });
  if (ehMestre()) {
    const c = achar(st.cat.npcs);
    if (c) return abrirSheet({ tipo: "cat", id: c.id });
  }
  toast(`"${nome}" ainda não está entre os NPCs conhecidos.`);
}

function renderSheet() {
  const s = st.sheet;
  if (!s) return;
  if (s.tipo === "diario") return s.editar ? sheetDiarioEditar() : sheetDiarioVer();
  if (s.tipo === "missao") return sheetMissao();
  if (s.tipo === "pdf") return sheetPdf();
  if (s.tipo === "cat" && s.col) return sheetCatalogo();
  if (s.tipo === "npc" || s.tipo === "cat") return sheetNpc();
}

function setSheet(titulo, acoes, corpo) {
  $("#sheetTitle").textContent = titulo;
  $("#sheetActions").innerHTML = acoes;
  $("#sheetBody").innerHTML = corpo;
}

// Diário: leitura
function sheetDiarioVer() {
  const d = st.diario.find((x) => x.id === st.sheet.id);
  if (!d || d.apagado) return fecharSheet();
  const t = TIPOS_DIARIO[d.tipo] || TIPOS_DIARIO.nota;
  setSheet(d.titulo || "Sem título",
    `<button class="btn mini" id="btnEditar">Editar</button>`,
    `<div class="linha" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${chipCor(t.nome, t.cor)}
       ${d.tipoLugar ? `<span class="chip">${esc(TIPOS_LUGAR[d.tipoLugar] || d.tipoLugar)}</span>` : ""}${d.lugar ? `<span class="chip">${esc(d.lugar)}</span>` : ""}
       ${d.sessao ? `<span class="chip">Sessão ${esc(d.sessao)}</span>` : ""}${d.dia != null ? `<span class="chip">Dia ${esc(d.dia)}</span>` : ""}</div>
     <div class="leitura">${formatar(d.texto || "")}</div>
     ${blocoMestre("lugares", d.id)}
     <div class="acoes">
       <button class="btn mini" id="btnFixar">${d.fixado ? "Desafixar" : "Fixar no topo"}</button>
       <button class="btn mini perigo" id="btnApagar">Mover para a lixeira</button>
     </div>
     <p class="rodape">Escrito por ${esc(d.autor || "?")} ${quando(d.criado)}${d.editadoPor ? ` · última edição de ${esc(d.editadoPor)} ${quando(d.editado)}` : ""}</p>`);
  ligarBlocoMestre("lugares", d.id);
  $("#btnEditar").onclick = () => { st.sheet.editar = true; renderSheet(); };
  $("#btnFixar").onclick = () => db.salvar("diario", d.id, { fixado: !d.fixado }, d, st.eu.nome);
  duploToque($("#btnApagar"), "Toque de novo para confirmar", async () => {
    await db.salvar("diario", d.id, { apagado: true }, d, st.eu.nome);
    toast("Movida para a lixeira. O mestre pode restaurar.");
    fecharSheet();
  });
}

// Diário: edição
function sheetDiarioEditar() {
  const d = st.sheet.id ? st.diario.find((x) => x.id === st.sheet.id) : null;
  const ultimaSessao = Math.max(0, ...st.diario.filter((x) => !x.apagado).map((x) => Number(x.sessao) || 0));
  const v = d || { tipo: st.sheet.novoTipo || "sessao", titulo: "", texto: "", sessao: st.sheet.novoTipo === "lugar" ? ultimaSessao || 1 : ultimaSessao + 1, dia: diaAtual(), tipoLugar: "", lugar: "" };
  setSheet(d ? "Editar entrada" : "Nova entrada",
    `<button class="btn mini pri" id="btnSalvar">Salvar</button>`,
    `<div class="duas">
       <label class="campo"><span>Tipo</span><select id="fTipo">${Object.entries(TIPOS_DIARIO).map(([k, t]) => `<option value="${k}" ${v.tipo === k ? "selected" : ""}>${t.nome}</option>`).join("")}</select></label>
       <div class="duas">
         <label class="campo"><span>Sessão</span><input id="fSessao" class="input" type="number" min="0" value="${esc(v.sessao ?? "")}"></label>
         <label class="campo"><span>Dia</span><input id="fDia" class="input" type="number" min="0" value="${esc(v.dia ?? "")}"></label>
       </div>
     </div>
     <div id="camposLugar" class="duas" ${v.tipo === "lugar" ? "" : "hidden"}>
       <label class="campo"><span>Nome do lugar</span><input id="fLugar" class="input" value="${esc(v.lugar || "")}" maxlength="200" placeholder="Ex.: Ponte do Moinho"></label>
       <label class="campo"><span>O que é</span><select id="fTipoLugar"><option value="">—</option>${Object.entries(TIPOS_LUGAR).map(([k, t]) => `<option value="${k}" ${v.tipoLugar === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
     </div>
     <label class="campo"><span>Título</span><input id="fTitulo" class="input" value="${esc(v.titulo)}" placeholder="Ex.: A chegada" maxlength="200"></label>
     <label class="campo"><span>Texto</span><textarea id="fTexto" rows="14" placeholder="O que aconteceu?">${esc(v.texto)}</textarea>
       <small class="dica">Use **negrito**, *itálico*, ## subtítulo, - listas, > citação e [[Nome do NPC]] para criar um link para a ficha do NPC.</small></label>
     ${d ? `<p class="rodape">Editar salva uma cópia da versão anterior; o mestre pode desfazer.</p>` : ""}`);
  setTimeout(() => (d ? $("#fTexto") : v.tipo === "lugar" && !v.lugar ? $("#fLugar") : $("#fTitulo"))?.focus(), 50);
  $("#fTipo").addEventListener("change", (e) => ($("#camposLugar").hidden = e.target.value !== "lugar"));
  $("#btnSalvar").onclick = async () => {
    const dados = {
      tipo: $("#fTipo").value,
      titulo: $("#fTitulo").value.trim() || "Sem título",
      texto: $("#fTexto").value,
      sessao: Number($("#fSessao").value) || null,
      dia: $("#fDia").value === "" ? null : Number($("#fDia").value),
    };
    if (dados.tipo === "lugar") {
      dados.lugar = $("#fLugar").value.trim();
      dados.tipoLugar = $("#fTipoLugar").value;
      if (!dados.lugar) { toast("Dê um nome ao lugar."); return; }
      if (!$("#fTitulo").value.trim()) dados.titulo = dados.lugar;
    }
    $("#btnSalvar").disabled = true;
    try {
      if (d) {
        const mudou = Object.fromEntries(Object.entries(dados).filter(([k, val]) => (d[k] ?? null) !== val));
        if (Object.keys(mudou).length) await db.salvar("diario", d.id, mudou, d, st.eu.nome);
        st.sheet.editar = false;
      } else {
        const id = await db.criar("diario", { ...dados, fixado: false }, st.eu.nome);
        aviso(dados.tipo === "lugar" ? `${st.eu.nome} registrou um lugar: ${dados.lugar}` : `${st.eu.nome} escreveu no diário: ${dados.titulo}`);
        st.sheet = { tipo: "diario", id, editar: false };
      }
      toast("Salvo no diário.");
      renderSheet();
    } catch (e) {
      console.error(e);
      toast("Não consegui salvar. Verifique a conexão.");
      $("#btnSalvar").disabled = false;
    }
  };
}

// Salvamento automático de campos (missões e NPCs)
function autoSalvar(raiz, salvarFn) {
  $$("[data-campo]", raiz).forEach((el) => {
    el.addEventListener("change", async () => {
      const campo = el.dataset.campo;
      const valor = el.type === "number" ? Number(el.value) || null : el.value;
      try {
        await salvarFn({ [campo]: valor });
        const ok = $(`.salvo[data-de="${campo}"]`, raiz) || $("#salvoGeral");
        if (ok) { ok.classList.add("on"); setTimeout(() => ok.classList.remove("on"), 1400); }
      } catch (e) {
        console.error(e);
        toast("Não consegui salvar essa alteração.");
      }
    });
  });
}

function camposMissao(m) {
  return `<label class="campo"><span>Missão</span><input class="input" data-campo="titulo" value="${esc(m.titulo)}" maxlength="200"></label>
     <div class="duas">
       <label class="campo"><span>Tipo</span><select data-campo="categoria">${Object.entries(CATEGORIAS_MISSAO).map(([k, x]) => `<option value="${k}" ${categoriaDa(m) === k ? "selected" : ""}>${x}</option>`).join("")}</select></label>
       <label class="campo"><span>Situação</span><select data-campo="status" ${encerrada(m) ? "disabled" : ""}>${Object.entries(STATUS_MISSAO).filter(([k]) => encerrada({ status: k }) === encerrada(m)).map(([k, s]) => `<option value="${k}" ${m.status === k ? "selected" : ""}>${s.nome}</option>`).join("")}</select></label>
     </div>
     ${!ehMestre() && (encerrada(m) || m.xp) ? `<div class="xp-total"><span>${encerrada(m) ? "XP ganho nesta missão" : "XP ao completar"}</span><b>${xpTexto(encerrada(m) ? xpGanho(m) : m.xp)}</b><small>por personagem</small></div>` : ""}
     <div class="duas">
       <label class="campo"><span>Quem pediu</span><input class="input" data-campo="origem" value="${esc(m.origem)}" placeholder="Ex.: O ferreiro da vila"></label>
       <label class="campo"><span>Recompensa</span><input class="input" data-campo="recompensa" value="${esc(m.recompensa)}" placeholder="Ex.: 200 PO"></label>
     </div>
     <label class="campo"><span>Detalhes</span><textarea data-campo="texto" rows="9" placeholder="O que precisa ser feito, prazos, pistas...">${esc(m.texto)}</textarea>
       <small class="dica">Salva sozinho ao sair do campo. Aceita [[Nome do NPC]].</small></label>`;
}

function camposLugar(l) {
  return `<div class="duas">
       <label class="campo"><span>Nome do lugar</span><input class="input" data-campo="lugar" value="${esc(l.lugar)}" maxlength="200"></label>
       <label class="campo"><span>O que é</span><select data-campo="tipoLugar"><option value="">—</option>${Object.entries(TIPOS_LUGAR).map(([k, t]) => `<option value="${k}" ${l.tipoLugar === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
     </div>
     <label class="campo"><span>Título</span><input class="input" data-campo="titulo" value="${esc(l.titulo)}" maxlength="200" placeholder="Ex.: A chegada"></label>
     <label class="campo"><span>O que os jogadores leem</span><textarea data-campo="texto" rows="8">${esc(l.texto)}</textarea>
       <small class="dica">Salva sozinho ao sair do campo. Aceita [[Nome do NPC]].</small></label>`;
}

function sheetMissao() {
  const m = st.missoes.find((x) => x.id === st.sheet.id);
  if (!m || m.apagado) return fecharSheet();
  setSheet(m.titulo || "Missão",
    `<span class="salvo" id="salvoGeral">Salvo ✓</span>`,
    `${camposMissao(m)}
     ${m.texto ? `<div class="leitura painel">${formatar(m.texto)}</div>` : ""}
     ${blocoXp(m.id)}
     ${blocoMestre("missoes", m.id)}
     <div class="acoes"><button class="btn mini perigo" id="btnApagar">Mover para a lixeira</button></div>
     <p class="rodape">Criada por ${esc(m.autor || "?")} ${quando(m.criado)}${m.editadoPor ? ` · última edição de ${esc(m.editadoPor)} ${quando(m.editado)}` : ""}</p>`);
  autoSalvar($("#sheetBody"), (campos) => db.salvar("missoes", m.id, campos, m, st.eu.nome));
  ligarBlocoXp(m.id);
  ligarBlocoMestre("missoes", m.id);
  duploToque($("#btnApagar"), "Toque de novo para confirmar", async () => {
    await db.salvar("missoes", m.id, { apagado: true }, m, st.eu.nome);
    toast("Missão movida para a lixeira.");
    fecharSheet();
  });
}

// Lugar ou missão aberto pelo catálogo do mestre.
function sheetCatalogo() {
  const { col, id } = st.sheet;
  const c = st.cat[col].find((x) => x.id === id);
  if (!c) return fecharSheet();
  const x = vista(col, c);
  setSheet(nomeDo(col, x),
    `<span class="salvo" id="salvoGeral">Salvo ✓</span>`,
    `<div class="painel" ${x.revelado ? "" : `style="border-color:var(--accent)"`}><p style="margin:0">${x.revelado
      ? "Os jogadores já veem isto. O que você mudar aqui aparece para eles."
      : `<b>Oculto.</b> Só você vê. <button class="btn mini pri" id="btnRevelar">Revelar aos jogadores</button>`}</p></div>
     ${col === "missoes" ? camposMissao(x) : camposLugar(x)}
     ${col === "missoes" ? blocoXp(id) : ""}
     ${blocoMestre(col, id)}`);
  autoSalvar($("#sheetBody"), (campos) => {
    const pub = x.revelado && publicos(col).find((p) => p.id === id);
    return pub ? db.salvar(db.CATALOGOS[col].publica, id, campos, pub, st.eu.nome) : db.salvarCatalogo(st.chave, col, id, campos);
  });
  if (col === "missoes") ligarBlocoXp(id);
  ligarBlocoMestre(col, id);
  $("#btnRevelar")?.addEventListener("click", async (e) => { e.target.disabled = true; await revelarItem(col, id); });
}

// ---------- PDF ----------
// Usa só as listas públicas, as mesmas que os jogadores leem: nem o PDF baixado pelo mestre tem o catálogo ou os segredos.
function sheetPdf() {
  const link = new URL("./pdf.html?v=1.4.0", location.href);
  link.hash = encodeURIComponent(JSON.stringify({ firebase: st.cfg.firebase, campanha: st.cfg.campanha || CAMPANHA_PADRAO }));
  setSheet("Baixar o diário", "", `<div class="painel">
      <h3>Diário em PDF</h3>
      <p>Um arquivo só com o diário, as missões, os NPCs e os lugares que os jogadores já conhecem, com os retratos e as anotações.${ehMestre() ? " Os segredos e o que está oculto não entram." : ""}</p>
      <div class="acoes"><button class="btn pri" id="gerarPdf">Baixar PDF</button></div>
      <p style="margin:0">Não baixou? <a href="${esc(link.href)}" target="_blank" rel="noopener">Abra em outra aba</a> e baixe por lá.</p>
    </div>`);
  $("#gerarPdf").onclick = async (e) => {
    const b = e.target;
    b.disabled = true;
    b.textContent = "Montando o PDF...";
    try {
      const { baixarPdf } = await import("./pdf.js?v=1.4.0");
      const { semRetrato } = await baixarPdf(st, db.lerNotas);
      toast(semRetrato ? `PDF pronto. ${semRetrato} retratos não puderam entrar.` : "PDF pronto.");
    } catch (err) {
      console.error(err);
      toast("Não consegui montar o PDF.");
    }
    b.disabled = false;
    b.textContent = "Baixar PDF";
  };
}

function sheetNpc() {
  const s = st.sheet;
  const cat = st.cat.npcs.find((x) => x.id === s.id);
  const pub = st.npcs.find((x) => x.id === s.id);
  const n = s.tipo === "cat" ? cat : pub;
  if (!n || (s.tipo === "npc" && n.apagado)) return fecharSheet(); // o mestre ocultou enquanto a ficha estava aberta
  const mestre = ehMestre() && !!st.chave;
  const oculto = s.tipo === "cat" && !cat?.revelado;
  const a = ATITUDES[n.atitude] || ATITUDES.neutro;

  const acoesTopo = `<span class="salvo" id="salvoGeral">Salvo ✓</span>
    <button class="icon-btn" data-menu="1" id="btnMenu" title="Mais" aria-label="Mais"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg></button>`;

  const corpo = `
    ${oculto ? `<div class="painel" style="border-color:var(--accent)"><p style="margin:0"><b>Oculto.</b> Só você vê este NPC. <button class="btn mini pri" id="btnRevelar">Revelar aos jogadores</button></p></div>` : ""}
    <div class="npc-topo">
      <div class="retrato" id="retrato" data-menu="1" style="${retratoStyle(n)}" title="Trocar retrato ou mostrar à mesa">${n.retrato ? "" : esc(iniciais(n.nome))}</div>
      <div class="dados">
        <input class="input nome" data-campo="nome" value="${esc(n.nome)}" maxlength="120" aria-label="Nome">
        <input class="input pron" data-campo="pronuncia" value="${esc(n.pronuncia)}" placeholder="Pronúncia" aria-label="Pronúncia">
        <div class="duas">
          <select data-campo="atitude" aria-label="Atitude">${Object.entries(ATITUDES).map(([k, x]) => `<option value="${k}" ${n.atitude === k ? "selected" : ""}>${x.nome}</option>`).join("")}</select>
          <select data-campo="status" aria-label="Situação">${Object.entries(STATUS_NPC).map(([k, x]) => `<option value="${k}" ${n.status === k ? "selected" : ""}>${x}</option>`).join("")}</select>
        </div>
      </div>
    </div>
    <label class="campo"><span>Quem é</span><input class="input" data-campo="papel" value="${esc(n.papel)}" placeholder="Ex.: Capitã da guarda, mercador..."></label>
    <div class="duas">
      <label class="campo"><span>Onde encontrar</span><input class="input" data-campo="local" value="${esc(n.local)}"></label>
      <label class="campo"><span>Grupo</span><select data-campo="grupo">${gruposVisiveis(n.grupo).map((g) => `<option ${n.grupo === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></label>
    </div>
    <label class="campo"><span>Facção</span><input class="input" data-campo="faccao" value="${esc(n.faccao)}" placeholder="Ex.: Guilda dos mercadores"></label>
    <label class="campo"><span>O que sabemos</span><textarea data-campo="texto" rows="6" placeholder="Aparência, o que disse, o que prometeu...">${esc(n.texto)}</textarea>
      <small class="dica">Todo mundo pode editar. Salva sozinho ao sair do campo.</small></label>
    ${mestre ? `<label class="campo segredo"><span>🔒 Segredo do mestre</span><textarea id="fSegredo" rows="5" placeholder="Só você vê isto.">${esc(cat?.segredo || "")}</textarea><small class="dica">Fica no catálogo protegido pela sua senha.</small></label>` : ""}
    ${s.tipo === "npc" ? `
      <div class="grupo-titulo">Anotações dos jogadores · ${st.notas.length}</div>
      <div class="notas">${[...st.notas].sort((x, y) => ms(x.criado) - ms(y.criado)).map((nt) => `
        <div class="nota"><div class="meta"><b>${esc(nt.autor)}</b><span>${quando(nt.criado)} ${nt.autorUid === db.uid ? `<a href="#" data-apagar-nota="${nt.id}">apagar</a>` : ""}</span></div>
        <div class="leitura">${formatar(nt.texto)}</div></div>`).join("")}</div>
      <div class="nota-nova"><textarea id="novaNota" rows="2" placeholder="Anote algo sobre ${esc(n.nome)}..."></textarea><button class="btn pri" id="btnNota">Anotar</button></div>` : ""}
    <p class="rodape">${n.editadoPor ? `Última edição de ${esc(n.editadoPor)} ${quando(n.editado)}` : ""}</p>`;

  setSheet(n.nome, acoesTopo, corpo);
  $("#sheetTitle").innerHTML = `${esc(n.nome)} <span class="chip" style="vertical-align:middle"><i style="background:${a.cor}"></i>${esc(a.nome)}</span>`;

  const salvarFn = async (campos) => {
    if (s.tipo === "npc") {
      await db.salvar("npcs", n.id, campos, n, st.eu.nome);
      if (mestre && cat) await db.salvarCatalogo(st.chave, "npcs", n.id, campos);
    } else {
      await db.salvarCatalogo(st.chave, "npcs", n.id, campos);
      if (cat?.revelado && pub) await db.salvar("npcs", n.id, campos, pub, st.eu.nome);
    }
  };
  autoSalvar($("#sheetBody"), salvarFn);
  $("#fSegredo")?.addEventListener("change", async (e) => {
    await db.salvarCatalogo(st.chave, "npcs", n.id, { segredo: e.target.value, ...(cat ? {} : db.camposPublicos("npcs", n)) });
    $("#salvoGeral").classList.add("on");
    setTimeout(() => $("#salvoGeral")?.classList.remove("on"), 1400);
  });
  $("#btnRevelar")?.addEventListener("click", async () => {
    await revelarItem("npcs", n.id);
    st.sheet = { tipo: "npc", id: n.id };
    abrirSheet(st.sheet);
  });
  $("#btnNota")?.addEventListener("click", async () => {
    const txt = $("#novaNota").value.trim();
    if (!txt) return;
    $("#btnNota").disabled = true;
    await db.criarNota(n.id, txt, st.eu.nome);
    aviso(`${st.eu.nome} anotou sobre ${n.nome}.`);
  });
  $("#novaNota")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#btnNota").click(); });
  $$("[data-apagar-nota]").forEach((l) => l.addEventListener("click", (e) => { e.preventDefault(); db.apagarNota(n.id, l.dataset.apagarNota); }));
  $("#retrato").addEventListener("click", (e) => menuNpc(e, n, salvarFn));
  $("#btnMenu").addEventListener("click", (e) => menuNpc(e, n, salvarFn));
}

// Menu de ações do NPC (retrato, token, mostrar à mesa)
function menuNpc(e, n, salvarFn) {
  e.stopPropagation();
  $(".menu")?.remove();
  const itens = [];
  if (st.obr) itens.push(["mostrar", "📣 Mostrar à mesa"]);
  if (st.obr && ehMestre()) itens.push(["asset", "🖼 Escolher retrato do Owlbear"]);
  if (st.obr) itens.push(["token", "🎯 Usar imagem do token selecionado"]);
  itens.push(["link", "🔗 Colar link de imagem"]);
  if (n.retrato) itens.push(["semRetrato", "✖ Remover retrato"]);
  if (st.obr) itens.push(["vincular", "📍 Vincular ao token selecionado"]);
  if (ehMestre() && st.chave && st.sheet?.tipo === "npc" && st.cat.npcs.some((c) => c.id === n.id)) itens.push(["ocultar", "🙈 Ocultar dos jogadores"]);
  if (!ehMestre() || !st.cat.npcs.some((c) => c.id === n.id)) if (st.sheet?.tipo === "npc") itens.push(["lixeira", "🗑 Mover para a lixeira"]);

  const m = document.createElement("div");
  m.className = "menu";
  m.innerHTML = itens.map(([k, t]) => `<button data-acao="${k}">${t}</button>`).join("");
  document.querySelector(".app").appendChild(m);
  const r = e.currentTarget.getBoundingClientRect();
  m.style.top = `${Math.min(r.bottom + 6, window.innerHeight - m.offsetHeight - 8)}px`;
  m.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - m.offsetWidth - 8))}px`;
  m.addEventListener("click", async (ev) => {
    const acao = ev.target.closest("[data-acao]")?.dataset.acao;
    if (!acao) return;
    m.remove();
    try {
      await acaoNpc(acao, n, salvarFn);
    } catch (err) {
      console.error(err);
      toast("Não deu certo. Tente de novo.");
    }
  });
}

async function acaoNpc(acao, n, salvarFn) {
  if (acao === "mostrar") {
    await OBR.broadcast.sendMessage(CH_MOSTRAR, { nome: n.nome, papel: n.papel, local: n.local, retrato: n.retrato, por: st.eu.nome }, { destination: "ALL" });
    toast("Mostrando para a mesa.");
  } else if (acao === "asset") {
    const imgs = await OBR.assets.downloadImages(false, n.nome, "CHARACTER");
    const url = imgs?.[0]?.image?.url;
    if (url) { await salvarFn({ retrato: url }); toast("Retrato atualizado."); }
  } else if (acao === "token") {
    const sel = await OBR.player.getSelection();
    if (!sel?.length) return toast("Selecione um token no mapa primeiro.");
    const [item] = await OBR.scene.items.getItems(sel.slice(0, 1));
    const url = item?.image?.url;
    if (!url) return toast("Esse item não tem imagem.");
    await salvarFn({ retrato: url });
    toast("Retrato atualizado.");
  } else if (acao === "link") {
    abrirCampoLink(n, salvarFn);
  } else if (acao === "semRetrato") {
    await salvarFn({ retrato: "" });
  } else if (acao === "vincular") {
    const sel = await OBR.player.getSelection();
    if (!sel?.length) return toast("Selecione um ou mais tokens no mapa primeiro.");
    await OBR.scene.items.updateItems(sel, (items) => {
      for (const it of items) it.metadata[ITEM_KEY] = vinculo(n);
    });
    toast(`Token vinculado a ${n.nome}. Clique com o botão direito nele para abrir a ficha.`);
  } else if (acao === "ocultar") {
    await ocultarItem("npcs", n.id);
    abrirSheet({ tipo: "cat", id: n.id });
  } else if (acao === "lixeira") {
    await db.salvar("npcs", n.id, { apagado: true }, n, st.eu.nome);
    toast("NPC movido para a lixeira.");
    fecharSheet();
  }
}

function abrirCampoLink(n, salvarFn) {
  const body = $("#sheetBody");
  if ($("#campoLink", body)) return;
  const div = document.createElement("div");
  div.className = "painel";
  div.id = "campoLink";
  div.innerHTML = `<h3>Link da imagem</h3><div class="nota-nova"><input class="input" id="fLink" placeholder="https://..." value="${esc(n.retrato)}"><button class="btn pri" id="okLink">Usar</button></div>`;
  body.prepend(div);
  $("#fLink").focus();
  $("#okLink").onclick = async () => {
    const url = $("#fLink").value.trim();
    if (url && !/^https:\/\//.test(url)) return toast("Use um link que comece com https://");
    await salvarFn({ retrato: url });
    div.remove();
    toast("Retrato atualizado.");
  };
}

// ---------- Configuração inicial ----------
function mostrarSetup(forcar = false) {
  const el = $("#setup");
  if (st.cfg?.firebase && !forcar) { el.hidden = true; return; }
  if (!ehMestre()) {
    el.innerHTML = `<h2>Diário da Campanha</h2><p>O mestre ainda não conectou o diário desta sala. Assim que ele configurar, o diário aparece aqui sozinho.</p>`;
    el.hidden = false;
    return;
  }
  const mesa = conexaoDaMesa() || st.sala[MESA_FIREBASE];
  if (mesa?.firebase && !forcar) {
    el.innerHTML = `
      <h2>Conectar o diário</h2>
      <p>A Mesa do Mestre desta sala já usa o Firebase. O diário pode usar a mesma conexão, na campanha <b>${esc(mesa.campanha || CAMPANHA_PADRAO)}</b>. Os dados das duas ficam separados.</p>
      <div class="acoes"><button class="btn pri" id="cfgMesa">Usar a conexão da Mesa do Mestre</button><button class="btn" id="cfgOutra">Usar outra</button></div>`;
    el.hidden = false;
    $("#cfgMesa").onclick = () => salvarConfig({ firebase: mesa.firebase, campanha: mesa.campanha || CAMPANHA_PADRAO, dia: st.cfg?.dia ?? 1 });
    $("#cfgOutra").onclick = () => mostrarSetup(true);
    return;
  }
  el.innerHTML = `
    <h2>Conectar o diário ao Firebase</h2>
    <p>Só o mestre faz isso, uma vez por sala. Os jogadores recebem a conexão automaticamente.</p>
    <ol>
      <li>Abra as <a href="https://console.firebase.google.com/project/_/settings/general" target="_blank" rel="noopener">configurações do projeto no Firebase</a>.</li>
      <li>Em <b>Seus apps</b>, no app da Web, escolha <b>Configuração</b> e copie o bloco <code>firebaseConfig</code>.</li>
      <li>Cole abaixo e salve.</li>
    </ol>
    <label class="campo"><span>firebaseConfig</span><textarea id="cfgTexto" placeholder="const firebaseConfig = { apiKey: ..., projectId: ..., appId: ... }"></textarea></label>
    <label class="campo"><span>Nome da campanha</span><input id="cfgCamp" class="input" value="${esc(st.cfg?.campanha || CAMPANHA_PADRAO)}">
      <small class="dica">Salas com o mesmo nome de campanha compartilham o mesmo diário.</small></label>
    <div class="acoes"><button class="btn pri" id="cfgSalvar">Salvar e conectar</button>${forcar ? `<button class="btn" id="cfgCancelar">Cancelar</button>` : ""}</div>
    <p class="rodape">A configuração web do Firebase é pública por natureza; quem protege os dados são as regras do Firestore.</p>`;
  el.hidden = false;
  $("#cfgSalvar").onclick = async () => {
    const cfg = lerConfig($("#cfgTexto").value);
    if (!cfg) return toast("Não encontrei apiKey, projectId e appId no texto colado.");
    const campanha = db.slug($("#cfgCamp").value) || CAMPANHA_PADRAO;
    st.conectado = false;
    await salvarConfig({ firebase: cfg, campanha, dia: st.cfg?.dia ?? 1 });
    el.hidden = true;
    toast("Conectando...");
  };
  $("#cfgCancelar")?.addEventListener("click", () => (el.hidden = true));
}

montarFiltro();
iniciar().catch((e) => {
  console.error(e);
  toast("Erro ao iniciar o diário.");
});
