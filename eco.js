// Eco do Cavaleiro do Eco (Explorer's Guide to Wildemount) no mapa: um token "Eco", cópia do token do guerreiro.
// Usado pelo painel (main.js), que invoca, troca e dispensa, e pelo segundo plano (background.js), que faz o eco
// sumir sozinho: destruído (0 PV), guerreiro incapacitado ou a mais de 9 m dele no fim do turno.
import OBR, { buildImage, buildShape } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CHANNEL } from "./dicecloud.js?v=2.10.0";
import { tamanhoToken, enviar } from "./embers.js?v=2.10.0";

export const K_ECO = "dicecloud-roller/eco"; // metadado do token: { ficha, dono (id do token do guerreiro), de (nome) }
const K_VEU = "dicecloud-roller/eco-veu"; // o véu azulado preso por cima do token do eco
const K_FICHA_MESA = "mesa-do-mestre/ficha"; // vida e CA que a Mesa do Mestre lê do token
const CANAL_ECO = "dicecloud-roller/eco-pedido"; // o jogador sem permissão na cena pede para o mestre fazer
export const STATUS_ECO = "eco"; // status 👥 no token do guerreiro enquanto o eco existe
export const ALCANCE_ECO = 6; // quadrados (9 m) até o eco, no fim do turno

export const ehEco = (i) => !!i?.metadata?.[K_ECO];
export const ecoDaFicha = (itens, ficha) => itens.find((i) => ehEco(i) && i.metadata[K_ECO].ficha === ficha) || null;

/** Distância em quadrados, contando a diagonal como 1 (regra do 5e). */
export const quadrados = (a, b, dpi) => Math.round(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / dpi);

/** Efeito do Embers em volta de um token ou ponto. */
export function brilho(id, item, escala = 1.6, delay = 0) {
  if (!item) return Promise.resolve(false);
  return enviar([{ type: "effect", id, ...(delay && { delay }), effectProperties: { source: item.position, size: Math.max(1, tamanhoToken(item)) * escala } }], "eco").catch(() => false);
}

/** Quadrado livre mais perto do guerreiro (até 4,5 m), começando pelos lados. */
function lugarLivre(dono, itens, dpi) {
  const t = Math.max(1, Math.round(tamanhoToken(dono)));
  const outros = itens.filter((i) => i.layer === "CHARACTER" && i.id !== dono.id && i.visible !== false);
  const livre = (p) => outros.every((o) => Math.max(Math.abs(o.position.x - p.x), Math.abs(o.position.y - p.y)) >= ((t + tamanhoToken(o)) / 2) * dpi * 0.9);
  for (let n = t; n <= Math.max(3, t); n++) {
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const p = { x: dono.position.x + x * n * dpi, y: dono.position.y + y * n * dpi };
      if (livre(p)) return p;
    }
  }
  return { x: dono.position.x + t * dpi, y: dono.position.y };
}

async function criar({ id, dono: donoId, ficha, de, ca, jogador }) {
  const itens = await OBR.scene.items.getItems();
  if (itens.some((i) => i.id === id)) return;
  const dono = itens.find((i) => i.id === donoId);
  if (!dono) throw new Error("token do guerreiro não encontrado");
  const antigos = itens.filter((i) => ehEco(i) && i.metadata[K_ECO].ficha === ficha);
  const dpi = await OBR.scene.grid.getDpi();
  const position = lugarLivre(dono, itens.filter((i) => !antigos.includes(i)), dpi);
  const lado = tamanhoToken(dono) * dpi;
  const base = dono.type === "IMAGE"
    ? buildImage(dono.image, dono.grid).plainText("Eco").textItemType("LABEL").scale(dono.scale).rotation(dono.rotation)
    : buildShape().shapeType("CIRCLE").width(lado).height(lado).fillColor("#93c5fd").fillOpacity(0.6).strokeColor("#dbeafe").strokeWidth(4);
  await OBR.scene.items.addItems([base.id(id).name("Eco").layer("CHARACTER").position(position).createdUserId(jogador).metadata({
    [K_ECO]: { ficha, dono: donoId, de },
    "dicecloud-roller/ca": ca, // também evita que a Mesa ligue uma ficha de monstro pelo nome
    [K_FICHA_MESA]: { n: "Eco", pv: 1, max: 1, tmp: 0, ca, cond: [] },
  }).build()]);
  if (antigos.length) await apagar(antigos.map((i) => i.id)); // depois do novo, para o status 👥 não piscar
  // O véu é enfeite: sem permissão para criar anexos, o eco fica sem ele.
  await OBR.scene.items.addItems([buildShape().shapeType("CIRCLE").width(lado).height(lado).position(position).attachedTo(id).layer("ATTACHMENT")
    .fillColor("#60a5fa").fillOpacity(0.35).strokeColor("#dbeafe").strokeOpacity(0.9).strokeWidth(Math.max(3, dpi * 0.04))
    .locked(true).disableHit(true).name("Véu do eco").metadata({ [K_VEU]: id }).createdUserId(jogador).build()]).catch(() => {});
}

async function apagar(ids) {
  const veus = await OBR.scene.items.getItems((i) => ids.includes(i.metadata?.[K_VEU]));
  await OBR.scene.items.deleteItems([...ids, ...veus.map((i) => i.id)]);
}

async function mover({ posicoes }) {
  const ids = Object.keys(posicoes);
  // Só troca um eco com o próprio dono.
  const itens = await OBR.scene.items.getItems(ids);
  const eco = itens.find(ehEco);
  if (ids.length !== 2 || itens.length !== 2 || !eco || !ids.includes(eco.metadata[K_ECO].dono)) throw new Error("troca inválida");
  await OBR.scene.items.updateItems(ids, (its) => { for (const it of its) it.position = posicoes[it.id]; });
}

const FAZER = { criar, mover, apagar: async ({ ids }) => apagar((await OBR.scene.items.getItems(ids)).filter(ehEco).map((i) => i.id)) };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/** Faz na cena; se o jogador não tiver permissão, pede ao mestre. Devolve true quando `pronto` confirma. */
async function tentar(op, dados, pronto) {
  try { await FAZER[op](dados); } catch (err) { console.warn("[eco]", op, err); }
  if (await pronto()) return true;
  if ((await OBR.player.getRole()) === "GM") return false;
  await OBR.broadcast.sendMessage(CANAL_ECO, { op, dados }, { destination: "REMOTE" });
  for (let i = 0; i < 10; i++) { await espera(200); if (await pronto()) return true; }
  return false;
}

/** Põe o eco ao lado do guerreiro (o anterior some). Devolve o token novo ou null. */
export async function invocarEco({ dono, ficha, de, ca }) {
  const id = crypto.randomUUID();
  const achar = async () => (await OBR.scene.items.getItems([id]))[0];
  const ok = await tentar("criar", { id, dono: dono.id, ficha, de, ca, jogador: await OBR.player.getId() }, achar);
  if (!ok) return null;
  statusEco("add", dono.id, de);
  return achar();
}

/** Troca o guerreiro e o eco de lugar. */
export async function trocarComEco(dono, eco) {
  const posicoes = { [dono.id]: { ...eco.position }, [eco.id]: { ...dono.position } };
  return tentar("mover", { posicoes }, async () => {
    const [d] = await OBR.scene.items.getItems([dono.id]);
    return !!d && Math.abs(d.position.x - eco.position.x) < 1 && Math.abs(d.position.y - eco.position.y) < 1;
  });
}

export const apagarEco = (eco) => tentar("apagar", { ids: [eco.id] }, async () => !(await OBR.scene.items.getItems([eco.id])).length);

/** O eco some por uma regra: apaga, anima e avisa a mesa. */
export async function eliminarEco(eco, motivo) {
  if (!(await apagarEco(eco))) return false;
  brilho("misty_step.out", eco);
  await OBR.broadcast.sendMessage(CHANNEL, {
    kind: "use", player: await OBR.player.getName(), character: eco.metadata[K_ECO].de, avatar: "", at: Date.now(), label: "fica sem o eco", sub: motivo, text: "",
  }, { destination: "ALL" });
  return true;
}

const statusEco = (acao, id, de) => OBR.broadcast.sendMessage("dicecloud-roller/status",
  { [acao]: STATUS_ECO, ids: [id], de, magia: "Eco", silencioso: true }, { destination: "ALL" }).catch(() => {});

// ---------- Segundo plano ----------

const DERRUBA = ["incapacitado", "inconsciente", "paralisado", "petrificado", "atordoado"]; // todas deixam incapacitado
let conhecidos = new Map(); // ecos vistos nesta cena: id → { dono, de }
const sumindo = new Set();
let vez = null; // { k, itemId } de quem estava na vez

/** Quem cuida deste eco: quem o criou; se saiu da sala, o mestre. */
async function cuido(eco) {
  if (eco.createdUserId === (await OBR.player.getId())) return true;
  if ((await OBR.player.getRole()) !== "GM") return false;
  return !(await OBR.party.getPlayers()).some((p) => p.id === eco.createdUserId);
}
async function sumir(eco, motivo) {
  if (sumindo.has(eco.id) || !(await cuido(eco)) || sumindo.has(eco.id)) return;
  sumindo.add(eco.id);
  try { await eliminarEco(eco, motivo); } finally { sumindo.delete(eco.id); }
}
async function conferir(itens) {
  const ecos = itens.filter(ehEco);
  // Eco que saiu do mapa por qualquer caminho: o status 👥 do guerreiro sai junto, se não houver outro eco dele.
  for (const [id, e] of conhecidos) {
    if (!ecos.some((i) => i.id === id) && !ecos.some((i) => i.metadata[K_ECO].dono === e.dono)
      && itens.some((i) => i.id === e.dono) && (await cuido({ createdUserId: e.jogador }))) statusEco("remove", e.dono, e.de);
  }
  conhecidos = new Map(ecos.map((i) => [i.id, { ...i.metadata[K_ECO], jogador: i.createdUserId }]));
  for (const eco of ecos) {
    const f = eco.metadata[K_FICHA_MESA];
    if (f && f.pv <= 0) { sumir(eco, "o eco foi destruído").catch(() => {}); continue; }
    const cond = itens.find((i) => i.id === eco.metadata[K_ECO].dono)?.metadata?.[K_FICHA_MESA]?.cond || [];
    const caiu = cond.find((c) => DERRUBA.includes(c));
    if (caiu) sumir(eco, `guerreiro ${caiu}`).catch(() => {});
  }
}
/** Acabou a vez do guerreiro no combate da Mesa: eco a mais de 9 m é destruído. */
async function conferirVez(meta) {
  const c = meta?.["mesa-do-mestre/combate"];
  const atual = c?.ativo ? c.ordem?.find((x) => x.k === c.atual) : null;
  const antes = vez;
  vez = atual ? { k: atual.k, rodada: c.rodada, itemId: atual.itemId, nome: atual.nome } : null;
  if (!antes || !vez || (vez.k === antes.k && vez.rodada === antes.rodada)) return;
  const itens = await OBR.scene.items.getItems();
  const nome = (s) => String(s || "").trim().toLowerCase();
  for (const eco of itens.filter(ehEco)) {
    const { dono: id, de } = eco.metadata[K_ECO];
    const dono = itens.find((i) => i.id === id);
    if (!dono || (antes.itemId ? antes.itemId !== id : nome(antes.nome) !== nome(de))) continue;
    if (quadrados(dono.position, eco.position, await OBR.scene.grid.getDpi()) > ALCANCE_ECO) await sumir(eco, "estava a mais de 9 m no fim do turno");
  }
}

export function vigiarEcos() {
  const iniciar = async () => {
    conhecidos = new Map(); vez = null;
    const [itens, meta] = await Promise.all([OBR.scene.items.getItems(), OBR.scene.getMetadata()]);
    await conferirVez(meta);
    await conferir(itens);
  };
  OBR.scene.isReady().then((ok) => ok && iniciar()).catch(() => {});
  OBR.scene.onReadyChange((ok) => { if (ok) iniciar().catch(() => {}); else { conhecidos = new Map(); vez = null; } });
  let fila = Promise.resolve();
  OBR.scene.items.onChange((itens) => { fila = fila.then(() => conferir(itens)).catch(() => {}); });
  OBR.scene.onMetadataChange((meta) => { fila = fila.then(() => conferirVez(meta)).catch(() => {}); });
  OBR.broadcast.onMessage(CANAL_ECO, async (ev) => {
    if ((await OBR.player.getRole()) !== "GM" || !Object.hasOwn(FAZER, ev.data?.op)) return;
    await FAZER[ev.data.op](ev.data.dados || {}).catch((err) => console.warn("[eco] pedido", err));
  });
}
