// Roda para todos na sala, mesmo com o painel fechado:
// - menu de contexto nos tokens vinculados a NPCs;
// - cartão "Mostrar à mesa" com o retrato do NPC;
// - cartão de missão completa ou falhada;
// - avisos quando alguém escreve no diário.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { ID, ITEM_KEY, CH_MOSTRAR, CH_AVISO, CH_MISSAO, CH_ABRIR, CARD_ID, CARTAO_KEY, MISSAO_ID, MISSAO_KEY, PENDENTE_KEY } from "./util.js?v=1.4.0";

const CARD_URL = new URL("./card.html?v=1.4.0", location.href).href; // o versionar.py sempre deixa um ?v= aqui
const MISSAO_URL = new URL("./missao.html?v=1.4.0", location.href).href;
const ICONE = new URL("./icon.svg", location.href).href;
let fecharTimer;

async function mostrarCartao(npc) {
  const w = await OBR.viewport.getWidth();
  const h = await OBR.viewport.getHeight();
  try { await OBR.popover.close(CARD_ID); } catch { /* não estava aberto */ }
  localStorage.setItem(CARTAO_KEY, JSON.stringify(npc)); // o retrato pode vir inteiro nos dados, grande demais para o endereço
  await OBR.popover.open({
    id: CARD_ID,
    url: `${CARD_URL}&t=${Date.now()}`,
    width: 340,
    height: npc.retrato ? 470 : 200,
    anchorReference: "POSITION",
    anchorPosition: { left: Math.round(w / 2), top: Math.round(h / 2) },
    anchorOrigin: { horizontal: "CENTER", vertical: "CENTER" },
    transformOrigin: { horizontal: "CENTER", vertical: "CENTER" },
    hidePaper: true,
  });
  clearTimeout(fecharTimer);
  fecharTimer = setTimeout(() => OBR.popover.close(CARD_ID).catch(() => {}), 20000);
}

// O cartão ocupa só o alto da tela e não prende o clique: o mapa continua livre em volta.
async function mostrarMissao(missao) {
  const w = await OBR.viewport.getWidth();
  const h = await OBR.viewport.getHeight();
  try { await OBR.popover.close(MISSAO_ID); } catch { /* não estava aberto */ }
  localStorage.setItem(MISSAO_KEY, JSON.stringify(missao));
  await OBR.popover.open({
    id: MISSAO_ID,
    url: `${MISSAO_URL}&t=${Date.now()}`,
    width: Math.min(440, w - 16),
    height: Math.min(300, h - 16),
    anchorReference: "POSITION",
    anchorPosition: { left: Math.round(w / 2), top: Math.round(Math.max(8, h * 0.1)) },
    anchorOrigin: { horizontal: "CENTER", vertical: "TOP" },
    transformOrigin: { horizontal: "CENTER", vertical: "TOP" },
    hidePaper: true,
    disableClickAway: true,
    marginThreshold: 8,
  });
}

OBR.onReady(() => {
  OBR.broadcast.onMessage(CH_MISSAO, (e) => mostrarMissao(e.data).catch(console.error));
  OBR.broadcast.onMessage(CH_MOSTRAR, (e) => mostrarCartao(e.data).catch(console.error));
  OBR.broadcast.onMessage(CH_AVISO, (e) => {
    if (e.data?.texto) OBR.notification.show(e.data.texto, "INFO");
  });

  OBR.contextMenu.create({
    id: `${ID}/ver`,
    icons: [{ icon: ICONE, label: "Ficha do NPC no diário", filter: { every: [{ key: ["metadata", ITEM_KEY], operator: "!=", value: undefined }], max: 1 } }],
    async onClick(ctx) {
      const npc = ctx.items[0]?.metadata?.[ITEM_KEY];
      if (!npc?.id) return;
      localStorage.setItem(PENDENTE_KEY, JSON.stringify({ id: npc.id, t: Date.now() }));
      await OBR.action.open();
      OBR.broadcast.sendMessage(CH_ABRIR, { id: npc.id }, { destination: "LOCAL" });
    },
  });

  OBR.contextMenu.create({
    id: `${ID}/mostrar`,
    icons: [{
      icon: ICONE,
      label: "Apresentar NPC à mesa",
      filter: { roles: ["GM"], every: [{ key: ["metadata", ITEM_KEY], operator: "!=", value: undefined }], max: 1 },
    }],
    async onClick(ctx) {
      const npc = ctx.items[0]?.metadata?.[ITEM_KEY];
      if (!npc) return;
      if (!npc.retrato && ctx.items[0].image?.url) npc.retrato = ctx.items[0].image.url;
      OBR.broadcast.sendMessage(CH_MOSTRAR, npc, { destination: "ALL" });
    },
  });
});
