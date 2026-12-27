// Roda para todos na sala, mesmo com o painel fechado:
// - anel no token da vez e aviso de "é a sua vez";
// - condições (emojis) sobre os tokens, para todos;
// - barras de vida dos monstros, só para o mestre;
// - menu de contexto do mestre (combate, vida rápida, abrir no painel);
// - iniciativa rolada na ficha do DiceCloud entra sozinha no combate.
import OBR, { buildShape, buildText } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import {
  ID, K_COMBATE, K_FOCO, CANAL_ROLAGENS, CANAL_AVISO, EMOJI_COND, combateVazio, fichaDe, aplicarPV,
  ordenar, mudarCombate, novaChave, norm, adicionarAoCombate, K_PENDENTE, FERRAMENTA, MODO_FERRAMENTA, criarMarcadorEm,
  K_FICHA, todosMonstros, tokensSalvos, salvarToken, monstroPorId, bonusSalv, setFicha, tirarFichaDeMonstro,
  fichaDoCompanheiro, fichaSemToken, gravavelDaFicha, tokenDoCompanheiro,
} from "./comum.js?v=2.4.0";
import { CHAVES_JORNADA, COMPANHEIROS_INICIAIS, criaturaDoPersonagem, FICHA_DO_PERSONAGEM } from "./campanha.js?v=2.4.0";
import { iniciarNuvem } from "./nuvem.js?v=2.4.0";
import { iniciarDados, rolarD20 } from "./dados.js?v=2.4.0";
import { tamanhoToken } from "../embers.js?v=2.4.0";

const LOCAL = `${ID}/local`;
const AQUI = (arq) => new URL(arq, location.href).href;
let papel = "PLAYER";
/**
 * Com o mestre aberto em mais de uma aba (ou dois mestres), cada aba recebe o mesmo pedido.
 * Só a conexão de mestre com o menor id responde, para não rolar a mesma resistência 2 ou 3 vezes.
 */
async function souOMestreDaVez() {
  if (papel !== "GM") return false;
  try {
    const [minha, outros] = await Promise.all([OBR.player.getConnectionId(), OBR.party.getPlayers()]);
    const ids = [minha, ...outros.filter((p) => p.role === "GM").map((p) => p.connectionId)].filter(Boolean).sort();
    return ids[0] === minha;
  } catch { return true; }
}
let eu = "";
let ultimoAtual = null;
let timer = null;

async function redesenhar() {
  clearTimeout(timer);
  timer = setTimeout(desenhar, 120);
}

async function desenhar() {
  const [itens, meta, dpi, locais] = await Promise.all([
    OBR.scene.items.getItems((i) => i.layer === "CHARACTER" || i.layer === "MOUNT"),
    OBR.scene.getMetadata(),
    OBR.scene.grid.getDpi(),
    OBR.scene.local.getItems((i) => i.metadata?.[LOCAL]),
  ]);
  const combate = { ...combateVazio(), ...(meta[K_COMBATE] || {}) };
  const novos = [];
  const atual = combate.ativo ? combate.ordem.find((e) => e.k === combate.atual) : null;

  for (const item of itens) {
    if (!item.visible && papel !== "GM") continue;
    const tam = tamanhoToken(item) * dpi;
    const f = fichaDe(item);

    if (atual && atual.itemId === item.id && (papel === "GM" || !atual.oculto)) {
      novos.push(buildShape().shapeType("CIRCLE").width(tam * 1.2).height(tam * 1.2)
        .position(item.position).attachedTo(item.id).layer("ATTACHMENT").disableHit(true).locked(true)
        .fillOpacity(0).strokeColor("#ffcf4a").strokeWidth(Math.max(4, dpi * 0.07)).strokeOpacity(0.95)
        .metadata({ [LOCAL]: "anel" }).build());
    }
    if (f?.cond?.length) {
      novos.push(buildText().textType("PLAIN").plainText(f.cond.map((c) => EMOJI_COND[c] || "•").join(""))
        .fontSize(Math.max(18, dpi * 0.28)).width(tam).height("AUTO").textAlign("CENTER")
        .position({ x: item.position.x - tam / 2, y: item.position.y - tam / 2 - dpi * 0.42 })
        .attachedTo(item.id).layer("ATTACHMENT").disableHit(true).locked(true)
        .metadata({ [LOCAL]: "cond" }).build());
    }
    if (papel === "GM" && f && f.max) {
      const larg = tam * 0.9, alt = Math.max(6, dpi * 0.09);
      const x = item.position.x - larg / 2, y = item.position.y + tam / 2 + 2;
      const frac = Math.max(0, Math.min(1, (f.pv ?? 0) / f.max));
      const cor = frac > 0.5 ? "#3fbf6a" : frac > 0.25 ? "#e3b23c" : "#d9473f";
      const base = (w, c, o) => buildShape().shapeType("RECTANGLE").width(w).height(alt).position({ x, y })
        .attachedTo(item.id).layer("ATTACHMENT").disableHit(true).locked(true).strokeWidth(0).fillColor(c).fillOpacity(o)
        .metadata({ [LOCAL]: "barra" });
      novos.push(base(larg, "#111", 0.75).build());
      if (frac > 0) novos.push(base(larg * frac, cor, 1).build());
      if (f.tmp) novos.push(base(larg * Math.min(1, f.tmp / f.max), "#6aa8ff", 0.9).build());
    }
  }
  if (locais.length) await OBR.scene.local.deleteItems(locais.map((i) => i.id));
  if (novos.length) await OBR.scene.local.addItems(novos);
}

async function aoMudarCombate(meta) {
  const c = { ...combateVazio(), ...(meta[K_COMBATE] || {}) };
  const atual = c.ativo ? c.ordem.find((e) => e.k === c.atual) : null;
  const chave = atual ? `${c.rodada}:${atual.k}` : null;
  if (chave && chave !== ultimoAtual && ultimoAtual !== null) {
    let meu = false;
    if (atual.itemId) {
      const [item] = await OBR.scene.items.getItems([atual.itemId]).catch(() => []);
      meu = !!item && item.createdUserId === eu && papel !== "GM";
    }
    const nome = atual.oculto && papel !== "GM" ? "uma criatura" : atual.nome;
    if (meu) OBR.notification.show(`É a sua vez, ${atual.nome}! (rodada ${c.rodada})`, "SUCCESS");
    else OBR.notification.show(`Rodada ${c.rodada}: vez de ${nome}`, "INFO");
  }
  ultimoAtual = chave;
}

// ---------- Iniciativa vinda da ficha do DiceCloud ----------

async function iniciativaDoDiceCloud(entry) {
  if (papel !== "GM" || !entry || !/^iniciativa/i.test(entry.label || "") || typeof entry.total !== "number") return;
  if (!(await souOMestreDaVez())) return;
  const quem = norm(entry.character);
  if (!quem) return;
  await mudarCombate((c) => {
    const e = c.ordem.find((x) => norm(x.nome) === quem || norm(x.nome).startsWith(quem) || quem.startsWith(norm(x.nome)));
    if (e) e.ini = entry.total;
    else c.ordem.push({ k: novaChave(), nome: entry.character, ini: entry.total, des: 0, jog: true });
    c.ordem = ordenar(c.ordem);
    return c;
  });
  OBR.notification.show(`Iniciativa de ${entry.character}: ${entry.total}`, "DEFAULT");
}

// ---------- Menu de contexto (mestre) ----------

function criarMenus() {
  const so = { roles: ["GM"], every: [{ key: "layer", value: "CHARACTER" }] };
  OBR.contextMenu.create({
    id: `${ID}/vida`,
    icons: [{ icon: AQUI("../mestre/icones/coracao.svg"), label: "Vida e condições", filter: { ...so, max: 6 } }],
    embed: { url: AQUI("./menu.html?v=2.4.0"), height: 128 },
  });
  OBR.contextMenu.create({
    id: `${ID}/combate`,
    icons: [{ icon: AQUI("../mestre/icones/espadas.svg"), label: "Adicionar ao combate", filter: so }],
    onClick: (ctx) => adicionarAoCombate(ctx.items),
  });
  OBR.contextMenu.create({
    id: `${ID}/notas`,
    icons: [{ icon: AQUI("../mestre/icones/livro.svg"), label: "Notas do puzzle", filter: { roles: ["GM"], max: 1, every: [{ key: ["metadata", `${ID}/marcador`], value: undefined, operator: "!=" }] } }],
    onClick: async (ctx) => {
      localStorage.setItem(K_FOCO, JSON.stringify({ ids: ctx.items.map((i) => i.id), at: Date.now() }));
      await OBR.action.open();
      OBR.broadcast.sendMessage(`${ID}/foco`, {}, { destination: "LOCAL" });
    },
  });
  OBR.contextMenu.create({
    id: `${ID}/abrir`,
    icons: [{ icon: AQUI("../mestre/icones/livro.svg"), label: "Ficha no Mestre", filter: { ...so, max: 1 } }],
    onClick: async (ctx) => {
      localStorage.setItem(K_FOCO, JSON.stringify({ ids: ctx.items.map((i) => i.id), at: Date.now() }));
      await OBR.action.open();
      OBR.broadcast.sendMessage(`${ID}/foco`, {}, { destination: "LOCAL" });
    },
  });
}

// ---------- Ferramenta "clicar no mapa" para marcadores ----------

async function criarFerramenta() {
  await OBR.tool.create({
    id: FERRAMENTA,
    icons: [{ icon: AQUI("../mestre/icones/marcador.svg"), label: "Marcador do Mestre", filter: { roles: ["GM"] } }],
    defaultMode: MODO_FERRAMENTA,
  });
  await OBR.tool.createMode({
    id: MODO_FERRAMENTA,
    icons: [{ icon: AQUI("../mestre/icones/marcador.svg"), label: "Pôr marcador", filter: { activeTools: [FERRAMENTA] } }],
    cursors: [{ cursor: "crosshair" }],
    async onToolClick(_ctx, ev) {
      let p = null;
      try { p = JSON.parse(localStorage.getItem(K_PENDENTE)); } catch { /* nada */ }
      await criarMarcadorEm(ev.pointerPosition, p || { tipo: "nota", nota: "", soMestre: true });
      localStorage.removeItem(K_PENDENTE);
      await OBR.tool.activateTool("rodeo.owlbear.tool/move");
      return false;
    },
  });
}

// ---------- Token arrastado da biblioteca: liga a ficha sozinho ----------

let monstrosCache = null;
const NOME_PROPRIO = new Map(Object.keys(FICHA_DO_PERSONAGEM).map((n) => [norm(n), n]));
const vistos = new Set();
const limpa = (n) => norm(n).replace(/\.(png|jpe?g|webp|gif)$/, "").replace(/[-_]+/g, " ").replace(/\b(token|top|topdown|round|redondo)\b/g, "").replace(/\s*\d+$/, "").replace(/\s+/g, " ").trim();
// Parênteses que dizem de onde veio a imagem ou de quem é o token, não o monstro: "Thalira (Owlbear)" não é o Urso-coruja.
const PARENTESE_GENERICO = /^(owlbear( rodeo)?|dicecloud|dice cloud|pc|pj|pdm|npc|jogador(a)?|player|aliad[oa]|heroi|heroina|personagem)$/;
const parenteseDe = (nome) => limpa((String(nome || "").match(/\(([^)]+)\)/) || [])[1] || "");
/** Nome inteiro, o de fora e o de dentro dos parênteses ("Passaro Gigante De Fogo (Giant Strider)"), menos parênteses genéricos. */
function chavesDoToken(nomeBruto) {
  const nome = String(nomeBruto || "");
  const dentro = parenteseDe(nome);
  if (PARENTESE_GENERICO.test(dentro)) return [limpa(nome.replace(/\(.*\)/, ""))].filter(Boolean);
  return [nome, nome.replace(/\(.*\)/, ""), dentro].filter(Boolean).map(limpa);
}
/** Token já ligado a uma ficha do DiceCloud (extensão DiceCloud Roller) é de jogador: nunca recebe ficha de monstro. */
const ehTokenDeJogador = (it) => Object.keys(it.metadata || {}).some((k) => k.startsWith("dicecloud-roller/"));

/** Conserta tokens que já foram ligados por engano pelo parêntese genérico (ex.: "Thalira (Owlbear)" → Urso-coruja). */
let consertado = false;
async function desfazerLigacoesErradas(itens) {
  if (papel !== "GM" || consertado) return;
  consertado = true;
  if (!(await souOMestreDaVez())) return;
  const errados = itens.filter((it) => {
    const f = it.metadata?.[K_FICHA];
    if (!f?.m || !PARENTESE_GENERICO.test(parenteseDe(it.name))) return false;
    const fora = limpa(String(it.name || "").replace(/\(.*\)/, ""));
    return fora && !limpa(f.n || "").includes(fora);
  });
  if (!errados.length) return;
  // Tira só a ficha de monstro; condições que o token tinha continuam.
  await tirarFichaDeMonstro(errados);
  OBR.notification.show(`Ficha de monstro tirada de: ${errados.map((i) => i.name).join(", ")} (tinha sido ligada pelo "(Owlbear)" do nome).`, "INFO");
}

// ---------- Companheiros de viagem: a vida do token vai para a lista da aba NPCs ----------

const lerCompanheiros = async () => (await OBR.room.getMetadata())[CHAVES_JORNADA.comp] || COMPANHEIROS_INICIAIS;
const vidaVista = new Map(); // token → última vida vista; token que acabou de aparecer (cena antiga) não muda a lista
let filaVida = Promise.resolve();

function espelharVida(itens) {
  if (papel !== "GM") return;
  const mudaram = itens.filter((i) => {
    const f = fichaDe(i);
    if (!f?.max) return false;
    const agora = JSON.stringify(gravavelDaFicha(f)), antes = vidaVista.get(i.id);
    vidaVista.set(i.id, agora);
    return antes !== undefined && antes !== agora;
  });
  if (!mudaram.length) return;
  filaVida = filaVida.then(async () => {
    if (!(await souOMestreDaVez())) return;
    const lista = await lerCompanheiros();
    let mexeu = false;
    const nova = lista.map((c) => {
      const token = tokenDoCompanheiro(c.n, itens);
      if (!token || !mudaram.some((i) => i.id === token.id)) return c;
      mexeu = true;
      return { ...c, v: gravavelDaFicha(fichaDe(token)) };
    });
    if (mexeu) await OBR.room.setMetadata({ [CHAVES_JORNADA.comp]: nova });
  }).catch((e) => console.warn("[Abismo] vida dos NPCs", e));
}

async function vincularAutomatico(itens) {
  if (papel !== "GM") return;
  const novos = itens.filter((i) => i.type === "IMAGE" && i.layer === "CHARACTER" && !i.metadata?.[K_FICHA] && i.createdUserId === eu && !vistos.has(i.id));
  if (!novos.length) return;
  novos.forEach((i) => vistos.add(i.id));
  monstrosCache = await todosMonstros(); // o SRD fica em cache; "Meus" pode ter mudado
  const salvos = tokensSalvos();
  const porUrl = new Map(Object.entries(salvos).map(([id, img]) => [img?.image?.url, id]));
  const porNome = new Map();
  const chavesDe = (n) => [n, n.replace(/\(.*\)/, ""), (n.match(/\(([^)]+)\)/) || [])[1]].filter(Boolean).map(limpa);
  for (const m of monstrosCache) for (const k of [m.n, m.en || "", ...(m.ap || [])].flatMap(chavesDe)) if (k && !porNome.has(k)) porNome.set(k, m);
  const comps = await lerCompanheiros();
  const ligar = [];
  for (const it of novos) {
    const id = porUrl.get(it.image?.url);
    // "Passaro Gigante De Fogo (Giant Strider)": tenta o nome todo, o de fora e o de dentro dos parênteses
    if (ehTokenDeJogador(it)) continue;
    const chaves = chavesDoToken(it.name);
    const m = id ? monstrosCache.find((x) => x.id === id) : chaves.map((k) => porNome.get(k) || porNome.get(limpa(criaturaDoPersonagem(k) || ""))).find(Boolean);
    // Personagem com nome próprio (Jimjar, Ront…) usa a ficha da criatura, mas continua com o nome dele.
    const proprio = chaves.find(criaturaDoPersonagem);
    // Companheiro: vale a ficha escolhida na aba NPCs, com a vida que ele tinha.
    const comp = comps.find((c) => (c.m || proprio || m?.n === c.n) && tokenDoCompanheiro(c.n, [it]));
    const mc = comp && fichaDoCompanheiro(comp, monstrosCache);
    if (mc) ligar.push([it.id, mc, proprio ? NOME_PROPRIO.get(proprio) : comp.n, fichaSemToken(comp, mc)]);
    else if (m) ligar.push([it.id, m, proprio ? NOME_PROPRIO.get(proprio) : m.n]);
  }
  if (!ligar.length) return;
  await OBR.scene.items.updateItems(ligar.map(([id]) => id), (its) => {
    for (const it of its) {
      const [, m, nome, viajante] = ligar.find(([id]) => id === it.id);
      it.metadata[K_FICHA] = viajante ? { ...viajante, n: nome } : { m: m.id, n: nome, pv: m.pv, max: m.pv, tmp: 0, ca: m.ca, cond: [] };
    }
  });
  OBR.notification.show(`Ficha ligada: ${[...new Set(ligar.map(([, m, nome]) => (nome === m.n ? nome : `${nome} (${m.n})`)))].join(", ")}`, "DEFAULT");
}

// ---------- Pedido de resistência vindo da ficha do DiceCloud (Canalizar Divindade do paladino) ----------
// O jogador seleciona os alvos; o mestre rola a resistência de cada monstro com ficha e aplica a condição se falhar.
const CANAL_RESISTENCIA = "dicecloud-roller/resistencia";
const NOME_ATR = { FOR: "Força", DES: "Destreza", CON: "Constituição", INT: "Inteligência", SAB: "Sabedoria", CAR: "Carisma" };
async function pedidoResistencia({ acao, cd, atr = ["SAB"], cond, conds = [], falha = "", passa = "", tipos, desvTipos, ids = [], de }) {
  if (papel !== "GM" || !ids.length || typeof cd !== "number") return;
  if (!(await souOMestreDaVez())) return;
  const itens = await OBR.scene.items.getItems(ids);
  const linhas = [];
  for (const it of itens) {
    const f = fichaDe(it);
    const nome = (it.text?.plainText || "").trim() || f?.n || it.name;
    const m = f?.m ? await monstroPorId(f.m) : null;
    if (!m) { linhas.push(`${nome}: sem ficha, role na mão`); continue; }
    if (tipos && !new RegExp(tipos, "i").test(m.tipo || "")) { linhas.push(`${nome}: não é afetado (${m.tipo || "tipo desconhecido"})`); continue; }
    const a = [...atr].sort((x, y) => bonusSalv(m, y) - bonusSalv(m, x))[0]; // a criatura escolhe a melhor
    const modo = desvTipos && new RegExp(desvTipos, "i").test(m.tipo || "") ? "dis" : "normal";
    const r = await rolarD20(bonusSalv(m, a), modo, { rotulo: `${nome}: resistência de ${NOME_ATR[a]} CD ${cd} (${acao})`, quem: nome });
    const passou = r.total >= cd;
    if (!passou && cond) await setFicha([it.id], (x) => ({ ...x, cond: [...new Set([...(x.cond || []), cond, ...conds])] }));
    linhas.push(`${nome}: ${r.total} ${passou ? `passou${passa ? ` → ${passa}` : ""}` : `falhou${falha || cond ? ` → ${falha || cond}` : ""}`}`);
  }
  const texto = `${acao}${de ? ` de ${de}` : ""} (CD ${cd}): ${linhas.join(" · ")}`;
  OBR.notification.show(texto, "INFO");
  OBR.broadcast.sendMessage(CANAL_AVISO, { texto }, { destination: "REMOTE" });
}

// ---------- Cura vinda da ficha do DiceCloud ----------
// Token com vida na Mesa (NPC, companheiro): soma aqui. Token de jogador: a extensão dele soma na ficha; se ela estiver
// fechada, a cura fica anotada no token até ele abrir. O id evita somar duas vezes.
const CANAL_CURA = "dicecloud-roller/cura";
const K_CURAS = "dicecloud-roller/curas";
const curasRecebidas = new Set();
async function pedidoCura({ id, ids = [], nome = "Cura", valor = 0, max = 0, de, recebida, token }) {
  if (papel !== "GM") return;
  if (recebida) {
    curasRecebidas.add(`${recebida}:${token}`);
    const [it] = await OBR.scene.items.getItems([token]);
    if (it?.metadata?.[K_CURAS]?.some((c) => c.id === recebida)) await tirarCura(token, recebida);
    return;
  }
  if (!id || !ids.length || !(valor > 0 || max > 0) || !(await souOMestreDaVez())) return;
  const itens = await OBR.scene.items.getItems(ids);
  const comVida = itens.filter((it) => fichaDe(it)?.max), linhas = [];
  await setFicha(comVida.map((it) => it.id), (x, it) => {
    if (x.curas?.includes(id)) return x;
    const mais = Math.max(0, max - (x.auxilio || 0)); // Auxílio não acumula: vale o maior
    let r = { ...x, curas: [...(x.curas || []), id].slice(-5) };
    if (mais) r = { ...r, auxilio: max, max: x.max + mais, pv: (x.pv ?? 0) + mais };
    if (valor > 0) r = aplicarPV(r, -valor);
    linhas.push(`${(it.text?.plainText || "").trim() || x.n || it.name}: ${x.pv ?? 0} → ${r.pv}/${r.max} PV`);
    return r;
  });
  const deJogador = itens.filter((it) => !comVida.includes(it) && ehTokenDeJogador(it));
  const semVida = itens.filter((it) => !comVida.includes(it) && !deJogador.includes(it)).map((it) => `${(it.text?.plainText || "").trim() || it.name}: sem vida na Mesa`);
  const texto = [...linhas, ...semVida].join(" · ");
  if (texto) OBR.notification.show(`${nome}${de ? ` de ${de}` : ""} (${max ? `+${max} PV máximos` : `${valor} PV`}): ${texto}`, "INFO");
  for (const it of deJogador) {
    await new Promise((r) => setTimeout(r, 1500)); // a extensão do jogador costuma responder antes
    if (curasRecebidas.has(`${id}:${it.id}`)) continue;
    await OBR.scene.items.updateItems([it.id], (its) => {
      for (const x of its) if (!x.metadata[K_CURAS]?.some((c) => c.id === id)) x.metadata[K_CURAS] = [...(x.metadata[K_CURAS] || []), { id, nome, valor, max, de }].slice(-8);
    });
    if (curasRecebidas.has(`${id}:${it.id}`)) await tirarCura(it.id, id);
  }
}
const tirarCura = (token, id) => OBR.scene.items.updateItems([token], (its) => {
  for (const x of its) {
    const resta = (x.metadata[K_CURAS] || []).filter((c) => c.id !== id);
    if (resta.length) x.metadata[K_CURAS] = resta; else delete x.metadata[K_CURAS];
  }
});

OBR.onReady(async () => {
  [papel, eu] = await Promise.all([OBR.player.getRole(), OBR.player.getId()]);
  OBR.player.onChange(async (p) => {
    if (p.role !== papel) { papel = p.role; redesenhar(); }
  });
  if (papel === "GM") { criarMenus(); criarFerramenta(); iniciarNuvem(souOMestreDaVez); }

  const iniciar = async () => {
    ultimoAtual = null;
    await aoMudarCombate(await OBR.scene.getMetadata());
    redesenhar();
    consertado = false;
    const its = await OBR.scene.items.getItems();
    espelharVida(its);
    desfazerLigacoesErradas(its).catch((e) => console.warn("[Mesa] consertar fichas", e));
  };
  if (await OBR.scene.isReady()) iniciar();
  OBR.scene.onReadyChange((pronta) => { if (pronta) iniciar(); });
  OBR.scene.items.onChange((its) => { redesenhar(); espelharVida(its); desfazerLigacoesErradas(its); vincularAutomatico(its); });
  OBR.scene.onMetadataChange((meta) => { aoMudarCombate(meta); redesenhar(); });
  OBR.scene.grid.onChange(redesenhar);

  OBR.broadcast.onMessage(CANAL_ROLAGENS, (e) => iniciativaDoDiceCloud(e.data));
  iniciarDados();
  OBR.broadcast.onMessage("dicecloud-roller/status", async (e) => {
    const { add, remove, ids = [], de, magia, silencioso } = e.data || {};
    if (papel !== "GM" || !(add || remove) || !ids.length) return;
    if (!(await souOMestreDaVez())) return;
    // Tokens de jogador sem ficha da Mesa ainda: setFicha cria o metadado só com as condições.
    if (remove) {
      await setFicha(ids, (x) => ({ ...x, cond: (x.cond || []).filter((c) => c !== remove) }));
      if (!silencioso) OBR.notification.show(`${magia || remove}${de ? ` de ${de}` : ""} acabou: status "${remove}" retirado.`, "INFO");
      return;
    }
    await setFicha(ids, (x) => ({ ...x, cond: [...new Set([...(x.cond || []), add])] }));
    if (!silencioso) OBR.notification.show(`${magia || add}${de ? ` de ${de}` : ""}: status "${add}" em ${ids.length} token${ids.length > 1 ? "s" : ""}. Tire pelo menu do token quando acabar.`, "INFO");
  });
  OBR.broadcast.onMessage(CANAL_RESISTENCIA, (e) => pedidoResistencia(e.data || {}).catch((err) => console.warn("[Mesa] resistência", err)));
  OBR.broadcast.onMessage(CANAL_CURA, (e) => pedidoCura(e.data || {}).catch((err) => console.warn("[Mesa] cura", err)));
  OBR.broadcast.onMessage(CANAL_AVISO, (e) => {
    const { texto, para, tipo } = e.data || {};
    if (!texto) return;
    if (!para || para === eu) OBR.notification.show(texto, tipo || "INFO");
  });
});
