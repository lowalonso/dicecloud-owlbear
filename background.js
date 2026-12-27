// Roda em segundo plano para todo mundo na sala: mostra cada rolagem ou uso como um
// cartão no topo da tela e guarda o histórico, mesmo com o painel da extensão fechado.
import OBR, { buildShape, buildCurve } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CHANNEL, LOG_KEY, TOAST_ID, formatRoll } from "./dicecloud.js?v=2.4.2";
import { vigiarEcos } from "./eco.js?v=2.4.2";

const TOAST_MS = 7000;
const TOAST_URL = new URL("./toast.html?v=2.4.2", location.href).href;
let recent = [];
let closeTimer;

async function showToast(entry) {
  const now = Date.now();
  recent = [...recent.filter((e) => now - e.shownAt < TOAST_MS), { ...entry, shownAt: now }].slice(-3);
  const width = await OBR.viewport.getWidth();
  try { await OBR.popover.close(TOAST_ID); } catch { /* não estava aberto */ }
  await OBR.popover.open({
    id: TOAST_ID,
    url: `${TOAST_URL}?d=${encodeURIComponent(JSON.stringify(recent))}`,
    width: 380,
    height: 110 * recent.length, // o próprio cartão ajusta a altura depois de carregar
    anchorReference: "POSITION",
    anchorPosition: { left: Math.round(width / 2), top: 64 },
    anchorOrigin: { horizontal: "CENTER", vertical: "TOP" },
    transformOrigin: { horizontal: "CENTER", vertical: "TOP" },
    disableClickAway: true,
    hidePaper: true,
    marginThreshold: 8,
  });
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    recent = [];
    OBR.popover.close(TOAST_ID);
  }, TOAST_MS);
}

OBR.onReady(() => {
  vigiarEcos();
  OBR.broadcast.onMessage(CHANNEL, async (event) => {
    const entry = event.data;
    try {
      const log = JSON.parse(localStorage.getItem(LOG_KEY)) ?? [];
      log.push(entry);
      localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-30)));
    } catch { /* armazenamento indisponível */ }
    try {
      await showToast(entry);
    } catch {
      // Se o cartão não abrir, cai na notificação simples do Owlbear.
      const who = entry.player ? `${entry.player} — ` : "";
      OBR.notification.show(`${who}${formatRoll(entry)}`, entry.nat === 20 ? "SUCCESS" : entry.nat === 1 ? "ERROR" : "INFO");
    }
  });
});

// ---------- Mirar magia de área: a forma da área segue o mouse; um clique escolhe ----------
// círculo (Escuridão, Bola de Fogo…): centro livre. cone (Mãos Flamejantes…): sai do conjurador na direção do mouse.
// cubo (Onda Trovejante): cubo encostado no conjurador, do lado do mouse.
// Fica aqui (segundo plano) para continuar funcionando mesmo se o painel fechar durante a mira.
const MIRA_CANAL = "dicecloud-roller/mira";
const MIRA_TOOL = "dicecloud-roller/mira-tool";
const MIRA_MODE = "dicecloud-roller/mira-mode";
const MIRA_ICON = new URL("./mira.svg", location.href).href;
let mira = null; // { id, anterior, movendo, forma, origem, px, ultimo }
const estilo = (b) => b.fillColor("#7c3aed").fillOpacity(0.22).strokeColor("#c4b5fd").strokeOpacity(0.9).strokeWidth(4).layer("DRAWING").locked(true).disableHit(true);
/** Pontos da forma (relativos à origem do conjurador) apontando para p. */
function pontosDe(m, p) {
  const dx = p.x - m.origem.x, dy = p.y - m.origem.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  if (m.forma === "cone") { // largura no fim = comprimento
    const L = m.px;
    return [{ x: 0, y: 0 }, { x: ux * L + nx * L / 2, y: uy * L + ny * L / 2 }, { x: ux * L - nx * L / 2, y: uy * L - ny * L / 2 }];
  }
  const L = m.px, a = m.borda; // cubo: começa na borda do token
  const p0 = { x: ux * a, y: uy * a };
  return [
    { x: p0.x + nx * L / 2, y: p0.y + ny * L / 2 }, { x: p0.x + ux * L + nx * L / 2, y: p0.y + uy * L + ny * L / 2 },
    { x: p0.x + ux * L - nx * L / 2, y: p0.y + uy * L - ny * L / 2 }, { x: p0.x - nx * L / 2, y: p0.y - ny * L / 2 },
  ];
}
async function fimMira(ponto) {
  if (!mira) return;
  const m = mira;
  mira = null;
  await OBR.scene.local.deleteItems([m.id]).catch(() => {});
  if (m.anterior && m.anterior !== MIRA_TOOL) await OBR.tool.activateTool(m.anterior).catch(() => {});
  let resultado = ponto;
  if (ponto && m.forma === "cubo") { // devolve o centro do cubo
    const pts = pontosDe(m, ponto);
    resultado = { x: m.origem.x + (pts[0].x + pts[2].x) / 2, y: m.origem.y + (pts[0].y + pts[2].y) / 2 };
  }
  await OBR.broadcast.sendMessage(MIRA_CANAL, { resultado }, { destination: "LOCAL" });
}
async function iniciarMira({ forma = "circulo", pes = 15, origem = null, borda = 0, nome = "" }) {
  if (mira) await fimMira(null);
  const [dpi, escala] = await Promise.all([OBR.scene.grid.getDpi(), OBR.scene.grid.getScale()]);
  const px = (pes / (escala?.parsed?.multiplier || 5)) * dpi; // círculo: raio; cone/cubo: comprimento
  const centroTela = async () => OBR.viewport.inverseTransformPoint({ x: (await OBR.viewport.getWidth()) / 2, y: (await OBR.viewport.getHeight()) / 2 });
  let item;
  const m = { forma, px, borda: borda * dpi, origem: origem || (await centroTela()), movendo: false };
  if (forma === "circulo") {
    item = estilo(buildShape().shapeType("CIRCLE").width(px * 2).height(px * 2).position(m.origem)).name(`Área: ${nome}`).build();
  } else {
    if (!origem) return OBR.broadcast.sendMessage(MIRA_CANAL, { resultado: null }, { destination: "LOCAL" });
    item = estilo(buildCurve().points(pontosDe(m, { x: m.origem.x + 1, y: m.origem.y })).tension(0).closed(true).position(m.origem)).name(`Área: ${nome}`).build();
  }
  await OBR.scene.local.addItems([item]);
  mira = { ...m, id: item.id, anterior: await OBR.tool.getActiveTool().catch(() => null) };
  await OBR.tool.activateTool(MIRA_TOOL);
  await OBR.broadcast.sendMessage(MIRA_CANAL, { iniciada: true }, { destination: "LOCAL" });
}
function moverMira(p) {
  if (!mira || mira.movendo) { if (mira) mira.ultimo = p; return; }
  mira.movendo = true;
  const m = mira;
  OBR.scene.local.updateItems([m.id], (its) => {
    for (const it of its) { if (m.forma === "circulo") it.position = p; else it.points = pontosDe(m, p); }
  }).catch(() => {}).finally(() => {
    if (mira !== m) return;
    m.movendo = false;
    if (m.ultimo) { const u = m.ultimo; m.ultimo = null; moverMira(u); }
  });
}
OBR.onReady(async () => {
  await OBR.tool.create({ id: MIRA_TOOL, icons: [{ icon: MIRA_ICON, label: "Mirar magia de área (DiceCloud)" }], defaultMode: MIRA_MODE });
  await OBR.tool.createMode({
    id: MIRA_MODE,
    icons: [{ icon: MIRA_ICON, label: "Clique para escolher a área (Esc cancela)", filter: { activeTools: [MIRA_TOOL] } }],
    cursors: [{ cursor: "crosshair" }],
    preventDrag: { dragging: true },
    onToolMove: (_, e) => moverMira(e.pointerPosition),
    onToolClick: (_, e) => { fimMira(e.pointerPosition); return false; },
    onKeyDown: (_, e) => { if (e.key === "Escape") fimMira(null); },
    onDeactivate: () => { if (mira) fimMira(null); },
  });
  // Áreas de magia que ficaram no mapa: clique direito > Encerrar magia (mestre ou jogador).
  await OBR.contextMenu.create({
    id: "dicecloud-roller/apagar-area",
    icons: [{ icon: MIRA_ICON, label: "Encerrar magia (apagar área)", filter: { every: [{ key: ["metadata", "dicecloud-roller/area"], operator: "!=", value: undefined }] } }],
    onClick: (ctx) => OBR.scene.items.deleteItems(ctx.items.map((i) => i.id)),
  });
  OBR.broadcast.onMessage(MIRA_CANAL, (ev) => { if (ev.data?.pedir) iniciarMira(ev.data.pedir).catch(() => fimMira(null)); });
});
