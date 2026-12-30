import OBR, { buildCurve, buildImage, buildShape } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import {
  CHANNEL, LOG_KEY, extractCreatureId, fetchCreatureText, parseCreature, login,
  rollD20, d20Result, rollNotation, fmtMod, clip, toNotation, progressoXp,
} from "./dicecloud.js?v=2.10.0";
import { createSync } from "./ddp.js?v=2.10.0";
import { tr, trTexto, paragrafoPt, traducaoLigada, setTraducao } from "./pt.js?v=2.10.0";
import { tamanhoToken, infoDe, receitaPara, instrucoes, instrucoesResultado, instrucoesBuff, enviar, embersAtivo, setEmbersAtivo, itensSelecionados } from "./embers.js?v=2.10.0";
import { ALCANCE_ECO, ehEco, ecoDaFicha, quadrados, brilho, invocarEco, trocarComEco, eliminarEco } from "./eco.js?v=2.10.0";
import { areaPeloNome, areaPeloTexto, ancoraDaArea, centroDaArea, pesEmPixels, pontosDaArea, tokenNaArea } from "./areas.js?v=2.10.0";
import { FERAS } from "./feras.js?v=2.10.0";

const CFG_KEY = "dicecloud-roller/config";
const OVR_KEY = "dicecloud-roller/counters";
const REFRESH_MS = 60000;

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* armazenamento indisponível */ }
  },
};

let config = store.get(CFG_KEY, { link: "", token: "", proxy: "", tokenId: "" });
let sheet = null;
let lastText = "";
let cargaAtual = 0;
let mode = "normal";
let tab = "ficha";
let onlyPrepared = true;
let hpTarget = "hp"; // "hp" ou "temp": onde os botões de vida atuam
const openEntries = new Set(); // cartões expandidos (sobrevivem ao redesenho)
let log = store.get(LOG_KEY, []);

// ---------- Traduções ----------

const ABILITY_ABBR = { strength: "FOR", dexterity: "DES", constitution: "CON", intelligence: "INT", wisdom: "SAB", charisma: "CAR" };
const ABILITY_ORDER = Object.keys(ABILITY_ABBR);
const DAMAGE_PT = {
  slashing: "cortante", piercing: "perfurante", bludgeoning: "contundente", fire: "fogo", cold: "frio",
  lightning: "elétrico", thunder: "trovejante", poison: "veneno", acid: "ácido", necrotic: "necrótico",
  radiant: "radiante", force: "energia", psychic: "psíquico", healing: "cura", temporary: "vida temporária",
};
const SCHOOL_PT = {
  abjuration: "Abjuração", conjuration: "Conjuração", divination: "Adivinhação", enchantment: "Encantamento",
  evocation: "Evocação", illusion: "Ilusão", necromancy: "Necromancia", transmutation: "Transmutação",
};
const ACTION_TYPES = { action: "Ação", bonus: "Ação bônus", attack: "Ataque", reaction: "Reação", free: "Livre", long: "Longa" };
const CAST_PT = { action: "1 ação", bonus: "1 ação bônus", reaction: "1 reação", free: "livre" };
const damagePt = (t) => DAMAGE_PT[t] || t || "";
const abilityOf = (key = "") => ABILITY_ORDER.find((k) => key.toLowerCase().startsWith(k));

// ---------- Utilidades de interface ----------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v; // só com SVG fixo do próprio código
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null && !(k === "disabled" && !v)) node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false && c !== ""));
  return node;
}

const ICONS = {
  chev: '<path d="M9 6l6 6-6 6"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  d20: '<path d="M12 2l8.66 5v10L12 22l-8.66-5V7z"/><path d="M12 2v6m0 0l8.66-1M12 8L3.34 7M12 8l5.2 9M12 8l-5.2 9m0 0h10.4M3.34 17l3.46 0M20.66 17h-3.46M12 22v-5"/>',
};
const icon = (name, cls = "") => el("span", { class: `ico ${cls}`, html: `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${ICONS[name]}</svg>` }).firstChild;

// ---------- Tablet: toque e tamanho do painel ----------
const LARGO_KEY = "dicecloud-roller/painel-largo";
const telaDeToque = matchMedia("(pointer: coarse)").matches;
let ultimoFoiToque = telaDeToque; // o último ponteiro usado no painel (tablet com mouse alterna entre os dois)
let mirandoComToque = false;
document.documentElement.classList.toggle("toque", telaDeToque);
document.addEventListener("pointerdown", (e) => {
  ultimoFoiToque = e.pointerType !== "mouse";
  if (ultimoFoiToque && !document.documentElement.classList.contains("toque")) {
    document.documentElement.classList.add("toque");
    ajustarPainel();
  }
}, { capture: true, passive: true });

/** Tablet: usa a altura livre da tela e, se o jogador quiser, a largura. No computador e no celular vale o manifest. */
async function ajustarPainel() {
  if (!OBR.isAvailable || !OBR.isReady || !document.documentElement.classList.contains("toque")) return;
  try {
    const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    if (mirandoComToque) return void (await OBR.action.setHeight(190));
    const tablet = Math.min(vw, vh) >= 600;
    const largo = tablet && store.get(LARGO_KEY, false);
    $("larguraPainel").hidden = !tablet;
    $("larguraPainel").setAttribute("aria-pressed", String(largo));
    const rotulo = largo ? "Estreitar o painel" : "Alargar o painel";
    $("larguraPainel").title = rotulo;
    $("larguraPainel").setAttribute("aria-label", rotulo);
    if (tablet) await OBR.action.setWidth(largo ? Math.min(760, vw - 32) : 440);
    await OBR.action.setHeight(tablet ? Math.max(420, Math.min(960, vh - 96)) : 720); // 720: a altura do manifest
  } catch (err) { console.warn("[painel]", err); }
}

let statusTimer;
function setStatus(text, isError = false, html = null) {
  const box = $("status");
  clearTimeout(statusTimer);
  if (!text && !html) { box.hidden = true; return; }
  box.className = `snackbar${isError ? " error" : ""}${html ? " result" : ""}`;
  box.replaceChildren(...(html || [text]).filter((x) => x != null && x !== false && x !== ""));
  box.hidden = false;
  if (!isError) statusTimer = setTimeout(() => { box.hidden = true; }, 3500);
}

const sectionTitle = (text, ...extra) => el("div", { class: "section-title" }, el("span", { text }), ...extra);

/** Cartão de ação, magia ou item: cabeçalho clicável que expande os detalhes. */
function entryCard({ key, title, tags = [], sub = "", use, body = [] }) {
  const content = body.filter(Boolean);
  const isOpen = openEntries.has(key);
  const card = el("div", { class: `entry${isOpen ? " open" : ""}` });
  const original = String(title);
  title = tr(title);
  if (content.length && title !== original && !/[à-ú]/i.test(original)) content.push(el("p", { class: "note small", text: `Em inglês: ${original}` }));
  const toggle = () => {
    if (!content.length) return;
    if (openEntries.has(key)) openEntries.delete(key); else openEntries.add(key);
    render();
  };
  card.append(el("div", { class: "entry-head" },
    el("button", { class: "entry-main", onclick: toggle, "aria-expanded": content.length ? String(isOpen) : false },
      el("span", { class: "entry-title" },
        el("span", { text: title }),
        ...tags.filter(Boolean).map((t) => el("span", { class: `tag ${t.cls || ""}`, text: t.text || t })),
        content.length ? icon("chev", "chev") : null),
      sub && el("span", { class: "entry-sub", text: sub })),
    use || null));
  if (isOpen && content.length) card.append(el("div", { class: "entry-body" }, content));
  return card;
}

/** O dano como aparece na tela, com os bônus fixos somados: "d12+3+1" vira "d12+4". */
function danoTexto(d) {
  const t = d.amount.replace(/\s+/g, "");
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/i.test(t) || !/d/i.test(t)) return t;
  const termos = t.match(/[+-]?[^+-]+/g), fixos = termos.filter((x) => !/d/i.test(x));
  if (!fixos.length || (fixos.length === 1 && Number(fixos[0]))) return t;
  const soma = fixos.reduce((n, x) => n + Number(x), 0);
  return termos.filter((x) => /d/i.test(x)).join("").replace(/^\+/, "") + (soma ? fmtMod(soma) : "");
}

/** Botões de ataque e dano de uma ação ou magia. */
function rollChips(a) {
  const chips = [];
  if (a.attackBonus != null) {
    chips.push(el("button", { class: "chip-btn", onclick: () => rollCheck(`${tr(a.name)} (ataque)`, a.attackBonus, 0) },
      icon("d20"), `Ataque ${fmtMod(a.attackBonus)}`));
  }
  for (const d of a.damages) {
    const type = damagePt(d.damageType);
    const heal = d.damageType === "healing" || d.damageType === "temporary";
    chips.push(d.notation
      ? el("button", { class: `chip-btn${heal ? " heal" : ""}`, onclick: () => rollDice(dmgLabel(a, d), d.notation) },
          danoTexto(d), type && el("small", { text: type }))
      : el("span", { class: "tag", text: `${d.amount} ${type}` }));
  }
  return chips.length ? el("div", { class: "actions" }, chips) : null;
}

/** Linha-resumo de ataque/dano para o subtítulo do cartão. */
function rollSummary(a) {
  const parts = [];
  if (a.attackBonus != null) parts.push(`${fmtMod(a.attackBonus)} para acertar`);
  for (const d of a.damages) parts.push(`${danoTexto(d)} ${damagePt(d.damageType)}`.trim());
  return parts.join(" · ");
}

// ---------- Contadores (vida, espaços de magia, recursos, usos) ----------
// Cada ajuste aparece na hora e fica guardado neste navegador. Com login no DiceCloud,
// também é gravado na ficha; quando a ficha muda lá, o valor do DiceCloud volta a valer.

let overrides = store.get(OVR_KEY, {}); // { idDaPropriedade: { v: valor, base: valor do DiceCloud na hora } }
const sync = createSync(() => config.token);
const writeTimers = new Map();
const inflight = new Set();

function counter(id, base) {
  const o = overrides[id];
  return o && o.base === base ? o.v : base;
}

function setCounter(id, field, base, value) {
  overrides[id] = { v: value, base };
  store.set(OVR_KEY, overrides);
  salvarNaSala();
  render();
  if (!config.token || id.startsWith("local-")) return;
  clearTimeout(writeTimers.get(id));
  inflight.add(id);
  writeTimers.set(id, setTimeout(async () => {
    try {
      await sync.update(id, [field], overrides[id]?.v ?? value);
    } catch (err) {
      setStatus(`Não salvei no DiceCloud: ${err.message}`, true);
    } finally {
      inflight.delete(id);
    }
  }, 600));
}

const allPools = (s) => [...s.healthBars, ...s.hitDice, ...s.resources, ...s.spellSlots];
const allActions = (s) => [...s.actions, ...s.spells, ...s.items.flatMap((i) => i.actions)];

/** Depois de recarregar a ficha: descarta ajustes locais que o DiceCloud já superou. */
function pruneOverrides(s) {
  const bases = new Map([...allPools(s).map((p) => [p.id, p.damage]), ...allActions(s).map((a) => [a.id, a.usesUsed]), ...s.items.filter((i) => i.id).map((i) => [i.id, i.quantity])]);
  for (const [id, o] of Object.entries(overrides)) {
    if (!bases.has(id)) delete overrides[id];
    else if (o.base !== bases.get(id)) {
      if (inflight.has(id)) o.base = bases.get(id); // gravação em andamento: mantém o valor local
      else delete overrides[id];
    }
  }
  store.set(OVR_KEY, overrides);
}

const poolDamage = (p) => counter(p.id, p.damage);
const poolValue = (p) => p.total - poolDamage(p);
/** delta positivo recupera, negativo gasta. */
function changePool(p, delta) {
  // Resistência Implacável (meio-orc): cair a 0 PV fica com 1, uma vez por descanso longo.
  if (delta < 0 && sheet && p === mainHp() && poolValue(p) > 0 && poolValue(p) + delta <= 0) {
    const ri = sheet.resources.find((x) => /relentless endurance|resist[eê]ncia implac[aá]vel/i.test(x.name));
    if (ri && poolValue(ri) > 0 && poolValue(p) + delta > -p.total) {
      changePool(ri, -1);
      delta = 1 - poolValue(p);
      setTimeout(() => announce("usa Resistência Implacável", ["caiu a 0 PV", "fica com 1 PV"], ""), 0);
    }
  }
  const min = p.ignoreUpper ? -9999 : 0; // vida temporária pode passar do total
  const max = p.ignoreLower ? 9999 : p.total;
  const damage = Math.max(min, Math.min(max, poolDamage(p) - delta));
  if (damage !== poolDamage(p)) setCounter(p.id, "damage", p.damage, damage);
  if (delta < 0 && sheet && nivelDruida(sheet)) conferirForma();
  if (delta < 0 && sheet && ecoToken && p === mainHp() && poolValue(p) <= 0) sumirEco("caiu a 0 PV").catch(() => {});
}
const setPoolValue = (p, value) => changePool(p, value - poolValue(p));
const usesLeft = (a) => a.usesTotal - counter(a.id, a.usesUsed);

/** Gasta o que a ação ou magia consome. Devolve um aviso se faltar algo (não bloqueia o uso). */
/** Espaço para conjurar: o de menor círculo livre que seja igual ou maior que o da magia (o bruxo só tem espaços de pacto). */
const slotPara = (nivel) => (sheet?.spellSlots || []).filter((x) => x.level >= nivel && poolValue(x) > 0).sort((a, b) => a.level - b.level)[0] || null;
function spendFor(a) {
  const warnings = [];
  if (a.level > 0 && !a.noSlot) {
    const slot = slotPara(a.level);
    if (slot) changePool(slot, -1);
    else warnings.push(`sem espaço de ${a.level}º círculo ou maior`);
  }
  if (a.usesTotal) {
    if (usesLeft(a) > 0) setCounter(a.id, "usesUsed", a.usesUsed, counter(a.id, a.usesUsed) + 1);
    else warnings.push("sem usos restantes");
  }
  for (const c of a.consumes) {
    const p = allPools(sheet).find((x) => x.key === c.key);
    if (!p) continue;
    if (poolValue(p) >= c.quantity) changePool(p, -c.quantity);
    else warnings.push(`${tr(p.name)} insuficiente`);
  }
  return warnings.length ? `${tr(a.name)}: ${warnings.join("; ")}.` : "";
}

const isTemp = (p) => p.ignoreUpper || p.local;
const mainHp = () => sheet.healthBars.find((p) => !isTemp(p));
const tempHp = () => sheet.healthBars.find(isTemp);

function rest(kind) {
  if (!sheet) return setStatus("Carregue a ficha primeiro.", true);
  const longo = kind === "long";
  const names = longo ? ["longRest", "shortRest"] : ["shortRest"];
  const feitos = [];
  if (longo && sheet.auxilio) { mudarAuxilio(0); feitos.push("Auxílio acabou"); }
  const pools = allPools(sheet).filter((p) => !sheet.hitDice.includes(p) &&
    (names.includes(p.reset) || (longo && (sheet.healthBars.includes(p) || sheet.spellSlots.includes(p)))));
  // Vida temporária tem "dano" negativo; o descanso longo também a zera.
  for (const p of pools) {
    if (poolDamage(p) > 0 || (isTemp(p) && poolDamage(p) < 0)) {
      feitos.push(p === mainHp() ? `PV ${poolValue(p)}→${p.total}` : tr(p.name));
      setCounter(p.id, "damage", p.damage, 0);
    }
  }
  // Lâmina da Alma: o descanso curto devolve só 1 dado psiônico.
  const psi = !longo && recursoPsi(sheet);
  if (psi && psi.reset !== "shortRest" && poolDamage(psi) > 0) { changePool(psi, 1); feitos.push(`+1 ${tr(psi.name)}`); }
  // Forma Selvagem (2024): o descanso curto devolve 1 uso.
  const fs = !longo && nivelDruida(sheet) && recursoForma(sheet);
  if (fs && fs.reset !== "shortRest" && poolDamage(fs) > 0) { changePool(fs, 1); feitos.push("+1 Forma Selvagem"); }
  // Retomar o Fôlego (2024): o descanso curto devolve 1 uso.
  const sw = !longo && recursoChave(sheet, "secondWind");
  if (sw && sw.reset === "longRest" && poolDamage(sw) > 0) { changePool(sw, 1); feitos.push("+1 Retomar o Fôlego"); }
  if (longo && formaSalva()) voltarDaForma("descanso longo").catch(() => {});
  // Descanso longo: recupera metade dos Dados de Vida (mínimo 1). A ficha não marca reset neles.
  if (longo) for (const p of sheet.hitDice) {
    const volta = Math.min(poolDamage(p), Math.max(1, Math.floor(p.total / 2)));
    if (volta > 0) { feitos.push(`+${volta} ${tr(p.name)}`); setCounter(p.id, "damage", p.damage, poolDamage(p) - volta); }
  }
  for (const a of allActions(sheet)) {
    if (a.usesTotal && names.includes(a.reset) && counter(a.id, a.usesUsed) > 0) { feitos.push(tr(a.name)); setCounter(a.id, "usesUsed", a.usesUsed, 0); }
  }
  if (longo) {
    // Efeitos de magia acabam depois de 8 horas.
    if (buffsAtivos.length) feitos.push("efeitos encerrados");
    buffsAtivos = []; laminaArmada = null; laminaPendente = null; furtivoArmado = false; smite = null; arcanoArmado = null; arcanoPendente = null; ultimoTeste = null;
  }
  const quais = feitos.length ? feitos.join(", ") : "nada a recuperar, já estava tudo cheio";
  announce(longo ? "faz um descanso longo" : "faz um descanso curto", [quais]);
  setStatus(`${longo ? "Descanso longo" : "Descanso curto"}: ${quais}.${longo ? "" : " Use \"Rolar 1\" nos Dados de Vida para curar."}`);
  render();
}

/** Dano na vida normal consome primeiro a vida temporária. */
function hurt(amount) {
  let left = amount;
  const t = tempHp();
  if (t) {
    const absorbed = Math.min(left, Math.max(0, poolValue(t)));
    if (absorbed > 0) { changePool(t, -absorbed); left -= absorbed; }
  }
  const hp = mainHp();
  if (left > 0 && hp) changePool(hp, -left);
  if (concAtual()) {
    if (hp && poolValue(hp) <= 0) { clearTimeout(timerConc); danoConc = 0; encerrarConcentracao("caiu a 0 PV"); }
    else danoNaConcentracao(amount);
  }
}

/** Bolinhas clicáveis: cheia = disponível. Clicar gasta ou recupera até aquela. */
function pips(p, label) {
  const value = poolValue(p);
  return el("div", { class: "pips", role: "group", "aria-label": `${label}: ${value} de ${p.total}` },
    Array.from({ length: p.total }, (_, i) => {
      const filled = i < value;
      return el("button", {
        class: `pip${filled ? "" : " used"}`,
        title: filled ? "Gastar" : "Recuperar",
        "aria-label": `${filled ? "Gastar" : "Recuperar"} ${label}`,
        onclick: () => setPoolValue(p, filled ? i : i + 1),
      });
    }));
}

function stepper(p, label) {
  return el("div", { class: "stepper" },
    el("button", { text: "−", "aria-label": `Gastar ${label}`, onclick: () => changePool(p, -1) }),
    el("b", { text: `${poolValue(p)} / ${p.total}` }),
    el("button", { text: "+", "aria-label": `Recuperar ${label}`, onclick: () => changePool(p, 1) }));
}
const counterFor = (p, label) => (p.total > 0 && p.total <= 12 ? pips(p, label) : stepper(p, label));

// ---------- Blocos da ficha ----------

function quickStats(s) {
  const find = (list, ...keys) => list.find((x) => keys.some((k) => x.key === k || x.name?.toLowerCase() === k));
  const ac = find(s.stats, "armor", "armorClass", "ac", "armor class", "classe de armadura");
  const speed = find(s.stats, "speed", "walkingSpeed", "deslocamento");
  const prof = find(s.modifiers, "proficiencyBonus", "proficiency bonus");
  const init = find(s.checks, "initiative", "iniciativa");
  const tiles = [];
  if (ac) tiles.push(el("div", { class: "stat" }, el("b", { text: String(ac.value) }), el("span", { text: "CA" })));
  if (init) {
    tiles.push(el("button", { class: "stat", title: "Rolar iniciativa", onclick: () => rollCheck("Iniciativa", init.mod, init.advantage) },
      el("b", { text: fmtMod(init.mod) }), el("span", { text: "Iniciativa" })));
  }
  if (speed) tiles.push(el("div", { class: "stat" }, el("b", { text: String(speed.value) }), el("span", { text: "Desloc." })));
  if (prof) tiles.push(el("div", { class: "stat" }, el("b", { text: fmtMod(prof.value) }), el("span", { text: "Profic." })));
  return tiles;
}

function hpCard() {
  const hp = mainHp();
  const t = tempHp();
  if (!hp && !t) return null;
  const value = hp ? poolValue(hp) : 0;
  const temp = t ? Math.max(0, poolValue(t)) : 0;
  const pct = hp && hp.total > 0 ? Math.max(0, Math.min(100, (value / hp.total) * 100)) : 0;
  const tempPct = hp && hp.total > 0 ? Math.min(100, (temp / hp.total) * 100) : 0;
  const onTemp = hpTarget === "temp" && t;
  const apply = (n) => {
    if (onTemp) changePool(t, n);
    else if (n < 0) hurt(-n);
    else if (hp) changePool(hp, n);
  };
  return el("div", { class: "card hp-card" },
    el("div", { class: "hp-head" },
      el("span", { class: "hp-now", text: String(value) }),
      hp && el("span", { class: "hp-max", text: `/ ${hp.total}` }),
      temp > 0 && el("span", { class: "temp-badge", title: "Vida temporária" }, icon("shield"), `+${temp}`),
      el("span", { class: "hp-label", text: "Pontos de vida" })),
    hp && el("div", { class: "bar", role: "img", "aria-label": `${value} de ${hp.total} pontos de vida` },
      el("div", { class: `fill${pct <= 25 ? " low" : pct <= 50 ? " mid" : ""}`, style: `width:${pct}%` }),
      tempPct > 0 && el("div", { class: "temp", style: `left:${pct}%;width:${Math.min(tempPct, 100 - pct)}%` })),
    t && el("div", { class: "hp-target", role: "radiogroup", "aria-label": "Os botões alteram" },
      el("button", { class: !onTemp ? "active" : "", role: "radio", "aria-checked": String(!onTemp), text: "Vida", onclick: () => { hpTarget = "hp"; render(); } }),
      el("button", { class: onTemp ? "active temp" : "temp", role: "radio", "aria-checked": String(!!onTemp), text: "Temporária", onclick: () => { hpTarget = "temp"; render(); } })),
    el("div", { class: `hp-grid${onTemp ? " temp" : ""}` },
      [-10, -5, -1, 1, 5, 10].map((n) => el("button", {
        class: n < 0 ? "hurt" : "heal",
        text: n < 0 ? `−${-n}` : `+${n}`,
        "aria-label": `${n < 0 ? "Tirar" : "Somar"} ${Math.abs(n)} ${onTemp ? "de vida temporária" : "de vida"}`,
        onclick: () => apply(n),
      }))),
    !onTemp && danoNaFuriaLinha());
}

function abilityCards(s) {
  if (!s.abilities.length) return [];
  const saveOf = (key) => s.saves.find((x) => abilityOf(x.key) === key);
  return [
    sectionTitle("Atributos", el("span", { class: "note small", text: "toque para rolar" })),
    el("div", { class: "abilities" }, s.abilities.map((a) => {
      const save = saveOf(a.key);
      return el("div", { class: "ability" },
        el("span", { class: "abbr", text: ABILITY_ABBR[a.key] || a.name.slice(0, 3).toUpperCase() }),
        el("button", { class: "check", title: `Teste de ${tr(a.name)}`, onclick: () => rollCheck(`Teste de ${tr(a.name)}`, a.mod) , text: fmtMod(a.mod) }),
        el("span", { class: "score", text: String(a.score) }),
        save && el("button", {
          class: `save${save.proficiency > 0 ? " prof" : ""}`,
          title: `Resistência de ${tr(a.name)}`,
          onclick: () => { const b = buffsValidos().filter((x) => x.dado && x.salva); return rollCheck(`Resistência de ${tr(a.name)}${b.length ? " + " + b.map((x) => x.nome).join(", ") : ""}`, save.mod, save.advantage, b.map((x) => "+" + x.dado).join("")); },
          text: `Resist. ${fmtMod(save.mod)}`,
        }));
    })),
  ];
}

function skillList(s) {
  if (!s.skills.length && !s.tools.length) return [];
  const dot = (p) => (p >= 2 ? "expert" : p >= 1 ? "full" : p > 0 ? "half" : "");
  return [
    sectionTitle(s.tools.length ? "Perícias e ferramentas" : "Perícias"),
    el("div", { class: "skills" }, [...s.skills, ...s.tools].map((k) => {
      // Conhecimento Primitivo (bárbaro 2024): em Fúria, estas perícias viram teste de Força (e ganham a vantagem da Fúria).
      const pk = conhecimentoPrimitivo(k);
      const mod = pk ? pk.mod : k.mod, adv = pk ? (k.advantage < 0 ? 0 : 1) : k.advantage;
      return el("button", {
      class: `skill${adv > 0 ? " adv" : adv < 0 ? " dis" : ""}`,
      title: pk ? "Em Fúria: teste de Força com vantagem (Conhecimento Primitivo)" : k.advantage > 0 ? "Vantagem pela ficha" : k.advantage < 0 ? "Desvantagem pela ficha" : `Rolar ${tr(k.name)}`,
      onclick: () => rollCheck(pk ? `${tr(k.name)} (Força, Conhecimento Primitivo + Fúria)` : tr(k.name), mod, adv),
    },
      el("span", { class: `dot ${dot(k.proficiency)}` }),
      el("span", { class: "name" }, s.tools.includes(k) ? `🛠️ ${tr(k.name)}` : tr(k.name), (pk || ABILITY_ABBR[k.ability]) && el("small", { text: pk ? "FOR" : ABILITY_ABBR[k.ability] })),
      el("span", { class: "mod", text: fmtMod(mod) }));
    })),
  ];
}

/** Descanso curto: gasta um Dado de Vida, rola + CON e cura (o Amuleto de Fechar Feridas dobra). */
async function rolarDadoDeVida(p) {
  if (busy || poolValue(p) <= 0) return;
  const con = sheet.abilities.find((a) => /^con/i.test(a.key || a.name))?.mod ?? 0;
  const periapt = sheet.features.some((f) => /periapt of wound closure|amuleto de fechar feridas|amuleto da cura/i.test(f.name));
  changePool(p, -1);
  const o = await rollDice(`Dado de Vida (${p.size})${periapt ? " · Amuleto de Fechar Feridas: dobra" : ""}`, `1${p.size}${con >= 0 ? "+" : "-"}${Math.abs(con)}`);
  if (!o || typeof o.total !== "number") return;
  const cura = Math.max(0, o.total) * (periapt ? 2 : 1);
  const hp = mainHp();
  if (hp) changePool(hp, cura);
  setStatus(`Dado de Vida: +${cura} PV${periapt ? " (dobrado pelo amuleto)" : ""}.`);
  render();
}

/** Quando o recurso volta. Alguns devolvem 1 uso no descanso curto e todos no longo, como em rest(). */
function voltaDe(s, p) {
  if (p.reset === "shortRest") return "volta no descanso curto";
  if (p.reset !== "longRest") return "";
  const umNoCurto = p === recursoPsi(s) || p.key === "secondWind" || (nivelDruida(s) && p === recursoForma(s));
  return umNoCurto ? "1 volta no descanso curto, todos no longo" : "volta no descanso longo";
}
const ehPacto = (p) => /pact|pacto/i.test(`${p.key} ${p.name}`) || p.reset === "shortRest";
/** Espaços de magia por círculo e, no bruxo, os de pacto. São os mesmos contadores das abas Magias e Combate. */
const linhasDeEspacos = (s) => [...s.spellSlots].sort((a, b) => ehPacto(a) - ehPacto(b) || a.level - b.level).map((x) => [x,
  ehPacto(x) ? `Espaços de pacto (${x.level}º círculo)` : `Espaços de ${x.level}º círculo`, x.reset === "shortRest" ? "voltam no descanso curto" : "voltam no descanso longo"]);

function poolsCard(s) {
  const rows = [
    ...s.hitDice.map((x) => [x, `${tr(x.name)}`, x.size && `Dados de vida ${x.size} · metade volta no descanso longo`]),
    // Variáveis auxiliares da ficha (ex.: "Amount", "Spell Level" do Poder Divino) não são recursos de verdade.
    ...s.resources.filter((x) => x.total > 0 && !(/^(amount|spell level)$/i.test(x.name) && !x.reset)).map((x) => [x, tr(x.name), voltaDe(s, x)]),
    ...linhasDeEspacos(s),
  ];
  return [
    sectionTitle("Recursos e descanso"),
    el("div", { class: "card" },
      rows.map(([p, name, hint]) => el("div", { class: "pool" },
        el("div", { class: "name" }, name, hint && el("small", { text: hint })),
        s.hitDice.includes(p) && p.size && el("button", { class: "chip-btn heal", text: "Rolar 1", title: "Descanso curto: rola um Dado de Vida + CON e cura", disabled: poolValue(p) <= 0, onclick: () => rolarDadoDeVida(p) }),
        counterFor(p, name))),
      el("div", { class: "rests" },
        el("button", { class: "btn", text: "Descanso curto", onclick: () => rest("short") }),
        el("button", { class: "btn", text: "Descanso longo", onclick: () => rest("long") })),
      el("div", { class: `sync-note${config.token ? " on" : ""}`, text: config.token
        ? "Alterações salvas na ficha do DiceCloud"
        : OBR.isAvailable ? "Alterações salvas na sala do Owlbear (entre no DiceCloud em Opções para gravar na ficha)" : "Alterações só neste navegador (entre no DiceCloud em Opções para salvar)" })),
  ];
}

// ---------- Abas ----------

function tabFicha(s) {
  s = comForma(s); // na Forma Selvagem, Força, Destreza e Constituição são as do animal
  const others = s.checks.filter((c) => !/^initiative$/i.test(c.key || ""));
  const orphanSaves = s.saves.filter((x) => !s.abilities.some((a) => abilityOf(x.key) === a.key));
  return [
    hpCard(),
    ...abilityCards(s),
    ...skillList(s),
    ...(others.length || orphanSaves.length
      ? [sectionTitle("Outros testes"), el("div", { class: "skills" }, [...orphanSaves, ...others].map((k) =>
          el("button", { class: "skill", onclick: () => rollCheck(tr(k.name), k.mod, k.advantage) },
            el("span", { class: "dot" }), el("span", { class: "name", text: tr(k.name) }), el("span", { class: "mod", text: fmtMod(k.mod) }))))]
      : []),
    ...poolsCard(s),
  ];
}

const usesTag = (a) => a.usesTotal ? { text: `${usesLeft(a)}/${a.usesTotal}`, cls: usesLeft(a) ? "accent" : "" } : null;

// ---------- Ação Ardilosa: escolher Disparada, Desengajar ou Esconder (Esconder já rola Furtividade) ----------
const RE_ARDILOSA = /cunning action|a[cç][aã]o ardilosa/i;
let capuzLocal = null; // Manto Élfico: true/false quando o jogador usa levantar/abaixar aqui
const capuzLevantado = () => capuzLocal ?? !!sheet?.actions.some((x) => /hood down|abaixar (o )?capuz/i.test(x.name));
function ardilosaBotoes(a) {
  const opcao = (texto, fn) => el("button", { class: "chip-btn", text: texto, onclick: fn });
  const anunciar = (o, extra = "") => announce(`usa ${tr(a.name)}: ${o}`, [ACTION_TYPES[a.actionType], extra], "");
  return el("div", { class: "actions" },
    opcao("Disparada", () => anunciar("Disparada", "deslocamento dobrado neste turno")),
    opcao("Desengajar", () => anunciar("Desengajar", "sem ataques de oportunidade")),
    opcao("Esconder", async () => {
      if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
      const k = sheet.skills.find((x) => /stealth|furtividade/i.test(x.key || x.name));
      const capuz = capuzLevantado();
      await anunciar("Esconder", capuz ? "capuz do Manto Élfico levantado: vantagem" : "");
      await rollCheck(`Furtividade (Esconder${capuz ? ", Manto Élfico" : ""})`, k?.mod ?? 0, capuz || k?.advantage > 0 ? 1 : k?.advantage || 0);
    }));
}

const etiquetaMagica = (a) => (a.magico ? { text: a.magico === true ? "mágica" : `+${a.magico}`, cls: "magica" } : null);
const RE_SURTO = /^(action surge|surto de a[cç][aã]o)$/i;
function actionCard(a, prefix) {
  if (RE_ARDILOSA.test(a.name)) return entryCard({
    key: `${prefix}:${a.id}`, title: a.name, tags: [],
    sub: `Ação bônus · escolha abaixo${capuzLevantado() ? " · capuz levantado" : ""}`,
    body: [a.summary && paragrafoPt(a.summary), a.description && paragrafoPt(a.description)],
    use: ardilosaBotoes(a),
  });
  return entryCard({
    key: `${prefix}:${a.id}`,
    title: a.name,
    tags: [usesTag(a), etiquetaMagica(a), maestriaDe(a) && { text: MAESTRIAS[maestriaDe(a)][0], cls: "accent" }],
    sub: (buffDe(a.name)?.fixo ? "ação bônus · +proficiência de dano e crítico com 19 no alvo amaldiçoado" : RE_SURTO.test(a.name) ? "Uma ação a mais, sem gastar a sua" : RE_LAMENTOS.test(a.name) && nivelLadino(sheet) ? `${Math.ceil(Math.ceil(nivelLadino(sheet) / 2) / 2)}d6 necrótico em outra criatura, depois do Ataque Furtivo` : rollSummary(a)) || ACTION_TYPES[a.actionType] || "",
    use: podeMaoInabil(a)
      ? el("div", { class: "actions" },
        el("button", { class: "use-btn", text: "Usar", disabled: !!(a.usesTotal && !usesLeft(a)), onclick: () => useAction(a) }),
        el("button", { class: "chip-btn", text: "Mão inábil", title: maestriaDe(a) === "nick" ? "Ágil: o ataque extra sai junto da ação de Ataque, sem gastar a ação bônus. Sem o modificador no dano." : "Ação bônus, depois de atacar com outra arma leve. Sem o modificador no dano (a não ser com o estilo Combate com Duas Armas).", onclick: () => useAction(ataqueMaoInabil(a)) }))
      : el("button", { class: "use-btn", text: "Usar", disabled: !!(a.usesTotal && !usesLeft(a)), onclick: () => useAction(a) }),
    body: [rollChips(a), a.summary && paragrafoPt(a.summary), a.description && paragrafoPt(a.description)],
  });
}

function tabAcoes(s) {
  const isAttack = (a) => a.actionType === "attack" || a.attackBonus != null;
  const fera = feraAtual();
  const weapons = fera ? [] : s.actions.filter(isAttack).map(comBordaoMistico); // transformado, não usa as armas
  if (ehLaminaDaAlma(s)) { // as lâminas são a arma principal; o golpe desarmado fica por último
    const ordem = (a) => (ehLaminaPsi(a) ? 0 : RE_DESARMADO.test(a.name) ? 2 : 1);
    weapons.sort((x, y) => ordem(x) - ordem(y));
  }
  const others = s.actions.filter((a) => !isAttack(a) && !(recursoForma(s) && (RE_FORMA.test(a.name) || RE_COMPANHEIRO.test(a.name))));
  const out = [hpCard(), tokenStatusLinha()];
  if (temSmite(s)) out.push(smiteCard());
  const fc = furtivoCard(s);
  if (fc) out.push(fc);
  const sc = surpresaCard(s);
  if (sc) out.push(sc);
  const ecc = ecoCard(s);
  if (ecc) out.push(ecc);
  const rfc = reforcoCard(s);
  if (rfc) out.push(rfc);
  const psc = psiCard(s);
  if (psc) out.push(psc);
  const brc = bruxoCard(s);
  if (brc) out.push(brc);
  const drc = druidaCard(s);
  if (drc) out.push(drc);
  const mgc = mongeCard(s);
  if (mgc) out.push(mgc);
  const bic = bastaoCard(s);
  if (bic) out.push(bic);
  const ta = tiroArcanoCard(s);
  if (ta) out.push(...ta);
  const mc = municaoCard(s);
  if (mc) out.push(mc);
  const suc = suporteCard(s);
  if (suc) out.push(suc);
  const pc = pocoesCard(s);
  if (pc) out.push(pc);
  const cc = concentracaoCard();
  if (cc) out.push(cc);
  const bc = barbaroCard(s);
  if (bc) out.push(bc);
  const ma = maestriaCard(s);
  if (ma) out.push(ma);
  const cdc = cdCard(s);
  if (cdc) out.push(cdc);
  const loh = lohCard(s);
  if (loh) out.push(loh);
  const bf = buffsCard();
  if (bf) out.push(bf);
  if (!s.actions.length) {
    out.push(el("div", { class: "empty" }, el("b", { text: "Nenhuma ação ativa" }),
      "Armas aparecem aqui quando estão equipadas no DiceCloud. As demais estão na aba Itens."));
  }
  // Truques de ataque com arma (Lâmina Trovejante) também aparecem aqui, um por arma corpo a corpo: conjura e ataca num clique.
  const lamina = s.spells.find((x) => RE_LAMINA.test(x.name));
  const corpo = lamina ? weapons.filter((w) => w.attackBonus != null && !/bow|crossbow|sling|dart|thrown|throwing|arremess|two.?weapon|off.?hand|arco|besta|funda|dardo/i.test(w.name)) : [];
  const q = Math.floor(((s.level || 1) + 1) / 6);
  const laminaCards = corpo.map((w) => entryCard({
    key: `bb:${w.id}`,
    title: `${tr(lamina.name)} (${tr(w.name)})`,
    tags: [{ text: "Truque", cls: "accent" }],
    sub: `${fmtMod(w.attackBonus)} para acertar · ${w.damages.map((d) => `${danoTexto(d)} ${damagePt(d.damageType)}`).join(" + ")}${q ? ` + ${q}d8 trovejante` : ""} · se o alvo se mover, ${q + 1}d8 trovejante`,
    use: el("button", { class: "use-btn", text: "Usar", onclick: async () => {
      if (busy) return setStatus("Espere a rolagem anterior terminar (os dados ainda estão rolando).", true);
      await castSpell(lamina);
      if (laminaArmada) await useAction(w);
    } }),
    body: [lamina.summary && paragrafoPt(lamina.summary), lamina.description && paragrafoPt(lamina.description)],
  }));
  // Bruxo e druida: os truques de ataque são a arma principal e vêm antes.
  if (fera) out.push(sectionTitle(`Ataques: ${fera.n}`), el("div", { class: "list" }, cartasDaFera(fera)));
  const truques = nivelBruxo(s) || nivelDruida(s) ? s.spells.filter((x) => x.level === 0 && x.attackBonus != null && x !== golpeCerteiro(s) && (!fera || podeNaForma(s, x))) : [];
  if (weapons.length || truques.length) out.push(sectionTitle(fera ? "Truques" : "Armas e ataques"), el("div", { class: "list" }, truques.map((x) => spellCard(x)), cartasGolpeCerteiro(s, weapons), weapons.filter((a) => !(golpeCerteiro(s) && RE_GC_PRONTO.test(a.name))).map((a) => actionCard(a, "a")), laminaCards));
  const byType = new Map();
  for (const a of others) byType.set(a.actionType, [...(byType.get(a.actionType) || []), a]);
  const extras = {};
  for (const grupo of [mongeAcoes(s), druidaAcoes(s), magiasDeCombate(s)]) for (const [tipo, cartas] of Object.entries(grupo)) extras[tipo] = [...(extras[tipo] || []), ...cartas];
  for (const tipo of Object.keys(extras)) if (extras[tipo].length && !byType.has(tipo)) byType.set(tipo, []);
  const order = ["action", "bonus", "reaction", "free", "long"];
  for (const type of [...byType.keys()].sort((x, y) => order.indexOf(x) - order.indexOf(y))) {
    const title = { action: "Ações", bonus: "Ações bônus", reaction: "Reações", free: "Livres", long: "Ações longas" }[type] || "Outras ações";
    out.push(sectionTitle(title), el("div", { class: "list" }, extras[type] || [], byType.get(type).map((a) => actionCard(a, "a"))));
  }
  return out;
}

const dmgLabel = (a, d) => `${tr(a.name)} (${d.damageType === "healing" ? "cura" : `dano${d.damageType ? " " + damagePt(d.damageType) : ""}`})`;
let busy = false;

// ---------- Efeitos visuais (Embers) ----------

/** Token do personagem: o vinculado nas Opções, senão o token com o nome da ficha, senão um seu que esteja selecionado. */
async function meuToken(selecao) {
  if (!OBR.isAvailable) return null;
  if (config.tokenId) {
    const [item] = await OBR.scene.items.getItems([config.tokenId]).catch(() => []);
    if (item) return item;
  }
  const nome = (sheet?.name || "").trim().toLowerCase();
  if (nome) {
    const achados = await OBR.scene.items.getItems((i) => i.layer === "CHARACTER" && (i.name || "").trim().toLowerCase() === nome).catch(() => []);
    if (achados.length) return achados[0];
  }
  const eu = await OBR.player.getId();
  return selecao.find((i) => i.createdUserId === eu && !ehEco(i)) || null;
}

/** Dispara o efeito da ação/magia: do seu token até os tokens selecionados. Devolve o contexto para o marcador de resultado. */
let ultimoEfeito = null;
const emMetros = (pes) => String(Math.round(pes * 0.3 * 10) / 10).replace(".", ",");
/** Toque: barra com Confirmar e Cancelar no lugar do clique e do Esc. O painel encolhe para não tapar o mapa. */
function barraDaMira(texto, enviar) {
  const barra = el("section", { class: "mira-barra", "aria-label": "Mirar a magia" },
    el("p", { text: texto }),
    el("div", { class: "row" },
      el("button", { class: "btn", text: "Cancelar", onclick: () => enviar("cancelar") }),
      el("button", { class: "btn primary", text: "Confirmar aqui", onclick: () => enviar("confirmar") })));
  mirandoComToque = true;
  document.body.append(barra);
  ajustarPainel();
  return () => { barra.remove(); mirandoComToque = false; ajustarPainel(); };
}
/** Pede ao segundo plano um círculo que segue o mouse; devolve o ponto clicado, null se cancelou, ou undefined se a mira não está disponível. */
function mirarArea(pedido) {
  return new Promise((resolve) => {
    let feito = false;
    const toque = ultimoFoiToque;
    let fecharBarra = null;
    const fim = (v) => { if (feito) return; feito = true; desliga?.(); clearTimeout(t); fecharBarra?.(); resolve(v); };
    const mandar = (dados) => OBR.broadcast.sendMessage("dicecloud-roller/mira", dados, { destination: "LOCAL" });
    let comecou = false;
    let t = setTimeout(() => fim(undefined), 2500); // se a mira não começar logo (ferramenta indisponível), segue sem ela
    const id = Math.random().toString(36).slice(2);
    const desliga = OBR.broadcast.onMessage("dicecloud-roller/mira", (ev) => {
      if (ev.data?.id && ev.data.id !== id) return; // resposta de uma mira anterior
      if (ev.data?.iniciada) {
        comecou = true;
        clearTimeout(t);
        t = setTimeout(() => { mandar({ cancelar: id }).catch(() => {}); fim(null); }, 90000);
        if (toque && !feito) fecharBarra ||= barraDaMira(`${pedido.nome}: toque no mapa ${onde}. Toque em outro ponto para mudar.`, (acao) => mandar({ [acao]: id }).catch(() => fim(null)));
      }
      if ("resultado" in (ev.data || {})) fim(ev.data.resultado ?? (comecou ? null : undefined));
    });
    const m = emMetros(pedido.pes);
    const onde = { circulo: `no centro da área (${m} m de raio)`, quadrado: `no centro da área (quadrado de ${m} m)`, cone: `na direção do cone (${m} m)`, linha: `na direção da linha (${m} m)`, cubo: `do lado onde sai o cubo (${m} m)` }[pedido.forma];
    if (!toque) setStatus(`${pedido.nome}: mova o mouse no mapa e clique ${onde}. Esc cancela sem gastar nada.`);
    mandar({ pedir: { ...pedido, toque, id } }).catch(() => fim(undefined));
  });
}

// ---------- Áreas que duram ficam marcadas no mapa (Escuridão, Névoa, Teia…) até alguém apagar ----------
const COR_AREA = [
  [/darkness|escurid/i, "#000000", 0.75], [/fog|n[eé]voa|cloud|nuvem/i, "#9ca3af", 0.6], [/web|teia/i, "#e5e7eb", 0.35],
  [/moonbeam|raio lunar|luar/i, "#fde68a", 0.3], [/entangle|constri|enred|spike growth|crescer espinhos/i, "#16a34a", 0.3],
  [/spirit guardians|guardi[oõ]es/i, "#fbbf24", 0.2], [/silence|sil[eê]ncio/i, "#60a5fa", 0.25], [/grease|escorregad/i, "#a16207", 0.3],
  [/blur|nublar/i, "#93c5fd", 0.3], [/mirror image|imagem espelhada/i, "#c4b5fd", 0.3], [/agathys/i, "#7dd3fc", 0.25],
];
const duraAlgo = (d) => !!d && !/instant/i.test(d);
const corDaArea = (nome) => COR_AREA.find(([re]) => re.test(nome)) || [null, "#7c3aed", 0.25];
async function porArea(b, { nome, duracao, preso = null, some = false }) {
  const [, cor, op] = corDaArea(nome);
  b = b.fillColor(cor).fillOpacity(op).strokeColor(cor === "#000000" ? "#6b21a8" : cor).strokeOpacity(0.9).strokeWidth(6).layer("DRAWING")
    .name(some ? tr(nome) : `${tr(nome)} · ${trTexto(duracao)} (apague quando acabar)`).metadata({ "dicecloud-roller/area": { nome, de: sheet?.name || "" } });
  if (preso) b = b.attachedTo(preso.id);
  const item = b.build();
  await OBR.scene.items.addItems([item]);
  if (some) setTimeout(() => OBR.scene.items.deleteItems([item.id]).catch(() => {}), 6000);
}
async function marcarArea({ nome, duracao, pes, ponto, preso = null }) {
  try {
    const [dpi, escala] = await Promise.all([OBR.scene.grid.getDpi(), OBR.scene.grid.getScale()]);
    const r = pesEmPixels(pes, dpi, escala);
    await porArea(buildShape().shapeType("CIRCLE").width(r * 2).height(r * 2).position(ponto), { nome, duracao, preso });
  } catch (err) { console.warn("[área]", err); }
}

// ---------- Magias de área: o jogador mira no mapa, como na Escuridão, e quem está dentro vira alvo ----------
const RE_TESTE_RESIST = /teste de resist[eê]ncia de (for[cç]a|destreza|constitui[cç][aã]o|intelig[eê]ncia|sabedoria|carisma)|salvaguarda de (for[cç]a|destreza|constitui[cç][aã]o|intelig[eê]ncia|sabedoria|carisma)|(strength|dexterity|constitution|intelligence|wisdom|charisma) saving throw/i;
const SIGLA_ATR = { for: "FOR", str: "FOR", des: "DES", dex: "DES", con: "CON", int: "INT", sab: "SAB", wis: "SAB", car: "CAR", cha: "CAR" };
/** { forma, pes, … } da magia, ou null. Sem nome conhecido, usa a receita do efeito e a medida escrita na ficha. */
function areaDaMagia(sp) {
  if (ehMagiaDeCura(sp) || buffDe(sp.name)) return null;
  const texto = `${sp.summary || ""} ${sp.description || ""}`, area = areaPeloNome(sp.name);
  const subir = (x) => (x.sobe && sp.level > 0 && !sp.noSlot ? { ...x, pes: x.pes + x.sobe * Math.max(0, (slotPara(sp.level)?.level || sp.level) - sp.level) } : x);
  if (area) {
    const raio = area.texto && (areaPeloTexto(texto)?.pes || Number(texto.match(/within (\d+) feet of a point/i)?.[1]));
    return subir(raio ? { ...area, pes: raio } : area);
  }
  if (sp.attackBonus != null) return null;
  const r = receitaPara(infoDe({ nome: sp.name, danos: [], magia: true, alcance: "", texto: "" })); // só o que tem nome na lista de efeitos
  if (r?.kind === "cone") return { forma: "cone", pes: r.length || 15 };
  if (r?.kind === "area" && r.radius && !r.soEmMim) return { forma: "circulo", pes: r.radius };
  if (r?.size || MAGIAS_SALVA.some((x) => x.re.test(sp.name))) return null; // efeito num alvo só
  // Pelo texto, só magia que causa dano ou pede resistência: raio de luz e afins não precisam de mira.
  return sp.damages.some((d) => d.notation) || RE_TESTE_RESIST.test(texto) ? areaPeloTexto(`${texto} ${sp.range || ""}`) : null;
}
/** Resistência lida do texto, para magia de área que não está em MAGIAS_SALVA. */
function salvaDoTexto(sp) {
  const texto = `${sp.summary || ""} ${sp.description || ""}`, m = texto.match(RE_TESTE_RESIST);
  if (!m) return null;
  const atr = SIGLA_ATR[(m[1] || m[2] || m[3]).slice(0, 3).toLowerCase()], dano = sp.damages.some((d) => d.notation);
  return { nome: tr(sp.name), atr: [atr], falha: dano ? "dano inteiro" : "sofre o efeito", passa: !dano ? "nada acontece" : /metade|half/i.test(texto) ? "metade do dano" : "sem dano" };
}
/** Mira a área e acha quem está dentro. null = cancelou; undefined = sem mapa, token ou mira (segue pela lista). */
async function mirarMagia(sp, area) {
  if (!OBR.isAvailable || !(await OBR.scene.isReady().catch(() => false))) return undefined;
  const nome = tr(sp.name), eu = await meuToken([]).catch(() => null), doConjurador = !/^(circulo|quadrado)$/.test(area.forma);
  if (doConjurador && !eu) return undefined;
  const [dpi, escala] = await Promise.all([OBR.scene.grid.getDpi(), OBR.scene.grid.getScale()]);
  const px = (pes) => pesEmPixels(pes, dpi, escala), meio = eu ? tamanhoToken(eu) / 2 : 0;
  let ponto = eu?.position;
  if (area.forma !== "eu") {
    const alvo = doConjurador ? null : (await itensSelecionados().catch(() => [])).find((i) => i.layer === "CHARACTER" && i.id !== eu?.id);
    ponto = await mirarArea({ forma: area.forma, pes: area.pes, largura: area.largura || 5, nome, origem: alvo?.position || eu?.position || null, borda: meio });
    if (!ponto) { if (ponto === null) setStatus(`${nome}: cancelada, nada foi gasto.`); return ponto; }
  }
  const m = area.forma === "eu" ? { forma: "circulo", px: px(area.pes) + meio * dpi, origem: ponto }
    : { forma: area.forma, px: px(area.pes), largura: px(area.largura || 5), borda: meio * dpi, origem: eu?.position || ponto };
  const todos = await OBR.scene.items.getItems((i) => i.layer === "CHARACTER" && i.visible !== false && i.id !== ecoToken?.id);
  const dentro = todos.filter((i) => tokenNaArea(m, ponto, i.position, tamanhoToken(i), dpi));
  let alvos = dentro.filter((i) => i.id !== eu?.id);
  if (area.escolha && alvos.length) {
    alvos = await escolherAlvos({ titulo: `${nome}: quem é afetado?`, max: 20, incluirEu: false, marcar: alvos.map((i) => i.id), vazio: true, dica: "Quem está na área já vem marcado. Desmarque os aliados." });
    if (!alvos) { setStatus(`${nome}: cancelada, nada foi gasto.`); return null; }
  }
  return { area, m, ponto, centro: centroDaArea(m, ponto), alvos, duracao: sp.duration, caster: eu, euDentro: !doConjurador && !area.escolha && dentro.some((i) => i.id === eu?.id) };
}
const idsDaMira = (mira) => mira.alvos.map((i) => i.id);
async function selecionarMira(mira) {
  if (!mira.alvos.length) return;
  ultimaEscolha = { ids: idsDaMira(mira).sort().join(), aliados: false };
  await OBR.player.select(idsDaMira(mira), true).catch(() => {});
}
/** Desenha a área: fica no mapa enquanto a magia dura, ou some em 6 segundos. */
async function desenharMira(a) {
  const { m, ponto, area, duracao, caster, mover } = a.mira;
  try {
    const some = area.some || !duraAlgo(duracao);
    if (!some && (a.concentration || mover)) { // a mesma magia em outro lugar: a área antiga sai
      const velhas = await OBR.scene.items.getItems((i) => i.metadata?.["dicecloud-roller/area"]?.nome === a.name && i.metadata["dicecloud-roller/area"].de === (sheet?.name || ""));
      if (velhas.length) await OBR.scene.items.deleteItems(velhas.map((i) => i.id));
    }
    const b = m.forma === "circulo" ? buildShape().shapeType("CIRCLE").width(m.px * 2).height(m.px * 2)
      : buildCurve().points(pontosDaArea(m, ponto)).tension(0).closed(true);
    await porArea(b.position(ancoraDaArea(m, ponto)), { nome: a.name, duracao, some, preso: some || /^(circulo|quadrado)$/.test(area.forma) ? null : caster });
  } catch (err) { console.warn("[área]", err); }
}
/** Receita e alvos do efeito quando a magia foi mirada. */
function efeitoNaMira(receita, mira) {
  const { area, alvos, centro, ponto } = mira, meio = area.forma === "quadrado" || area.forma === "cubo" ? area.pes / 2 : area.pes;
  const noCentro = [{ id: "ponto-da-area", name: "ponto", position: centro }];
  if (!receita || area.forma === "eu") return [receita, alvos];
  if (receita.kind === "cone") return [{ ...receita, length: area.pes }, [{ ...noCentro[0], position: ponto }]];
  if (receita.kind === "self") return [{ ...receita, kind: "area", radius: meio, size: undefined }, noCentro];
  if (receita.kind !== "area") return [receita, alvos];
  if (receita.size === "alvo" && alvos.length) return [receita, alvos];
  return [typeof receita.size === "number" ? receita : { ...receita, size: undefined, radius: meio }, noCentro];
}

async function efeitoDe(a, isSpell) {
  if (!OBR.isAvailable) return null;
  if (a.mira) await desenharMira(a);
  if (!embersAtivo()) return null;
  try {
    const selecao = await itensSelecionados();
    const eu = await meuToken(selecao);
    const caster = !isSpell && peloEco(a) ? ecoToken : eu; // golpe a partir do eco sai do token dele
    const alvos = selecao.filter((i) => i.layer === "CHARACTER" && i.id !== eu?.id && i.id !== ecoToken?.id);
    const info = infoDe({
      nome: a.name, danos: a.damages, ataque: a.attackBonus != null, magia: isSpell,
      alcance: a.range || "", texto: `${a.summary || ""} ${a.description || ""}`,
    });
    const receita = ehLaminaPsi(a) ? await receitaLaminaPsi(caster, alvos[0], a.name) : receitaPara(info);
    let rec = receita;
    if (a.mira) { // magia de área: os alvos são quem está dentro
      const [r2, lista] = efeitoNaMira(receita, a.mira);
      rec = r2;
      alvos.splice(0, alvos.length, ...lista);
    }
    // Dura e não foi mirada: aura presa ao conjurador.
    if (isSpell && !a.mira && duraAlgo(a.duration)) {
      if (receita?.kind === "self" && receita.radius >= 10 && caster) marcarArea({ nome: a.name, duracao: a.duration, pes: receita.radius + tamanhoToken(caster) * 2.5, ponto: caster.position, preso: caster });
      // Magia em si mesmo que dura (Nublar, Armadura de Agathys…): um anel no token enquanto durar.
      else if (caster && /^(self|pessoal)\b/i.test(String(a.range || "").trim()) && !(receita?.radius >= 10)) marcarArea({ nome: a.name, duracao: a.duration, pes: tamanhoToken(caster) * 2.5 + 2.5, ponto: caster.position, preso: caster });
    }
    const instr = instrucoes(rec, caster, alvos);
    ultimoEfeito = { em: new Date().toLocaleTimeString("pt-BR"), acao: a.name, efeito: receita?.id || "nenhum", conjurador: caster?.name || "não achado", alvos: alvos.map((x) => x.name), instrucoes: instr.map((i) => ({ id: i.id, ...i.effectProperties, variante: i.forceVariant })) };
    await enviar(instr, a.name);
    return { caster, alvo: alvos[0] };
  } catch (err) {
    ultimoEfeito = { erro: String(err?.message || err) };
    console.warn("[Embers]", err);
    return null; // efeito é enfeite: nunca atrapalha a rolagem
  }
}

function efeitoResultado(fx, outcome) {
  if (!fx || !outcome) return;
  const tipo = outcome.nat === 20 ? "critico" : outcome.nat === 1 ? "falha" : null;
  if (tipo) enviar(instrucoesResultado(tipo, fx.caster, fx.alvo), tipo).catch(() => {});
}

// ---------- Destruição Divina (paladino) ----------
// Armada aqui, ela entra sozinha no próximo ataque com arma que acertar: gasta o espaço,
// rola 2d8 radiante (+1d8 por círculo acima do 1º, +1d8 contra morto-vivo ou corruptor) e dobra no crítico.
const RE_SMITE = /smite|^destrui[cç][aã]o\b/i; // Divine Smite e as magias de destruição (Searing, Thunderous, Wrathful…)
const RE_DIVINA = /divine smite|destrui[cç][aã]o divina/i;
let smite = null; // { nivel, extra, nome, danos? } — danos só nas outras magias de destruição
// ---------- Ataque Furtivo (ladino): armado, entra no próximo acerto com arma; 1 vez por turno ----------
const nivelLadino = (s) => s?.classes.find((c) => /rogue|ladino/i.test(c.name))?.level || 0;
const dadosFurtivo = (s) => `${Math.ceil(nivelLadino(s) / 2)}d6`;
let furtivoArmado = false;
let furtivoUsadoEm = 0;
function furtivoCard(s) {
  if (!nivelLadino(s)) return null;
  const usado = Date.now() - furtivoUsadoEm < 6000 * 10 && furtivoUsadoEm; // aviso por ~1 min
  return el("div", { class: `card smite${furtivoArmado ? " armada" : ""}` },
    el("b", { text: `🗡️ Ataque Furtivo (${dadosFurtivo(s)})` }),
    el("p", { class: "desc", text: furtivoArmado
      ? "Armado: entra no próximo ataque com arma que acertar (arma de acuidade ou à distância, com vantagem ou um aliado perto do alvo)."
      : `Uma vez por turno. Arme antes do ataque${usado ? " · já usado há pouco" : ""}.` }),
    el("button", { class: furtivoArmado ? "chip-btn" : "use-btn", text: furtivoArmado ? "Cancelar" : "Armar", onclick: () => { furtivoArmado = !furtivoArmado; render(); } }));
}
const RE_LAMENTOS = /wails from the grave$|lamentos da tumba/i;

// ---------- Maestria em armas (regra de 2024, usada na mesa) ----------
const MAESTRIAS = {
  cleave: ["Trespassar", "No acerto: pode fazer outro ataque com a arma contra outra criatura a até 1,5 m do alvo (sem somar o modificador no dano). 1 vez por turno."],
  graze: ["Raspão", "No erro: o alvo leva dano igual ao seu modificador de atributo, do mesmo tipo da arma."],
  nick: ["Ágil", "O ataque extra da arma leve sai junto da ação de Ataque, sem gastar a ação bônus. 1 vez por turno."],
  push: ["Empurrar", "No acerto: empurra o alvo (Grande ou menor) 3 m para longe de você."],
  sap: ["Enfraquecer", "No acerto: o alvo tem desvantagem na próxima jogada de ataque antes do seu próximo turno."],
  slow: ["Lentidão", "No acerto com dano: o deslocamento do alvo cai 3 m até o começo do seu próximo turno."],
  topple: ["Derrubar", "No acerto: o alvo faz resistência de Constituição ou cai Caído."],
  vex: ["Irritar", "No acerto com dano: você tem vantagem no próximo ataque contra esse alvo até o fim do seu próximo turno."],
};
// Arma → maestria (Livro do Jogador 2024). Ordem importa: "hand crossbow" antes de "crossbow".
const ARMA_MAESTRIA = [
  [/hand crossbow|besta de m[aã]o/i, "vex"], [/light crossbow|besta leve/i, "slow"], [/heavy crossbow|besta pesada/i, "push"],
  [/longbow|arco longo/i, "slow"], [/shortbow|arco curto/i, "vex"], [/blowgun|zarabatana/i, "vex"], [/sling|funda/i, "slow"], [/dart|dardo/i, "vex"],
  [/greatclub|clava grande/i, "push"], [/club|clava/i, "slow"], [/dagger|adaga/i, "nick"], [/handaxe|machadinha|machete/i, "vex"], [/javelin|azagaia|dardo de arremesso/i, "slow"],
  [/light hammer|martelo leve/i, "nick"], [/mace|ma[cç]a/i, "sap"], [/quarterstaff|bord[aã]o|cajado/i, "topple"], [/sickle|foice curta|foicinha/i, "nick"], [/spear|lan[cç]a(?! de)/i, "sap"],
  [/battleaxe|machado de batalha/i, "topple"], [/flail|mangual/i, "sap"], [/glaive|glaive/i, "graze"], [/greataxe|machado grande/i, "cleave"], [/greatsword|espada grande|montante/i, "graze"],
  [/halberd|alabarda/i, "cleave"], [/lance|lan[cç]a de montaria/i, "topple"], [/longsword|espada longa/i, "sap"], [/maul|malho/i, "topple"], [/morningstar|estrela da manh[aã]/i, "sap"],
  [/pike|pique/i, "push"], [/rapier|rapieira|florete/i, "vex"], [/double.?bladed scimitar|cimitarra de l[aâ]mina dupla/i, "graze"], [/scimitar|cimitarra/i, "nick"],
  [/shortsword|espada curta/i, "vex"], [/trident|tridente/i, "topple"], [/warhammer|martelo de guerra/i, "push"], [/war ?pick|picareta de guerra/i, "sap"], [/whip|chicote/i, "slow"],
  [/musket|mosquete/i, "slow"], [/pistol|pistola/i, "vex"],
];
const MAESTRIA_KEY = "dicecloud-roller/maestria"; // { [idDaFicha]: [armas escolhidas] }
const baseArma = (nome) => String(nome || "").replace(/^.*? - /, "").replace(/\(.*?\)|\+\d+/g, "").trim();
const maestriaDaArma = (nome) => ARMA_MAESTRIA.find(([re]) => re.test(baseArma(nome)))?.[1] || null;
/** Quantas maestrias a classe dá (2024): Guerreiro 3/4/5/6, Bárbaro 2/3/4, Paladino, Patrulheiro e Ladino 2. */
function qtdMaestrias(s) {
  let n = 0;
  for (const c of s?.classes || []) {
    const l = c.level || 0;
    if (/fighter|guerreiro/i.test(c.name)) n += l >= 16 ? 6 : l >= 10 ? 5 : l >= 4 ? 4 : 3;
    else if (/barbarian|b[aá]rbaro/i.test(c.name)) n += l >= 10 ? 4 : l >= 4 ? 3 : 2;
    else if (/paladin|ranger|patrulheiro|rogue|ladino/i.test(c.name)) n += 2;
  }
  return n;
}
/** Armas que o personagem tem (equipadas primeiro), uma por nome. */
function armasComMaestria(s) {
  const vistas = new Map();
  // Fichas do criador anotam as escolhas em "Tipos escolhidos: Adaga (…) e Dardo (…)": valem mesmo sem a arma no inventário.
  const texto = s.features.map((f) => `${f.summary}\n${f.description}`.match(/Tipos escolhidos:\s*([^\n]+)/i)?.[1]).find(Boolean) || "";
  for (const parte of texto.replace(/\([^)]*\)/g, "").split(/,|\se\s|\./)) {
    const b = parte.trim();
    if (b && maestriaDaArma(b)) vistas.set(tr(b).toLowerCase(), b);
  }
  for (const a of [...s.actions, ...s.items.flatMap((i) => i.actions)]) {
    if (a.attackBonus == null) continue;
    const b = baseArma(a.name);
    if (b && maestriaDaArma(a.name) && !vistas.has(b.toLowerCase())) { vistas.delete(tr(b).toLowerCase()); vistas.set(b.toLowerCase(), b); }
  }
  return [...vistas.values()];
}
let maestriaSala = {};
function maestriasEscolhidas(s) {
  const n = qtdMaestrias(s);
  if (!n) return [];
  const salvas = maestriaSala[extractCreatureId(config.link)] || store.get(MAESTRIA_KEY, {})[extractCreatureId(config.link)];
  const armas = armasComMaestria(s);
  return (salvas || armas).filter((x) => armas.some((a) => a.toLowerCase() === x.toLowerCase())).slice(0, n);
}
async function salvarMaestrias(lista) {
  const ficha = extractCreatureId(config.link);
  maestriaSala = { ...maestriaSala, [ficha]: lista };
  store.set(MAESTRIA_KEY, { ...store.get(MAESTRIA_KEY, {}), [ficha]: lista });
  render();
  if (OBR.isAvailable) {
    const atual = (await OBR.room.getMetadata())[MAESTRIA_KEY] || {};
    await OBR.room.setMetadata({ [MAESTRIA_KEY]: { ...atual, [ficha]: lista } });
  }
}
const maestriaDe = (a) => {
  if (!sheet || a.attackBonus == null) return null;
  if (ehLaminaPsi(a)) return "vex"; // vem da subclasse, não conta no limite de armas
  const b = baseArma(a.name).toLowerCase();
  return maestriasEscolhidas(sheet).some((x) => x.toLowerCase() === b) ? maestriaDaArma(a.name) : null;
};
let editandoMaestria = false;
function maestriaCard(s) {
  const n = qtdMaestrias(s);
  if (!n) return null;
  const esc = maestriasEscolhidas(s);
  const armas = armasComMaestria(s);
  const rot = (arma) => { const m = maestriaDaArma(arma); return `${tr(arma)}: ${MAESTRIAS[m][0]} (${m[0].toUpperCase() + m.slice(1)})`; };
  return el("div", { class: "card smite" },
    el("b", { text: `⚔️ Maestria em armas (${esc.length}/${n})` }),
    ...(editandoMaestria
      ? [el("p", { class: "desc", text: `Escolha até ${n}. Pode trocar uma arma a cada descanso longo.` }),
        ...armas.map((arma) => {
          const on = esc.some((x) => x.toLowerCase() === arma.toLowerCase());
          return el("div", { class: "linha" }, el("span", { class: "desc", text: rot(arma) }),
            el("button", { class: on ? "chip-btn heal" : "chip-btn", text: on ? "✓ escolhida" : "Escolher", disabled: !on && esc.length >= n,
              onclick: () => salvarMaestrias(on ? esc.filter((x) => x.toLowerCase() !== arma.toLowerCase()) : [...esc, arma]) }));
        }),
        el("button", { class: "use-btn", text: "Pronto", onclick: () => { editandoMaestria = false; render(); } })]
      : [...esc.map((arma) => el("p", { class: "desc", text: `${rot(arma)} · ${MAESTRIAS[maestriaDaArma(arma)][1]}` })),
        el("button", { class: "chip-btn", text: "Trocar armas", onclick: () => { editandoMaestria = true; render(); } })]));
}
/** Mod. de atributo da arma: à distância usa Des; acuidade, o maior entre For e Des; senão For. */
function modDaArma(a) {
  const mod = (re) => sheet.abilities.find((x) => re.test(x.key || x.name))?.mod ?? 0;
  const forc = mod(/^str|^for/i), des = mod(/^dex|^des/i);
  const nome = baseArma(a.name);
  if (/bow|crossbow|sling|blowgun|dart|arco|besta|funda|zarabatana|dardo/i.test(nome)) return des;
  if (a.psi || /rapier|dagger|scimitar|shortsword|whip|rapieira|adaga|cimitarra|espada curta|chicote|psychic blade|l[aâ]mina ps[ií]quica/i.test(nome)) return Math.max(forc, des);
  return forc;
}
async function aplicarMaestria(a, acertou) {
  const m = maestriaDe(a);
  if (!m) return;
  const [nome, regra] = MAESTRIAS[m];
  const prof = sheet.modifiers.find((x) => /proficiency/i.test(x.key || x.name))?.value || 2;
  const alvo = (await alvosAtuais())[0];
  const nomeAlvo = alvo?.text?.plainText?.trim() || alvo?.name || "";
  if (!acertou) {
    if (m !== "graze") return;
    const dano = modDaArma(a);
    if (dano <= 0) return;
    const tipo = a.damages.find((d) => d.damageType && d.damageType !== "healing")?.damageType || "";
    setStatus(`Maestria ${nome}: mesmo errando, ${dano} de dano ${damagePt(tipo)}.`);
    return publish({ kind: "resultado", res: "dano", label: `${tr(a.name)}: ${nome} (maestria, errou)`, sub: `${dano} ${damagePt(tipo)}`, total: dano, cura: false });
  }
  if (m === "graze" || m === "nick") return;
  let texto = regra.replace(/^No acerto( com dano)?: /, "");
  if (m === "topple") texto = `${nomeAlvo || "O alvo"} faz resistência de Constituição CD ${8 + modDaArma(a) + prof} ou cai Caído.`;
  if (m === "vex") {
    buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Irritar");
    buffsAtivos.push({ nome: "Irritar", ...prazo(6), vantagem: true, umaVez: true, qualquerAtaque: true, alvo: alvo ? { id: alvo.id, nome: nomeAlvo } : null });
    render();
  }
  setStatus(`Maestria ${nome}: ${texto}`);
  await announce(`${nome} (maestria)`, [tr(a.name), nomeAlvo && `em ${nomeAlvo}`], texto);
}

// ---------- Concentração ----------
// Qualquer magia de concentração conjurada aqui vira a concentração atual (a anterior acaba). Dano na vida pede
// o teste de Constituição sozinho (CD 10 ou metade do dano, até 30); falhar, cair a 0 PV ou entrar em Fúria encerra.
const CONC_KEY = "dicecloud-roller/concentracao"; // { [idDaFicha]: { nome, desde, status?, ids? } }
let concTodas = store.get(CONC_KEY, {});
const concAtual = () => concTodas[extractCreatureId(config.link) || "?"] || null;
const salvarConc = (v) => { concTodas = { ...concTodas, [extractCreatureId(config.link) || "?"]: v }; store.set(CONC_KEY, concTodas); };
async function statusNoMeuToken(acao, status) {
  if (!OBR.isAvailable) return;
  const eu = await meuToken([]).catch(() => null);
  if (eu) await OBR.broadcast.sendMessage(CANAL_STATUS, { [acao]: status, ids: [eu.id], de: sheet?.name || "", magia: "Concentração", silencioso: true }, { destination: "ALL" }).catch(() => {});
}
function iniciarConcentracao(sp) {
  const nome = tr(sp.name);
  const antes = concAtual();
  if (antes && antes.nome !== nome) encerrarConcentracao(`trocou por ${nome}`, { semStatus: true });
  // Efeitos de concentração de outra magia (Bênção, Marca do Caçador…) acabam junto.
  const novo = buffDe(sp.name)?.nome;
  buffsAtivos = buffsAtivos.filter((x) => !x.conc || x.de || x.nome === novo);
  salvarConc({ nome, orig: sp.name, desde: Date.now() });
  statusNoMeuToken("add", "concentrando");
  render();
}
function encerrarConcentracao(motivo = "", { semStatus = false } = {}) {
  const c = concAtual();
  if (!c) return;
  salvarConc(null);
  buffsAtivos = buffsAtivos.filter((x) => !x.conc || x.de);
  if (!semStatus) statusNoMeuToken("remove", "concentrando");
  // Área desenhada no mapa por essa magia (Escuridão, Teia, Névoa…): apaga.
  if (OBR.isAvailable && c.orig) OBR.scene.items.getItems((i) => i.metadata?.["dicecloud-roller/area"]?.nome === c.orig && i.metadata["dicecloud-roller/area"].de === (sheet?.name || ""))
    .then((its) => its.length && OBR.scene.items.deleteItems(its.map((i) => i.id))).catch(() => {});
  // Status que essa magia pôs em outros tokens (Bênção, Perdição): tira também.
  if (c.status && c.ids?.length && OBR.isAvailable) OBR.broadcast.sendMessage(CANAL_STATUS, { remove: c.status, ids: c.ids, de: sheet?.name || "", magia: c.nome }, { destination: "ALL" }).catch(() => {});
  announce(`perde a concentração em ${c.nome}`, [motivo], "").catch(() => {});
  setStatus(`Concentração em ${c.nome} acabou${motivo ? `: ${motivo}` : ""}.`);
  render();
}
let danoConc = 0, timerConc = null;
/** Junta o dano dos cliques (−1, −5…) e, 2 s depois do último, rola o teste de concentração. */
function danoNaConcentracao(n) {
  if (!concAtual() || n <= 0) return;
  danoConc += n;
  clearTimeout(timerConc);
  setStatus(`Concentração em ${concAtual().nome}: teste de Constituição em instantes (dano ${danoConc}).`);
  timerConc = setTimeout(testeConcentracao, 2000);
}
async function testeConcentracao() {
  const c = concAtual();
  const dano = danoConc;
  danoConc = 0;
  if (!c || !dano) return;
  if (busy) { danoConc = dano; timerConc = setTimeout(testeConcentracao, 1500); return; }
  const cd = Math.min(30, Math.max(10, Math.floor(dano / 2)));
  const save = comForma(sheet).saves.find((x) => /^con/i.test(x.key || x.name));
  const conjGuerra = temTraco(sheet, /war caster|conjurador de guerra/i);
  const b = buffsValidos().filter((x) => x.dado && x.salva);
  const r = await rollCheck(`Resistência de Constituição (concentração em ${c.nome}, CD ${cd})${conjGuerra ? " + Conjurador de Guerra" : ""}${b.length ? " + " + b.map((x) => x.nome).join(", ") : ""}`,
    save?.mod ?? 0, conjGuerra ? 1 : save?.advantage || 0, b.map((x) => "+" + x.dado).join(""), { semSeletor: true });
  if (!r || typeof r.total !== "number") return;
  if (constelacao() === "Dragão" && r.natural < 10) r.total += 10 - r.natural; // Forma Estrelada: 9 ou menos vira 10
  if (r.total >= cd) setStatus(`Manteve a concentração em ${c.nome} (${r.total} contra CD ${cd}).`);
  else encerrarConcentracao(`falhou no teste (${r.total} contra CD ${cd})`);
}
function concentracaoCard() {
  const c = concAtual();
  if (!c) return null;
  return el("div", { class: "card smite armada" },
    el("div", { class: "linha" },
      el("span", { class: "desc", text: `🔮 Concentrando em ${c.nome} desde ${new Date(c.desde).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Dano pede teste de Constituição sozinho.` }),
      el("button", { class: "chip-btn", text: "Encerrar", onclick: () => encerrarConcentracao("encerrou") })));
}

// ---------- Bárbaro (regra de 2024): Fúria, Ataque Descuidado, Frenesi (Berserker), Atacante Selvagem, Rede ----------
// O estado fica salvo no navegador (fechar o painel não apaga a Fúria). "Uma vez por turno" zera quando começa o seu
// turno no combate da Mesa do Mestre; fora de combate, vale por 20 segundos.
const BARB_KEY = "dicecloud-roller/barbaro"; // { [idDaFicha]: { furia, descuidado, inicioTurno, chaveTurno, turno: { frenesi, selvagem } } }
const RE_FURIA = /^(rage|f[uú]ria)$/i;
const RE_DESCUIDADO = /^(reckless attack|ataque descuidado|ataque imprudente)$/i;
const RE_REDE = /^(net|rede)\b|\brede de la[cç]ar\b/i;
const RE_DESARMADO = /unarmed|desarmad|\bsoco\b|punch/i;
const nivelBarbaro = (s) => s?.classes.find((c) => /barbarian|b[aá]rbaro/i.test(c.name))?.level || 0;
const bonusFuria = (s) => { const n = nivelBarbaro(s); return n >= 16 ? 4 : n >= 9 ? 3 : n ? 2 : 0; };
const temTraco = (s, re) => !!s?.features.some((f) => re.test(String(f.name || "").trim()));
const temFrenesi = (s) => temTraco(s, /^(frenzy|frenesi)$/i);
const temSelvagem = (s) => temTraco(s, /^(savage attacker|atacante selvagem)$/i);
const temBriguento = (s) => temTraco(s, /^(tavern brawler|briguento de taverna)$/i);
const recursoFuria = (s) => s?.resources.find((r) => /rage/i.test(r.key || "") || /^(rages?|f[uú]rias?)$/i.test(r.name));
let barb = store.get(BARB_KEY, {});
const eb = () => (barb[extractCreatureId(config.link) || "?"] ||= { furia: 0, descuidado: 0, inicioTurno: 0, chaveTurno: "", turno: {} });
const salvarBarb = () => store.set(BARB_KEY, barb);
// Teste de crítico: simula Fúria + Descuidado com Frenesi e Atacante Selvagem livres, sem mexer no estado da ficha.
let modoTeste = false;
const furiaAtiva = () => nivelBarbaro(sheet) > 0 && (modoTeste || vivo(eb().furiaP));
const descuidadoAtivo = () => nivelBarbaro(sheet) > 0 && (modoTeste || eb().descuidado > Date.now());
/** Rola o dano de um acerto crítico da 1ª arma de Força, como se estivesse em Fúria com Ataque Descuidado. Tudo sai marcado como TESTE. */
async function testarCritico(s) {
  const a = s.actions.find((x) => x.attackBonus != null && x.damages?.some((d) => d.notation) && usaForca(x) && !/segunda m[aã]o|off.?hand/i.test(x.name));
  if (!a || busy) return setStatus("Nenhuma arma de Força para testar.", true);
  busy = true; modoTeste = true;
  try {
    await publish({ label: `🧪 TESTE de crítico: ${tr(a.name)} em Fúria + Ataque Descuidado (não gasta nada, não aplica dano)`, total: 20, detail: "20 natural simulado", nat: 20 });
    await rolarDanos(a, { critico: true, semAlvo: true });
  } finally { modoTeste = false; busy = false; render(); }
}
let emCombate = false;
// ---------- Tempo de jogo: em combate as durações contam em rodadas (1 rodada = 6 s, então 1 min = 10 rodadas) ----------
const SEG_RODADA = 6;
let rodadaMesa = 0;
/** Prazo de um efeito que dura `seg` segundos de jogo. Em combate guarda a rodada em que ele acaba. */
// Fora de combate não há rodadas: o relógio vale, com pelo menos 1 minuto para dar tempo de rolar.
const prazo = (seg) => ({ ate: Date.now() + Math.max(seg, 60) * 1000, rod: emCombate ? rodadaMesa + Math.max(1, Math.ceil(seg / SEG_RODADA)) : null });
const vivo = (p) => !!p && (emCombate && p.rod != null ? rodadaMesa < p.rod : p.ate > Date.now());
const textoPrazo = (p) => !p ? "" : emCombate && p.rod != null ? (p.rod - rodadaMesa <= 1 ? "acaba nesta rodada" : `mais ${p.rod - rodadaMesa} rodadas`) : `até ${hora(p.ate)}`;
/** Entrou no combate: o que falta no relógio vira rodadas. Saiu: as rodadas que faltam voltam para o relógio (6 s cada). */
function ajustarPrazos(entrou) {
  const conv = (p) => {
    if (!p) return;
    if (entrou && p.rod == null && p.ate > Date.now()) p.rod = rodadaMesa + Math.max(1, Math.ceil((p.ate - Date.now()) / (SEG_RODADA * 1000)));
    else if (!entrou && p.rod != null) { p.ate = Date.now() + Math.max(0, p.rod - rodadaMesa) * SEG_RODADA * 1000; p.rod = null; }
  };
  buffsAtivos.forEach(conv);
  if (sheet && nivelBarbaro(sheet)) { conv(eb().furiaP); salvarBarb(); }
}
// Em combate: vale do começo do meu turno; se a Mesa não reconhecer o turno, ao menos zera a cada rodada nova.
const usadoNoTurno = (k) => { if (modoTeste) return false; const t = eb().turno[k] || 0; return emCombate ? t > Math.max(eb().inicioTurno || 0, eb().inicioRodada || 0) : Date.now() - t < 20000; };
const marcarTurno = (k) => { if (modoTeste) return; eb().turno[k] = Date.now(); salvarBarb(); };
const hora = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const RE_LONGE = /bow|crossbow|sling|blowgun|dart|arco|besta|funda|zarabatana|dardo/i;
/** O ataque usa Força? (corpo a corpo sem acuidade, arremesso de arma de Força, soco; acuidade quando a Força é maior) */
function usaForca(a) {
  if (!sheet || a.attackBonus == null && !a.damages?.length) return false;
  if (RE_DESARMADO.test(a.name)) return true;
  if (RE_LONGE.test(baseArma(a.name))) return false;
  const forc = sheet.abilities.find((x) => /^str|^for/i.test(x.key || x.name))?.mod ?? 0;
  return modDaArma(a) === forc;
}

async function entrarEmFuria(a) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (furiaAtiva()) return setStatus("Você já está em Fúria.");
  const r = recursoFuria(sheet);
  if (r && poolValue(r) <= 0) return setStatus("Sem usos de Fúria: voltam no descanso longo (1 volta no curto).", true);
  const b = bonusFuria(sheet);
  await useAndRoll(a, "entra em Fúria", ["Ação bônus", `+${b} de dano com Força`, "resistência a contundente, perfurante e cortante"], "");
  eb().furiaP = prazo(600); // até 10 minutos de jogo = 100 rodadas (na regra de 2024, mantida a cada turno)
  salvarBarb();
  if (concAtual()) encerrarConcentracao("entrou em Fúria");
  setStatus(`Fúria ativa: +${b} de dano nos ataques com Força, metade do dano contundente, perfurante e cortante, vantagem em Força.`);
  render();
}
function encerrarFuria(motivo = "") {
  eb().furiaP = null;
  salvarBarb();
  announce("sai da Fúria", [motivo], "").catch(() => {});
  render();
}
async function ativarDescuidado(a) {
  eb().descuidado = Date.now() + (emCombate ? 30 * 60000 : 60000); // em combate, acaba no começo do seu próximo turno
  eb().turno.frenesi = 0; eb().turno.selvagem = 0; // Descuidado só se usa no começo do turno: zera o "1 vez por turno"
  salvarBarb();
  efeitoDe(a, false).catch(() => {});
  await announce("ataca de forma descuidada", ["Ataque Descuidado", "vantagem nos ataques com Força", "ataques contra ela com vantagem"], "");
  setStatus(`Ataque Descuidado: vantagem nos ataques com Força neste turno${furiaAtiva() && temFrenesi(sheet) ? `; o 1º acerto soma Frenesi (+${bonusFuria(sheet)}d6)` : ""}.`);
  render();
}
function comecoDoMeuTurno() {
  const e = eb();
  e.inicioTurno = Date.now();
  const avisos = [];
  if (e.descuidado) { e.descuidado = 0; avisos.push("Ataque Descuidado acabou"); }
  salvarBarb();
  if (furiaAtiva()) avisos.push("Fúria: ataque, force uma resistência ou use uma ação bônus neste turno para mantê-la");
  if (avisos.length) setStatus(`Seu turno. ${avisos.join(". ")}.`);
  render();
}
/** Combate da Mesa do Mestre: descobre quando começa o turno deste personagem. */
const normNome = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/** "Thalira", "Thalira Corda-De-Aço (Owlbear)" e "Thalira Corda-de-Aço" são a mesma: compara sem acento, parênteses e pelo primeiro nome. */
function mesmoPersonagem(nome) {
  const a = normNome(nome), b = normNome(sheet?.name);
  if (!a || !b) return false;
  return a === b || a.startsWith(b) || b.startsWith(a) || a.split(" ")[0] === b.split(" ")[0];
}
async function aoMudarCombateMesa(meta) {
  const c = meta?.["mesa-do-mestre/combate"];
  const vez = (x) => `${!!x?.ativo}:${x?.rodada}`, mudouVez = vez(c) !== vez(combateMesa);
  combateMesa = c || null;
  if (mudouVez && surpresaManual) { surpresaManual = false; if (sheet) render(); } // rodada nova: volta ao automático
  const antes = emCombate, rodAntes = rodadaMesa;
  const agora = !!c?.ativo;
  if (antes && !agora) ajustarPrazos(false); // usa a rodada em que o combate acabou
  emCombate = agora;
  rodadaMesa = agora ? Number(c.rodada) || 1 : 0;
  if (!antes && agora) ajustarPrazos(true);
  if (sheet && (antes !== agora || rodAntes !== rodadaMesa)) render();
  if (!emCombate || !sheet || !nivelBarbaro(sheet)) return;
  const e = eb();
  const rodada = `${c.rodada}`;
  if (!antes || e.rodadaVista !== rodada) { e.rodadaVista = rodada; e.inicioRodada = Date.now(); salvarBarb(); }
  const atual = c.ordem?.find((x) => x.k === c.atual);
  if (!atual) return;
  const chave = `${c.rodada}:${c.atual}`;
  if (e.chaveTurno === chave) return;
  let meu = (config.tokenId && atual.itemId === config.tokenId) || mesmoPersonagem(atual.nome);
  if (!meu && atual.itemId && OBR.isAvailable) {
    // A linha do combate pode ter outro nome (ex.: ficha de monstro ligada por engano): confere o nome do token.
    const [it] = await OBR.scene.items.getItems([atual.itemId]).catch(() => []);
    meu = !!it && (mesmoPersonagem(it.name) || mesmoPersonagem(it.text?.plainText));
  }
  if (!meu || eb().chaveTurno === chave) return;
  eb().chaveTurno = chave;
  comecoDoMeuTurno();
}

function barbaroCard(s) {
  const nb = nivelBarbaro(s);
  if (!nb) return null;
  const b = bonusFuria(s);
  const rageAcao = s.actions.find((x) => RE_FURIA.test(x.name));
  const descAcao = s.actions.find((x) => RE_DESCUIDADO.test(x.name));
  const r = recursoFuria(s);
  const furia = furiaAtiva(), desc = descuidadoAtivo();
  const linhas = [];
  linhas.push(el("div", { class: "linha" },
    el("span", { class: "desc", text: furia
      ? `🔥 Em Fúria (${textoPrazo(eb().furiaP)}): +${b} de dano com Força, ½ dano contundente/perfurante/cortante, vantagem em Força.`
      : `🔥 Fúria${r ? ` (${poolValue(r)}/${r.total})` : ""}: ação bônus. +${b} de dano com Força e resistência física.` }),
    furia ? el("button", { class: "chip-btn", text: "Encerrar", onclick: () => encerrarFuria() })
      : rageAcao && el("button", { class: "use-btn", text: "Entrar", disabled: !!(r && poolValue(r) <= 0), onclick: () => entrarEmFuria(rageAcao) })));
  if (descAcao) linhas.push(el("div", { class: "linha" },
    el("span", { class: "desc", text: desc
      ? "😤 Descuidado: vantagem nos ataques com Força; quem ataca você também tem vantagem (até o seu próximo turno)."
      : "😤 Ataque Descuidado: no 1º ataque do turno, vantagem nos ataques com Força." }),
    desc ? el("button", { class: "chip-btn", text: "Encerrar", onclick: () => { eb().descuidado = 0; salvarBarb(); render(); } })
      : el("button", { class: "use-btn", text: "Usar", onclick: () => ativarDescuidado(descAcao) })));
  if (temFrenesi(s)) linhas.push(el("p", { class: "desc", text: usadoNoTurno("frenesi")
    ? `⚡ Frenesi: já usado neste turno.`
    : furia && desc ? `⚡ Frenesi pronto: +${b}d6 no 1º acerto com Força deste turno (entra sozinho).` : `⚡ Frenesi (+${b}d6 no 1º acerto com Força): precisa de Fúria + Ataque Descuidado.` }));
  if (temSelvagem(s)) linhas.push(el("p", { class: "desc", text: usadoNoTurno("selvagem")
    ? "🎲 Atacante Selvagem: já usado neste turno."
    : "🎲 Atacante Selvagem: no 1º acerto com arma do turno, o dano rola 2 vezes e fica o maior (entra sozinho)." }));
  linhas.push(el("div", { class: "linha" }, el("span", { class: "desc", text: "🧪 Teste: rola um crítico simulado (Frenesi, Fúria, Atacante Selvagem) sem gastar nada." }),
    el("button", { class: "chip-btn", text: "Testar crítico", onclick: () => testarCritico(s) })));
  return el("div", { class: `card smite${furia ? " armada" : ""}` }, el("b", { text: `🪓 Bárbaro (${nb}º nível)` }), ...linhas);
}

const RE_PRIMITIVO = /^(acrobatics|intimidation|perception|stealth|survival)$/i;
function conhecimentoPrimitivo(k) {
  if (!furiaAtiva() || !RE_PRIMITIVO.test(k.key || "") || !temTraco(sheet, /^(primal knowledge|conhecimento primitivo)$/i)) return null;
  const modDe = (key) => sheet.abilities.find((x) => x.key === key)?.mod ?? 0;
  return { mod: modDe("strength") + (k.mod - modDe(k.ability)) };
}

// ---------- Mão inábil (luta com duas armas): ataque de ação bônus com arma leve, sem o modificador no dano ----------
const ARMA_LEVE = /club|clava|dagger|adaga|handaxe|machadinha|machete|light hammer|martelo leve|sickle|foice|scimitar|cimitarra|shortsword|espada curta|hand crossbow|besta de m[aã]o/i;
const RE_MAO_INABIL = /off.?hand|two.?weapon|segunda m[aã]o|m[aã]o in[aá]bil|duas armas/i;
const temEstiloDuasArmas = (s) => temTraco(s, /(two.?weapon fighting|combate com duas armas)$/i);
function podeMaoInabil(a) {
  if (!sheet || a.attackBonus == null || a.actionType === "bonus" || RE_MAO_INABIL.test(a.name)) return false;
  const b = baseArma(a.name);
  if (!ARMA_LEVE.test(b) || /greatclub|clava grande|double/i.test(b)) return false;
  // Se a ficha já tem a versão de segunda mão desta arma, usa a da ficha.
  return !sheet.actions.some((x) => x !== a && RE_MAO_INABIL.test(x.name) && baseArma(x.name).toLowerCase() === b.toLowerCase());
}
function ataqueMaoInabil(a) {
  const mod = modDaArma(a);
  const tirar = mod > 0 && !temEstiloDuasArmas(sheet);
  const i0 = a.damages.findIndex((d) => d.notation && d.damageType !== "healing");
  const damages = a.damages.map((d, i) => i === i0 && tirar ? { ...d, notation: String(d.notation).replace(/\s+/g, "").replace(new RegExp(`\\+${mod}(?!\\d)`), "") } : d);
  return { ...a, name: `${a.name} (mão inábil)`, actionType: "bonus", damages };
}

/** Dano recebido em Fúria: o físico cai pela metade. */
function danoNaFuriaLinha() {
  if (!furiaAtiva()) return null;
  const campo = el("input", { type: "number", min: "0", class: "moeda-qtd", placeholder: "dano", style: "width:4.5em" });
  const valor = () => Math.max(0, Math.floor(Number(campo.value) || 0));
  const levar = (n, txt) => { if (!n) return; hurt(n); setStatus(txt); campo.value = ""; };
  return el("div", { class: "linha furia-dano" }, el("span", { class: "desc", text: "🔥 Levei" }), campo,
    el("button", { class: "chip-btn hurt", text: "Físico (½)", title: "Contundente, perfurante ou cortante: metade, arredondando para baixo",
      onclick: () => { const n = valor(); levar(Math.floor(n / 2), `Fúria: ${n} de dano físico vira ${Math.floor(n / 2)}.`); } }),
    el("button", { class: "chip-btn hurt", text: "Outro", onclick: () => { const n = valor(); levar(n, `${n} de dano.`); } }));
}

/** Rede (2024): substitui um ataque; o alvo faz resistência de Destreza (CD 8 + Des + proficiência) ou fica Contido. */
async function usarRede(a) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  let alvo = (await alvosAtuais())[0];
  if (!alvo && OBR.isAvailable) alvo = (await escolherAlvos({ titulo: `${tr(a.name)}: em quem?`, max: 1, incluirEu: false, dica: "Uma criatura Grande ou menor a até 4,5 m." }))?.[0];
  if (!alvo && OBR.isAvailable) return setStatus(`${tr(a.name)}: selecione o alvo no mapa.`, true);
  const des = sheet.abilities.find((x) => /^dex|^des/i.test(x.key || x.name))?.mod ?? 0;
  const prof = sheet.modifiers.find((x) => /proficiency/i.test(x.key || x.name))?.value || 2;
  const cd = 8 + des + prof;
  const nome = alvo ? alvo.text?.plainText?.trim() || alvo.name : "";
  await announce(`lança ${tr(a.name)}${nome ? ` em ${nome}` : ""}`, ["substitui 1 ataque", `resistência de Destreza CD ${cd}`, "falhou: Contido"],
    "Contido até se soltar: ação com Atletismo (Força) CD 10, ou a rede levar 5 de dano cortante (CA 10). Só Grande ou menor.");
  efeitoDe(a, false).catch(() => {});
  if (alvo && OBR.isAvailable) {
    await OBR.broadcast.sendMessage(CANAL_RESISTENCIA, { acao: tr(a.name), cd, atr: ["DES"], cond: "contido", ids: [alvo.id], de: sheet?.name || "" }, { destination: "ALL" });
    setStatus(`${tr(a.name)}: CD ${cd} de Destreza. O mestre rola a resistência de ${nome}; se falhar, fica Contido (⛓️).`);
  } else setStatus(`${tr(a.name)}: o alvo faz resistência de Destreza CD ${cd} ou fica Contido.`);
}

// ---------- Munição: flechas, virotes e balas; cada disparo gasta 1 da munição escolhida ----------
const MUN_KEY = "dicecloud-roller/municao"; // { [tipo]: id do item escolhido }
let municaoSel = store.get(MUN_KEY, {});
const tipoMunicao = (nome) => /arrow|flecha/i.test(nome) ? "flecha" : /bolt|virote/i.test(nome) ? "virote" : /bullet|bala/i.test(nome) ? "bala" : /needle|agulha/i.test(nome) ? "agulha" : "";
const tipoDaArma = (nome) => /throw|arremess/i.test(nome) ? "" : /crossbow|besta/i.test(nome) ? "virote" : /bow|arco/i.test(nome) ? "flecha" : /sling|funda/i.test(nome) ? "bala" : /blowgun|zarabatana/i.test(nome) ? "agulha" : "";
const municoes = (s) => (s?.items || []).filter((i) => i.id && tipoMunicao(i.nomeBase || i.name) && !/quiver|aljava|case|estojo|pouch|bolsa/i.test(i.nomeBase || i.name));
const qtd = (i) => counter(i.id, i.quantity);
const bonusMunicao = (i) => Number((i?.nomeBase || i?.name || "").match(/\+(\d)/)?.[1] || 0);
function municaoDe(tipo) {
  const ops = municoes(sheet).filter((i) => tipoMunicao(i.nomeBase || i.name) === tipo);
  return ops.find((i) => i.id === municaoSel[tipo]) || ops.find((i) => !bonusMunicao(i) && qtd(i) > 0) || ops.find((i) => qtd(i) > 0) || ops[0] || null;
}
function municaoCard(s) {
  const ops = municoes(s);
  const temArma = s.actions.some((a) => tipoDaArma(a.name));
  if (!ops.length && !temArma) return null;
  return el("div", { class: "card smite" },
    el("b", { text: "🏹 Munição" }),
    ops.length ? null : el("p", { class: "desc", text: "Nenhuma flecha ou virote no inventário do DiceCloud." }),
    ops.map((i) => {
      const tipo = tipoMunicao(i.nomeBase || i.name);
      const usando = municaoDe(tipo) === i;
      const varias = ops.filter((o) => tipoMunicao(o.nomeBase || o.name) === tipo).length > 1;
      return el("div", { class: "linha" },
        el("span", { class: "desc", text: `${tr(i.nomeBase || i.name)}: ${qtd(i)}${usando && varias ? " · usando" : ""}` }),
        varias && !usando && el("button", { class: "chip-btn", text: "Usar estas", onclick: () => { municaoSel[tipo] = i.id; store.set(MUN_KEY, municaoSel); render(); } }),
        el("button", { class: "chip-btn", text: "−1", onclick: () => setCounter(i.id, "quantity", i.quantity, Math.max(0, qtd(i) - 1)) }),
        el("button", { class: "chip-btn heal", text: "+1", onclick: () => setCounter(i.id, "quantity", i.quantity, qtd(i) + 1) }));
    }));
}
/** Disparo com arco/besta/funda: gasta 1 da munição escolhida. Devolve o bônus mágico dela (+1 etc.). */
function gastarMunicao(a) {
  const tipo = tipoDaArma(a.name);
  if (!tipo) return 0;
  const m = municaoDe(tipo);
  if (!m) return 0;
  if (qtd(m) <= 0) { setTimeout(() => setStatus(`Sem ${tr(m.nomeBase || m.name)}! Ajuste a contagem na aba Combate.`, true), 3500); return 0; }
  setCounter(m.id, "quantity", m.quantity, qtd(m) - 1);
  return bonusMunicao(m);
}

// ---------- Tiro Arcano (Arqueiro Arcano): arma a opção, ela entra no próximo acerto com arco ----------
const ehTiroArcano = (a) => a.consumes?.some((c) => /arcaneshot/i.test(c.key));
const tirosArcanos = (s) => s.actions.filter(ehTiroArcano);
const recursoArcano = (s) => s.resources.find((r) => /arcaneshot/i.test(r.key || "") || /^arcane shots?$/i.test(r.name));
const RE_ARCO = /bow|arco/i;
let arcanoArmado = null; // a ação da opção escolhida
let arcanoPendente = null; // Flecha Agarradora: dano cortante se o alvo se mover
function tiroArcanoCard(s) {
  const ops = tirosArcanos(s);
  if (!ops.length) return null;
  const r = recursoArcano(s);
  const livres = r ? poolValue(r) : 0;
  const int = s.abilities?.find((x) => /^int/i.test(x.key || x.name))?.mod ?? 0;
  const prof = s.modifiers.find((m) => /proficiency/i.test(m.key || m.name))?.value || 2;
  const cd = 8 + prof + int;
  const desc = (a) => `${a.damages.map((d) => `${danoTexto(d)} ${damagePt(d.damageType)}`).join(" + ")}${/grasping|agarr/i.test(a.name) ? `, deslocamento −3 m; ${a.damages[0]?.amount || "2d6"} cortante se ele se mover` : /bursting|explos/i.test(a.name) ? " no alvo e em cada criatura a até 3 m dele" : ""}`;
  const out = [];
  if (arcanoArmado) out.push(el("div", { class: "card smite armada" },
    el("b", { text: `🏹 ${tr(arcanoArmado.name)}: armada` }),
    el("p", { class: "desc", text: `Entra no próximo acerto com arco (${desc(arcanoArmado)}). Gasta 1 Tiro Arcano só se acertar.` }),
    el("button", { class: "chip-btn", text: "Cancelar", onclick: () => { arcanoArmado = null; render(); } })));
  else out.push(el("div", { class: "card smite" },
    el("b", { text: `🏹 Tiro Arcano (${livres}/${r?.total ?? 0}) · CD ${cd}` }),
    el("p", { class: "desc", text: livres ? "Uma vez por turno, num acerto com arco. Arme a opção antes do ataque:" : "Sem usos: voltam no descanso curto ou longo." }),
    ops.map((a) => el("div", { class: "linha" },
      el("span", { class: "desc", text: `${tr(a.name)}: ${desc(a)}` }),
      el("button", { class: "use-btn", text: "Armar", disabled: !livres, onclick: () => { arcanoArmado = a; render(); } })))));
  const p = arcanoPendente;
  if (p && Date.now() - p.em < 60000 * 1) out.push(el("div", { class: "card smite armada" },
    el("b", { text: `🏹 ${p.nome} ${p.alvo ? `em ${p.alvo}` : "no alvo"}` }),
    el("p", { class: "desc", text: `Deslocamento −3 m por 1 minuto. Se ele se mover sem antes se soltar (ação: Atletismo CD ${cd}), leva ${p.dano} cortante.` }),
    el("div", { class: "linha" },
      el("button", { class: "use-btn", text: `Ele se moveu: ${p.dano} cortante`, onclick: async () => {
        const o = await rollDice(`${p.nome} (alvo se moveu, dano cortante)`, p.dano);
        if (o) await publish({ kind: "resultado", res: "dano", label: `${p.nome} (movimento)`, sub: `${o.total} cortante`, total: o.total, cura: false });
      } }),
      el("button", { class: "chip-btn", text: "Soltou-se / acabou", onclick: () => { arcanoPendente = null; render(); } }))));
  return out;
}
// ---------- Cavaleiro do Eco (Wildemount): o eco é um token na cena ----------
// O token (eco.js) guarda quem é o dono, então fechar o painel não perde o eco. O segundo plano faz ele sumir sozinho
// (0 PV, guerreiro incapacitado, mais de 9 m no fim do turno).
const RE_ECO_TROCA = /(swap|trocar).*\b(echo|eco)\b/i;
const RE_ECO_INVOCAR = /manifest(ar)? (o )?(echo|eco)\b/i;
const RE_ENCARNACAO = /unleash incarnation|desencadear (a )?encarna/i;
const nivelGuerreiro = (s) => s?.classes.find((c) => /fighter|guerreiro/i.test(c.name))?.level || 0;
const ehCavaleiroEco = (s) => nivelGuerreiro(s) >= 3 && [...s.features, ...s.actions, ...s.classes].some((x) => /echo knight|cavaleiro do eco/i.test(x.name || "") || RE_ECO_INVOCAR.test(x.name || ""));
const profDe = (s) => s?.modifiers.find((m) => /proficiency/i.test(m.key || m.name))?.value || 2 + Math.floor(((s?.level || 1) - 1) / 4);
const modDe = (s, k) => s?.abilities.find((x) => x.key === k)?.mod ?? 0;
let ecoToken = null; // o token do eco nesta cena
let ecoLonge = 0; // quadrados até o guerreiro
let origemEco = false; // os ataques com arma saem do eco?
const peloEco = (a) => origemEco && !!ecoToken && a.attackBonus != null;
/** Desencadear Encarnação sem contador na ficha: cria um local (mod. de Constituição por descanso longo, mínimo 1). */
function garantirEco(s, id) {
  if (!ehCavaleiroEco(s) || usosEncarnacao(s)) return;
  s.resources.push({ id: `local-eco-${id}`, key: "unleashIncarnation", name: "Unleash Incarnation", total: Math.max(1, modDe(s, "constitution")), damage: 0, reset: "longRest", ignoreUpper: false, ignoreLower: false, local: true });
}
/** Os usos podem estar num recurso ou na própria ação da ficha. */
function usosEncarnacao(s) {
  const r = s.resources.find((x) => RE_ENCARNACAO.test(x.name) || x.key === "unleashIncarnation");
  if (r) return { livres: poolValue(r), total: r.total, gastar: () => changePool(r, -1), recurso: r };
  const a = s.actions.find((x) => RE_ENCARNACAO.test(x.name) && x.usesTotal);
  return a ? { livres: usesLeft(a), total: a.usesTotal, gastar: () => setCounter(a.id, "usesUsed", a.usesUsed, counter(a.id, a.usesUsed) + 1) } : null;
}
let assinaturaEco = "";
/** Acha o eco desta ficha na cena e redesenha o cartão quando algo dele muda. */
async function lerEco(itens) {
  if (!OBR.isAvailable || !ehCavaleiroEco(sheet)) { ecoToken = null; return; }
  if (!itens) itens = (await OBR.scene.isReady()) ? await OBR.scene.items.getItems() : [];
  ecoToken = ecoDaFicha(itens, minhaFicha());
  const dono = ecoToken && itens.find((i) => i.id === ecoToken.metadata["dicecloud-roller/eco"].dono);
  ecoLonge = dono ? quadrados(dono.position, ecoToken.position, await OBR.scene.grid.getDpi()) : 0;
  if (!ecoToken) origemEco = false;
  const sig = ecoToken ? `${ecoToken.id}:${ecoLonge}` : "";
  if (sig !== assinaturaEco) { assinaturaEco = sig; if (tab === "acoes") render(); }
}
let ecoOcupado = false;
/** Uma coisa por vez com o eco (dois cliques seguidos não invocam dois nem trocam e destrocam). */
async function comEco(fn) {
  if (ecoOcupado) return;
  if (!OBR.isAvailable) return setStatus("O eco só funciona dentro do Owlbear.", true);
  ecoOcupado = true;
  try { await fn(); } catch (err) { setStatus(`Eco: ${err?.message || err}`, true); } finally { ecoOcupado = false; }
}
const manifestarEco = () => comEco(async () => {
  const eu = await meuToken([]);
  if (!eu) return setStatus("Não achei o seu token: dê a ele o nome do personagem ou vincule em Opções.", true);
  if ((eu.metadata?.["mesa-do-mestre/ficha"]?.cond || []).some((c) => /incapacitado|inconsciente|paralisado|petrificado|atordoado/.test(c))) return setStatus("Incapacitado: não dá para manifestar o eco.", true);
  const ca = 14 + profDe(sheet);
  const eco = await invocarEco({ dono: eu, ficha: minhaFicha(), de: sheet.name, ca });
  if (!eco) return setStatus("Não consegui criar o token do eco. Peça ao mestre para liberar a criação de personagens na sala ou abrir a sala com a extensão ativa.", true);
  await lerEco();
  brilho("misty_step.out", eco);
  await announce("manifesta o eco", ["Ação bônus", `CA ${ca}`, "1 PV"], "");
  setStatus("Eco no mapa: arraste até 9 m por turno, sem gastar ação.");
});
const trocarEco = () => comEco(async () => {
  const eu = await meuToken([]);
  if (!eu || !ecoToken) return setStatus("Manifeste o eco antes de trocar de lugar.", true);
  const eco = ecoToken;
  if (!(await trocarComEco(eu, eco))) return setStatus("Não consegui mover os tokens. O mestre precisa estar na sala ou liberar o seu token para você.", true);
  brilho("misty_step.out", eu); // os dois pontos de antes da troca, que são também os de depois
  brilho("misty_step.out", eco);
  await announce("troca de lugar com o eco", ["Ação bônus", "gasta 4,5 m de deslocamento"], "");
  setStatus("Trocou de lugar com o eco: gasta a ação bônus e 4,5 m do seu deslocamento.");
});
const sumirEco = (motivo) => comEco(async () => {
  if (ecoToken && !(await eliminarEco(ecoToken, motivo))) setStatus("Não consegui tirar o token do eco. Apague no mapa.", true);
});
const RE_NAO_CORPO = /bow|crossbow|sling|blowgun|dart|thrown|throwing|arremess|arco|besta|funda|zarabatana|dardo/i;
const armasCorpo = (s) => s.actions.filter((a) => a.attackBonus != null && !RE_NAO_CORPO.test(a.name));
/** Um ataque corpo a corpo a mais, a partir do eco, dentro da ação de Ataque. */
async function desencadear(arma) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (!ecoToken) return setStatus("Manifeste o eco antes de Desencadear Encarnação.", true);
  const usos = usosEncarnacao(sheet);
  if (!usos || usos.livres <= 0) return setStatus("Sem usos de Desencadear Encarnação: voltam no descanso longo.", true);
  const armas = armasCorpo(sheet);
  arma ||= armas.length === 1 ? armas[0] : null;
  if (!arma) return setStatus(armas.length ? "Escolha a arma no cartão 👥 Eco." : "Nenhuma arma corpo a corpo equipada.", true);
  usos.gastar();
  brilho("generic.explosion.blue1", ecoToken);
  const antes = origemEco;
  origemEco = true;
  try { await useAndRoll(arma, "desencadeia a encarnação do eco", [tr(arma.name), "ataque extra"], ""); } finally { origemEco = antes; render(); }
}
function ecoCard(s) {
  if (!ehCavaleiroEco(s)) return null;
  const usos = usosEncarnacao(s);
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes);
  if (!ecoToken) return el("div", { class: "card smite" }, el("b", { text: "👥 Eco" }),
    linha(`Ação bônus: o token "Eco" aparece ao seu lado (CA ${14 + profDe(s)}, 1 PV).`, el("button", { class: "use-btn", text: "Manifestar", onclick: manifestarEco })),
    usos?.recurso && el("p", { class: "desc", text: `Desencadear Encarnação: ${usos.livres}/${usos.total}` }));
  const metros = (ecoLonge * 1.5).toLocaleString("pt-BR");
  const longe = ecoLonge > ALCANCE_ECO;
  return el("div", { class: "card smite armada" },
    el("b", { text: `👥 Eco ativo · a ${metros} m · CA ${14 + profDe(s)}` }),
    longe && el("p", { class: "desc", text: "⚠ A mais de 9 m: se terminar o turno assim, o eco some." }),
    linha("Trocar de lugar: ação bônus e 4,5 m de deslocamento.",
      el("button", { class: "use-btn", text: "Trocar", onclick: trocarEco })),
    linha("Seus ataques com arma saem de:",
      el("button", { class: `chip-btn${origemEco ? "" : " heal"}`, text: `${origemEco ? "" : "✓ "}Você`, onclick: () => { origemEco = false; render(); } }),
      el("button", { class: `chip-btn${origemEco ? " heal" : ""}`, text: `${origemEco ? "✓ " : ""}Eco`, title: "Vale também para o ataque de oportunidade quando alguém sai de perto do eco", onclick: () => { origemEco = true; render(); } })),
    usos && linha(`Desencadear Encarnação (${usos.livres}/${usos.total}): na ação de Ataque, um golpe a mais pelo eco.`,
      ...armasCorpo(s).map((a) => el("button", { class: "chip-btn", text: tr(a.name), disabled: usos.livres <= 0, onclick: () => desencadear(a) }))),
    linha("Arraste o eco até 9 m por turno, sem ação.", el("button", { class: "chip-btn", text: "Dispensar", onclick: () => sumirEco("dispensou (ação bônus)") })));
}

// ---------- Lâmina da Alma (ladino, 2024): lâminas psíquicas, reforço de perícia e sussurros ----------
const RE_LAMINA_PSI = /psychic blade|l[aâ]mina ps[ií]quica/i;
const RE_SUSSURROS = /psychic whispers|sussurros ps[ií]quicos/i;
const RE_REFORCO = /psi-?bolstered knack|refor[cç]o psi[oô]nico/i;
const ehLaminaPsi = (a) => a.attackBonus != null && (a.psi || RE_LAMINA_PSI.test(a.name)); // psi: marcado por garantirPsi, para nomes próprios
/** O jogador pode rebatizar as lâminas na ficha: vale o título em negrito do poder que dá 1d6 psíquico ("" = nome do livro). */
function nomeDasLaminas(s) {
  for (const f of s.features) for (const [, nome, corpo] of `${f.summary}\n${f.description}`.matchAll(/\*\*([^*]+?)[.:]?\*\*([^*]*)/g)) {
    if (/1?d6[^.]*(ps[ií]quic|psychic)/i.test(corpo)) return RE_LAMINA_PSI.test(nome) || /l[aâ]minas ps[ií]quicas/i.test(nome) ? "" : nome.trim();
  }
  return "";
}
const ehLaminaDaAlma = (s) => nivelLadino(s) >= 3 && [...s.features, ...s.actions, ...s.classes].some((x) => /soulknife|l[aâ]mina da alma|psychic blades?|l[aâ]minas? ps[ií]quicas?/i.test(x.name || ""));
const recursoPsi = (s) => (ehLaminaDaAlma(s) && s.resources.find((r) => /psionic|psychic energy|psi[oô]nic/i.test(`${r.key} ${r.name}`))) || null;
const recursoSussurro = (s) => s.resources.find((r) => r.key === "psychicWhispersFree");
/** Tabela do ladino: tamanho e quantidade dos dados psiônicos por nível. */
function dadosPsi(s) {
  const n = nivelLadino(s);
  const [dado, total] = n >= 17 ? ["d12", 12] : n >= 13 ? ["d10", 10] : n >= 11 ? ["d10", 8] : n >= 9 ? ["d8", 8] : n >= 5 ? ["d8", 6] : ["d6", 4];
  return { dado, total };
}
/** Todo ladino: Ação Ardilosa (nível 2), Mira Firme se a ficha citar, e golpe desarmado. */
function garantirLadino(s, id) {
  if (!nivelLadino(s)) return;
  // Ação Ardilosa e Mira Firme às vezes vêm só como texto (fichas do criador): viram ações.
  const acaoLocal = (re, chave, name, sempre = false) => {
    const f = s.features.find((x) => re.test(x.name));
    if ((f || sempre) && !s.actions.some((x) => re.test(x.name))) s.actions.push({ id: `local-${chave}-${id}`, usesUsed: 0, reset: "", consumes: [], name, actionType: "bonus", summary: f?.summary || "", description: f?.description || "", usesTotal: 0, attackBonus: null, damages: [] });
  };
  acaoLocal(RE_ARDILOSA, "ardilosa", "Cunning Action", nivelLadino(s) >= 2);
  acaoLocal(RE_MIRA, "mira", "Steady Aim");
  if (!s.actions.some((a) => RE_DESARMADO.test(a.name))) {
    const forca = modDe(s, "strength"), dano = Math.max(0, 1 + forca);
    s.actions.push({ id: `local-desarmado-${id}`, usesUsed: 0, reset: "", consumes: [], name: "Unarmed Strike", actionType: "attack", summary: `Dano fixo de 1 + Força. No lugar do dano, pode agarrar ou empurrar: o alvo resiste com Força ou Destreza, CD ${8 + forca + profDe(s)}.`, description: "", usesTotal: 0, semFurtivo: true,
      attackBonus: forca + profDe(s), damages: [{ amount: String(dano), notation: null, fixo: dano, damageType: "bludgeoning" }] });
  }
}
/** Completa o que a ficha não tiver: os dados, o 1º sussurro grátis e as duas lâminas. */
function garantirPsi(s, id) {
  garantirLadino(s, id);
  if (!ehLaminaDaAlma(s)) return;
  const local = (chave, name, total) => s.resources.push({ id: `local-${chave}-${id}`, key: chave, name, total, damage: 0, reset: "longRest", ignoreUpper: false, ignoreLower: false, local: true });
  if (!recursoPsi(s)) local("psionicEnergyDice", "Psionic Energy Dice", dadosPsi(s).total);
  if (!recursoSussurro(s)) local("psychicWhispersFree", "Psychic Whispers (free)", 1);
  const proprio = nomeDasLaminas(s);
  const nomeDe = (bonus) => (proprio ? `${proprio}${bonus ? " (ação bônus)" : ""}` : bonus ? "Psychic Blade (second blade)" : "Psychic Blade");
  for (const a of s.actions) {
    if (a.attackBonus == null || !(RE_LAMINA_PSI.test(a.name) || a.damages[0]?.damageType === "psychic")) continue;
    a.psi = true;
    if (proprio && RE_LAMINA_PSI.test(a.name)) a.name = nomeDe(a.actionType === "bonus");
  }
  if (s.actions.some(ehLaminaPsi)) return;
  const mod = Math.max(modDe(s, "strength"), modDe(s, "dexterity"));
  const lamina = (name, actionType, dado) => ({ id: `local-lamina-${dado}-${id}`, usesUsed: 0, reset: "", consumes: [], name, actionType, summary: "", description: "", usesTotal: 0, psi: true,
    attackBonus: mod + profDe(s), damages: [{ amount: `${dado}${mod ? fmtMod(mod).replace("−", "-") : ""}`, notation: `${dado}${mod ? fmtMod(mod).replace("−", "-") : ""}`, damageType: "psychic" }] });
  s.actions.push(lamina(nomeDe(false), "attack", "1d6"), lamina(nomeDe(true), "bonus", "1d4"));
}
const RE_MIRA = /^(steady aim|mira firme)$/i;
async function miraFirme(a) {
  await useAndRoll(a, "usa Mira Firme", ["Ação bônus", "vantagem no próximo ataque", "deslocamento 0 neste turno"], "");
  buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Mira Firme");
  buffsAtivos.push({ nome: "Mira Firme", ...prazo(6), vantagem: true, umaVez: true, qualquerAtaque: true, alvo: null });
  render();
}
/** Embers: de perto a lâmina corta; de longe é arremessada (até 18 m, 36 m com desvantagem). Cartas são sempre arremessadas, em leque. */
async function receitaLaminaPsi(caster, alvo, nome) {
  if (/\bcartas?\b|baralho|\bcards?\b/i.test(nome)) return { kind: "proj", id: "generic.ranged_spell.overcharged_sphere.purple", copies: 3, then: { id: "generic.healing.purple", radius: 2.5 } };
  const perto = !caster || !alvo || quadrados(caster.position, alvo.position, await OBR.scene.grid.getDpi()) <= Math.max(1, (tamanhoToken(caster) + tamanhoToken(alvo)) / 2);
  return perto ? { kind: "golpe", id: "generic.weapon_attacks.melee.single.dagger", impacto: "generic.healing.purple" }
    : { kind: "proj", id: "generic.ranged_spell.overcharged_sphere.purple" };
}
let ultimoTeste = null; // { nome, total, em, dado?, novo? } última perícia proficiente rolada
/** Traços que somam um dado a um teste de atributo que falhou. `soSePassar`: o uso só é gasto se o teste passar. */
const REFORCOS = [
  { re: /^(tactical mind|mente t[aá]tica)$/i, nome: "Mente Tática", dado: "1d10", chave: "secondWind", custo: "1 Retomar o Fôlego", soSePassar: true },
  { re: /^(knowledge from a past life|vida passada|conhecimento de uma vida passada)$/i, nome: "Vida Passada", dado: "1d6", chave: "pastLife", custo: "1 uso" },
];
const reforcosDe = (s) => REFORCOS.filter((x) => temTraco(s, x.re) && recursoChave(s, x.chave));
let testeReforco = null; // { nome, total, em, usou?, dado?, novo? } último teste de atributo ou perícia
async function reforcarTeste(x) {
  const r = recursoChave(sheet, x.chave), t = testeReforco;
  if (busy || !t || !r || poolValue(r) <= 0) return;
  busy = true;
  try {
    brilho("generic.healing.yellow", OBR.isAvailable ? await meuToken([]).catch(() => null) : null);
    const o = await rollDice(`${x.nome} (${t.nome})`, x.dado);
    if (typeof o?.total !== "number") return;
    if (!x.soSePassar) changePool(r, -1);
    Object.assign(t, { usou: x, dado: o.total, novo: t.total + o.total, em: Date.now() });
    await announce(`usa ${x.nome} em ${t.nome}: total ${t.novo}`, [`${t.total} + ${o.total}`], "");
  } finally { busy = false; render(); }
}
function reforcoCard(s) {
  const lista = reforcosDe(s);
  if (!lista.length) return null;
  const t = testeReforco && Date.now() - testeReforco.em < 5 * 60000 ? testeReforco : null;
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes);
  const fim = (passou) => {
    if (passou && t.usou.soSePassar) changePool(recursoChave(s, t.usou.chave), -1);
    setStatus(passou ? `${t.usou.nome}: teste salvo${t.usou.soSePassar ? `, gastou ${t.usou.custo}` : ""}.` : t.usou.soSePassar ? "Ainda falhou: nada é gasto." : "Ainda falhou.");
    testeReforco = null; render();
  };
  const usos = (x) => `${x.nome} (+${x.dado}): ${poolValue(recursoChave(s, x.chave))}/${recursoChave(s, x.chave).total}`;
  return el("div", { class: `card smite${t ? " armada" : ""}` },
    el("b", { text: "🎲 Falhou num teste?" }),
    t?.usou ? linha(`${t.usou.nome} em ${t.nome}: ${t.total} + ${t.dado} = ${t.novo}. Passou?`,
        el("button", { class: "use-btn", text: "Passou", onclick: () => fim(true) }), el("button", { class: "chip-btn", text: "Ainda falhou", onclick: () => fim(false) }))
      : t ? linha(`${t.nome} deu ${t.total}. Some um dado:`, ...lista.map((x) => el("button", { class: "use-btn", text: `${x.nome} +${x.dado}`, title: `Gasta ${x.custo}${x.soSePassar ? " só se passar" : ""}`, disabled: poolValue(recursoChave(s, x.chave)) <= 0, onclick: () => reforcarTeste(x) })))
      : linha(`${lista.map(usos).join(" · ")}. Role um atributo ou perícia e o botão aparece aqui.`));
}
function anotarPericia(label, tipo, r) {
  if (tipo === "teste" && typeof r?.total === "number" && reforcosDe(sheet).length) {
    testeReforco = { nome: label.split(/ \+ | \(/)[0], total: r.total, em: Date.now() };
    render();
  }
  if (tipo !== "teste" || !r || typeof r.total !== "number" || !ehLaminaDaAlma(sheet)) return;
  const k = [...sheet.skills, ...sheet.tools].find((x) => x.proficiency >= 1 && label.startsWith(tr(x.name)));
  ultimoTeste = k ? { nome: tr(k.name), total: r.total, em: Date.now() } : null;
  render();
}
async function reforcar() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  const psi = recursoPsi(sheet), t = ultimoTeste;
  if (!t || t.novo != null) return setStatus("Reforço Psiônico: role antes uma perícia em que é proficiente.", true);
  if (!psi || poolValue(psi) <= 0) return setStatus("Sem dados psiônicos.", true);
  busy = true;
  try {
    const eu = OBR.isAvailable ? await meuToken([]).catch(() => null) : null;
    brilho("generic.healing.purple", eu);
    const o = await rollDice(`Reforço Psiônico (${t.nome})`, `1${dadosPsi(sheet).dado}`);
    if (!o || typeof o.total !== "number") return;
    t.dado = o.total; t.novo = t.total + o.total;
    await announce(`reforça ${t.nome}: total ${t.novo}`, [`${t.total} + ${o.total}`, "Reforço Psiônico"], "");
  } finally { busy = false; render(); }
}
async function sussurros() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  const psi = recursoPsi(sheet), livre = recursoSussurro(sheet);
  const gasto = livre && poolValue(livre) > 0 ? livre : psi && poolValue(psi) > 0 ? psi : null;
  if (!gasto) return setStatus("Sem dados psiônicos para os Sussurros Psíquicos.", true);
  const max = profDe(sheet);
  const alvos = await escolherAlvos({ titulo: "Sussurros Psíquicos: com quem?", max, incluirEu: false, dica: `Marque até ${max} criaturas que você vê.` });
  if (!alvos || (OBR.isAvailable && !alvos.length)) return;
  busy = true;
  try {
    const o = await rollDice("Sussurros Psíquicos (horas)", `1${dadosPsi(sheet).dado}`);
    if (!o || typeof o.total !== "number") return;
    changePool(gasto, -1);
    const nomes = alvos.map((i) => i.text?.plainText?.trim() || i.name).join(", ");
    for (const i of [await meuToken([]).catch(() => null), ...alvos]) brilho("generic.healing.purple", i);
    const horas = `${o.total} hora${o.total > 1 ? "s" : ""}`;
    buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Sussurros Psíquicos");
    buffsAtivos.push({ nome: "Sussurros Psíquicos", ...prazo(o.total * 3600), defesa: `telepatia com ${nomes || "os escolhidos"} por ${horas}, a até 1,5 km` });
    await announce(`liga a mente a ${nomes || "seus aliados"}`, ["Sussurros Psíquicos", horas, gasto === livre ? "1º uso grátis" : "gasta 1 dado psiônico"], "");
  } finally { busy = false; render(); }
}
function psiCard(s) {
  if (!ehLaminaDaAlma(s)) return null;
  const psi = recursoPsi(s), livre = recursoSussurro(s), { dado } = dadosPsi(s);
  const n = psi ? poolValue(psi) : 0;
  const t = ultimoTeste && Date.now() - ultimoTeste.em < 5 * 60000 ? ultimoTeste : null;
  const fim = (passou) => { if (passou) changePool(psi, -1); setStatus(passou ? "Reforço Psiônico: gastou 1 dado." : "Ainda falhou: o dado não é gasto."); ultimoTeste = null; render(); };
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes);
  return el("div", { class: `card smite${t ? " armada" : ""}` },
    psi && el("div", { class: "pool" }, el("div", { class: "name" }, `🧠 Dados psiônicos (${dado})`, el("small", { text: "1 volta no descanso curto, todos no longo" })), counterFor(psi, "Dados psiônicos")),
    t?.novo != null ? linha(`Reforço em ${t.nome}: ${t.total} + ${t.dado} = ${t.novo}. Passou?`,
        el("button", { class: "use-btn", text: "Passou: gasta 1", onclick: () => fim(true) }), el("button", { class: "chip-btn", text: "Ainda falhou", onclick: () => fim(false) }))
      : t ? linha(`${t.nome} deu ${t.total}. Falhou? Some 1${dado}; o dado só é gasto se passar.`, el("button", { class: "use-btn", text: `Reforçar +1${dado}`, disabled: n <= 0, onclick: reforcar }))
      : linha(`Reforço Psiônico: falhou numa perícia em que é proficiente? O botão de somar 1${dado} aparece aqui.`),
    linha(`Sussurros Psíquicos: telepatia com até ${profDe(s)} criaturas por 1${dado} horas. ${livre && poolValue(livre) > 0 ? "Este uso é grátis." : "Gasta 1 dado."}`,
      el("button", { class: "use-btn", text: "Usar", disabled: n <= 0 && !(livre && poolValue(livre) > 0), onclick: sussurros })),
    el("p", { class: "desc", text: `${nomeDasLaminas(s) || "Lâminas psíquicas"} nas armas abaixo: 1d6 na ação, e o 2º ataque (1d4) na ação bônus. De perto ou à distância, até 18 m.` }));
}

// ---------- Bugbear: Ataque Surpresa (+2d6 em cada acerto contra quem ainda não teve turno no combate) e Braços Longos ----------
const temSurpresa = (s) => temTraco(s, /^(surprise attack|ataque surpresa)$/i);
const temBracosLongos = (s) => temTraco(s, /^(long-?limbed|bra[cç]os longos)$/i);
let combateMesa = null; // combate da Mesa do Mestre: { ativo, rodada, atual, ordem }
let surpresaManual = false; // sem o combate da Mesa, quem diz que o alvo ainda não agiu é o jogador
/** Pela Mesa: 1ª rodada e a vez do alvo ainda não chegou. Alvo fora da ordem conta como já agiu. */
function alvoNaoAgiu(alvo) {
  const c = combateMesa;
  if (!c?.ativo || (Number(c.rodada) || 1) > 1 || !alvo) return false;
  const ordem = [...(c.ordem || [])].sort((a, b) => (b.ini ?? -99) - (a.ini ?? -99) || (b.des ?? 0) - (a.des ?? 0) || String(a.k).localeCompare(String(b.k)));
  const dele = ordem.findIndex((x) => x.itemId === alvo.id);
  return dele >= 0 && dele > ordem.findIndex((x) => x.k === c.atual);
}
function surpresaCard(s) {
  const surpresa = temSurpresa(s), bracos = temBracosLongos(s);
  if (!surpresa && !bracos) return null;
  const sozinho = !!combateMesa?.ativo && (Number(combateMesa.rodada) || 1) === 1;
  return el("div", { class: `card smite${surpresa && (surpresaManual || sozinho) ? " armada" : ""}` },
    surpresa && el("b", { text: "💥 Ataque Surpresa (2d6)" }),
    surpresa && el("p", { class: "desc", text: surpresaManual
      ? "Ligado: +2d6 em cada acerto. Desligue quando os alvos já tiverem agido."
      : sozinho ? "1ª rodada: +2d6 entra sozinho em cada acerto contra quem ainda não teve turno."
      : "Entra sozinho na 1ª rodada do combate da Mesa. Sem ela, ligue se o alvo ainda não agiu." }),
    surpresa && el("button", { class: surpresaManual ? "chip-btn" : sozinho ? "chip-btn" : "use-btn", text: surpresaManual ? "Desligar" : "O alvo ainda não agiu", onclick: () => { surpresaManual = !surpresaManual; render(); } }),
    bracos && el("p", { class: "desc", text: "🦾 Braços Longos: no seu turno, seus golpes corpo a corpo alcançam 1,5 m a mais (3 m com adaga ou soco)." }));
}

// ---------- Grande Antigo (bruxo, 2024): magias com resistência, pacto, Mente Desperta e Magias Psíquicas ----------
const nivelBruxo = (s) => s?.classes.find((c) => /warlock|bruxo/i.test(c.name))?.level || 0;
const ehGrandeAntigo = (s) => nivelBruxo(s) >= 3 && [...s.features, ...s.classes].some((x) => /great old one|grande antigo/i.test(x.name || ""));
const temInvocacao = (s, re) => nivelBruxo(s) > 0 && s.features.some((f) => re.test(f.name || "") || /invoca[cç]/i.test(f.name || "") && re.test(`${f.summary} ${f.description}`));
const RE_AGONIZANTE = /agonizing blast|rajada agonizante/i, RE_REPULSIVA = /repelling blast|rajada repulsiva/i;
const RE_RAJADA_MISTICA = /^(eldritch blast|rajada m[ií]stica)$/i;
const espacoDePacto = (s) => s.spellSlots.find((x) => /pact|pacto/i.test(`${x.key} ${x.name}`)) || (s.classes.length === 1 && s.spellSlots[0]) || null;
const recursoChave = (s, chave) => s?.resources.find((r) => r.key === chave) || null;
let magiaPsiquica = false; // Magias Psíquicas: troca o tipo do dano das magias para psíquico
function recursoLocal(s, id, chave, name, reset = "longRest", total = 1) {
  if (!recursoChave(s, chave)) s.resources.push({ id: `local-${chave}-${id}`, key: chave, name, total, damage: 0, reset, ignoreUpper: false, ignoreLower: false, local: true });
}
/** Completa o que as fichas do criador só trazem em texto. */
function garantirPoderes(s, id) {
  if (temTraco(s, /^resist[eê]ncia implac[aá]vel$/i) && !s.resources.some((x) => /relentless endurance|resist[eê]ncia implac[aá]vel/i.test(x.name))) recursoLocal(s, id, "relentlessEndurance", "Relentless Endurance");
  if (temTraco(s, /^linhagem: drow$/i) && s.spells.some((x) => RE_FOGO_FADAS.test(x.name))) recursoLocal(s, id, "drowFaerieFire", "Fogo das Fadas (linhagem)");
  if (temTraco(s, REFORCOS[1].re)) recursoLocal(s, id, "pastLife", "Vida Passada", "longRest", profDe(s));
  if (nivelBruxo(s)) {
    if (s.items.some((i) => RE_PEROLA.test(i.name))) recursoLocal(s, id, "pearlOfPower", "Pérola do Poder");
    const car = modDe(s, "charisma");
    if (temInvocacao(s, RE_AGONIZANTE) && car > 0) for (const sp of s.spells) {
      if (!RE_RAJADA_MISTICA.test(sp.name)) continue;
      // Só soma se a ficha ainda não trouxe o bônus.
      sp.damages = sp.damages.map((d) => {
        // Vários raios num dado só (2d10): o Carisma entra em cada um.
        const q = d.notation?.match(/^(\d+)d\d+$/)?.[1];
        return q ? { ...d, amount: `${d.notation}+${car * q}`, notation: `${d.notation}+${car * q}` } : d;
      });
    }
  }
  if (nivelMonge(s) && !s.actions.some((a) => a.attackBonus != null && RE_DESARMADO.test(a.name))) {
    const mod = Math.max(modDe(s, "strength"), modDe(s, "dexterity")), dano = `1${dadoMarcial(s)}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}`;
    s.actions.push({ id: `local-soco-${id}`, usesUsed: 0, reset: "", consumes: [], name: "Unarmed Strike", actionType: "attack", summary: "", description: "", usesTotal: 0,
      attackBonus: mod + profDe(s), damages: [{ amount: dano, notation: dano, damageType: "bludgeoning" }] });
  }
  if (nivelMonge(s) && !s.actions.some((a) => /dagger|adaga/i.test(a.name)) && s.items.some((i) => /dagger|adaga/i.test(i.name) && !i.actions.length)) {
    const mod = Math.max(modDe(s, "strength"), modDe(s, "dexterity")), dano = `1${dadoMarcial(s)}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}`;
    s.actions.push({ id: `local-adaga-${id}`, usesUsed: 0, reset: "", consumes: [], name: "Dagger", actionType: "attack", summary: "Arma de monge. De perto ou arremessada: 6 m, ou 18 m com desvantagem.", description: "", usesTotal: 0,
      attackBonus: mod + profDe(s), damages: [{ amount: dano, notation: dano, damageType: "piercing" }] });
  }
}
const RE_FOGO_FADAS = /^(faerie fire|fogo das fadas)$/i;
const RE_PEROLA = /pearl of power|p[eé]rola d[eo] poder/i;
const RE_INVISIVEL = /^(invisibility|invisibilidade)$/i;
/** Magias em que o alvo resiste: o mestre rola pela Mesa. max(nv) = alvos pelo círculo do espaço. */
const MAGIAS_SALVA = [
  { re: /^(dissonant whispers|sussurros dissonantes)$/i, nome: "Sussurros Dissonantes", atr: ["SAB"], max: () => 1, sobe: 1, curto: "e foge", falha: "dano inteiro e gasta a reação para fugir", passa: "metade do dano" },
  { re: /^(tasha'?s )?hideous laughter$|^riso hist[eé]rico/i, nome: "Riso Histérico", atr: ["SAB"], max: (nv) => nv, cond: "incapacitado", conds: ["caído"], falha: "Caído e Incapacitado", passa: "nada acontece" },
  { re: /^(phantasmal force|for[cç]a fantasmag[oó]rica)$/i, nome: "Força Fantasmagórica", atr: ["INT"], max: () => 1, semDano: true, porTurno: true, falha: "acredita na ilusão", passa: "nada acontece" },
  { re: /^(entangle|constri[cç][aã]o)$/i, nome: "Constrição", atr: ["FOR"], max: () => 12, area: "Marque quem está no quadrado de 6 m.", semDano: true, cond: "contido", falha: "fica Contido", passa: "nada acontece" },
  { re: /^(thunderwave|onda trovejante)$/i, nome: "Onda Trovejante", atr: ["CON"], max: () => 12, area: "Marque quem está no cubo de 4,5 m.", sobe: 1, curto: "e empurra", falha: "dano inteiro e empurrado 3 m", passa: "metade do dano" },
  { re: /^(moonbeam|raio lunar)$/i, nome: "Raio Lunar", atr: ["CON"], max: () => 12, area: "Marque quem está no cilindro de 1,5 m de raio.", sobe: 1, repete: "quem entra na luz ou termina o turno nela leva o dano de novo (CON, metade se passar)", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(flaming sphere|esfera flamejante)$/i, nome: "Esfera Flamejante", atr: ["DES"], max: () => 12, area: "Marque quem a esfera atinge.", sobe: 1, repete: "ação bônus: rola 9 m e queima quem ela atinge ou quem termina o turno perto (DES, metade se passar)", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(call lightning|convocar rel[aâ]mpagos?)$/i, nome: "Convocar Relâmpagos", atr: ["DES"], max: () => 12, area: "Marque quem está a até 1,5 m do ponto.", sobe: 1, repete: "ação: outro raio na mesma nuvem", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(heat metal|esquentar metal)$/i, nome: "Esquentar Metal", atr: ["CON"], max: () => 1, sobe: 1, repete: "ação bônus: causa o dano de novo", falha: "larga o objeto (ou desvantagem em ataques e testes)", passa: "aguenta segurar" },
  { re: /^(hold person|imobilizar pessoa|paralisar pessoa)$/i, nome: "Imobilizar Pessoa", atr: ["SAB"], max: (nv) => Math.max(1, nv - 1), semDano: true, cond: "paralisado", falha: "fica Paralisado", passa: "nada acontece" },
  { re: /^(blindness\/deafness|cegueira\/surdez)$/i, nome: "Cegueira", atr: ["CON"], max: (nv) => Math.max(1, nv - 1), semDano: true, cond: "cego", falha: "fica Cego", passa: "nada acontece" },
  { re: /^(charm person|enfeiti[cç]ar pessoa|animal friendship|amizade animal)$/i, nome: "Enfeitiçar", atr: ["SAB"], max: (nv) => nv, semDano: true, cond: "enfeitiçado", falha: "fica Enfeitiçado", passa: "nada acontece" },
  { re: /^(shatter|despeda[cç]ar)$/i, nome: "Despedaçar", atr: ["CON"], max: () => 12, area: "Marque quem está a até 3 m do ponto.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(burning hands|m[aã]os flamejantes)$/i, nome: "Mãos Flamejantes", atr: ["DES"], max: () => 12, area: "Marque quem está no cone de 4,5 m.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(gust of wind|lufada de vento)$/i, nome: "Lufada de Vento", atr: ["FOR"], max: () => 12, area: "Marque quem está na linha de 18 m.", semDano: true, falha: "empurrado 4,5 m", passa: "nada acontece" },
  { re: RE_FOGO_FADAS, nome: "Fogo das Fadas", atr: ["DES"], max: () => 12, cond: "fogo das fadas", falha: "brilha: ataques contra ele têm vantagem", passa: "nada acontece", dica: "Marque quem está no cubo de 6 m." },
  { re: /^(fireball|bola de fogo)$/i, nome: "Bola de Fogo", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(lightning bolt|rel[aâ]mpago)$/i, nome: "Relâmpago", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(cone of cold|cone de frio)$/i, nome: "Cone de Frio", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(ice storm|tempestade de gelo)$/i, nome: "Tempestade de Gelo", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(sleet storm|tempestade de granizo|nevasca)$/i, nome: "Tempestade de Granizo", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "caído", falha: "cai Caído", passa: "nada acontece" },
  { re: /^(web|teia)$/i, nome: "Teia", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "contido", falha: "fica Contido", passa: "nada acontece" },
  { re: /^(grease|graxa|[aá]rea escorregadia)$/i, nome: "Graxa", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "caído", falha: "cai Caído", passa: "nada acontece" },
  { re: /^(sleep|sono)$/i, nome: "Sono", atr: ["SAB"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "incapacitado", falha: "fica Incapacitado e, se falhar de novo no fim do próximo turno, Inconsciente", passa: "nada acontece" },
  { re: /^(hypnotic pattern|padr[aã]o hipn[oó]tico)$/i, nome: "Padrão Hipnótico", atr: ["SAB"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "enfeitiçado", conds: ["incapacitado"], falha: "Enfeitiçado e Incapacitado", passa: "nada acontece" },
  { re: /^(stinking cloud|n[eé]voa f[eé]tida|nuvem f[eé]tida)$/i, nome: "Nuvem Fétida", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "envenenado", falha: "fica Envenenado e perde a ação", passa: "nada acontece" },
  { re: /^(cloudkill|n[eé]voa mortal|nuvem mortal)$/i, nome: "Nuvem Mortal", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(fear|medo)$/i, nome: "Medo", atr: ["SAB"], max: () => 12, area: "Marque quem está na área.", semDano: true, cond: "amedrontado", falha: "fica Amedrontado, larga o que segura e foge", passa: "nada acontece" },
  { re: /^(slow|lentid[aã]o)$/i, nome: "Lentidão", atr: ["SAB"], max: () => 12, area: "Marque quem está na área.", semDano: true, falha: "metade do deslocamento, −2 na CA e em DES, sem reações", passa: "nada acontece" },
  { re: /^(confusion|confus[aã]o)$/i, nome: "Confusão", atr: ["SAB"], max: () => 12, area: "Marque quem está na área.", semDano: true, falha: "age ao acaso", passa: "nada acontece" },
  { re: /^(synaptic static|est[aá]tica sin[aá]ptica)$/i, nome: "Estática Sináptica", atr: ["INT"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro e −1d6 em ataques, testes e concentração", passa: "metade do dano" },
  { re: /^(flame strike|coluna de chamas|golpe flamejante)$/i, nome: "Coluna de Chamas", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(insect plague|praga de insetos)$/i, nome: "Praga de Insetos", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(vitriolic sphere|esfera vitri[oó]lica)$/i, nome: "Esfera Vitriólica", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro, e mais 5d4 no fim do próximo turno", passa: "metade do dano inicial" },
  { re: /^(circle of death|c[ií]rculo da morte)$/i, nome: "Círculo da Morte", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "metade do dano" },
  { re: /^(sunburst|explos[aã]o solar)$/i, nome: "Explosão Solar", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", cond: "cego", falha: "dano inteiro e Cego", passa: "metade do dano" },
  { re: /^(sunbeam|raio solar)$/i, nome: "Raio Solar", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", cond: "cego", falha: "dano inteiro e Cego", passa: "metade do dano" },
  { re: /^(arms of hadar|bra[cç]os de hadar)$/i, nome: "Braços de Hadar", atr: ["FOR"], max: () => 12, area: "Marque quem está na área.", sobe: 1, falha: "dano inteiro e sem reações", passa: "metade do dano" },
  { re: /^(acid splash|respingo [aá]cido|borrifo [aá]cido)$/i, nome: "Respingo Ácido", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "nada acontece" },
  { re: /^(thunderclap|trov[aã]o|estrondo)$/i, nome: "Trovão", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "nada acontece" },
  { re: /^(sword burst|explos[aã]o de espadas|rajada de espadas)$/i, nome: "Explosão de Espadas", atr: ["DES"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "nada acontece" },
  { re: /^(word of radiance|palavra radiante|palavra de radi[aâ]ncia)$/i, nome: "Palavra Radiante", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", falha: "dano inteiro", passa: "nada acontece" },
  { re: /^(destructive wave|onda destrutiva)$/i, nome: "Onda Destrutiva", atr: ["CON"], max: () => 12, area: "Marque quem está na área.", cond: "caído", falha: "dano inteiro e Caído", passa: "metade do dano" },
];
// ---------- Cura e suporte em aliados ----------
// Quem cura escolhe os alvos. Em você, entra na sua ficha; em outro jogador, a extensão dele soma na ficha dele;
// em NPC com vida na Mesa, o mestre soma no token. Cada cura tem um id, para nunca entrar duas vezes.
const CANAL_CURA = "dicecloud-roller/cura";
const CURAS_KEY = "dicecloud-roller/curas-feitas"; // localStorage: ids que esta extensão já aplicou
const K_CURAS = "dicecloud-roller/curas"; // metadado do token: curas esperando o jogador abrir a extensão
const AUXILIO_KEY = "dicecloud-roller/auxilio"; // { [ficha]: PV máximos a mais }
const FRUTOS_KEY = "dicecloud-roller/bom-fruto"; // { [ficha]: { n, ate } }
const RE_AUXILIO = /^(aid|aux[ií]lio|ajuda)$/i;
const RE_RESTAURACAO_MENOR = /^(lesser restoration|restaura[cç][aã]o menor)$/i;
const RE_BOM_FRUTO = /^(goodberry|bom fruto|bons frutos)$/i;
const RE_RESISTENCIA = /^(resistance|resist[eê]ncia)$/i;
/** Na regra de 2014, o truque soma 1d4 numa resistência; na de 2024, reduz dano. */
const resistenciaAntiga = (sp) => /saving throw|salvaguarda|teste de resist/i.test(`${sp.summary} ${sp.description}`);
const TIPOS_RESISTENCIA = ["cortante", "perfurante", "contundente", "fogo", "frio", "elétrico", "trovejante", "ácido", "veneno", "necrótico", "radiante"];
const RE_SEM_PEGADAS = /^(pass without trace|passos? sem (pegadas|rastros?))$/i;
const RE_ESPIRITO_CURADOR = /^(healing spirit|esp[ií]rito curador|esp[ií]rito curativo)$/i;
const RE_CURA_VARIOS = /^(mass (cure wounds|healing word)|prayer of healing|curar ferimentos em massa|palavra curativa em massa|ora[cç][aã]o (de cura|curativa))$/i;
/** Magia que só cura (sem ataque nem dano): pede o alvo antes de conjurar. */
const ehMagiaDeCura = (sp) => sp.attackBonus == null && sp.damages.some((d) => d.damageType === "healing") && sp.damages.every((d) => d.damageType === "healing") && !buffDe(sp.name);
const ehSuporte = (sp) => ehMagiaDeCura(sp) || [RE_AUXILIO, RE_RESTAURACAO_MENOR, RE_BOM_FRUTO].some((re) => re.test(sp.name));
/** Com espaço maior, Curar Ferimentos e Palavra Curativa rolam os dados da magia de novo por círculo (só se a ficha não faz a conta). */
function curaNoCirculo(sp, nv) {
  if (!/^(cure wounds|curar ferimentos|healing word|palavra curativa)$/i.test(sp.name) || nv <= sp.level) return sp;
  if (sheet.spells.find((x) => x.id === sp.id)?.damages.some((d) => /slotLevel/i.test(d.amount))) return sp;
  return { ...sp, damages: sp.damages.map((d) => {
    const q = Number(d.notation?.match(/^(\d+)d/)?.[1]);
    const n = q ? somaDados(d.notation, q * (nv - sp.level)) : d.notation;
    return { ...d, notation: n, amount: n || d.amount };
  }) };
}
const escolherAliados = async (titulo, max = 1, dica = "") => {
  if (!OBR.isAvailable || !(await OBR.scene.isReady().catch(() => false))) return [];
  return escolherAlvos({ titulo, max, incluirEu: true, dica, vazio: "Só rolar" });
};
const curasFeitas = () => store.get(CURAS_KEY, []);
/** Soma a cura na ficha aberta aqui. Devolve quantos PV entraram, ou null se ela já tinha entrado. */
function curarFicha({ id, valor = 0, max = 0 }) {
  const hp = mainHp();
  if (!hp || curasFeitas().includes(id)) return null;
  store.set(CURAS_KEY, [...curasFeitas(), id].slice(-60));
  const antes = poolValue(hp);
  if (max) mudarAuxilio(max); // o máximo sobe e a vida atual sobe junto
  if (valor) changePool(hp, Math.max(0, Math.min(valor, hp.total - poolValue(hp))));
  render();
  return poolValue(hp) - antes;
}
/** Auxílio: PV máximos a mais. Não acumula: vale o maior. Fica guardado aqui, porque o DiceCloud calcula o máximo sozinho. */
function mudarAuxilio(mais) {
  const hp = mainHp(), antes = sheet.auxilio || 0;
  if (!hp || (mais && mais <= antes)) return;
  const vida = poolValue(hp);
  hp.total += mais - antes;
  sheet.auxilio = mais;
  if (!mais) setPoolValue(hp, Math.min(vida, hp.total)); // acabou: a vida atual só cai se passar do máximo
  store.set(AUXILIO_KEY, { ...store.get(AUXILIO_KEY, {}), [idFicha()]: mais || undefined });
}
function garantirAuxilio(s, id) {
  const mais = store.get(AUXILIO_KEY, {})[id] || 0, hp = s.healthBars.find((p) => !isTemp(p));
  if (mais && hp) { hp.total += mais; s.auxilio = mais; }
}
/** Entrega a cura (valor) ou os PV máximos (max) para cada alvo escolhido. */
async function aplicarCura(alvos, { nome, valor = 0, max = 0 }) {
  if (!OBR.isAvailable || !alvos?.length || !(valor > 0 || max > 0)) return;
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const eu = await meuToken([]).catch(() => null);
  const emMim = !!eu && alvos.some((i) => i.id === eu.id);
  const ganho = emMim ? curarFicha({ id, valor, max }) : 0;
  if (emMim && alvos.length > 1) brilho(max ? "bless.intro" : "generic.healing.yellow", eu); // o efeito da magia só vai para os outros
  await OBR.broadcast.sendMessage(CANAL_CURA, { id, ids: alvos.map((i) => i.id), nome, valor, max, de: sheet?.name || "" }, { destination: "ALL" });
  const quem = alvos.map((i) => (eu && i.id === eu.id ? "você" : nomeToken(i))).join(", ");
  setStatus(max ? `${nome}: +${max} PV atuais e máximos em ${quem}.` : `${nome}: ${valor} PV em ${quem}${emMim && ganho < valor ? ` (em você entraram ${ganho}, até o máximo)` : ""}.`);
}
/** Outra ficha curou o meu token. Se o jogador dono da ficha também está na sala, é a extensão dele que aplica, não a do mestre. */
async function receberCura({ id, ids = [], nome, valor, max, de }) {
  if (!sheet || !id) return;
  const eu = await meuToken([]).catch(() => null);
  if (!eu || !ids.includes(eu.id)) return;
  if ((await OBR.player.getRole()) === "GM" && (await OBR.party.getPlayers()).some((p) => p.role !== "GM" && p.metadata?.[FICHA_META]?.id === fichaCarregada)) return;
  const ganho = curarFicha({ id, valor, max });
  OBR.broadcast.sendMessage(CANAL_CURA, { recebida: id, token: eu.id }, { destination: "ALL" }).catch(() => {});
  if (ganho === null || de === sheet.name) return;
  const texto = max ? `${nome} de ${de}: +${max} PV atuais e máximos.` : `${nome} de ${de}: +${ganho} PV${ganho < valor ? ` (de ${valor}, até o máximo)` : ""}.`;
  setStatus(texto);
  OBR.notification.show(texto, "SUCCESS").catch(() => {});
}
/** Curas que chegaram com a extensão fechada ficam anotadas no token pelo mestre. */
async function curasPendentes() {
  const eu = sheet && await meuToken([]).catch(() => null);
  for (const c of eu?.metadata?.[K_CURAS] || []) await receberCura({ ...c, ids: [eu.id] });
}
/** Pergunta curta com botões, no mesmo estilo da escolha de alvos. */
const escolherOpcao = (titulo, opcoes) => new Promise((resolve) => {
  const caixa = el("section", { class: "sheet-overlay alvos" });
  const fechar = (v) => { caixa.remove(); resolve(v); };
  caixa.append(el("div", { class: "overlay-head" }, el("h2", { text: titulo }), el("button", { class: "chip-btn", text: "Cancelar", onclick: () => fechar(null) })),
    el("div", { class: "list" }, opcoes.map((x) => el("button", { class: "alvo-opcao", onclick: () => fechar(x) }, el("span", { text: x })))));
  document.body.append(caixa);
});
const somaCura = (partes) => (Array.isArray(partes) ? partes.filter((x) => x.rotulo === "cura").reduce((n, x) => n + x.total, 0) : 0);

/** Magias de cura e suporte, de qualquer classe. Devolve false se a magia não é daqui. */
async function conjurarSuporte(sp) {
  const nome = tr(sp.name), nv = sp.level > 0 && !sp.noSlot ? slotPara(sp.level)?.level || sp.level : sp.level;
  const alcance = [trTexto(sp.range), sp.duration && !/instant/i.test(sp.duration) && trTexto(sp.duration)].filter(Boolean).join(" · ");
  if (RE_AUXILIO.test(sp.name)) {
    const mais = 5 * (nv - 1);
    const alvos = await escolherAliados(`${nome}: em quem?`, 3, `Até 3 criaturas (pode se incluir): +${mais} PV atuais e máximos por 8 horas.`);
    if (!alvos) return true;
    await useAndRoll0({ ...sp, damages: [] });
    await aplicarCura(alvos, { nome, max: mais });
    return true;
  }
  if (RE_RESTAURACAO_MENOR.test(sp.name)) {
    const alvos = await escolherAliados(`${nome}: em quem?`, 1, "Toque. Acaba com uma condição: cego, surdo, paralisado ou envenenado.");
    if (!alvos) return true;
    const tem = (alvos[0]?.metadata?.["mesa-do-mestre/ficha"]?.cond || []).filter((c) => /^(cego|surdo|paralisado|envenenado)$/.test(c));
    const cond = tem.length > 1 ? await escolherOpcao("Qual condição acaba?", tem) : tem[0];
    if (cond === null) return true;
    await useAndRoll0({ ...sp, damages: [] });
    if (cond) await OBR.broadcast.sendMessage(CANAL_STATUS, { remove: cond, ids: [alvos[0].id], de: sheet?.name || "", magia: nome }, { destination: "ALL" });
    if (alvos.length) setStatus(cond ? `${nome}: ${nomeToken(alvos[0])} não está mais ${cond}.` : `${nome}: o token de ${nomeToken(alvos[0])} não tem cego, surdo, paralisado nem envenenado marcado.`);
    return true;
  }
  if (RE_BOM_FRUTO.test(sp.name)) {
    await useAndRoll0({ ...sp, damages: [] });
    salvarFrutos({ n: 10, ate: Date.now() + 86400000 });
    setStatus("Bom Fruto: 10 frutos por 24 horas. Entregue pelo cartão 🍓 na aba Combate.");
    render();
    return true;
  }
  if (RE_SEM_PEGADAS.test(sp.name)) {
    await useAndRoll0(sp);
    porBuff("Passos sem Pegadas", 3600, "+10 em Furtividade para você e quem estiver a até 9 m", { conc: true });
    return true;
  }
  if (RE_RESISTENCIA.test(sp.name) && sp.level === 0 && !resistenciaAntiga(sp)) {
    const alvos = await escolherAliados("Resistência: em quem?", 1, "Toque. Uma vez por turno, o dano do tipo escolhido cai 1d4 por até 1 minuto.");
    if (!alvos) return true;
    const tipo = await escolherOpcao("Contra qual dano?", TIPOS_RESISTENCIA);
    if (!tipo) return true;
    await useAndRoll0(sp);
    const quem = nomeToken(alvos[0]) || "o alvo";
    porBuff("Resistência", 60, `${quem} reduz 1d4 de dano ${tipo}, 1 vez por turno`, { conc: true, botao: { texto: "Reduzir 1d4", fn: async () => {
      if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
      const o = await rollDice(`Resistência (${quem}, menos dano ${tipo})`, "1d4");
      if (typeof o?.total === "number") setStatus(`Resistência: ${quem} leva ${o.total} a menos de dano ${tipo}.`);
    } } });
    return true;
  }
  if (!ehMagiaDeCura(sp)) return false;
  const magia = curaNoCirculo(sp, nv), varios = RE_CURA_VARIOS.test(sp.name);
  const alvos = await escolherAliados(`${nome}: em quem?`, varios ? 6 : 1, alcance);
  if (!alvos) return true;
  const valor = somaCura(await useAndRoll0(magia));
  await aplicarCura(alvos, { nome, valor });
  if (RE_ESPIRITO_CURADOR.test(sp.name)) {
    const d = resolverSlot(magia, nv).damages.find((x) => x.notation)?.notation;
    if (d) porBuff(nome, 60, `cura ${d} em quem entra no espaço dele ou começa o turno ali`, { conc: true, botao: { texto: "Curar", fn: () => curar(nome, d, `${nome}: quem é curado?`) } });
  }
  return true;
}
const frutos = () => { const f = store.get(FRUTOS_KEY, {})[idFicha()]; return f?.n > 0 && f.ate > Date.now() ? f : null; };
const salvarFrutos = (f) => store.set(FRUTOS_KEY, { ...store.get(FRUTOS_KEY, {}), [idFicha()]: f || undefined });
async function darFruto() {
  const alvos = await escolherAliados("Quem come o fruto?", 1, "Recupera 1 PV e fica alimentado por um dia. Comer é uma ação bônus (ação, na regra de 2014).");
  const f = frutos();
  if (!alvos || !f) return;
  salvarFrutos({ ...f, n: f.n - 1 });
  brilho("generic.healing.green", alvos[0]);
  await announce(alvos.length ? `dá um Bom Fruto para ${nomeToken(alvos[0])}` : "usa um Bom Fruto", ["1 PV", `restam ${f.n - 1}`], "");
  await aplicarCura(alvos, { nome: "Bom Fruto", valor: 1 });
  render();
}
function suporteCard(s) {
  const f = frutos();
  if (!f && !s.auxilio) return null;
  return el("div", { class: "card smite" },
    f && el("div", { class: "linha" }, el("span", { class: "desc", text: `🍓 Bom Fruto: ${f.n} de 1 PV cada` }), el("button", { class: "use-btn", text: "Dar um fruto", onclick: darFruto })),
    s.auxilio ? el("div", { class: "linha" }, el("span", { class: "desc", text: `💪 Auxílio: +${s.auxilio} PV máximos, até o descanso longo` }), el("button", { class: "chip-btn", text: "Encerrar", onclick: () => { mudarAuxilio(0); render(); } })) : null);
}
/** Magias que a ficha deixa conjurar uma vez por dia sem espaço ("Bom Fruto, uma vez por dia sem gastar espaço"). */
function garantirMagiasGratis(s, id) {
  const minusculo = (x) => String(x || "").toLowerCase();
  const frases = s.features.flatMap((x) => `${x.summary} ${x.description}`.split(/[.;:]\s/)).map(minusculo).filter((x) => /uma vez por dia,? sem gastar espa[cç]o/.test(x) && Number(x.match(/n[ií]vel (\d+)/)?.[1] || 1) <= (s.level || 1));
  if (!frases.length) return;
  for (const sp of s.spells) {
    if (sp.level < 1 || RE_FOGO_FADAS.test(sp.name) || RE_RAIO_GUIA.test(sp.name)) continue;
    if (frases.some((x) => x.includes(minusculo(tr(sp.name))) || x.includes(minusculo(sp.name)))) recursoLocal(s, id, `gratis:${sp.id}`, `${tr(sp.name)} (sem espaço)`);
  }
}
/** Braçadeiras de Arqueiro: +2 no dano dos arcos, se estão equipadas e a ficha ainda não somou. */
function garantirBracadeiras(s) {
  const item = s.items.find((i) => /bracers of archery|bra[cç]adeiras? d[eo] arque/i.test(`${i.nomeBase || ""} ${i.name}`));
  if (!item?.equipped) return;
  for (const a of [...s.actions, ...s.items.flatMap((i) => i.actions || [])]) {
    if (a.bracadeiras || !/long ?bow|short ?bow|arco (longo|curto)/i.test(a.name) || /crossbow/i.test(a.name) || /bra[cç]adeira|bracers/i.test(`${a.summary} ${a.description}`)) continue;
    const d = a.damages[0], bonus = d?.notation?.match(/^\d*d\d+((?:[+-]\d+)*)$/)?.[1];
    if (bonus === undefined) continue;
    const soma = (bonus.match(/[+-]\d+/g) || []).reduce((n, x) => n + Number(x), 0), magico = Number(a.name.match(/\+(\d)/)?.[1] || 0);
    if (soma >= modDe(s, "dexterity") + magico + 2) continue;
    const texto = `${d.notation.match(/^\d*d\d+/)[0]}${soma + 2 ? fmtMod(soma + 2) : ""}`;
    a.damages[0] = { ...d, amount: texto, notation: texto };
    a.bracadeiras = true;
  }
}
const somaDados = (notacao, n) => String(notacao).replace(/^(\d+)d/, (_, q) => `${Number(q) + n}d`);
/** Uso sem espaço de magia: Fogo das Fadas da linhagem drow, Raio Guia do Círculo das Estrelas. */
const usoGratis = (sp) => (RE_FOGO_FADAS.test(sp.name) ? recursoChave(sheet, "drowFaerieFire") : RE_RAIO_GUIA.test(sp.name) ? recursoChave(sheet, "starMap") : recursoChave(sheet, `gratis:${sp.id}`) || null);
function avisarQuemPegou(mira, cfg, sp) {
  const quem = [...mira.alvos.map(nomeToken), mira.euDentro && "você"].filter(Boolean).join(", ");
  setStatus(quem ? `${cfg.nome}: na área, ${quem}. ${cfg.atr[0]} CD ${sp.dc ?? cdMagia()}.` : `${cfg.nome}: ninguém visível na área.`);
}
/** Magias do bruxo e do druida: devolve false se a magia segue o caminho comum. */
async function conjurarComMesa(sp) {
  if (magiaPsiquica) sp = { ...sp, damages: sp.damages.map((d) => (d.notation && d.damageType !== "healing" ? { ...d, damageType: "psychic" } : d)) };
  const cfg = MAGIAS_SALVA.find((x) => x.re.test(sp.name));
  const nv = sp.level > 0 && !sp.noSlot ? slotPara(sp.level)?.level || sp.level : sp.level;
  if (cfg) {
    const alvos = sp.mira ? sp.mira.alvos : await escolherAlvos({ titulo: `${cfg.nome}: em quem?`, max: cfg.max(nv), incluirEu: false, vazio: !!cfg.area, dica: `${cfg.dica || cfg.area || ""} O mestre rola a resistência de quem tiver ficha na Mesa.`.trim() });
    if (!alvos) return true; // cancelou: não conjura
    const danosTurno = sp.damages;
    const jaSobe = sheet.spells.find((x) => x.id === sp.id)?.damages.some((d) => /slotLevel/i.test(d.amount)); // a própria ficha já conta o círculo do espaço
    let mag = cfg.semDano ? { ...sp, damages: [] } : cfg.sobe && nv > sp.level && !jaSobe ? { ...sp, damages: sp.damages.map((d) => (d.notation ? { ...d, notation: somaDados(d.notation, cfg.sobe * (nv - sp.level)), amount: somaDados(d.notation, cfg.sobe * (nv - sp.level)) } : d)) } : sp;
    const danoCheio = mag.damages;
    if (cfg.area && !sp.mira && OBR.isAvailable && !alvos.length) mag = { ...mag, damages: [] }; // ninguém na área: só o efeito no mapa
    await useAndRoll0(mag);
    if (alvos.length) await OBR.player.select(alvos.map((i) => i.id), true).catch(() => {});
    if (OBR.isAvailable && alvos.length) {
      if (cfg.cond && concAtual()) salvarConc({ ...concAtual(), status: cfg.cond, ids: alvos.map((i) => i.id) });
      await pedirResistencia({ ...cfg, max: 0 }, sp);
    }
    if (sp.mira) avisarQuemPegou(sp.mira, cfg, sp);
    if (cfg.repete) {
      porBuff(cfg.nome, /10 min/i.test(sp.duration || "") ? 600 : 60, cfg.repete, { conc: !!sp.concentration, botao: { texto: "Causar dano", fn: async () => {
        const area = areaDaMagia(sp), mira = area ? await mirarMagia(sp, area) : undefined;
        if (mira === null) return;
        const quem = mira ? mira.alvos : await escolherAlvos({ titulo: `${cfg.nome}: em quem?`, max: cfg.max(nv), incluirEu: false });
        if (!quem) return;
        if (mira) await selecionarMira(mira);
        await danoDaMagia(resolverSlot({ ...sp, damages: danoCheio, mira: mira && { ...mira, mover: true } }, nv));
        if (OBR.isAvailable && quem.length) await pedirResistencia({ ...cfg, max: 0 }, sp);
      } } });
    }
    if (cfg.porTurno) {
      const d = danosTurno.find((x) => x.notation);
      const alvo = alvos[0];
      buffsAtivos = buffsAtivos.filter((x) => x.nome !== cfg.nome);
      buffsAtivos.push({ nome: cfg.nome, ...prazo(60), conc: true, defesa: `se ${nomeToken(alvo) || "o alvo"} falhou, a ilusão causa ${d?.notation || "2d8"} psíquico em cada turno seu`,
        botao: { texto: "Causar dano", fn: () => danoDaMagia({ ...sp, damages: danosTurno }) } });
      render();
    }
    return true;
  }
  if (RE_INVISIVEL.test(sp.name)) {
    const alvos = await escolherAlvos({ titulo: "Invisibilidade: em quem?", max: Math.max(1, nv - 1), incluirEu: true, dica: "Toque. Pode ser você. Acaba quando a criatura ataca, causa dano ou conjura." });
    if (!alvos) return true;
    await useAndRoll0(sp);
    if (OBR.isAvailable && alvos.length) {
      const ids = alvos.map((i) => i.id);
      await OBR.broadcast.sendMessage(CANAL_STATUS, { add: "invisível", ids, de: sheet?.name || "", magia: "Invisibilidade" }, { destination: "ALL" });
      if (concAtual()) salvarConc({ ...concAtual(), status: "invisível", ids });
      const nomes = alvos.map(nomeToken).join(", ");
      setStatus(`Invisibilidade em ${nomes}: acaba quando atacar, causar dano ou conjurar. Vantagem no ataque que a encerra.`);
    }
    return true;
  }
  if (/^(guidance|orienta[cç][aã]o)$/i.test(sp.name)) {
    const alvos = await escolherAlvos({ titulo: "Orientação: em quem?", max: 1, incluirEu: true, dica: "Escolha com o alvo uma perícia: +1d4 nos testes dela por 1 minuto." });
    if (!alvos) return true;
    await useAndRoll0(sp);
    if (OBR.isAvailable && alvos.length) {
      const ids = alvos.map((i) => i.id);
      await OBR.broadcast.sendMessage(CANAL_STATUS, { add: "orientação", ids, de: sheet?.name || "", magia: "Orientação" }, { destination: "ALL" });
      if (concAtual()) salvarConc({ ...concAtual(), status: "orientação", ids });
    }
    return true;
  }
  if (/^(detect thoughts|detectar pensamentos)$/i.test(sp.name)) {
    await useAndRoll0(sp);
    buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Detectar Pensamentos");
    buffsAtivos.push({ nome: "Detectar Pensamentos", ...prazo(60), conc: true, defesa: "lê pensamentos superficiais a até 9 m; sondar mais fundo pede resistência de Sabedoria",
      botao: { texto: "Sondar", fn: async () => {
        const alvos = await escolherAlvos({ titulo: "Sondar a mente de quem?", max: 1, incluirEu: false });
        if (!alvos) return;
        brilho("generic.healing.purple", alvos[0]);
        await pedirResistencia({ nome: "Detectar Pensamentos", atr: ["SAB"], falha: "você lê o que está no fundo da mente", passa: "a magia acaba" }, sp);
      } } });
    render();
    return true;
  }
  if (RE_AGATHYS.test(sp.name)) {
    const pv = 5 * nv;
    await useAndRoll0({ ...sp, damages: [] });
    const t = tempHp();
    if (t && poolValue(t) < pv) setPoolValue(t, pv);
    buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Armadura de Agathys");
    buffsAtivos.push({ nome: "Armadura de Agathys", ...prazo(3600), enquanto: "pvTemp", defesa: `quem acertar você corpo a corpo leva ${pv} de frio, enquanto durarem os PV temporários`,
      botao: { texto: "Me acertaram", fn: async () => {
        const alvo = (await escolherAlvos({ titulo: "Quem acertou você?", max: 1, incluirEu: false }))?.[0];
        if (alvo) brilho("generic.impact.frost_impact", alvo);
        await publish({ kind: "resultado", res: "dano", label: "Armadura de Agathys", sub: `${pv} de frio${alvo ? ` em ${nomeToken(alvo)}` : ""}`, total: pv, cura: false });
      } } });
    setStatus(`Armadura de Agathys: ${pv} PV temporários por 1 hora.`);
    render();
    return true;
  }
  if (RE_RAJADA_MISTICA.test(sp.name) || magiaPsiquica) { await castSpell(sp, true); return true; }
  return false;
}
const nomeToken = (i) => i?.text?.plainText?.trim() || i?.name || "";
const avisarRepulsiva = async () => announce("empurra o alvo", ["Rajada Repulsiva", nomeToken((await alvosAtuais())[0]), "até 3 m para longe"], "").catch(() => {});
/** Só o dano de uma magia que já está de pé, com o efeito no alvo. */
async function danoDaMagia(sp) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  busy = true;
  try {
    const fx = await efeitoDe({ ...sp, duration: "" }, true);
    return await rolarDanos({ ...sp, attackBonus: null }, { isSpell: true, fx });
  } finally { busy = false; render(); }
}
/** Invisibilidade acaba quando quem está invisível ataca ou conjura. */
async function sairDaInvisibilidade(nome) {
  const c = concAtual();
  if (!c || c.status !== "invisível" || RE_INVISIVEL.test(nome || "")) return;
  const eu = await meuToken([]).catch(() => null);
  if (!eu || !c.ids?.includes(eu.id)) return;
  if (c.ids.length > 1) { // os outros continuam invisíveis
    salvarConc({ ...c, ids: c.ids.filter((x) => x !== eu.id) });
    return statusNoMeuToken("remove", "invisível");
  }
  encerrarConcentracao("atacou ou conjurou");
}
function recuperarEspaco(chave, quantos, texto) {
  const r = recursoChave(sheet, chave), pacto = espacoDePacto(sheet);
  if (!r || poolValue(r) <= 0) return setStatus(`${texto}: já foi usada hoje.`, true);
  if (!pacto || poolDamage(pacto) <= 0) return setStatus("Os espaços de pacto já estão cheios.", true);
  changePool(r, -1);
  const antes = poolValue(pacto);
  changePool(pacto, quantos);
  meuToken([]).then((eu) => brilho("generic.healing.purple", eu)).catch(() => {});
  announce(`usa ${texto}`, [`recupera ${poolValue(pacto) - antes} espaço de pacto`], "").catch(() => {});
  render();
}
const astuciaMagica = () => { const p = espacoDePacto(sheet); return recuperarEspaco("magicalCunning", nivelBruxo(sheet) >= 20 ? p?.total : Math.ceil((p?.total || 2) / 2), "Astúcia Mágica"); };
async function menteDesperta() {
  const alvo = (await escolherAlvos({ titulo: "Mente Desperta: com quem?", max: 1, incluirEu: false, dica: "Alguém que você vê a até 9 m." }))?.[0];
  if (!alvo && OBR.isAvailable) return;
  const min = nivelBruxo(sheet), km = Math.max(1, modDe(sheet, "charisma")) * 1.5;
  for (const i of [await meuToken([]).catch(() => null), alvo]) brilho("generic.healing.purple", i);
  buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Mente Desperta");
  buffsAtivos.push({ nome: "Mente Desperta", ...prazo(min * 60), defesa: `telepatia com ${nomeToken(alvo) || "o escolhido"} por ${min} min, a até ${String(km).replace(".", ",")} km` });
  await announce(`abre a mente para ${nomeToken(alvo) || "alguém"}`, ["Mente Desperta", "Ação bônus", `${min} min`], "");
  render();
}
// Magias de fora do combate: ficam só na aba Magias.
const RE_FORA_COMBATE = /^(detect|identify|comprehend|message$|mage hand|minor illusion|dancing lights|prestidigitation|mending|disguise self|speak with|unseen servant|illusory script|tongues|find familiar|alarm|druidcraft|elementalism|purify|create or destroy|locate|find traps|gentle repose|augury|animal messenger|pass without|enhance ability|darkvision|beast sense|longstrider|jump$|protection from poison)/i;
/** O que a magia faz, em poucas palavras, para a aba Combate. */
function efeitoCurto(sp) {
  const livre = usoGratis(sp);
  const cd = `CD ${sp.dc ?? cdMagia()}`, nv = sp.noSlot || (livre && poolValue(livre) > 0) ? sp.level : slotPara(sp.level)?.level || sp.level;
  const cfg = MAGIAS_SALVA.find((x) => x.re.test(sp.name));
  const dano = sp.damages.find((d) => d.notation);
  if (cfg?.sobe && dano) {
    const jaSobe = sheet.spells.find((x) => x.id === sp.id)?.damages.some((d) => /slotLevel/i.test(d.amount));
    return `${cfg.atr[0]} ${cd}: ${jaSobe ? dano.notation : somaDados(dano.notation, cfg.sobe * (nv - sp.level))} ${damagePt(dano.damageType)}${cfg.curto ? ` ${cfg.curto}` : ""}`;
  }
  if (cfg?.porTurno) return `${cfg.atr[0]} ${cd}: ${dano?.notation || "2d8"} psíquico por turno`;
  if (RE_FOGO_FADAS.test(sp.name)) return `DES ${cd}: vantagem contra o alvo`;
  if (cfg) return `${cfg.atr[0]} ${cd}: ${cfg.falha}`;
  if (RE_AUXILIO.test(sp.name)) return `+${5 * (nv - 1)} PV atuais e máximos em até 3`;
  if (RE_RESTAURACAO_MENOR.test(sp.name)) return "Tira cego, surdo, paralisado ou envenenado";
  if (/^(guidance|orienta[cç][aã]o)$/i.test(sp.name)) return "+1d4 nos testes de uma perícia de um aliado";
  if (RE_RESISTENCIA.test(sp.name) && !resistenciaAntiga(sp)) return "Aliado reduz 1d4 de um tipo de dano, 1 vez por turno";
  if (/^(fog cloud|n[eé]voa( obscurecente)?|nuvem de n[eé]voa)$/i.test(sp.name)) return "Névoa de 6 m de raio: ninguém enxerga dentro";
  if (RE_BOM_FRUTO.test(sp.name)) return "10 frutos de 1 PV cada";
  if (ehMagiaDeCura(sp)) { const d = curaNoCirculo(sp, nv).damages[0]; return `Cura ${d.notation || d.amount}${RE_CURA_VARIOS.test(sp.name) ? " em até 6" : ""}`; }
  if (/^(hex|bruxaria)$/i.test(sp.name)) return "+1d6 necrótico nos seus ataques";
  if (RE_AGATHYS.test(sp.name)) return `${5 * nv} PV temporários e frio de volta`;
  if (RE_INVISIVEL.test(sp.name)) return "Some até atacar ou conjurar";
  if (/^(misty step|passo nebuloso)$/i.test(sp.name)) return "Teleporta até 9 m";
  return "";
}
/** Magias e poderes para as listas da aba Combate. As magias continuam na aba Magias e gastam o mesmo espaço. */
function magiasDeCombate(s) {
  const todas = nivelBruxo(s) || nivelDruida(s); // nas outras classes, só cura e suporte
  const fera = feraAtual();
  const temPreparada = s.spells.some((x) => x.prepared);
  const magias = s.spells.filter((x) => (todas || ehSuporte(x)) && x !== golpeCerteiro(s) && !(x.level === 0 && x.attackBonus != null) && (!fera || podeNaForma(s, x)) && !x.ritual && !RE_FORA_COMBATE.test(x.name) && (!temPreparada || x.prepared || x.level === 0));
  const tipo = (x) => (/bonus|b[oô]nus/i.test(`${x.castingTime} ${x.actionType}`) ? "bonus" : /reaction|rea[cç]/i.test(`${x.castingTime} ${x.actionType}`) ? "reaction" : "action");
  const cartas = (t) => magias.filter((x) => tipo(x) === t).map((x) => spellCard(x, true));
  const mente = ehGrandeAntigo(s) && entryCard({ key: "b:mente", title: "Mente Desperta", sub: "Telepatia com alguém a até 9 m", use: el("button", { class: "use-btn", text: "Usar", onclick: menteDesperta }) });
  const grupos = { action: cartas("action"), bonus: [...cartas("bonus"), mente].filter(Boolean), reaction: cartas("reaction") };
  return Object.fromEntries(Object.entries(grupos).filter(([, x]) => x.length));
}
function bruxoCard(s, naAbaMagias = false) {
  if (!nivelBruxo(s)) return null;
  const antigo = ehGrandeAntigo(s);
  const pacto = espacoDePacto(s), ast = recursoChave(s, "magicalCunning"), per = recursoChave(s, "pearlOfPower");
  if (!pacto && !ast && !per && !antigo) return null;
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes);
  const cheio = !pacto || poolDamage(pacto) <= 0;
  const botao = (r, fn) => el("button", { class: "use-btn", text: "Usar", disabled: poolValue(r) <= 0 || cheio, onclick: fn });
  return el("div", { class: "card smite" },
    pacto && el("div", { class: "pool" }, el("div", { class: "name" }, `🐙 Espaços de pacto (${pacto.level}º círculo)`, el("small", { text: "voltam no descanso curto" })), counterFor(pacto, "Espaços de pacto")),
    ast && linha(`Astúcia Mágica (${poolValue(ast)}/${ast.total}): em 1 minuto, recupera ${Math.ceil((pacto?.total || 2) / 2)} espaço.`, botao(ast, astuciaMagica)),
    per && linha(`Pérola do Poder (${poolValue(per)}/${per.total}): recupera 1 espaço, uma vez por dia.`, botao(per, () => recuperarEspaco("pearlOfPower", 1, "Pérola do Poder"))),
    antigo && naAbaMagias && linha("Mente Desperta: ação bônus, telepatia com alguém a até 9 m.", el("button", { class: "use-btn", text: "Usar", onclick: menteDesperta })),
    antigo && linha("Magias Psíquicas: o dano das suas magias é", el("button", { class: `chip-btn${magiaPsiquica ? "" : " heal"}`, text: `${magiaPsiquica ? "" : "✓ "}Normal`, onclick: () => { magiaPsiquica = false; render(); } }),
      el("button", { class: `chip-btn${magiaPsiquica ? " heal" : ""}`, text: `${magiaPsiquica ? "✓ " : ""}Psíquico`, onclick: () => { magiaPsiquica = true; render(); } })));
}

// ---------- Mestre Bêbado (monge, 2024): foco, Rajada de Golpes, defesas ----------
const nivelMonge = (s) => s?.classes.find((c) => /monk|monge/i.test(c.name))?.level || 0;
const ehMestreBebado = (s) => nivelMonge(s) >= 3 && [...s.features, ...s.classes].some((x) => /drunken master|mestre b[eê]bado/i.test(x.name || ""));
// Ficha com "ki" segue a regra de 2014; com "foco", a de 2024.
const mongeAntigo = (s) => { const r = recursoFoco(s); return !!r && /\bki\b|kipoints/i.test(`${r.key} ${r.name}`); };
const dadoMarcial = (s) => { const n = nivelMonge(s); if (mongeAntigo(s)) return n >= 17 ? "d10" : n >= 11 ? "d8" : n >= 5 ? "d6" : "d4"; return n >= 17 ? "d12" : n >= 11 ? "d10" : n >= 5 ? "d8" : "d6"; };
const recursoFoco = (s) => (nivelMonge(s) > 0 && s.resources.find((r) => /focuspoints|kipoints|focus points|\bki\b|pontos de foco/i.test(`${r.key} ${r.name}`))) || null;
const cdFoco = (s) => 8 + profDe(s) + modDe(s, "wisdom");
const socoDe = (s) => s.actions.find((a) => a.attackBonus != null && RE_DESARMADO.test(a.name));
let rajadaResta = 0; // golpes que faltam da Rajada de Golpes
const golpeExtra = (nome) => { const a = socoDe(sheet); return a ? { ...a, name: `Unarmed Strike (${nome})`, actionType: "bonus" } : null; };
function gastarFoco(nome) {
  const f = recursoFoco(sheet);
  if (!f || poolValue(f) <= 0) { setStatus(`${nome}: sem pontos de ${nomeFoco(sheet)} (voltam no descanso curto).`, true); return false; }
  changePool(f, -1);
  return true;
}
const efeitoTurno = (nome, defesa, extra = {}) => { buffsAtivos = buffsAtivos.filter((x) => x.nome !== nome); buffsAtivos.push({ nome, ...prazo(6), defesa, ...extra }); };
const golpesDaRajada = (s) => (nivelMonge(s) >= 10 && !mongeAntigo(s) ? 3 : 2);
const nomeFoco = (s) => (mongeAntigo(s) ? "ki" : "foco");
async function rajadaDeGolpes() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (!gastarFoco("Rajada de Golpes")) return;
  rajadaResta = golpesDaRajada(sheet);
  const bebado = ehMestreBebado(sheet);
  if (bebado) efeitoTurno("Técnica Bêbada", "sem levar ataques de oportunidade e +3 m de deslocamento neste turno");
  brilho("generic.marker.simple.yellow.complete", await meuToken([]).catch(() => null));
  await announce("usa Rajada de Golpes", ["Ação bônus", `1 ${nomeFoco(sheet)}`, `${rajadaResta} golpes`, bebado && "Técnica Bêbada: Desengajar e +3 m"], "");
  setStatus(`Rajada de Golpes: escolha o alvo e bata ${rajadaResta} vezes.`);
  render();
}
async function golpeDaRajada() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (ataquePendente) return setStatus("Diga antes se o golpe anterior acertou.", true);
  const a = golpeExtra("rajada de golpes");
  if (!a || rajadaResta <= 0) return;
  rajadaResta--;
  await useAndRoll(a, "golpeia na Rajada de Golpes", ["Ação bônus"], "");
  render();
}
async function manobraDeFoco(nome, foco) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (foco && !gastarFoco(nome)) return;
  const eu = await meuToken([]).catch(() => null);
  if (mongeAntigo(sheet)) { // 2014: Defesa Paciente é só Esquivar; Passo do Vento é Desengajar ou Disparada
    const defesa = nome === "Defesa Paciente";
    brilho(defesa ? "generic.marker.shield_rampart.complete" : "whirlwind", eu);
    if (defesa) efeitoTurno(nome, "Esquiva: ataques contra você têm desvantagem e vantagem em resistências de Destreza, até o seu próximo turno", { vantagemDes: true });
    else efeitoTurno(nome, "Desengajar ou Disparada; salto dobrado neste turno");
    return announce(`usa ${nome}`, ["Ação bônus", defesa ? "1 ki: Esquivar" : "1 ki: Desengajar ou Disparada, salto dobrado"], "");
  }
  if (nome === "Defesa Paciente") {
    brilho("generic.marker.shield_rampart.complete", eu);
    if (foco) efeitoTurno("Defesa Paciente", "Esquiva: ataques contra você têm desvantagem e vantagem em resistências de Destreza, até o seu próximo turno", { vantagemDes: true });
    return announce("usa Defesa Paciente", ["Ação bônus", foco ? "1 foco: Desengajar e Esquivar" : "Desengajar"], "");
  }
  brilho("whirlwind", eu);
  if (foco) efeitoTurno("Passo do Vento", "Desengajar e Disparada; salto dobrado neste turno");
  return announce("usa Passo do Vento", ["Ação bônus", foco ? "1 foco: Desengajar e Disparada, salto dobrado" : "Disparada"], "");
}
let deflexao = null; // { reduz } última deflexão, para devolver o golpe
async function defletir() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  busy = true;
  try {
    brilho("shield.complete", await meuToken([]).catch(() => null));
    const o = await rollDice("Defletir Ataques (reduz o dano)", `1d10+${Math.max(0, modDe(sheet, "dexterity")) + nivelMonge(sheet)}`);
    if (o && typeof o.total === "number") { deflexao = { reduz: o.total, em: Date.now() }; setStatus(`Defletir Ataques: reduz ${o.total} do dano (reação).`); }
  } finally { busy = false; render(); }
}
async function devolverGolpe() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  const f = recursoFoco(sheet);
  if (!f || poolValue(f) <= 0) return setStatus("Sem pontos de foco.", true);
  const alvos = await escolherAlvos({ titulo: "Devolver o golpe em quem?", max: 1, incluirEu: false, dica: "A até 1,5 m se o ataque foi corpo a corpo, ou 18 m se foi à distância." });
  if (!alvos) return;
  gastarFoco("Defletir Ataques");
  deflexao = null;
  const mod = modDe(sheet, "dexterity");
  const dano = `2${dadoMarcial(sheet)}${mod ? fmtMod(mod).replace("−", "-") : ""}`;
  busy = true;
  try {
    const eu = await meuToken([]).catch(() => null);
    if (eu && alvos[0]) enviar(instrucoes({ kind: "proj", id: "generic.weapon_attacks.ranged.bullet.orange" }, eu, alvos), "defletir").catch(() => {});
    await announce("devolve o golpe", ["Defletir Ataques", "1 foco", `CD ${cdFoco(sheet)} Destreza`], "");
    if (OBR.isAvailable && alvos.length) await pedirResistencia({ nome: "Defletir Ataques", atr: ["DES"], cd: cdFoco(sheet), falha: "leva o dano", passa: "nada acontece" }, null);
    await rollDice("Defletir Ataques (dano, mesmo tipo do ataque)", dano);
  } finally { busy = false; render(); }
}
async function metabolismo() {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  const r = recursoChave(sheet, "uncannyMetabolism"), f = recursoFoco(sheet);
  if (r && poolValue(r) <= 0) return setStatus("Metabolismo Sobrenatural: já foi usado hoje.", true);
  busy = true;
  try {
    if (r) changePool(r, -1);
    if (f) setPoolValue(f, f.total);
    brilho("generic.healing.green", await meuToken([]).catch(() => null));
    const o = await rollDice("Metabolismo Sobrenatural (cura)", `1${dadoMarcial(sheet)}+${nivelMonge(sheet)}`);
    if (o && typeof o.total === "number" && mainHp()) changePool(mainHp(), o.total);
    await announce("usa Metabolismo Sobrenatural", ["ao rolar iniciativa", "foco cheio", o?.total ? `+${o.total} PV` : ""], "");
  } finally { busy = false; render(); }
}
function mongeCard(s) {
  if (!nivelMonge(s)) return null;
  const f = recursoFoco(s), met = recursoChave(s, "uncannyMetabolism"), ri = recursoChave(s, "relentlessEndurance");
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes);
  return el("div", { class: "card smite" },
    f && el("div", { class: "pool" }, el("div", { class: "name" }, `👊 Pontos de ${nomeFoco(s)}`, el("small", { text: `voltam no descanso curto · CD ${cdFoco(s)}` })), counterFor(f, "Pontos de foco")),
    f && el("p", { class: "desc", text: `O que gasta ${nomeFoco(s)} está em Ações bônus${mongeAntigo(s) ? "" : " e Reações"}, abaixo das armas.` }),
    met && linha(`Metabolismo Sobrenatural (${poolValue(met)}/${met.total}): ao rolar iniciativa, enche o foco e cura 1${dadoMarcial(s)}+${nivelMonge(s)}.`,
      el("button", { class: "use-btn", text: "Usar", disabled: poolValue(met) <= 0, onclick: metabolismo })),
    ri && el("p", { class: "desc", text: `🛡️ Resistência Implacável (${poolValue(ri)}/${ri.total}): ao cair a 0 PV aqui no painel, fica com 1 sozinho.` }));
}
/** Ações de monge para as listas da aba Combate: { bonus: [...], reaction: [...] }. */
function mongeAcoes(s) {
  if (!nivelMonge(s)) return {};
  const f = recursoFoco(s), n = f ? poolValue(f) : 0, des = modDe(s, "dexterity"), golpes = golpesDaRajada(s), antigo = mongeAntigo(s), bebado = ehMestreBebado(s);
  const naFicha = (re) => s.actions.some((a) => re.test(a.name)); // a ficha já traz a ação: não repete
  const b = (texto, fn, { forte = false, off = false, title = "" } = {}) => el("button", { class: forte ? "use-btn" : "chip-btn", text: texto, title, disabled: off, onclick: fn });
  const botoes = (...x) => el("div", { class: "actions" }, ...x.filter(Boolean));
  const p = (text) => el("p", { class: "desc", text });
  const custo = { text: `1 ${nomeFoco(s)}`, cls: n > 0 ? "accent" : "" };
  const devolver = `2${dadoMarcial(s)}${des ? fmtMod(des) : ""}`;
  const manobra = (nome) => botoes(
    b(antigo ? "Usar" : "1 foco", () => manobraDeFoco(nome, true), { forte: true, off: n <= 0, title: n <= 0 ? "Sem pontos de foco" : "" }),
    !antigo && b("Grátis", () => manobraDeFoco(nome, false)));
  return {
    bonus: [
      f && !naFicha(/flurry of blows|rajada de golpes/i) && entryCard({ key: "m:rajada", title: "Rajada de Golpes", tags: [custo],
        sub: rajadaResta ? `Falta${rajadaResta > 1 ? "m" : ""} ${rajadaResta}: escolha o alvo no mapa e golpeie` : `${golpes} socos${bebado ? ", sem ataque de oportunidade e +3 m" : ""}`,
        use: rajadaResta ? botoes(b(`Golpear (${rajadaResta})`, golpeDaRajada, { forte: true }), b("Parar", () => { rajadaResta = 0; render(); }))
          : b("Usar", rajadaDeGolpes, { forte: true, off: n <= 0, title: n <= 0 ? "Sem pontos de foco" : "" }),
        body: [p(`Gasta 1 ${nomeFoco(s)} e dá ${golpes} socos, no mesmo alvo ou em alvos diferentes.${bebado ? " Com a Técnica Bêbada, você também se afasta sem levar ataques de oportunidade e anda 3 m a mais neste turno." : ""}`)] }),
      f && !naFicha(/patient defense|defesa paciente/i) && entryCard({ key: "m:defesa", title: "Defesa Paciente", tags: [antigo && custo], sub: antigo ? "Esquivar" : "Desengajar e Esquivar", use: manobra("Defesa Paciente"),
        body: [p(antigo ? "Esquivar na ação bônus: até o seu próximo turno, quem ataca você tem desvantagem, e você tem vantagem em resistências de Destreza." : "Com 1 foco, Desengajar e Esquivar juntos: até o seu próximo turno, quem ataca você tem desvantagem, e você tem vantagem em resistências de Destreza. Sem gastar foco, só Desengajar.")] }),
      f && !naFicha(/step of the wind|passo do vento/i) && entryCard({ key: "m:passo", title: "Passo do Vento", tags: [antigo && custo], sub: antigo ? "Desengajar ou Disparada, e pulo" : "Desengajar, Disparada e pulo", use: manobra("Passo do Vento"),
        body: [p(antigo ? "Desengajar ou Disparada na ação bônus, e a distância do seu pulo dobra neste turno." : "Com 1 foco, Desengajar e Disparada juntos, e a distância do seu pulo dobra neste turno. Sem gastar foco, só Disparada.")] }),
      socoDe(s) && !s.actions.some((a) => a.actionType === "bonus" && (RE_DESARMADO.test(a.name) || /martial arts|artes marciais/i.test(a.name))) && entryCard({ key: "m:soco", title: "Soco extra (Artes Marciais)", sub: `1 soco, sem gastar ${nomeFoco(s)}`,
        use: b("Usar", async () => { const a = golpeExtra("ação bônus"); if (a) await useAction(a); }, { forte: true }) }),
    ].filter(Boolean),
    reaction: nivelMonge(s) < 3 || antigo || !f || naFicha(/deflect (attacks|missiles)|defletir/i) ? [] : [
      entryCard({ key: "m:defletir", title: "Defletir Ataques", sub: deflexao ? `Reduziu ${deflexao.reduz}. Se zerou o dano, devolva` : `Reduz 1d10${fmtMod(Math.max(0, des) + nivelMonge(s))} do dano de um ataque`,
        use: b("Defletir", defletir, { forte: !deflexao }),
        body: [p("Quando um ataque com dano contundente, cortante ou perfurante acertar você, use a reação para reduzir o dano. Se zerar, pode devolver o golpe.")] }),
      entryCard({ key: "m:devolver", title: "Devolver o ataque", tags: [custo], sub: `Se zerou o dano: Destreza CD ${cdFoco(s)} ou ${devolver}`,
        use: b("Devolver", devolverGolpe, { forte: !!deflexao, off: n <= 0, title: n <= 0 ? "Sem pontos de foco" : "" }),
        body: [p(`Parte da mesma reação, quando Defletir Ataques zera o dano. Gasta 1 foco: o alvo faz resistência de Destreza CD ${cdFoco(s)} ou leva ${devolver}, do mesmo tipo do ataque. Alcance de 1,5 m se o ataque foi corpo a corpo, ou 18 m se foi à distância.`)] }),
    ],
  };
}

// ---------- Druida: Forma Selvagem (com as feras de feras.js) e poderes dos círculos ----------
// Regra de 2024: mantém os PV e ganha PV temporários. Ficha em que a Forma Selvagem é ação ou volta inteira no descanso
// curto segue a de 2014: os PV da fera entram como temporários, e a forma acaba quando eles acabam.
const nivelDruida = (s) => s?.classes.find((c) => /druid/i.test(c.name))?.level || 0;
const RE_FORMA = /^(combat )?(wild ?shape|forma selvagem)( de combate)?\b/i;
const RE_COMPANHEIRO = /^(wild companion|companheiro selvagem)$/i;
const CIRCULOS = {
  terra: /^land:|circle of (the )?land|c[ií]rculo da terra/i, lua: /^moon:|circle of (the )?moon|c[ií]rculo da lua/i, mar: /^sea:|circle of (the )?sea|c[ií]rculo do mar/i,
  estrelas: /^stars:|circle of (the )?stars|c[ií]rculo das estrelas/i, esporos: /^spores:|circle of (the )?spores|c[ií]rculo dos esporos/i,
  fogo: /^wildfire:|circle of (the )?wildfire|c[ií]rculo do fogo selvagem/i, pastor: /^shepherd:|circle of (the )?shepherd|c[ií]rculo do pastor/i, sonhos: /^dreams:|circle of (the )?dreams|c[ií]rculo dos sonhos/i,
};
const temCirculo = (s, qual) => nivelDruida(s) >= 2 && [...s.features, ...s.classes].some((x) => CIRCULOS[qual].test(String(x.name || "").trim()));
const recursoForma = (s) => (nivelDruida(s) >= 2 && s.resources.find((r) => /wild ?shape|forma selvagem/i.test(`${r.key} ${r.name}`))) || null;
const druidaAntigo = (s) => recursoForma(s)?.reset === "shortRest" || s.actions.some((a) => RE_FORMA.test(a.name) && a.actionType === "action");
const cdDruida = (s) => s.spellLists.find((l) => /druid/i.test(l.name) && typeof l.dc === "number")?.dc ?? 8 + profDe(s) + modDe(s, "wisdom");
const ataqueDruida = (s) => s.spellLists.find((l) => /druid/i.test(l.name) && typeof l.attackBonus === "number")?.attackBonus ?? profDe(s) + modDe(s, "wisdom");
/** O que o nível permite: ND máximo, voo, natação e quantas formas conhece. */
function limiteForma(s) {
  const n = nivelDruida(s), antigo = druidaAntigo(s), lua = temCirculo(s, "lua");
  let nd = n >= 8 ? 1 : n >= 4 ? 0.5 : 0.25;
  if (lua) nd = Math.max(nd, antigo ? (n >= 6 ? Math.floor(n / 3) : 1) : n >= 3 ? Math.floor(n / 3) : nd);
  return { nd, voo: n >= 8, nado: !antigo || n >= 4, formas: antigo ? 99 : n >= 8 ? 8 : n >= 4 ? 6 : 4 };
}
const ndTexto = (nd) => ({ 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" }[nd] || String(nd));
const ferasPermitidas = (s) => { const l = limiteForma(s); return FERAS.filter((f) => f.nd <= l.nd && (l.voo || !/voo/.test(f.desl)) && (l.nado || !/nata/.test(f.desl))); };

const FORMA_KEY = "dicecloud-roller/forma"; // { [idDaFicha]: { fera, ate } }
const CONHECIDAS_KEY = "dicecloud-roller/formas-conhecidas"; // { [idDaFicha]: [ids] }
const K_ESCALA = "dicecloud-roller/escala"; // tamanho original do token, enquanto está em forma de animal
const STATUS_FORMA = "forma selvagem";
const idFicha = () => extractCreatureId(config.link) || "?";
const formaSalva = () => store.get(FORMA_KEY, {})[idFicha()] || null;
const salvarForma = (v) => { const t = store.get(FORMA_KEY, {}); if (v) t[idFicha()] = v; else delete t[idFicha()]; store.set(FORMA_KEY, t); };
/** A fera em que o personagem está transformado, ou null. */
function feraAtual() {
  if (!sheet || !nivelDruida(sheet)) return null;
  const f = formaSalva();
  return f && f.ate > Date.now() ? FERAS.find((x) => x.id === f.fera) || null : null;
}
const caDaFera = (s, f) => (temCirculo(s, "lua") && !druidaAntigo(s) ? Math.max(f.ca, 13 + modDe(s, "wisdom")) : f.ca);
const pvDaForma = (s, f) => (druidaAntigo(s) ? f.pv : nivelDruida(s) * (temCirculo(s, "lua") ? 3 : 1));
let formaRadiante = false; // Lua nível 6 (2024): os ataques da forma podem causar dano radiante

/** A ficha como ela fica na forma de animal: Força, Destreza e Constituição da fera, com as proficiências do druida. */
function comForma(s) {
  const f = feraAtual();
  if (!f) return s;
  const novo = { strength: f.atr[0], dexterity: f.atr[1], constitution: f.atr[2] };
  const mod = (v) => Math.floor((v - 10) / 2);
  const dif = (k) => (k in novo ? mod(novo[k]) - modDe(s, k) : 0);
  const conLua = temCirculo(s, "lua") && !druidaAntigo(s) && nivelDruida(s) >= 6 ? modDe(s, "wisdom") : 0;
  return {
    ...s,
    abilities: s.abilities.map((a) => (a.key in novo ? { ...a, score: novo[a.key], mod: mod(novo[a.key]) } : a)),
    saves: s.saves.map((x) => { const k = abilityOf(x.key); return { ...x, mod: x.mod + dif(k) + (k === "constitution" ? conLua : 0) }; }),
    skills: s.skills.map((x) => ({ ...x, mod: Math.max(x.mod + dif(abilityOf(x.ability)), f.peric?.[tr(x.name)] ?? -99) })),
    checks: s.checks.map((x) => (/^(initiative|iniciativa)$/i.test(x.key || x.name) ? { ...x, mod: x.mod + dif("dexterity") } : x)),
    stats: s.stats.map((x) => (["armor", "armorClass", "ac"].includes(x.key) ? { ...x, value: caDaFera(s, f) } : ["speed", "walkingSpeed"].includes(x.key) ? { ...x, value: f.desl.split(",").slice(0, /^\d+,\d/.test(f.desl) ? 2 : 1).join(",") } : x)),
  };
}
const CASAS = { "Miúdo": 0.5, "Pequeno": 1, "Médio": 1, "Grande": 2, "Enorme": 3 };
/** Token do tamanho do animal; sem `fera`, volta ao tamanho de antes. */
async function tamanhoDaForma(fera) {
  const t = await meuToken([]);
  if (!t || (!fera && !t.metadata?.[K_ESCALA])) return;
  await OBR.scene.items.updateItems([t.id], (its) => {
    for (const it of its) {
      const orig = it.metadata[K_ESCALA] || { x: it.scale.x, y: it.scale.y };
      if (!fera) { it.scale = { x: orig.x, y: orig.y }; delete it.metadata[K_ESCALA]; continue; }
      const k = (CASAS[fera.tam] || 1) / tamanhoToken({ image: it.image, grid: it.grid, scale: orig });
      it.metadata[K_ESCALA] = { x: orig.x, y: orig.y };
      it.scale = { x: orig.x * k, y: orig.y * k };
    }
  });
}
function gastarForma(nome) {
  const r = recursoForma(sheet);
  if (!r || poolValue(r) <= 0) { setStatus(`${nome}: sem usos de Forma Selvagem (1 volta no descanso curto, todos no longo).`, true); return false; }
  changePool(r, -1);
  return true;
}
async function virarFera(f) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  if (!gastarForma("Forma Selvagem")) return;
  const antigo = druidaAntigo(sheet), pv = pvDaForma(sheet, f), horas = Math.max(1, Math.floor(nivelDruida(sheet) / 2));
  salvarForma({ fera: f.id, ate: Date.now() + horas * 3600000 });
  formaRadiante = false;
  const t = tempHp();
  if (t && (antigo || poolValue(t) < pv)) setPoolValue(t, pv);
  render();
  const eu = await meuToken([]).catch(() => null);
  for (const id of ["generic.impact.side_impact_smoke.1", "generic.healing.green"]) brilho(id, eu, 2);
  if (OBR.isAvailable) {
    await tamanhoDaForma(f).catch((err) => console.info("[forma] tamanho do token", err));
    await gravarCaNoToken().catch(() => {});
    statusNoMeuToken("add", STATUS_FORMA);
  }
  await announce(`vira ${tr(f.n)}`, ["Forma Selvagem", antigo && !temCirculo(sheet, "lua") ? "Ação" : "Ação bônus", `CA ${caDaFera(sheet, f)}`, `${pv} PV temporários`, `até ${horas} h`], "");
}
/** Volta à forma normal. Os PV temporários só somem na regra de 2014, em que eram os PV da fera. */
async function voltarDaForma(motivo = "") {
  const salva = formaSalva();
  if (!salva) return;
  const f = FERAS.find((x) => x.id === salva.fera);
  salvarForma(null);
  const t = tempHp();
  if (sheet && druidaAntigo(sheet) && t && poolValue(t) > 0) setPoolValue(t, 0);
  render();
  if (OBR.isAvailable) {
    brilho("generic.impact.side_impact_smoke.1", await meuToken([]).catch(() => null), 2);
    await tamanhoDaForma(null).catch((err) => console.info("[forma] tamanho do token", err));
    await gravarCaNoToken().catch(() => {});
    statusNoMeuToken("remove", STATUS_FORMA);
  }
  await announce("volta à forma normal", [f && tr(f.n), motivo], "");
}
/** Chamada depois de perder PV: em 0 a forma acaba; na regra de 2014, quando acabam os PV da fera. */
function conferirForma() {
  if (!formaSalva()) return;
  if (mainHp() && poolValue(mainHp()) <= 0) voltarDaForma("caiu a 0 PV").catch(() => {});
  else if (druidaAntigo(sheet) && poolValue(tempHp()) <= 0) voltarDaForma("acabaram os PV do animal").catch(() => {});
}

/** Formas anotadas na ficha: "Formas conhecidas: Cavalo de Montaria, Gato." (nomes em português ou inglês). */
function formasDaFicha(s) {
  const texto = s.features.concat(s.actions).map((x) => `${x.summary} ${x.description}`).join("\n").match(/(?:formas conhecidas|known forms)[\s*]*:[\s*]*([^.\n]+)/i)?.[1];
  if (!texto) return [];
  const nomes = texto.split(/,|\s+e\s+|\s+and\s+/i).map(normNome).filter(Boolean);
  return nomes.map((n) => FERAS.find((f) => normNome(f.n) === n || normNome(f.en) === n)?.id).filter(Boolean);
}
function formasConhecidas(s) {
  const marcadas = store.get(CONHECIDAS_KEY, {})[idFicha()];
  if (marcadas) return marcadas; // o jogador já mexeu nas estrelas
  const ficha = formasDaFicha(s);
  return ficha.length ? ficha : temCirculo(s, "lua") ? ["brown-bear", "dire-wolf", "spider", "rat"] : ["wolf", "riding-horse", "spider", "rat"];
}
function marcarConhecida(id) {
  const lista = formasConhecidas(sheet), max = limiteForma(sheet).formas;
  if (!lista.includes(id) && lista.length >= max) return `Você já marcou ${max} formas. Tire uma antes: no descanso longo dá para trocar 1.`;
  store.set(CONHECIDAS_KEY, { ...store.get(CONHECIDAS_KEY, {}), [idFicha()]: lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id] });
  return "";
}
const danoPt = (dano) => dano.map(([d, t]) => `${d} ${damagePt(t)}`).join(" + ");
const salvaPt = (x) => `${x.atr} CD ${x.cd} ou ${x.cond ? "cai" : `${x.dado} de veneno${x.meia ? " (metade se passar)" : ""}`}`;
/** A ficha da fera, em texto. */
function fichaDaFera(s, f) {
  const p = (text) => el("p", { class: "desc", text });
  return el("div", { class: "entry-body" },
    p(`${f.tam} · CA ${caDaFera(s, f)} · ${f.desl}`),
    p(`FOR ${f.atr[0]} · DES ${f.atr[1]} · CON ${f.atr[2]} · INT, SAB e CAR são as suas`),
    p(f.sent),
    f.multi && p(`Ataques Múltiplos: ${f.multi}.`),
    f.atq.map((a) => p(`${a.n}: ${fmtMod(a.atk)}, ${a.alc || "1,5 m"}${a.dano.length ? `, ${danoPt(a.dano)}` : ""}${a.salva ? `. ${salvaPt(a.salva)}` : ""}${a.nota ? `. No acerto, ${a.nota}` : ""}.`)),
    (f.outras || []).map(([n, t]) => p(`${n}: ${t}`)),
    (f.tracos || []).map((t) => p(`${t}.`)));
}
/** Lista de animais por cima do painel: escolher a forma, ver a ficha e marcar as conhecidas. */
function escolherFera() {
  const s = sheet, lim = limiteForma(s), todas = ferasPermitidas(s);
  const caixa = el("section", { class: "sheet-overlay alvos feras" });
  const corpo = el("div", { class: "list" }), aviso = el("p", { class: "desc" });
  let busca = "", aberta = "";
  const plano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const desenhar = () => {
    const conhecidas = formasConhecidas(s), semUso = !recursoForma(s) || poolValue(recursoForma(s)) <= 0;
    const linha = (f) => el("div", { class: "entry" },
      el("div", { class: "entry-head" },
        el("button", { class: "entry-main", onclick: () => { aberta = aberta === f.id ? "" : f.id; desenhar(); } },
          el("span", { class: "entry-title" }, el("span", { text: f.n }), el("span", { class: "tag", text: `ND ${ndTexto(f.nd)}` })),
          el("span", { class: "entry-sub", text: `CA ${caDaFera(s, f)} · ${f.desl} · ${f.atq.filter((a) => a.dano.length).map((a) => danoPt(a.dano)).join(" / ") || "sem ataque"}` })),
        el("div", { class: "actions" },
          el("button", { class: "chip-btn", text: conhecidas.includes(f.id) ? "★" : "☆", title: conhecidas.includes(f.id) ? "Tirar das formas conhecidas" : "Marcar como forma conhecida", onclick: () => { aviso.textContent = marcarConhecida(f.id); desenhar(); } }),
          el("button", { class: "use-btn", text: "Virar", disabled: semUso, onclick: () => { caixa.remove(); virarFera(f); } }))),
      aberta === f.id && fichaDaFera(s, f));
    const vis = todas.filter((f) => plano(f.n).includes(plano(busca))).sort((a, b) => b.nd - a.nd || a.n.localeCompare(b.n));
    const suas = vis.filter((f) => conhecidas.includes(f.id)), outras = vis.filter((f) => !conhecidas.includes(f.id));
    corpo.replaceChildren(...[suas.length && sectionTitle(`Suas formas (${conhecidas.length}${lim.formas < 99 ? `/${lim.formas}` : ""})`), ...suas.map(linha), outras.length && sectionTitle("Outros animais do seu nível"), ...outras.map(linha), !vis.length && el("p", { class: "desc", text: "Nenhum animal com esse nome." })].filter(Boolean));
  };
  caixa.append(
    el("div", { class: "overlay-head" }, el("h2", { text: "Forma Selvagem" }), el("button", { class: "chip-btn", text: "Fechar", onclick: () => caixa.remove() })),
    el("p", { class: "desc", text: `ND até ${ndTexto(lim.nd)}${lim.voo ? "" : ", sem voo até o nível 8"}. Toque no nome para ver a ficha e na estrela para marcar as formas que você conhece.` }),
    el("input", { type: "search", placeholder: "Procurar animal", "aria-label": "Procurar animal", oninput: (e) => { busca = e.target.value; desenhar(); } }), aviso, corpo);
  document.body.append(caixa);
  desenhar();
}

/** Ataques da fera, no mesmo formato das ações da ficha. */
function ataquesDaFera(f) {
  return f.atq.map((a, i) => ({
    id: `fera-${f.id}-${i}`, usesUsed: 0, usesTotal: 0, reset: "", consumes: [], name: a.n, actionType: "attack", range: a.alc || "", summary: "", description: "", attackBonus: a.atk, fera: a,
    damages: a.dano.map(([d, tipo], j) => { const t = formaRadiante && j === 0 ? "radiant" : tipo; return /d/.test(d) ? { amount: d, notation: d, damageType: t } : { amount: d, notation: null, fixo: Number(d), damageType: t }; }),
  }));
}
async function salvaDaFera(nome, x) {
  if (!(await alvosAtuais()).length && OBR.isAvailable) return setStatus(`${nome}: selecione o alvo no mapa.`, true);
  if (x.dado) await danoDaMagia(poder(nome, x.dado, "poison"));
  if (OBR.isAvailable) await pedirResistencia({ nome, atr: [x.atr], cd: x.cd, cond: x.cond, falha: x.cond ? "cai" : "leva o veneno inteiro", passa: x.cond ? "fica de pé" : x.meia ? "metade do veneno" : "nada acontece" });
}
function cartasDaFera(f) {
  const b = (text, onclick, classe = "chip-btn") => el("button", { class: classe, text, onclick });
  const cartas = ataquesDaFera(f).map((a) => entryCard({
    key: `fera:${a.id}`, title: a.name, sub: `${fmtMod(a.attackBonus)} para acertar${a.damages.length ? ` · ${a.damages.map((d) => `${danoTexto(d)} ${damagePt(d.damageType)}`).join(" + ")}` : ""}`,
    use: el("div", { class: "actions" }, b("Usar", () => useAction(a), "use-btn"),
      a.fera.salva && b(`${a.fera.salva.atr} CD ${a.fera.salva.cd}`, () => salvaDaFera(a.name, a.fera.salva)),
      a.fera.agarra && b(a.fera.agarra.includes("agarrado") ? "Agarrar" : "Prender", async () => {
        const alvo = (await alvosAtuais())[0];
        if (!alvo) return setStatus(`${a.name}: selecione o alvo no mapa.`, true);
        for (const add of a.fera.agarra) await OBR.broadcast.sendMessage(CANAL_STATUS, { add, ids: [alvo.id], de: sheet.name, magia: a.name }, { destination: "ALL" });
      })),
    body: [el("p", { class: "desc", text: `Alcance ${a.range || "1,5 m"}.${a.fera.salva ? ` No acerto, use o botão da resistência: ${salvaPt(a.fera.salva)}.` : ""}${a.fera.nota ? ` No acerto, ${a.fera.nota}.` : ""}` }), rollChips(a)],
  }));
  if (f.inv) cartas.push(entryCard({ key: "fera:inv", title: f.inv.n, sub: `Andou 6 m reto e acertou: ${f.inv.dado ? `+${f.inv.dado} e ` : ""}FOR CD ${f.inv.cd} ou cai`,
    use: b("Usar", async () => {
      if (f.inv.dado) await danoDaMagia(poder(f.inv.n, f.inv.dado, f.atq[0].dano[0][1]));
      await salvaDaFera(f.inv.n, { atr: "FOR", cd: f.inv.cd, cond: "caído" });
    }) }));
  return cartas;
}

/** Ação avulsa que causa dano ou cura, no formato que as rolagens esperam. */
const poder = (name, dados, damageType, extra = {}) => ({ id: `poder-${name}`, name, level: 0, usesTotal: 0, usesUsed: 0, consumes: [], range: "", duration: "", summary: "", description: "", attackBonus: null, damages: dados ? [{ amount: dados, notation: dados, damageType }] : [], ...extra });
const porBuff = (nome, seg, defesa, extra = {}) => { buffsAtivos = buffsAtivos.filter((x) => x.nome !== nome); buffsAtivos.push({ nome, ...prazo(seg), defesa, ...extra }); render(); };
const livreParaUsar = () => (busy ? (setStatus("Espere a rolagem anterior terminar.", true), false) : true);
/** Dano com resistência rolada pela Mesa. `alvos` já foi escolhido (fica selecionado no mapa). */
async function danoComResistencia(nome, dados, tipo, atr, falha, passa, { mira, ...extra } = {}) {
  await danoDaMagia(poder(nome, dados, tipo, { mira }));
  if (OBR.isAvailable && (await alvosAtuais()).length) await pedirResistencia({ nome, atr: [atr], cd: cdDruida(sheet), falha, passa, ...extra });
}
const curar = async (nome, dados, titulo) => {
  const a = await escolherAliados(titulo);
  if (a) await aplicarCura(a, { nome, valor: somaCura(await danoDaMagia(poder(nome, dados, "healing"))) });
  return a?.[0] || null;
};

const dadosTerra = (s) => (nivelDruida(s) >= 14 ? 4 : nivelDruida(s) >= 10 ? 3 : 2);
async function auxilioDaTerra() {
  if (!livreParaUsar()) return;
  const mira = await mirarMagia(poder("Auxílio da Terra"), { forma: "circulo", pes: 10, some: true, escolha: true });
  if (mira === null) return;
  if (mira) await selecionarMira(mira);
  const alvos = mira ? mira.alvos : await escolherAlvos({ titulo: "Auxílio da Terra: quem está na área?", max: 12, incluirEu: false, vazio: true, dica: "Esfera de 3 m de raio, a até 18 m. Marque os inimigos dentro dela." });
  if (!alvos || !gastarForma("Auxílio da Terra")) return;
  await announce("usa Auxílio da Terra", ["Ação", "1 Forma Selvagem", `CD ${cdDruida(sheet)}`], "");
  const d = `${dadosTerra(sheet)}d6`;
  if (alvos.length || !OBR.isAvailable) await danoComResistencia("Auxílio da Terra", d, "necrotic", "CON", "dano inteiro", "metade do dano", { mira });
  await curar("Auxílio da Terra", d, "Auxílio da Terra: quem é curado?");
}
async function iraDoMar(nova = false) {
  if (!livreParaUsar()) return;
  if (nova) {
    if (!gastarForma("Ira do Mar")) return;
    porBuff("Ira do Mar", 600, `ondas a até ${nivelDruida(sheet) >= 6 ? 3 : 1.5} m de você; em cada turno, uma onda com a ação bônus`.replace("1.5", "1,5"), { botao: { texto: "Onda", fn: () => iraDoMar() } });
    brilho("generic.impact.water", await meuToken([]).catch(() => null), 3);
    await announce("manifesta a Ira do Mar", ["Ação bônus", "1 Forma Selvagem", "10 min"], "");
  }
  const alvo = await escolherAlvos({ titulo: "Ira do Mar: quem leva a onda?", max: 1, incluirEu: false, vazio: true, dica: "Uma criatura dentro da aura." });
  if (!alvo || (!alvo.length && OBR.isAvailable)) return;
  await danoComResistencia("Ira do Mar", `${Math.max(1, modDe(sheet, "wisdom"))}d6`, "cold", "CON", "dano inteiro e empurrado até 4,5 m (se for Grande ou menor)", "nada acontece");
}
const CONSTELACOES = { "Arqueiro": "ação bônus: flecha luminosa, de 1d8 + Sabedoria radiante", "Cálice": "ao curar com espaço de magia, cura mais alguém a até 9 m", "Dragão": "9 ou menos no d20 vira 10 em testes de INT e SAB e na concentração" };
const constelacao = () => buffsValidos().find((x) => x.nome.startsWith("Forma Estrelada: "))?.nome.slice(17) || "";
const dadoEstrela = (s) => `${nivelDruida(s) >= 10 ? 2 : 1}d8${modDe(s, "wisdom") ? fmtMod(modDe(s, "wisdom")) : ""}`;
async function formaEstrelada(qual) {
  if (!livreParaUsar()) return;
  const trocando = constelacao();
  if (!(trocando && nivelDruida(sheet) >= 10) && !gastarForma("Forma Estrelada")) return;
  const antes = buffsAtivos.find((x) => x.nome.startsWith("Forma Estrelada: "));
  buffsAtivos = buffsAtivos.filter((x) => x !== antes);
  porBuff(`Forma Estrelada: ${qual}`, 600, CONSTELACOES[qual], qual === "Arqueiro" ? { botao: { texto: "Atirar", fn: flechaLuminosa } } : {});
  brilho("generic.cast.generic.yellow", await meuToken([]).catch(() => null), 2.5);
  await announce(`assume a Forma Estrelada: ${qual}`, ["Ação bônus", !trocando && "1 Forma Selvagem", "10 min"], "");
}
const flechaLuminosa = () => useAndRoll(poder("Flecha Luminosa", dadoEstrela(sheet), "radiant", { attackBonus: ataqueDruida(sheet), range: "18 m" }), "atira a Flecha Luminosa", ["Ação bônus", "18 m"], "", true);
const dadoHalo = (s) => { const n = nivelDruida(s); return n >= 14 ? 10 : n >= 10 ? 8 : n >= 6 ? 6 : 4; };
const simbiotica = () => buffsValidos().some((x) => x.nome === "Entidade Simbiótica");
async function haloDeEsporos() {
  if (!livreParaUsar()) return;
  const alvo = await escolherAlvos({ titulo: "Halo de Esporos: em quem?", max: 1, incluirEu: false, dica: "Reação: uma criatura que entra ou começa o turno a até 3 m de você." });
  if (!alvo) return;
  brilho("generic.marker.poison.1", alvo[0]);
  await danoComResistencia("Halo de Esporos", `${simbiotica() ? 2 : 1}d${dadoHalo(sheet)}`, "necrotic", "CON", "dano inteiro", "nada acontece");
}
async function entidadeSimbiotica() {
  if (!livreParaUsar() || !gastarForma("Entidade Simbiótica")) return;
  const pv = 4 * nivelDruida(sheet), t = tempHp();
  if (t && poolValue(t) < pv) setPoolValue(t, pv);
  porBuff("Entidade Simbiótica", 600, "", { dano: { notation: "1d6", damageType: "necrotic" }, corpo: true, enquanto: "pvTemp" });
  brilho("generic.marker.poison.1", await meuToken([]).catch(() => null), 2);
  await announce("desperta a Entidade Simbiótica", ["Ação", "1 Forma Selvagem", `${pv} PV temporários`, "+1d6 necrótico corpo a corpo", "halo dobrado"], "");
}
const K_ESPIRITO = "dicecloud-roller/espirito-fogo"; // metadado do token: idDaFicha
async function invocarEspirito() {
  if (!livreParaUsar()) return;
  const eu = await meuToken([]).catch(() => null);
  if (OBR.isAvailable && !eu) return setStatus("Espírito do Fogo: não achei o seu token no mapa.", true);
  if (!gastarForma("Espírito do Fogo")) return;
  const pv = 5 + 5 * nivelDruida(sheet);
  if (eu) {
    try {
      const [dpi, antigos] = await Promise.all([OBR.scene.grid.getDpi(), OBR.scene.items.getItems((i) => i.metadata?.[K_ESPIRITO] === idFicha())]);
      if (antigos.length) await OBR.scene.items.deleteItems(antigos.map((i) => i.id));
      await OBR.scene.items.addItems([buildImage({ url: new URL("./espirito-fogo.svg", import.meta.url).href, width: 300, height: 300, mime: "image/svg+xml" }, { dpi: 300, offset: { x: 150, y: 150 } })
        .plainText("Espírito do Fogo").textItemType("LABEL").name("Espírito do Fogo").layer("CHARACTER").position({ x: eu.position.x + dpi * (Math.ceil(tamanhoToken(eu)) || 1), y: eu.position.y })
        .metadata({ [K_ESPIRITO]: idFicha(), "dicecloud-roller/ca": 13, "mesa-do-mestre/ficha": { n: "Espírito do Fogo", pv, max: pv, tmp: 0, ca: 13, cond: [] } }).build()]);
    } catch (err) { console.info("[espírito]", err); setStatus("Não consegui pôr o token do espírito: peça ao mestre.", true); }
  }
  porBuff("Espírito do Fogo", 3600, `CA 13, ${pv} PV; age depois de você se gastar a sua ação bônus`, { botao: { texto: "Dispensar", fn: dispensarEspirito } });
  brilho("generic.impact.fire", await espirito() || eu, 3);
  await announce("invoca o Espírito do Fogo Selvagem", ["Ação", "1 Forma Selvagem", "1 hora"], "");
  const alvos = await escolherAlvos({ titulo: "Quem está a até 3 m do espírito?", max: 12, incluirEu: false, vazio: true, dica: "Ao surgir, ele queima quem está perto: Destreza ou 2d6 de fogo." });
  if (alvos?.length) await danoComResistencia("Chamas do espírito", "2d6", "fire", "DES", "dano inteiro", "nada acontece");
}
const espirito = async () => (OBR.isAvailable ? (await OBR.scene.items.getItems((i) => i.metadata?.[K_ESPIRITO] === idFicha()).catch(() => []))[0] : null) || null;
async function dispensarEspirito() {
  const t = await espirito();
  if (t) await OBR.scene.items.deleteItems([t.id]).catch(() => setStatus("Peça ao mestre para apagar o token do espírito.", true));
  buffsAtivos = buffsAtivos.filter((x) => x.nome !== "Espírito do Fogo");
  render();
}
async function sementeDeChamas() {
  if (!livreParaUsar()) return;
  const alvo = await escolherAlvos({ titulo: "Semente de Chamas: em quem?", max: 1, incluirEu: false, dica: "Um alvo a até 18 m do espírito." });
  if (!alvo) return;
  await useAndRoll(poder("Semente de Chamas", `1d6+${profDe(sheet)}`, "fire", { attackBonus: ataqueDruida(sheet), range: "18 m" }), "comanda o espírito: Semente de Chamas", ["Ação bônus"], "", true);
}
async function teleporteFlamejante() {
  if (!livreParaUsar()) return;
  const alvos = await escolherAlvos({ titulo: "Teleporte Flamejante: quem fica perto do ponto de saída?", max: 12, incluirEu: false, vazio: true, dica: "O espírito e quem aceitar a até 1,5 m dele teleportam até 4,5 m. Mova os tokens no mapa. Quem ficou a até 1,5 m do ponto de saída se queima." });
  if (!alvos) return;
  brilho("misty_step.out", await espirito());
  await announce("comanda o espírito: Teleporte Flamejante", ["Ação bônus", "até 4,5 m"], "");
  if (alvos.length) await danoComResistencia("Teleporte Flamejante", `1d6+${profDe(sheet)}`, "fire", "DES", "dano inteiro", "nada acontece");
}
const TOTENS = { "Urso": "vantagem em testes e resistências de Força", "Falcão": "vantagem em Percepção; com a reação, você dá vantagem em um ataque contra alguém na aura", "Unicórnio": "vantagem para notar criaturas; suas curas com espaço curam todos na aura" };
async function totemEspiritual(qual) {
  if (!livreParaUsar()) return;
  const r = recursoChave(sheet, "spiritTotem");
  if (!r || poolValue(r) <= 0) return setStatus("Totem Espiritual: volta no descanso curto.", true);
  changePool(r, -1);
  const n = nivelDruida(sheet), eu = await meuToken([]).catch(() => null);
  if (eu) {
    const ponto = await mirarArea({ forma: "circulo", pes: 30, nome: "Totem Espiritual", origem: eu.position, borda: 0 });
    marcarArea({ nome: `Totem: ${qual}`, duracao: "1 min", pes: 30, ponto: ponto || eu.position });
    enviar([{ type: "effect", id: "generic.healing.green", effectProperties: { source: ponto || eu.position, size: 4 } }], "totem").catch(() => {});
  }
  porBuff(`Totem: ${qual}`, 60, TOTENS[qual]);
  await announce(`invoca o totem: ${qual}`, ["Ação bônus", "aura de 9 m", "1 min", qual === "Urso" && `${5 + n} PV temporários para quem você escolher na aura`], "");
  if (qual === "Urso") { const t = tempHp(); if (t && poolValue(t) < 5 + n) setPoolValue(t, 5 + n); }
}
let dadosBalsamo = 1;
async function balsamo() {
  const r = recursoChave(sheet, "summerBalm");
  if (!livreParaUsar() || !r || poolValue(r) <= 0) return;
  const q = Math.min(dadosBalsamo, poolValue(r));
  const alvo = await escolherAlvos({ titulo: "Bálsamo: quem é curado?", max: 1, incluirEu: true, dica: "Alguém que você vê a até 36 m." });
  if (!alvo) return;
  changePool(r, -q);
  await announce("usa o Bálsamo da Corte do Verão", ["Ação bônus", `${q}d6`, `${q} PV temporário${q > 1 ? "s" : ""}`], "");
  await aplicarCura(alvo, { nome: "Bálsamo da Corte do Verão", valor: somaCura(await danoDaMagia(poder("Bálsamo da Corte do Verão", `${q}d6`, "healing"))) });
}
/** Curou com espaço de magia: o Cálice e o totem do Unicórnio curam mais gente. */
async function depoisDaCura(sp) {
  if (!nivelDruida(sheet) || !(sp.level > 0) || !sp.damages.some((d) => d.damageType === "healing")) return;
  if (buffsValidos().some((x) => x.nome === "Totem: Unicórnio")) await announce("cura todos na aura do Unicórnio", [`${nivelDruida(sheet)} PV para cada um`], "");
  if (constelacao() === "Cálice") setTimeout(() => curar("Cálice", dadoEstrela(sheet), "Cálice: quem mais é curado? (a até 9 m)").catch(() => {}), 0);
}
/** Ressurgimento Selvagem (nível 5, 2024). */
function ressurgir(paraEspaco) {
  const r = recursoForma(sheet), u = recursoChave(sheet, "wildResurgence");
  if (paraEspaco) {
    const e = sheet.spellSlots.find((x) => x.level === 1);
    if (!e || poolDamage(e) <= 0) return setStatus("Os espaços de 1º círculo já estão cheios.", true);
    if (!u || poolValue(u) <= 0 || !gastarForma("Ressurgimento Selvagem")) return;
    changePool(u, -1); changePool(e, 1);
    announce("usa Ressurgimento Selvagem", ["1 Forma Selvagem vira 1 espaço de 1º círculo"], "").catch(() => {});
  } else {
    const e = slotPara(1);
    if (!e) return setStatus("Sem espaços de magia.", true);
    changePool(e, -1); changePool(r, 1);
    announce("usa Ressurgimento Selvagem", [`1 espaço de ${e.level}º círculo vira 1 Forma Selvagem`], "").catch(() => {});
  }
  render();
}

/** Completa a ficha: usos de Forma Selvagem e o que as subclasses gastam. */
function garantirDruida(s, id) {
  const n = nivelDruida(s);
  if (n < 2) return;
  const sab = Math.max(1, modDe(s, "wisdom"));
  if (!recursoForma(s)) recursoLocal(s, id, "wildShape", "Wild Shape", "longRest", n >= 17 ? 4 : n >= 6 ? 3 : 2);
  if (n >= 5 && !druidaAntigo(s)) recursoLocal(s, id, "wildResurgence", "Ressurgimento Selvagem");
  if (temCirculo(s, "estrelas") && s.spells.some((x) => RE_RAIO_GUIA.test(x.name))) recursoLocal(s, id, "starMap", "Raio Guia grátis", "longRest", sab);
  if (temCirculo(s, "pastor")) recursoLocal(s, id, "spiritTotem", "Totem Espiritual", "shortRest");
  if (temCirculo(s, "sonhos")) recursoLocal(s, id, "summerBalm", "Bálsamo da Corte do Verão", "longRest", n);
}
const RE_RAIO_GUIA = /^(guiding bolt|raio guia|raio guiador)$/i;
const RE_MAGIAS_LUA = /^(cure wounds|curar ferimentos|moonbeam|raio lunar|starry wisp|fagulha estelar|conjure animals|conjurar animais|fount of moonlight|fonte de luar|mass cure wounds|curar ferimentos em massa)$/i;
/** Transformado, só conjura as magias do Círculo da Lua (2024) ou, no nível 18, qualquer uma. */
const podeNaForma = (s, sp) => nivelDruida(s) >= 18 || (temCirculo(s, "lua") && !druidaAntigo(s) && RE_MAGIAS_LUA.test(sp.name));

const RE_BORDAO_MISTICO = /^(shillelagh|bord[aã]o m[ií]stico)$/i;
const RE_GOLPE_CERTEIRO = /^(true strike|golpe certeiro)$/i;
/** Golpe Certeiro de 2024 (sem concentração): um ataque com a arma. O de 2014 continua como vantagem no próximo ataque. */
const golpeCerteiro = (s) => s.spells.find((x) => RE_GOLPE_CERTEIRO.test(x.name) && !x.concentration) || null;
/** O ataque da arma pelo truque: atributo de conjuração no ataque e no dano, e dado radiante extra nos níveis 5, 11 e 17. */
const RE_GC_PRONTO = /^(true strike|golpe certeiro)\b.*\(/i; // ação já montada na ficha
function armaCerteira(s, sp, a, radiante = false) {
  const lista = s.spellLists.find((l) => l.name === sp.list && typeof l.attackBonus === "number") || s.spellLists.find((l) => typeof l.attackBonus === "number");
  const conj = typeof sp.dc === "number" ? sp.dc - 8 - profDe(s) : lista ? lista.attackBonus - profDe(s) : Math.max(...["intelligence", "wisdom", "charisma"].map((k) => modDe(s, k)));
  const pronta = RE_GC_PRONTO.test(a.name); // a ficha já fez a conta com o atributo de conjuração
  const dif = pronta ? 0 : conj - modDaArma(a), jaTemExtra = pronta && a.damages.length > 1, n = s.level || 1, extra = n >= 17 ? 3 : n >= 11 ? 2 : n >= 5 ? 1 : 0;
  const troca = (d) => {
    const [, dados, bonus] = d.notation.match(/^(\d*d\d+)((?:[+-]\d+)*)$/) || [];
    if (!dados) return d;
    const total = (bonus.match(/[+-]\d+/g) || []).reduce((t, x) => t + Number(x), 0) + dif, texto = `${dados}${total ? fmtMod(total) : ""}`;
    return { ...d, amount: texto, notation: texto, damageType: radiante ? "radiant" : d.damageType };
  };
  return { ...a, name: pronta ? a.name : `${a.name} (Golpe Certeiro)`, actionType: "attack", attackBonus: a.attackBonus + dif,
    damages: [...a.damages.map((d, i) => (i === 0 && d.notation ? troca(d) : d)), ...(extra && !jaTemExtra ? [{ amount: `${extra}d6`, notation: `${extra}d6`, damageType: "radiant" }] : [])] };
}
function cartasGolpeCerteiro(s, armas) {
  const sp = golpeCerteiro(s);
  if (!sp) return [];
  const prontas = armas.filter((w) => RE_GC_PRONTO.test(w.name));
  const armaDe = (nome) => normNome(tr(nome.replace(/.*\((.+)\).*/, "$1"))); // "Golpe Certeiro (Arco Longo)" → arco longo
  return armas.filter((w) => prontas.includes(w) || !prontas.some((x) => armaDe(x.name) === normNome(tr(w.name)))).filter((w) => w.attackBonus != null && w.actionType !== "bonus" && !w.psi && !RE_DESARMADO.test(w.name) && w.damages[0]?.notation).map((w) => {
    const a = armaCerteira(s, sp, w);
    return entryCard({ key: `gc:${w.id}`, title: prontas.includes(w) ? tr(w.name) : `${tr(sp.name)} (${tr(w.name)})`, tags: [{ text: "Truque", cls: "accent" }, etiquetaMagica(w)],
      sub: `${fmtMod(a.attackBonus)} para acertar · ${a.damages.map((d) => `${danoTexto(d)} ${damagePt(d.damageType)}`).join(" + ")}`,
      use: el("div", { class: "actions" }, el("button", { class: "use-btn", text: "Usar", onclick: () => useAction(a) }),
        el("button", { class: "chip-btn", text: "Radiante", title: "O dano da arma vira radiante", onclick: () => useAction(armaCerteira(s, sp, w, true)) })),
      body: [el("p", { class: "desc", text: "Um ataque com a arma, com o seu atributo de conjuração no ataque e no dano. Você escolhe se o dano é o da arma ou radiante." }), sp.description && paragrafoPt(sp.description)] });
  });
}
/** Bordão Místico ativo: clava e bordão atacam com Sabedoria e dado maior. */
function comBordaoMistico(a) {
  if (!nivelDruida(sheet) || !/quarterstaff|bord[aã]o|cajado|^club|^clava|porrete/i.test(a.name) || a.attackBonus == null || !buffsValidos().some((x) => x.nome === "Bordão Místico")) return a;
  const n = sheet.level || 1, dado = druidaAntigo(sheet) ? "1d8" : n >= 17 ? "2d6" : n >= 11 ? "1d12" : n >= 5 ? "1d10" : "1d8";
  const magico = Math.max(0, a.attackBonus - profDe(sheet) - modDe(sheet, "strength")), bonus = modDe(sheet, "wisdom") + magico;
  const d = `${dado}${bonus ? fmtMod(bonus) : ""}`;
  return { ...a, attackBonus: profDe(sheet) + bonus, damages: a.damages.map((x, i) => (i ? x : { ...x, amount: d, notation: d })) };
}

function druidaCard(s) {
  const r = recursoForma(s);
  if (!r) return null;
  const f = feraAtual(), antigo = druidaAntigo(s);
  const linha = (texto, ...botoes) => el("div", { class: "linha" }, el("span", { class: "desc", text: texto }), ...botoes.filter(Boolean));
  const bt = (text, onclick, disabled = false) => el("button", { class: "chip-btn", text, disabled, onclick });
  const u = recursoChave(s, "wildResurgence");
  return el("div", { class: `card smite${f ? " armada" : ""}` },
    el("div", { class: "pool" }, el("div", { class: "name" }, "🐾 Forma Selvagem", el("small", { text: antigo ? "volta no descanso curto" : "1 volta no descanso curto, todas no longo" })), counterFor(r, "Forma Selvagem")),
    f && linha(`Você é ${f.n}: CA ${caDaFera(s, f)}, ${f.desl}. Até ${hora(formaSalva().ate)}.`, el("button", { class: "use-btn", text: "Voltar ao normal", onclick: () => voltarDaForma("ação bônus") })),
    f?.multi && el("p", { class: "desc", text: `Ataques Múltiplos: ${f.multi}.` }),
    (f?.tracos || []).map((t) => el("p", { class: "desc", text: `${t}.` })),
    (f?.outras || []).map(([n, t]) => el("p", { class: "desc", text: `${n}: ${t}` })),
    f && !antigo && temCirculo(s, "lua") && nivelDruida(s) >= 6 && linha("Dano dos ataques:", bt(`${formaRadiante ? "" : "✓ "}Normal`, () => { formaRadiante = false; render(); }), bt(`${formaRadiante ? "✓ " : ""}Radiante`, () => { formaRadiante = true; render(); })),
    u && linha("Ressurgimento Selvagem:", poolValue(r) <= 0 && bt("1 espaço → 1 forma", () => ressurgir(false), !slotPara(1)), bt(`1 forma → espaço de 1º (${poolValue(u)}/1)`, () => ressurgir(true), poolValue(u) <= 0 || poolValue(r) <= 0)));
}
/** Poderes de druida para as listas da aba Combate. */
function druidaAcoes(s) {
  const r = recursoForma(s);
  if (!r) return {};
  const n = poolValue(r), nv = nivelDruida(s), antigo = druidaAntigo(s), cd = cdDruida(s), f = feraAtual();
  const custo = { text: "1 forma", cls: n > 0 ? "accent" : "" };
  const b = (text, onclick, { off = false, forte = true } = {}) => el("button", { class: forte ? "use-btn" : "chip-btn", text, disabled: off, onclick });
  const carta = (key, title, sub, use, tags = [custo]) => entryCard({ key: `d:${key}`, title, sub, tags, use });
  const varios = (...x) => el("div", { class: "actions" }, ...x.filter(Boolean));
  const out = { action: [], bonus: [], reaction: [] };
  out[antigo && !temCirculo(s, "lua") ? "action" : "bonus"].push(carta("forma", "Forma Selvagem", f ? `Você é ${f.n}. Pode virar outro animal` : `Vire um animal de ND até ${ndTexto(limiteForma(s).nd)}: ${antigo ? "os PV dele viram temporários" : `${pvDaForma(s, FERAS[0])} PV temporários`}`, b(f ? "Trocar" : "Escolher", escolherFera)));
  if (s.features.some((x) => RE_COMPANHEIRO.test(x.name)) || !antigo) out.action.push(carta("companheiro", "Companheiro Selvagem", "Convoca um familiar, até o descanso longo", b("Usar", async () => {
    if (!livreParaUsar() || !gastarForma("Companheiro Selvagem")) return;
    brilho("generic.healing.green", await meuToken([]).catch(() => null));
    await announce("convoca um Companheiro Selvagem", ["Ação", "1 Forma Selvagem", "Convocar Familiar"], "");
  }, { off: n <= 0 })));
  if (temCirculo(s, "terra") && !antigo && nv >= 3) out.action.push(carta("terra", "Auxílio da Terra", `CON CD ${cd}: ${dadosTerra(s)}d6 necrótico, e cura ${dadosTerra(s)}d6 de um aliado`, b("Usar", auxilioDaTerra, { off: n <= 0 })));
  if (temCirculo(s, "mar") && nv >= 3) {
    const ativa = buffsValidos().some((x) => x.nome === "Ira do Mar");
    out.bonus.push(carta("mar", "Ira do Mar", `CON CD ${cd}: ${Math.max(1, modDe(s, "wisdom"))}d6 de frio e empurra 4,5 m`, b(ativa ? "Onda" : "Manifestar", () => iraDoMar(!ativa), { off: !ativa && n <= 0 }), [!ativa && custo]));
  }
  if (temCirculo(s, "estrelas")) {
    const c = constelacao();
    out.bonus.push(carta("estrelas", "Forma Estrelada", c ? `${c}: ${CONSTELACOES[c]}` : "Escolha a constelação. Dura 10 minutos",
      varios(...Object.keys(CONSTELACOES).map((q) => b(q === c ? `✓ ${q}` : q, () => formaEstrelada(q), { forte: false, off: q === c || (n <= 0 && !(c && nv >= 10)) }))), [!(c && nv >= 10) && custo]));
    if (c === "Arqueiro") out.bonus.push(carta("flecha", "Flecha Luminosa", `${fmtMod(ataqueDruida(s))} para acertar · ${dadoEstrela(s)} radiante`, b("Atirar", flechaLuminosa), []));
  }
  if (temCirculo(s, "esporos")) {
    out.action.push(carta("simbiotica", "Entidade Simbiótica", `${4 * nv} PV temporários, +1d6 necrótico corpo a corpo e halo dobrado`, b("Usar", entidadeSimbiotica, { off: n <= 0 })));
    out.reaction.push(carta("halo", "Halo de Esporos", `CON CD ${cd}: ${simbiotica() ? 2 : 1}d${dadoHalo(s)} necrótico, a até 3 m`, b("Usar", haloDeEsporos), []));
  }
  if (temCirculo(s, "fogo")) {
    out.action.push(carta("espirito", "Espírito do Fogo Selvagem", `CA 13, ${5 + 5 * nv} PV. Ao surgir, DES CD ${cd} ou 2d6 de fogo`, b("Invocar", invocarEspirito, { off: n <= 0 })));
    if (buffsValidos().some((x) => x.nome === "Espírito do Fogo")) out.bonus.push(carta("comando", "Comandar o espírito", `Semente ${fmtMod(ataqueDruida(s))}: 1d6+${profDe(s)} de fogo. Teleporte: leva aliados até 4,5 m`, varios(b("Semente", sementeDeChamas), b("Teleporte", teleporteFlamejante, { forte: false })), []));
  }
  const totem = recursoChave(s, "spiritTotem"), balm = recursoChave(s, "summerBalm");
  if (totem) out.bonus.push(carta("totem", "Totem Espiritual", "Aura de 9 m por 1 minuto. Volta no descanso curto", varios(...Object.keys(TOTENS).map((q) => b(q, () => totemEspiritual(q), { forte: false, off: poolValue(totem) <= 0 }))), [{ text: `${poolValue(totem)}/1`, cls: poolValue(totem) ? "accent" : "" }]));
  if (balm) {
    const max = Math.max(1, Math.min(Math.floor(nv / 2), poolValue(balm)));
    dadosBalsamo = Math.min(dadosBalsamo, max);
    out.bonus.push(carta("balsamo", "Bálsamo da Corte do Verão", `Cura ${dadosBalsamo}d6 e dá ${dadosBalsamo} PV temporário${dadosBalsamo > 1 ? "s" : ""}, a até 36 m`,
      varios(max > 1 && b("−", () => { dadosBalsamo = Math.max(1, dadosBalsamo - 1); render(); }, { forte: false }), max > 1 && b("+", () => { dadosBalsamo = Math.min(max, dadosBalsamo + 1); render(); }, { forte: false }), b("Curar", balsamo, { off: poolValue(balm) <= 0 })), [{ text: `${poolValue(balm)}/${balm.total}d6`, cls: poolValue(balm) ? "accent" : "" }]));
  }
  return out;
}

// ---------- Bastão Imóvel (item): travar e soltar ----------
const RE_BASTAO = /immovable rod|bast[aã]o im[oó]vel/i;
const BASTAO_KEY = "dicecloud-roller/bastao"; // { [idDaFicha]: true } travado
const bastaoTravado = () => !!store.get(BASTAO_KEY, {})[extractCreatureId(config.link) || "?"];
async function apertarBastao() {
  const travar = !bastaoTravado();
  store.set(BASTAO_KEY, { ...store.get(BASTAO_KEY, {}), [extractCreatureId(config.link) || "?"]: travar });
  render();
  if (travar) brilho("generic.marker.simple.blue.complete", await meuToken([]).catch(() => null));
  await announce(travar ? "trava o Bastão Imóvel" : "solta o Bastão Imóvel", ["Ação", travar && "aguenta até 3.600 kg"], "");
}
function bastaoCard(s) {
  if (!s.items.some((i) => RE_BASTAO.test(i.name))) return null;
  const travado = bastaoTravado();
  return el("div", { class: `card smite${travado ? " armada" : ""}` },
    el("b", { text: "🪄 Bastão Imóvel" }),
    el("div", { class: "linha" }, el("span", { class: "desc", text: travado
      ? "Travado no ar: aguenta até 3.600 kg. Movê-lo pede Força (Atletismo) CD 30, até 3 m."
      : "Ação: aperta o botão e ele fica parado onde está, mesmo no ar." }),
    el("button", { class: travado ? "chip-btn" : "use-btn", text: travado ? "Soltar" : "Travar", onclick: apertarBastao })));
}

let laminaArmada = null; // Lâmina Trovejante conjurada: espera o próximo ataque com arma
let laminaPendente = null; // acertou: se o alvo se mover, leva o dano trovejante
function laminaCard() {
  if (laminaArmada) return el("div", { class: "card smite armada" },
    el("b", { text: `⚡ ${laminaArmada.nome}: ataque com a arma agora` }),
    el("p", { class: "desc", text: `No acerto${laminaArmada.noAcerto ? ` +${laminaArmada.noAcerto} trovejante e` : ""} o alvo fica envolto: se ele se mover por vontade própria, leva ${laminaArmada.mov} trovejante.` }),
    el("button", { class: "chip-btn", text: "Cancelar", onclick: () => { laminaArmada = null; render(); } }));
  const l = laminaPendente;
  if (!l || Date.now() - l.em > 6 * 60000) return null; // dura até o começo do seu próximo turno
  return el("div", { class: "card smite armada" },
    el("b", { text: `⚡ ${l.nome} em ${l.alvo}` }),
    el("div", { class: "linha" },
      el("button", { class: "use-btn", text: `Ele se moveu: ${l.mov} trovejante`, onclick: async () => {
        laminaPendente = null; render();
        const o = await rollDice(`${l.nome} (alvo se moveu, dano trovejante)`, l.mov);
        if (o) await publish({ kind: "resultado", res: "dano", label: `${l.nome} (movimento)`, sub: `${o.total} trovejante`, total: o.total, cura: false });
      } }),
      el("button", { class: "chip-btn", text: "Não se moveu", onclick: () => { laminaPendente = null; render(); } })));
}
const temSmite = (s) => !!s && (s.classes.some((c) => /paladin/i.test(c.name)) || [...s.spells, ...s.actions, ...s.features].some((x) => RE_SMITE.test(x.name)));
const slotsLivres = () => (sheet?.spellSlots || []).filter((x) => poolValue(x) > 0).map((x) => x.level).sort((a, b) => a - b);
const dadosSmite = (nivel, extra) => `${Math.min(5, 1 + nivel + (extra ? 1 : 0))}d8`;

function smiteCard() {
  const livres = slotsLivres();
  if (smite) {
    const extra = smite.danos ? smite.danos.map((d) => `${d.notation} ${damagePt(d.damageType)}`).join(" + ") || "o efeito da magia" : `${dadosSmite(smite.nivel, smite.extra)} radiante`;
    return el("div", { class: "card smite armada" },
      el("b", { text: `⚡ ${smite.nome} armada (${smite.nivel}º círculo${smite.extra ? ", morto-vivo/corruptor" : ""})` }),
      el("p", { class: "desc", text: `No próximo ataque com arma que acertar: +${extra} e gasta o espaço.` }),
      el("button", { class: "chip-btn", text: "Cancelar", onclick: () => { smite = null; render(); } }));
  }
  const nivel = el("select", { class: "smite-nivel" }, livres.map((l) => el("option", { value: String(l), text: `${l}º círculo` })));
  const extra = el("input", { type: "checkbox" });
  return el("div", { class: "card smite" },
    el("b", { text: "⚡ Destruição Divina" }),
    livres.length
      ? el("div", { class: "linha" }, nivel, el("label", { class: "desc" }, extra, " morto-vivo/corruptor"),
          el("button", { class: "use-btn", text: "Armar", onclick: () => { smite = { nivel: Number(nivel.value), extra: extra.checked, nome: "Destruição Divina" }; setStatus("Destruição Divina armada para o próximo acerto."); render(); } }))
      : el("p", { class: "desc", text: sheet.spellSlots.length ? "Sem espaços de magia livres." : "A ficha não tem espaços de magia. No DiceCloud, aba Build, preencha o slot \"Spellcasting Type\" com \"Spellcasting\"." }));
}

// Cura pelas Mãos: reserva de PV (5 × nível). Escolhe quanto gastar e cura você ou anuncia a cura em outro.
const RE_LOH = /lay on hands|cura pelas m[aã]os|imposi[cç][aã]o de m[aã]os/i;
const reservaLoh = (s) => s.resources.find((x) => RE_LOH.test(x.name) && x.total > 0);
function lohCard(s) {
  const p = reservaLoh(s);
  if (!p) return null;
  const qtd = el("input", { type: "number", min: "1", max: String(poolValue(p)), placeholder: "PV", class: "pv-input" });
  const usar = async (emMim) => {
    const v = Math.floor(Number(qtd.value));
    if (!v || v < 1) return setStatus("Digite quantos PV da Cura pelas Mãos.", true);
    if (v > poolValue(p)) return setStatus(`Só restam ${poolValue(p)} PV na Cura pelas Mãos.`, true);
    const alvos = emMim ? [] : await escolherAliados("Cura pelas Mãos: em quem?", 1, "Toque.");
    if (!alvos) return;
    changePool(p, -v);
    if (emMim) { const hp = mainHp(); if (hp) changePool(hp, Math.min(v, hp.total - poolValue(hp))); }
    await announce("usa Cura pelas Mãos", [emMim ? "em si" : "no alvo tocado"], "");
    await publish({ label: `Cura pelas Mãos (cura)`, total: v, detail: `${v} PV da reserva`, nat: null });
    await aplicarCura(alvos, { nome: "Cura pelas Mãos", valor: v });
    qtd.value = "";
  };
  const curarMal = async () => {
    if (poolValue(p) < 5) return setStatus("Precisa de 5 PV na reserva para curar uma doença ou veneno.", true);
    changePool(p, -5);
    await announce("usa Cura pelas Mãos", ["5 PV"], "Remove a condição Envenenado (ou uma doença) do alvo tocado.");
  };
  return el("div", { class: "card smite" },
    el("b", { text: `✋ Cura pelas Mãos · ${poolValue(p)}/${p.total} PV` }),
    el("div", { class: "linha" }, qtd,
      el("button", { class: "use-btn", text: "Curar alvo", onclick: () => usar(false) }),
      el("button", { class: "chip-btn", text: "Em mim", onclick: () => usar(true) }),
      el("button", { class: "chip-btn", text: "Veneno (5)", onclick: curarMal })));
}

// ---------- Guerreiro Hex: CAR no ataque e dano da arma corpo a corpo, quando a ficha calcula mas não aplica ----------
function aplicarHexWarrior(s) {
  const b = s.hexWarrior;
  if (!b) return;
  const vistas = new Set();
  for (const a of [...s.actions, ...s.items.flatMap((i) => i.actions || [])]) {
    if (vistas.has(a) || a.attackBonus == null || a.actionType === "bonus" && /two.?weapon|off.?hand/i.test(a.name)) continue;
    if (/pact weapon|arma do pacto|bow|crossbow|sling|dart|javelin|arco|besta|funda|dardo|azagaia|unarmed|desarmad/i.test(a.name)) continue;
    vistas.add(a);
    a.attackBonus += b;
    a.hexWarrior = b;
    const i = a.damages.findIndex((d) => d.notation && d.damageType !== "healing" && d.damageType !== "temporary");
    if (i >= 0) a.damages[i] = { ...a.damages[i], notation: `${a.damages[i].notation}+${b}`, amount: `${a.damages[i].amount} + ${b}` };
  }
}

/** Troca "slotLevel" pelo círculo usado e faz a conta ("5 * slotLevel" → "10"; "(slotLevel+1)d8" → "3d8"). */
const contaSimples = (e) => (/^[\d+\-*/.]+$/.test(e) ? Math.floor(Function(`"use strict";return (${e})`)()) : NaN);
function resolverSlot(sp, nivel) {
  if (!sp.damages.some((d) => /slotLevel/i.test(d.amount))) return sp;
  const conta = (txt) => {
    let t = String(txt).replace(/slotLevel/gi, String(nivel)).replace(/\s+/g, "");
    t = t.replace(/\b(max|min)\((-?[\d.]+),(-?[\d.]+)\)/g, (_, f, x, y) => String(Math[f](Number(x), Number(y))));
    for (let i = 0; i < 5 && /\(([\d+\-*/.]+)\)/.test(t); i++) t = t.replace(/\(([\d+\-*/.]+)\)/g, (_, e) => String(contaSimples(e)));
    if (/^[\d+\-*/.]+$/.test(t)) return String(contaSimples(t));
    return t.replace(/(\d+)\*(\d+)/g, (_, x, y) => String(x * y));
  };
  return { ...sp, damages: sp.damages.map((d) => (/slotLevel/i.test(d.amount) ? { ...d, amount: conta(d.amount), notation: toNotation(conta(d.amount)) } : d)) };
}

// ---------- Efeitos que duram (Favor Divino, Arma Sagrada, Bênção, Marca do Caçador…) ----------
// Ao usar a magia ou a ação, o efeito fica ativo e entra sozinho nos ataques com arma até acabar o tempo ou ser cancelado.
const modCar = () => sheet?.abilities.find((a) => /^cha|^car/i.test(a.key || a.name))?.mod ?? 0;
const BUFFS = [
  { re: /divine favou?r|favor divino/i, nome: "Favor Divino", min: 1, conc: false, dano: () => ({ notation: "1d4", damageType: "radiant" }) },
  { re: /hunter'?s mark|marca do ca[cç]ador/i, nome: "Marca do Caçador", min: 60, conc: true, dano: () => ({ notation: "1d6", damageType: "force" }) },
  { re: /sacred weapon|arma sagrada|arma consagrada/i, nome: "Arma Sagrada", min: 10, conc: false, ataque: () => Math.max(1, modCar()) },
  { re: /^bless$|^b[eê]n[cç][aã]o$/i, nome: "Bênção", min: 1, conc: true, status: "bênção", alvos: 3 },
  { re: /^bane$|^perdi[cç][aã]o$/i, nome: "Perdição", min: 1, conc: true, status: "perdição", alvos: 3, inimigos: true },
  { re: /vow of enmity|voto de inimizade|juramento de inimizade/i, nome: "Voto de Inimizade", min: 1, conc: false, vantagem: true },
  { re: /^true strike$|^golpe certeiro$/i, nome: "Golpe Certeiro", min: 1, conc: true, marca: true, vantagem: true, umaVez: true, qualquerAtaque: true },
  // Bruxo: Bruxaria e Maldição do Hexblade valem só contra o alvo marcado, em qualquer ataque (arma ou magia).
  { re: /^hex$|^bruxaria$/i, nome: "Bruxaria", min: 60, conc: true, marca: true, qualquerAtaque: true, dano: () => ({ notation: "1d6", damageType: "necrotic" }) },
  { re: /hexblade'?s curse$|maldi[cç][aã]o do hexblade/i, nome: "Maldição do Hexblade", min: 1, conc: false, marca: true, qualquerAtaque: true, crit19: true,
    fixo: () => sheet?.modifiers.find((m) => /proficiency/i.test(m.key || m.name))?.value || 2 },
  // Defesas: não mexem nas rolagens daqui, só lembram o efeito enquanto dura.
  { re: /^blur$|^nublar$/i, nome: "Nublar", min: 1, conc: true, defesa: "ataques contra você têm desvantagem (quem não depende da visão ignora)" },
  { re: /^mirror image$|^imagem espelhada$/i, nome: "Imagem Espelhada", min: 1, conc: false, defesa: "3 duplicatas desviam ataques (d20: 6+, 8+ ou 11+ com 3, 2 ou 1 restantes; CA 10 + Des)" },
];
/** O efeito vale contra este alvo? (sem alvo marcado no efeito, ou nenhum alvo selecionado: vale) */
const valeContra = (x, alvo) => !x.alvo || !alvo || x.alvo.id === alvo.id;
let buffsAtivos = []; // { nome, ate, conc, dano?, ataque?, dado? }
const buffDe = (nome) => BUFFS.find((b) => b.re.test(String(nome || "").trim()));
function ativarBuff(b, { p = prazo(b.min * 60), de = "" } = {}) {
  // Concentração: só um por vez (a não ser que tenha vindo de outro conjurador, como a Bênção de um aliado).
  if (b.conc && !de) buffsAtivos = buffsAtivos.filter((x) => !x.conc || x.de);
  buffsAtivos = buffsAtivos.filter((x) => x.nome !== b.nome);
  buffsAtivos.push({ nome: b.nome, ate: p.ate, rod: p.rod, conc: b.conc, de, dano: b.dano?.(), ataque: b.ataque?.(), dado: b.dado, salva: b.salva, vantagem: b.vantagem, alvo: b.marcado || null,
    fixo: b.fixo?.(), crit19: b.crit19, umaVez: b.umaVez, qualquerAtaque: b.qualquerAtaque, marca: b.marca, curaNaMorte: b.curaNaMorte || null, defesa: b.defesa || "" });
  if (b.defesa) { setStatus(`${b.nome} ativo${b.conc ? " (concentração)" : ""}: ${b.defesa}. Dura ${b.min >= 60 ? "1 hora" : `${b.min} min`}${emCombate ? ` (${b.min * 10} rodadas)` : ""}.`); return render(); }
  setStatus(de ? `${de} lançou ${b.nome} em você: +${b.dado} nos ataques e resistências.` : `${b.nome} ativo${b.marcado ? ` contra ${b.marcado.nome}` : ""}: entra nos ataques${b.qualquerAtaque ? "" : " com arma"}${b.min >= 60 ? ` (${b.min / 60} hora${b.min > 60 ? "s" : ""})` : b.min > 1 ? ` (${b.min} min)` : " (1 min)"}.`);
  render();
}

// Bênção e afins em aliados: quem conjura seleciona até 3 tokens; a extensão de cada jogador ativa o efeito no próprio personagem.
const CANAL_BUFF = "dicecloud-roller/buff";
const CANAL_STATUS = "dicecloud-roller/status";
async function concederBuff(b) {
  const selecao = OBR.isAvailable ? await itensSelecionados() : [];
  const alvos = selecao.filter((i) => i.layer === "CHARACTER").slice(0, typeof b.alvos === "function" ? b.alvos() : b.alvos);
  if (!alvos.length) return setStatus(`${b.nome}: nenhum alvo escolhido.`, true);
  // O status vai para o token (o mestre aplica); a ficha de cada um lê o status do próprio token e soma o dado.
  await OBR.broadcast.sendMessage(CANAL_STATUS, { add: b.status, ids: alvos.map((i) => i.id), de: sheet?.name || "", magia: b.nome }, { destination: "ALL" });
  if (b.conc && concAtual()) salvarConc({ ...concAtual(), status: b.status, ids: alvos.map((i) => i.id) });
  const eu = await meuToken([]);
  if (eu && alvos.some((i) => i.id === eu.id) && embersAtivo()) enviar(instrucoes(receitaPara(infoDe({ nome: b.nome, danos: [], ataque: false, magia: true, alcance: "", texto: "" })), null, [eu]), b.nome).catch(() => {});
  const nomes = alvos.map((i) => i.text?.plainText?.trim() || i.name).join(", ");
  const efeito = { "perdição": "−1d4 em ataques e resistências", "bênção": "+1d4 em ataques e resistências", vigilante: "vantagem em resistências de INT, SAB e CAR" }[b.status] || "";
  await announce(`${b.inimigos ? "amaldiçoa" : b.status === "bênção" ? "abençoa" : "fortalece"} ${nomes}`, [b.nome, efeito], "");
  setStatus(`${b.nome} em ${nomes}. O status aparece no token e entra nas rolagens; o mestre tira quando acabar.`);
}
async function receberBuff({ nome, ids, ate, de }) {
  const b = BUFFS.find((x) => x.nome === nome);
  if (!b || !sheet || ate < Date.now()) return;
  const eu = await meuToken([]);
  if (eu && ids.includes(eu.id)) ativarBuff(b, { p: { ate, rod: emCombate ? rodadaMesa + Math.max(1, Math.ceil((ate - Date.now()) / (SEG_RODADA * 1000))) : null }, de });
}
const buffsValidos = () => (buffsAtivos = buffsAtivos.filter((x) => vivo(x) && !(x.enquanto === "pvTemp" && poolValue(tempHp()) <= 0)));
function buffsCard() {
  const lista = buffsValidos();
  if (!lista.length) return null;
  return el("div", { class: "card smite armada" },
    el("b", { text: "✨ Efeitos ativos" }),
    lista.map((x) => el("div", { class: "linha" },
      el("span", { class: "desc", text: `${x.nome}${x.de ? ` (de ${x.de})` : x.conc ? " (C)" : ""}: ${x.vantagem ? `vantagem ${x.umaVez ? "no próximo ataque" : "nos ataques"} contra ${x.alvo?.nome || (/voto/i.test(x.nome) ? "o alvo do voto" : /mira firme/i.test(x.nome) ? "qualquer alvo" : "o mesmo alvo")}` : x.ataque ? `+${x.ataque} no ataque` : x.dado ? `+${x.dado} no ataque${x.salva ? " e nas resistências" : ""}` : x.fixo ? `+${x.fixo} de dano e crítico com 19 ou 20` : x.defesa ? x.defesa : `+${x.dano.notation} ${damagePt(x.dano.damageType)} por acerto`}${x.alvo && !x.vantagem ? ` contra ${x.alvo.nome}` : ""} · ${textoPrazo(x)}` }),
      x.marca && OBR.isAvailable && el("button", { class: "chip-btn", text: "Mudar alvo", title: "Bruxaria: quando o alvo cai, passe para outro com uma ação bônus", onclick: async () => {
        const novo = (await escolherAlvos({ titulo: `${x.nome}: novo alvo`, max: 1, incluirEu: false }))?.[0];
        if (novo) { x.alvo = { id: novo.id, nome: novo.text?.plainText?.trim() || novo.name }; render(); }
      } }),
      x.botao && el("button", { class: "use-btn", text: x.botao.texto, onclick: x.botao.fn }),
      x.curaNaMorte && el("button", { class: "chip-btn heal", text: `Alvo morreu: +${x.curaNaMorte} PV`, onclick: async () => {
        const hp = mainHp();
        if (hp) changePool(hp, x.curaNaMorte);
        buffsAtivos = buffsAtivos.filter((y) => y !== x);
        await announce(`recupera ${x.curaNaMorte} PV`, [x.nome, "o alvo amaldiçoado morreu"], "");
        render();
      } }),
      el("button", { class: "chip-btn", text: "Encerrar", onclick: () => {
        if (x.conc && !x.de && concAtual()) return encerrarConcentracao("encerrou");
        buffsAtivos = buffsAtivos.filter((y) => y !== x); render();
      } }))));
}

// ---------- Escolher alvos (lista dos tokens da cena) ----------
// Abre por cima do painel: marca até `max` tokens (já vem marcado o que estiver selecionado no mapa).
// Ao confirmar, seleciona esses tokens no mapa, e o resto do fluxo (efeitos, alvos) usa essa seleção.
let ultimaEscolha = null; // última seleção feita pela lista: { ids, aliados }
async function escolherAlvos({ titulo, max = 3, incluirEu = true, dica = "", vazio = false, marcar = null }) {
  if (!OBR.isAvailable) return [];
  const [todos, sel] = await Promise.all([
    OBR.scene.items.getItems((i) => i.layer === "CHARACTER" && i.visible !== false),
    OBR.player.getSelection().then((x) => x || []),
  ]);
  const eu = await meuToken([]);
  const nomeDe = (i) => (i.text?.plainText || "").trim() || i.name || "Token";
  const lista = todos.filter((i) => (incluirEu || !eu || i.id !== eu.id) && i.id !== ecoToken?.id)
    .sort((a, b) => (eu && b.id === eu.id) - (eu && a.id === eu.id) || nomeDe(a).localeCompare(nomeDe(b)));
  // Quem foi escolhido para uma cura não vem marcado como alvo do próximo ataque, nem o contrário.
  const deOutroUso = ultimaEscolha && ultimaEscolha.aliados !== incluirEu && ultimaEscolha.ids === [...sel].sort().join();
  const marcados = new Set((marcar || (deOutroUso ? [] : sel)).filter((id) => lista.some((i) => i.id === id)).slice(0, max));
  return new Promise((resolve) => {
    const caixa = el("section", { class: "sheet-overlay alvos" });
    const fechar = (valor) => { caixa.remove(); resolve(valor); };
    const contador = el("span", { class: "desc" });
    const ok = el("button", { class: "use-btn", text: "Confirmar", onclick: async () => {
      const ids = [...marcados];
      ultimaEscolha = { ids: [...ids].sort().join(), aliados: incluirEu };
      await OBR.player.select(ids, true).catch(() => {});
      fechar(lista.filter((i) => marcados.has(i.id)));
    } });
    const atualizar = () => {
      contador.textContent = `${marcados.size}/${max} escolhido${max > 1 ? "s" : ""}`;
      ok.disabled = !marcados.size;
      for (const b of caixa.querySelectorAll(".alvo-opcao")) b.classList.toggle("ativo", marcados.has(b.dataset.id));
    };
    caixa.append(
      el("div", { class: "overlay-head" }, el("h2", { text: titulo }), el("button", { class: "chip-btn", text: "Cancelar", onclick: () => fechar(null) })),
      dica && el("p", { class: "desc", text: dica }),
      lista.length
        ? el("div", { class: "list" }, lista.map((i) => el("button", {
            class: "alvo-opcao", "data-id": i.id,
            onclick: () => {
              if (marcados.has(i.id)) marcados.delete(i.id);
              else { if (max === 1) marcados.clear(); if (marcados.size < max) marcados.add(i.id); }
              atualizar();
            },
          }, i.image?.url ? el("img", { src: i.image.url, alt: "" }) : null, el("span", { text: nomeDe(i) + (eu && i.id === eu.id ? " (você)" : "") }))))
        : el("p", { class: "desc", text: "Nenhum token de personagem na cena." }),
      el("div", { class: "linha alvos-rodape" }, contador, vazio && el("button", { class: "chip-btn", text: typeof vazio === "string" ? vazio : "Ninguém", onclick: () => fechar([]) }), ok));
    document.body.append(caixa);
    atualizar();
  });
}

/** Linha na aba Combate: qual token é o seu e quais status dele entram nas rolagens. */
function tokenStatusLinha() {
  const linha = el("p", { class: "desc token-status" });
  if (!OBR.isAvailable) return linha;
  meuToken([]).then((t) => {
    if (!t) { linha.textContent = "⚠ Não achei o seu token: dê ao token o nome do personagem ou vincule em Opções. Sem isso, os status (Bênção…) não entram nas rolagens."; linha.classList.add("aviso"); return; }
    const st = (t.metadata?.["mesa-do-mestre/ficha"]?.cond || []).map((c) => STATUS_DADOS.find((x) => x.cond === c)).filter(Boolean);
    linha.textContent = `Seu token: ${(t.text?.plainText || "").trim() || t.name}${st.length ? ` · ${st.map((x) => x.dado ? `${x.nome} (${x.dado})` : `${x.nome} (vantagem em resist. de INT, SAB e CAR)`).join(", ")}` : ""}`;
  }).catch(() => {});
  return linha;
}

// ---------- Canalizar Divindade (contador) e Poder Divino (Harness Divine Power, opcional do Tasha) ----------
const RE_CD = /channel divinity|canalizar divindade/i;
const nivelPaladino = (s) => s.classes.find((c) => /paladin/i.test(c.name))?.level || 0;
const recursoCD = (s) => s?.resources.find((x) => RE_CD.test(x.name));
/** Paladino 3+ sem o recurso na ficha: cria um contador local (1 uso por descanso curto, regra de 2014 da ficha). */
function garantirCanalizar(s, id) {
  const nv = nivelPaladino(s);
  if (nv >= 3 && !recursoCD(s)) s.resources.push({ id: `local-cd-${id}`, key: "channelDivinity", name: "Canalizar Divindade", total: 1, damage: 0, reset: "shortRest", ignoreUpper: false, ignoreLower: false, local: true });
  if (nv >= 3 && !s.resources.some((x) => /harness divine|poder divino/i.test(x.name)) && !s.actions.some((x) => /recover spell slot|harness divine|poder divino/i.test(x.name)))
    s.resources.push({ id: `local-hdp-${id}`, key: "harnessDivinePower", name: "Poder Divino (opcional)", total: nv >= 15 ? 3 : nv >= 7 ? 2 : 1, damage: 0, reset: "longRest", ignoreUpper: false, ignoreLower: false, local: true });
}
/** Ações de Canalizar Divindade: gasta 1 uso se a própria ação da ficha não gasta. Devolve false se acabou. */
function gastarCD(a) {
  const cd = recursoCD(sheet);
  if (!cd) return true;
  if (a.consumes?.some((c) => c.key === cd.key)) return true; // a ficha já cuida
  if (poolValue(cd) <= 0) { setStatus("Sem usos de Canalizar Divindade (voltam no descanso).", true); return false; }
  changePool(cd, -1);
  return true;
}
const ehCD = (a) => RE_CD.test(a.name) || SALVA_DIVINA.some((x) => x.re.test(a.name)) || ACOES_STATUS.some((x) => x.re.test(a.name)) || /sacred weapon|arma sagrada|vow of enmity|voto de inimizade/i.test(a.name);
function cdCard(s) {
  const cd = recursoCD(s);
  if (!cd) return null;
  const hdp = s.resources.find((x) => /harness divine|poder divino/i.test(x.name));
  const prof = s.modifiers.find((m) => /proficiency/i.test(m.key || m.name))?.value || 2;
  const teto = Math.ceil(prof / 2);
  const gastos = s.spellSlots.filter((x) => x.level <= teto && poolValue(x) < x.total).sort((a, b) => b.level - a.level);
  return el("div", { class: "card smite" },
    el("div", { class: "pool" }, el("div", { class: "name" }, "🙏 Canalizar Divindade", el("small", { text: cd.local ? "contador local · volta no descanso" : "da ficha" })), counterFor(cd, "Canalizar Divindade")),
    hdp && el("div", { class: "linha" },
      el("button", { class: "chip-btn", text: `Poder Divino: recuperar espaço${gastos.length ? ` de ${gastos[0].level}º círculo` : ""}`, disabled: !gastos.length || poolValue(cd) <= 0 || poolValue(hdp) <= 0,
        title: "Opcional do Tasha: ação bônus, gasta 1 Canalizar Divindade e recupera um espaço de magia de círculo até metade da proficiência", onclick: async () => {
          changePool(cd, -1); changePool(hdp, -1); changePool(gastos[0], 1);
          await announce("usa Poder Divino", ["Canalizar Divindade", `recupera espaço de ${gastos[0].level}º círculo`], "");
        } }),
      el("small", { class: "desc", text: `${poolValue(hdp)}/${hdp.total} por descanso longo` })));
}

/** Grava a CA da ficha no próprio token, para a Mesa do Mestre saber se o ataque do monstro acertou. */
async function gravarCaNoToken() {
  if (!OBR.isAvailable || !sheet) return;
  const st = comForma(sheet).stats.find((x) => ["armor", "armorClass", "ac"].includes(x.key) || /armor class|classe de armadura/i.test(x.name || ""));
  const ca = Number(st?.value);
  if (!Number.isFinite(ca)) return;
  const t = await meuToken([]);
  if (!t || t.metadata?.["dicecloud-roller/ca"] === ca) return;
  await OBR.scene.items.updateItems([t.id], (its) => { for (const it of its) it.metadata["dicecloud-roller/ca"] = ca; });
}

/** Acertou? 1 natural erra, 20 natural acerta; com CA do alvo pela Mesa do Mestre compara; sem CA conta como acerto. */
async function acertou(r, critico) {
  if (!r || r.nat === 1) return false;
  if (critico) return true;
  const ca = await caDoAlvo();
  return !(ca != null && typeof r.total === "number" && r.total < ca);
}

/** CA do alvo, se o mestre ligou uma ficha da Mesa do Mestre ao token. Sem CA, conta como acerto. */
async function alvosAtuais() {
  if (!OBR.isAvailable) return [];
  try {
    const selecao = await itensSelecionados();
    const eu = await meuToken(selecao);
    return selecao.filter((i) => i.layer === "CHARACTER" && (!eu || i.id !== eu.id) && i.id !== ecoToken?.id);
  } catch { return []; }
}
async function caDoAlvo() {
  const ca = (await alvosAtuais())[0]?.metadata?.["mesa-do-mestre/ficha"]?.ca;
  return typeof ca === "number" ? ca : null;
}

// ---------- Canalizar Divindade com teste de resistência (Expulsar, Ira da Natureza, Abjurar Inimigo) ----------
// O jogador seleciona os alvos e usa; a Mesa do Mestre rola a resistência de cada monstro e aplica a condição.
const CANAL_RESISTENCIA = "dicecloud-roller/resistencia";
const SALVA_DIVINA = [
  { re: /turn the unholy|expulsar (o )?profano|expulsar profanos/i, nome: "Expulsar o Profano", atr: ["SAB"], cond: "amedrontado", tipos: "corruptor|demônio|diabo|ínfero|morto-vivo|fiend|undead" },
  { re: /turn the faithless|expulsar (os )?infi[eé]is/i, nome: "Expulsar os Infiéis", atr: ["SAB"], cond: "amedrontado", tipos: "fada|corruptor|demônio|diabo|ínfero|fey|fiend" },
  { re: /nature'?s wrath|ira da natureza/i, nome: "Ira da Natureza", atr: ["FOR", "DES"], cond: "contido" },
  { re: /abjure the extraplanar|abjurar (os )?extraplanares/i, nome: "Abjurar os Extraplanares", atr: ["SAB"], cond: "amedrontado", tipos: "aberração|celestial|elemental|fada|corruptor|demônio|diabo|ínfero|aberration|fey|fiend" },
  { re: /abjure enemy|abjurar inimigo/i, nome: "Abjurar Inimigo", atr: ["SAB"], cond: "amedrontado", desvTipos: "corruptor|demônio|diabo|ínfero|morto-vivo|fiend|undead", max: 1 },
];
const cdMagia = () => sheet?.spellLists.find((l) => typeof l.dc === "number")?.dc ?? 8 + (sheet?.level >= 5 ? 3 : 2) + modCar();
async function pedirResistencia(cfg, a) {
  let alvos = await alvosAtuais();
  if (!alvos.length) return setStatus(`${cfg.nome}: selecione os alvos no mapa antes de usar.`, true);
  if (cfg.max && alvos.length > cfg.max) alvos = alvos.slice(0, cfg.max);
  const cd = cfg.cd ?? a?.dc ?? cdMagia();
  await OBR.broadcast.sendMessage(CANAL_RESISTENCIA, { acao: cfg.nome, cd, atr: cfg.atr, cond: cfg.cond, conds: cfg.conds || [], falha: cfg.falha || "", passa: cfg.passa || "", tipos: cfg.tipos || "", desvTipos: cfg.desvTipos || "", ids: alvos.map((i) => i.id), de: sheet?.name || "" }, { destination: "ALL" });
  setStatus(`${cfg.nome}: CD ${cd}. O mestre rola a resistência de ${alvos.length} alvo${alvos.length > 1 ? "s" : ""}.`);
}

/** "acerto", "erro" ou "?" (sem alvo com CA conhecida). 1 natural erra, 20 natural acerta. */
async function resultadoAtaque(r, critico) {
  if (!r || r.nat === 1) return "erro";
  if (critico) return "acerto";
  const alvo = (await alvosAtuais())[0];
  if (!alvo) return "semAlvo"; // sem alvo marcado: rola o dano normalmente
  const ca = alvo.metadata?.["mesa-do-mestre/ficha"]?.ca;
  if (typeof ca !== "number" || typeof r.total !== "number") return "?";
  return r.total >= ca ? "acerto" : "erro";
}

let ataquePendente = null;
let ultimoAtaque = null;
function pendenteCard() {
  const p = ataquePendente;
  if (!p || Date.now() - p.em > 10 * 60000) return null;
  const fim = async (acertouMesmo) => {
    ataquePendente = null;
    render();
    if (acertouMesmo) { await rolarDanos(p.a, p); if (p.isSpell && RE_RAJADA_MISTICA.test(p.a.name) && temInvocacao(sheet, RE_REPULSIVA)) await avisarRepulsiva(); if (!p.isSpell) await aplicarMaestria(p.a, true).catch(() => {}); }
    else { await publish({ kind: "resultado", res: "erro", label: tr(p.a.name), sub: `ataque ${p.atk.total}`, total: p.atk.total }); if (!p.isSpell) aplicarMaestria(p.a, false).catch(() => {}); }
  };
  return el("div", { class: "card smite armada pendente" },
    el("b", { text: `🎯 ${tr(p.a.name)}: ataque ${p.atk.total}${p.critico ? " (crítico)" : ""}` }),
    el("p", { class: "desc", text: "O alvo não tem ficha com CA na Mesa do Mestre. O mestre diz se acertou:" }),
    el("div", { class: "linha" },
      el("button", { class: "use-btn", text: "Acertou: rolar dano", onclick: () => fim(true) }),
      el("button", { class: "chip-btn", text: "Errou", onclick: () => fim(false) })));
}

/** Rola todos os danos do acerto (arma, Favor Divino, Marca, destruição) e publica a soma para a mesa. */
async function rolarDanos(a, { critico = false, isSpell = false, fx = null, atk = null, semAlvo = false, magMun = 0 } = {}) {
  const partes = [];
  const anota = (o, rotulo) => { if (o && typeof o.total === "number") partes.push({ total: o.total, rotulo }); };
  let cura = false;
  for (const d of a.damages) {
    if (d.fixo) partes.push({ total: d.fixo, rotulo: damagePt(d.damageType) }); // golpe desarmado: dano sem dado
    if (!d.notation) continue;
    const ehCura = d.damageType === "healing" || d.damageType === "temporary";
    cura ||= ehCura;
    // Ataques Selvagens: no crítico com arma corpo a corpo, mais um dado da arma (só no primeiro dano).
    const selvagem = critico && !ehCura && !isSpell && sheet?.savageAttacks && d === a.damages.find((x) => x.notation)
      && !/bow|crossbow|sling|dart|thrown|throwing|arremess|arco|besta|funda|dardo/i.test(a.name) ? (d.notation.match(/d\d+/) || [""])[0] : "";
    const rolar = (extra = "") => critico && !ehCura ? rollDice(`${dmgLabel(a, d)} · CRÍTICO${selvagem ? " + Ataques Selvagens" : ""}${extra}`, dobrarDados(d.notation) + (selvagem ? `+1${selvagem}` : "")) : rollDice(dmgLabel(a, d) + extra, d.notation);
    // Atacante Selvagem (talento de 2024): 1 vez por turno, no acerto com arma, rola os dados de dano 2 vezes e fica o maior.
    const atacanteSelvagem = !ehCura && !isSpell && temSelvagem(sheet) && d === a.damages.find((x) => x.notation) && !usadoNoTurno("selvagem");
    let o = await rolar(atacanteSelvagem ? " · Atacante Selvagem 1ª" : "");
    if (atacanteSelvagem) {
      marcarTurno("selvagem");
      if (fx) enviar(instrucoesBuff("Atacante Selvagem", fx.caster, fx.alvo, 250), "atacante selvagem").catch(() => {});
      const o2 = await rolar(" · Atacante Selvagem 2ª");
      if (o2 && typeof o2.total === "number" && (!o || typeof o.total !== "number" || o2.total > o.total)) o = o2;
      if (o && typeof o.total === "number") setStatus(`Atacante Selvagem: fica o maior, ${o.total}.`);
    }
    anota(o, d.damageType === "healing" ? "cura" : damagePt(d.damageType) || "dano");
  }
  // Ataque de arma sem jogada de ataque na ficha (ex.: ataque extra de ação bônus só com dano): rolar o dano = acertou.
  const danoDeArma = !isSpell && a.damages.some((d) => d.notation && d.damageType !== "healing" && d.damageType !== "temporary");
  if ((!isSpell && (atk || danoDeArma)) || (isSpell && atk && partes.length)) {
    const cand = buffsValidos().filter((x) => (x.dano || x.fixo) && (!isSpell || x.qualquerAtaque));
    const alvo = cand.some((x) => x.alvo) ? (await alvosAtuais())[0] : null;
    const porAcerto = cand.filter((x) => valeContra(x, alvo) && !(x.corpo && RE_LONGE.test(baseArma(a.name))));
    if (porAcerto.length && fx) enviar(porAcerto.flatMap((x, i) => instrucoesBuff(x.nome, fx.caster, fx.alvo, 300 + i * 400)), "efeitos no acerto").catch(() => {});
    if (magMun) partes.push({ total: magMun, rotulo: "(munição mágica)" });
    if (!isSpell && furiaAtiva() && usaForca(a)) {
      partes.push({ total: bonusFuria(sheet), rotulo: "(Fúria)" });
      // Frenesi (Berserker): em Fúria e com Ataque Descuidado, o 1º acerto com Força do turno soma Xd6 (X = dano da Fúria).
      if (temFrenesi(sheet) && descuidadoAtivo() && !usadoNoTurno("frenesi")) {
        marcarTurno("frenesi");
        if (fx) enviar(instrucoesBuff("Frenesi", fx.caster, fx.alvo, 300), "frenesi").catch(() => {});
        const tipo = a.damages.find((d) => d.notation && d.damageType !== "healing")?.damageType || "";
        const n = `${bonusFuria(sheet)}d6`;
        const o = await rollDice(`Frenesi (dano${tipo ? " " + damagePt(tipo) : ""})${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(n) : n);
        anota(o, `${damagePt(tipo) || "dano"} (Frenesi)`);
        render();
      }
    }
    if (!isSpell && temBriguento(sheet) && RE_DESARMADO.test(a.name) && !usadoNoTurno("empurrao")) {
      marcarTurno("empurrao");
      setTimeout(() => setStatus("Briguento de Taverna: pode empurrar o alvo 1,5 m para longe (1 vez por turno)."), 3800);
    }
    for (const x of porAcerto) {
      if (x.fixo) { partes.push({ total: x.fixo, rotulo: `(${x.nome})` }); continue; }
      const o = await rollDice(`${x.nome} (dano ${damagePt(x.dano.damageType)})${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(x.dano.notation) : x.dano.notation);
      anota(o, `${damagePt(x.dano.damageType)} (${x.nome})`);
    }
    if (atk && !cura && temSurpresa(sheet) && (surpresaManual || alvoNaoAgiu((await alvosAtuais())[0]))) {
      if (fx) enviar(instrucoesBuff("Ataque Surpresa", fx.caster, fx.alvo, 200), "ataque surpresa").catch(() => {});
      const tipo = a.damages.find((d) => d.damageType && d.damageType !== "healing")?.damageType || "";
      const o = await rollDice(`Ataque Surpresa (dano${tipo ? " " + damagePt(tipo) : ""})${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados("2d6") : "2d6");
      anota(o, `${damagePt(tipo) || "dano"} (Ataque Surpresa)`);
    }
    if (!isSpell && furtivoArmado && a.semFurtivo) setTimeout(() => setStatus("O Ataque Furtivo não vale com golpe desarmado: continua armado."), 3800);
    else if (!isSpell && furtivoArmado) {
      furtivoArmado = false;
      furtivoUsadoEm = Date.now();
      if (fx) enviar(instrucoesBuff("Ataque Furtivo", fx.caster, fx.alvo, 300), "ataque furtivo").catch(() => {});
      const n = dadosFurtivo(sheet);
      const tipo = a.damages.find((d) => d.notation && d.damageType !== "healing")?.damageType || "";
      const o = await rollDice(`Ataque Furtivo (dano${tipo ? " " + damagePt(tipo) : ""})${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(n) : n);
      anota(o, `${damagePt(tipo) || "dano"} (Ataque Furtivo)`);
      const lam = sheet.actions.find((x) => RE_LAMENTOS.test(x.name));
      if (lam) setTimeout(() => setStatus(`Ataque Furtivo feito: dá para usar ${tr(lam.name)} em outra criatura a até 9 m.`), 3800);
      render();
    }
    if (!isSpell && arcanoArmado && RE_ARCO.test(a.name)) {
      const op = arcanoArmado;
      arcanoArmado = null;
      const r = recursoArcano(sheet);
      if (r) changePool(r, -1);
      await announce(`usa ${tr(op.name)}`, ["Tiro Arcano", "no acerto"], "");
      efeitoDe(op, false).catch(() => {});
      for (const d of op.damages) {
        if (!d.notation) continue;
        const o = await rollDice(`${tr(op.name)} (dano ${damagePt(d.damageType)})${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(d.notation) : d.notation);
        anota(o, `${damagePt(d.damageType)} (${tr(op.name)})`);
      }
      if (/grasping|agarr/i.test(op.name)) {
        const av = (await alvosAtuais())[0];
        arcanoPendente = { nome: tr(op.name), alvo: av?.text?.plainText?.trim() || av?.name || "", dano: op.damages[0]?.notation || "2d6", em: Date.now() };
      }
      render();
    }
    if (!isSpell && smite) for (const o of await aplicarSmite(atk || { nat: null, total: null }, critico, true)) anota(o, o.rotulo);
    if (!isSpell && laminaArmada) {
      const l = laminaArmada;
      laminaArmada = null;
      if (l.noAcerto) { const o = await rollDice(`${l.nome} (dano trovejante)${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(l.noAcerto) : l.noAcerto); anota(o, `trovejante (${l.nome})`); }
      const av = (await alvosAtuais())[0];
      laminaPendente = { ...l, alvo: av?.text?.plainText?.trim() || av?.name || "o alvo", em: Date.now() };
      render();
    }
  }
  ultimoAtaque = { acao: a.name, atk: atk?.total ?? null, critico, partes: partes.map((x) => `${x.total} ${x.rotulo}`) };
  if (!partes.length || (!atk && !danoDeArma && partes.length < 2)) return partes;
  const total = partes.reduce((t, x) => t + x.total, 0);
  setStatus("", false, [`${tr(a.name)}: ${a.damages.every((d) => d.damageType === "healing") ? "cura" : "dano"} total `, el("b", { text: String(total) }), partes.length > 1 ? ` (${partes.map((x) => x.total).join(" + ")})` : ""]);
  await publish({
    kind: "resultado", res: critico ? "critico" : semAlvo || !atk ? "dano" : "acerto",
    label: `${tr(a.name)}${semAlvo && atk ? ` (ataque ${atk.total})` : ""}`,
    sub: partes.length > 1 ? partes.map((x) => `${x.total} ${x.rotulo}`).join(" + ") : `${partes[0].total} ${partes[0].rotulo}`,
    total, cura,
  });
  return partes;
}

async function aplicarSmite(r, critico, jaAcertou = false) {
  if (!jaAcertou && !(await acertou(r, critico))) { setStatus(`Errou: ${smite.nome} continua armada.`); return []; }
  const saidas = [];
  const { nivel, extra, nome, nomeOrig, danos, texto, conc } = smite;
  const slot = sheet.spellSlots.find((x) => x.level === nivel && poolValue(x) > 0) || sheet.spellSlots.find((x) => x.level >= nivel && poolValue(x) > 0);
  if (!slot) { smite = null; render(); setStatus(`Sem espaço de magia para ${nome}.`, true); return []; }
  changePool(slot, -1);
  smite = null;
  if (conc) iniciarConcentracao(conc); // Golpe Abrasador, Destruição Colérica… (2014) são de concentração
  // Efeito visual da destruição no alvo, depois do golpe da espada.
  await efeitoDe({ name: nomeOrig || nome, damages: danos || [{ damageType: "radiant", notation: "2d8" }], attackBonus: null, range: "", summary: "", description: "" }, true);
  if (danos) {
    await announce(`conjura ${nome}`, [`${slot.level}º círculo`, "no acerto"], texto || "");
    for (const d of danos) {
      if (!d.notation) continue;
      const rot = `${nome} (dano${d.damageType ? " " + damagePt(d.damageType) : ""})${critico ? " · CRÍTICO" : ""}`;
      const o = await rollDice(rot, critico ? dobrarDados(d.notation) : d.notation);
      if (o) saidas.push({ ...o, rotulo: `${damagePt(d.damageType) || "dano"} (${nome})` });
    }
  } else {
    const dados = dadosSmite(slot.level, extra);
    await announce("usa Destruição Divina", [`${slot.level}º círculo`, "radiante"], "");
    const o = await rollDice(`Destruição Divina (dano radiante)${critico ? " · CRÍTICO" : ""}`, critico ? dobrarDados(dados) : dados);
    if (o) saidas.push({ ...o, rotulo: "radiante (Destruição Divina)" });
  }
  render();
  return saidas;
}

/** Usar/Conjurar: gasta o que precisa, avisa a mesa e já rola o ataque e os danos. */
/** Ataque de arma sem jogada de ataque na ficha (ex.: golpe extra de ação bônus): usa o bônus de ataque da mesma arma. */
function bonusDaArma(a) {
  const base = (x) => String(x || "").toLowerCase().replace(/\(.*?\)|\+\d+|bonus|off-?hand|attack|ataque/g, "").trim();
  const nome = base(a.name);
  const armas = [...sheet.actions, ...sheet.items.flatMap((i) => i.actions)].filter((x) => x.attackBonus != null && x !== a);
  const achada = armas.find((x) => base(x.name) === nome) || armas.find((x) => nome && (base(x.name).includes(nome) || nome.includes(base(x.name))));
  return achada?.attackBonus ?? null;
}

async function useAndRoll(a, label, sub, text, isSpell = false) {
  if (busy) return setStatus("Espere a rolagem anterior terminar (os dados ainda estão rolando).", true);
  if (!isSpell && a.attackBonus == null && a.damages.some((d) => d.notation && d.damageType !== "healing" && d.damageType !== "temporary")) {
    const b = bonusDaArma(a);
    if (b != null) a = { ...a, attackBonus: b };
  }
  busy = true;
  if (a.livre) changePool(a.livre, -1);
  const warning = spendFor(a);
  if (isSpell && a.concentration) iniciarConcentracao(a);
  try {
    if (nivelBruxo(sheet) && a.attackBonus == null) await sairDaInvisibilidade(a.name);
    await announce(label, [...sub, !isSpell && peloEco(a) && "a partir do eco", a.usesTotal && `${usesLeft(a)}/${a.usesTotal} usos`], text);
    const fx = await efeitoDe(a, isSpell);
    let critico = false;
    let atk = null;
    const magMun = isSpell ? 0 : gastarMunicao(a); // flecha +1: soma no ataque e no dano
    if (a.attackBonus != null) {
      const arma = !isSpell;
      const todos = buffsValidos().filter((x) => arma || x.qualquerAtaque);
      const selAlvo = todos.some((x) => x.alvo) ? (await alvosAtuais())[0] : null;
      const ativos = todos.filter((x) => x.vantagem || valeContra(x, selAlvo));
      const bonus = ativos.reduce((t, x) => t + (x.ataque || 0), 0);
      const dados = ativos.filter((x) => x.dado).map((x) => "+" + x.dado).join("");
      const nomes = ativos.filter((x) => x.ataque || x.dado || x.crit19 || (x.vantagem && (!x.alvo || x.alvo.id === (selAlvo?.id)))).map((x) => x.nome);
      const descuidado = arma && descuidadoAtivo() && usaForca(a);
      if (descuidado) nomes.push("Ataque Descuidado");
      const alvoFx = selAlvo || (await alvosAtuais())[0];
      const brilha = !!alvoFx?.metadata?.["mesa-do-mestre/ficha"]?.cond?.includes("fogo das fadas");
      if (brilha) nomes.push("Fogo das Fadas");
      const oculto = nivelBruxo(sheet) && concAtual()?.status === "invisível" && (await statusDoToken()).includes("invisível");
      if (oculto) nomes.push("Invisível");
      const vant = descuidado || brilha || oculto || ativos.some((x) => x.vantagem && (!x.alvo || x.alvo.id === selAlvo?.id)) ? 1 : 0;
      if (fx) { const bencao = ativos.filter((x) => x.dado); if (bencao.length) enviar(bencao.flatMap((x) => instrucoesBuff(x.nome, fx.caster, fx.alvo, 0)), "bênção").catch(() => {}); }
      const usados = ativos.filter((x) => x.umaVez && x.vantagem && (!x.alvo || x.alvo.id === selAlvo?.id));
      if (usados.length) { buffsAtivos = buffsAtivos.filter((x) => !usados.includes(x)); }
      const r = await rollCheck(`${tr(a.name)} (ataque${nomes.length ? " + " + nomes.join(", ") : ""}${magMun ? ` + munição +${magMun}` : ""})`, a.attackBonus + bonus + magMun, vant, dados);
      const crit19 = ativos.some((x) => x.crit19);
      if (crit19 && r && r.natural === 19 && r.nat !== 20) r.nat = 20; // Maldição do Hexblade: crítico com 19
      if (nivelBruxo(sheet)) await sairDaInvisibilidade(a.name);
      efeitoResultado(fx, r);
      critico = r?.nat === 20;
      atk = r;
    }
    if (!atk) { const partes = await rolarDanos(a, { critico, isSpell, fx, magMun }); if (isSpell) await depoisDaCura(a); return partes; }
    const res = await resultadoAtaque(atk, critico);
    if (res === "erro") {
      aplicarMaestria(a, false).catch(() => {});
      if (laminaArmada && !isSpell) { setStatus(`Errou: ${laminaArmada.nome} se perdeu.`); laminaArmada = null; render(); }
      await publish({ kind: "resultado", res: "erro", label: tr(a.name), sub: atk.nat === 1 ? "1 natural" : `ataque ${atk.total}`, total: atk.total });
      if (smite) setStatus(`Errou: ${smite.nome} continua armada.`);
      return;
    }
    if (res === "?") {
      // Sem alvo com CA conhecida: o jogador (ou o mestre) confirma e só então rola o dano.
      ataquePendente = { a, critico, isSpell, fx, atk, magMun, em: Date.now() };
      setStatus(`Ataque ${atk.total}: o alvo não tem CA na Mesa. Confirme se acertou para rolar o dano.`);
      render();
      return;
    }
    await rolarDanos(a, { critico, isSpell, fx, atk, magMun, semAlvo: res === "semAlvo" });
    if (!isSpell) await aplicarMaestria(a, true).catch(() => {});
    if (isSpell && RE_RAJADA_MISTICA.test(a.name) && temInvocacao(sheet, RE_REPULSIVA)) await avisarRepulsiva();
  } finally {
    busy = false;
    if (warning) setStatus(warning, true);
  }
}

// Ações que põem status em aliados escolhidos (Vontade do Vigilante: até CAR criaturas, 1 min).
const ACOES_STATUS = [
  { re: /watcher'?s will|vontade do vigilante/i, nome: "Vontade do Vigilante", status: "vigilante", alvos: () => Math.max(1, modCar()) },
];
const useAction = async (a) => {
  if (nivelBarbaro(sheet) && RE_FURIA.test(a.name)) return entrarEmFuria(a);
  if (nivelBruxo(sheet) && /^(magical cunning|ast[uú]cia m[aá]gica)$/i.test(a.name)) return astuciaMagica();
  if (nivelBruxo(sheet) && RE_PEROLA.test(a.name)) return recuperarEspaco("pearlOfPower", 1, "Pérola do Poder");
  if (recursoForma(sheet) && RE_FORMA.test(a.name)) return escolherFera();
  if (RE_BASTAO.test(a.name)) return apertarBastao();
  if (nivelMonge(sheet) && /^(uncanny metabolism|metabolismo sobrenatural)$/i.test(a.name)) return metabolismo();
  if (ehCavaleiroEco(sheet)) {
    if (RE_ECO_TROCA.test(a.name)) return trocarEco();
    if (RE_ECO_INVOCAR.test(a.name)) return manifestarEco();
    if (RE_ENCARNACAO.test(a.name)) return desencadear();
  }
  if (ehLaminaDaAlma(sheet)) {
    if (RE_SUSSURROS.test(a.name)) return sussurros();
    if (RE_REFORCO.test(a.name)) return reforcar();
  }
  if (/^(second wind|segundo f[oô]lego|retomar o f[oô]lego)$/i.test(a.name)) { // a cura entra sozinha na sua vida
    const pv = somaCura(await useAndRoll(a, `usa ${tr(a.name)}`, [ACTION_TYPES[a.actionType]], a.summary || a.description)), hp = mainHp();
    if (!pv || !hp) return;
    const antes = poolValue(hp);
    changePool(hp, Math.min(pv, hp.total - antes));
    setStatus(`${tr(a.name)}: ${pv} PV${poolValue(hp) - antes < pv ? `, entraram ${poolValue(hp) - antes} (até o máximo)` : ""}.`);
    return render();
  }
  if (nivelLadino(sheet) && RE_MIRA.test(a.name)) return miraFirme(a);
  if (nivelBarbaro(sheet) && RE_DESCUIDADO.test(a.name)) return ativarDescuidado(a);
  if (a.attackBonus == null && !a.damages.length && RE_REDE.test(a.name)) return usarRede(a);
  if (ehTiroArcano(a)) { arcanoArmado = a; setStatus(`${tr(a.name)} armada: entra no próximo acerto com arco.`); return render(); }
  if (/hood up|levantar (o )?capuz/i.test(a.name)) { capuzLocal = true; render(); }
  if (/hood down|abaixar (o )?capuz/i.test(a.name)) { capuzLocal = false; render(); }
  const cd = ehCD(a) ? recursoCD(sheet) : null;
  if (cd && !a.consumes?.some((c) => c.key === cd.key) && poolValue(cd) <= 0) return setStatus("Sem usos de Canalizar Divindade (voltam no descanso).", true);
  const gastar = () => (cd ? gastarCD(a) : true);
  const as = ACOES_STATUS.find((x) => x.re.test(a.name));
  if (as) {
    const max = as.alvos();
    if (OBR.isAvailable && !(await escolherAlvos({ titulo: `${as.nome}: quem recebe?`, max, incluirEu: true, dica: `Marque até ${max} criaturas a até 9 m (você pode se incluir).` }))) return;
    gastar();
    await useAndRoll(a, `usa ${tr(a.name)}`, [ACTION_TYPES[a.actionType]], a.summary || a.description);
    return concederBuff(as);
  }
  if (RE_LAMENTOS.test(a.name) && nivelLadino(sheet)) {
    // Metade dos dados do Ataque Furtivo (arredondado para cima), necrótico, em outra criatura. Não é ataque com arma.
    const q = Math.ceil(Math.ceil(nivelLadino(sheet) / 2) / 2);
    return useAndRoll({ ...a, damages: [{ amount: `${q}d6`, notation: `${q}d6`, damageType: "necrotic" }] }, `usa ${tr(a.name)}`, [ACTION_TYPES[a.actionType], "na 2ª criatura"], a.summary || a.description, true);
  }
  const sd = SALVA_DIVINA.find((x) => x.re.test(a.name));
  const b = buffDe(a.name);
  if ((b?.vantagem || b?.marca || sd) && OBR.isAvailable) {
    const alvos = await escolherAlvos(b?.vantagem || b?.marca
      ? { titulo: `${b.nome}: contra quem?`, max: 1, incluirEu: false }
      : { titulo: `${sd.nome}: quais alvos?`, max: sd.max || 12, incluirEu: false, dica: "Marque as criaturas que podem ver e ouvir você no alcance. O mestre rola a resistência delas." });
    if (!alvos) return;
  }
  if (b?.vantagem || (b?.marca && OBR.isAvailable)) {
    const alvo = (await alvosAtuais())[0];
    if (!alvo) return setStatus(`${b.nome}: selecione no mapa o alvo antes de usar.`, true);
    gastar();
    // Maldição do Hexblade: a cura da ficha é para quando o alvo morrer, não na hora de usar.
    const cura = Number(a.damages.find((d) => d.damageType === "healing")?.amount);
    await useAndRoll(b.marca ? { ...a, damages: [] } : a, `usa ${tr(a.name)}`, [ACTION_TYPES[a.actionType], `contra ${alvo.text?.plainText?.trim() || alvo.name}`], a.summary || a.description);
    return ativarBuff({ ...b, marcado: { id: alvo.id, nome: alvo.text?.plainText?.trim() || alvo.name }, curaNaMorte: Number.isFinite(cura) && cura > 0 ? cura : null });
  }
  if (sd && !(await alvosAtuais()).length) return setStatus(`${sd.nome}: selecione os alvos no mapa antes de usar.`, true);
  gastar();
  await useAndRoll(b?.dano || b?.fixo ? { ...a, damages: [] } : a, `usa ${tr(a.name)}`, [ACTION_TYPES[a.actionType]], a.summary || a.description);
  if (sd) await pedirResistencia(sd, a);
  if (b) ativarBuff(b);
};
const RE_LAMINA = /booming blade|l[aâ]mina trovejante/i;
const RE_AGATHYS = /armor of agathys|armadura de agathys/i;
const castSpell = async (sp, direto = false) => {
  if (busy) return setStatus("Espere a rolagem anterior terminar (os dados ainda estão rolando).", true);
  const fera = feraAtual();
  if (fera && !podeNaForma(sheet, sp)) return setStatus(`Você é ${fera.n}: volte ao normal para conjurar ${tr(sp.name)}.`, true);
  if (!direto && !sp.noSlot) {
    const livre = usoGratis(sp);
    if (livre && poolValue(livre) > 0) sp = { ...sp, noSlot: true, livre }; // gasta em useAndRoll, para não perder o uso se cancelar
  }
  const area = !direto && !sp.mira && areaDaMagia(sp);
  if (area) {
    const mira = await mirarMagia(sp, area);
    if (mira === null) return; // Esc: não conjura
    if (mira) { sp = { ...sp, mira }; await selecionarMira(mira); }
  }
  const salva = sp.mira && !MAGIAS_SALVA.some((x) => x.re.test(sp.name)) && salvaDoTexto(sp);
  if (salva) {
    await useAndRoll0(sp);
    if (sp.mira.alvos.length) { await selecionarMira(sp.mira); await pedirResistencia(salva, sp); }
    return avisarQuemPegou(sp.mira, salva, sp);
  }
  if (!direto && (await conjurarSuporte(sp))) return;
  if (!direto && (nivelBruxo(sheet) || nivelDruida(sheet) || (sp.mira && MAGIAS_SALVA.some((x) => x.re.test(sp.name)))) && (await conjurarComMesa(sp))) return;
  if (RE_GOLPE_CERTEIRO.test(sp.name) && !sp.concentration) { tab = "acoes"; render(); return setStatus("Golpe Certeiro: escolha a arma em Armas e ataques."); }
  if (nivelDruida(sheet) && RE_BORDAO_MISTICO.test(sp.name)) {
    await useAndRoll0({ ...sp, damages: [] });
    return porBuff("Bordão Místico", 60, "a clava ou o bordão ataca com Sabedoria e dado maior");
  }
  if (RE_SMITE.test(sp.name) && sp.attackBonus == null && sp.level > 0) return armarPelaMagia(sp);
  if (RE_LAMINA.test(sp.name)) {
    // Truque de ataque com arma: arma agora, o dano vem no próximo ataque com arma que acertar.
    const q = Math.floor(((sheet.level || 1) + 1) / 6);
    await useAndRoll0({ ...sp, damages: [] });
    laminaArmada = { nome: tr(sp.name), noAcerto: q > 0 ? `${q}d8` : "", mov: `${q + 1}d8` };
    setStatus(`${laminaArmada.nome}: agora ataque com a arma (Combate). No acerto, o alvo fica envolto em energia trovejante.`);
    return render();
  }
  if (RE_AGATHYS.test(sp.name)) {
    const nv = sp.noSlot ? sp.level : slotPara(sp.level)?.level || sp.level;
    const pv = 5 * nv;
    await useAndRoll0({ ...sp, damages: [] });
    const t = tempHp();
    if (t && poolValue(t) < pv) setPoolValue(t, pv);
    setStatus(`${tr(sp.name)}: ${pv} PV temporários. Quem acertar você corpo a corpo leva ${pv} de frio enquanto durarem.`);
    return render();
  }
  const b = buffDe(sp.name);
  if (!b) return useAndRoll0(sp);
  if (b.marca && OBR.isAvailable) {
    const alvo = (await escolherAlvos({ titulo: `${b.nome}: em quem?`, max: 1, incluirEu: false }))?.[0];
    if (!alvo) return;
    const nvUsado = sp.noSlot ? sp.level : slotPara(sp.level)?.level || sp.level;
    await useAndRoll0({ ...sp, damages: [] });
    // 2024: a Bruxaria dura mais com espaço maior (o bruxo de nível 3 só tem espaços de 2º).
    const min = b.nome === "Bruxaria" && nivelBruxo(sheet) && nvUsado >= (recursoChave(sheet, "magicalCunning") ? 2 : 3) ? (nvUsado >= 5 ? 1440 : nvUsado >= 3 ? 480 : 240) : b.min;
    return ativarBuff({ ...b, min, marcado: { id: alvo.id, nome: alvo.text?.plainText?.trim() || alvo.name } });
  }
  if (b.alvos && OBR.isAvailable) {
    const alvos = await escolherAlvos(b.inimigos
      ? { titulo: `${b.nome}: em quem?`, max: b.alvos, incluirEu: false, dica: `Marque até ${b.alvos} criaturas. Elas fazem resistência de Carisma; tire o status de quem passar.` }
      : { titulo: `Quem recebe a ${b.nome}?`, max: b.alvos, incluirEu: true, dica: `Marque até ${b.alvos} criaturas (você pode se incluir).` });
    if (!alvos) return; // cancelou: não conjura
  }
  // Favor Divino, Marca do Caçador…: o dano vem nos acertos, não na hora de conjurar.
  await useAndRoll0(b.dano ? { ...sp, damages: [] } : sp);
  if (b.status) await concederBuff(b);
  else ativarBuff(b);
};
function armarPelaMagia(sp) {
  const livres = slotsLivres();
  if (!livres.length) return setStatus("Sem espaços de magia para a Destruição Divina.", true);
  const nivel = livres.find((l) => l >= sp.level);
  if (!nivel) return setStatus(`Sem espaço de ${sp.level}º círculo ou maior para ${tr(sp.name)}.`, true);
  const divina = RE_DIVINA.test(sp.name);
  smite = divina ? { nivel, extra: /fiend|undead|corruptor|morto/i.test(sp.name), nome: "Destruição Divina" } : { nivel, extra: false, nome: tr(sp.name), nomeOrig: sp.name, danos: sp.damages, texto: sp.summary || sp.description, conc: sp.concentration ? sp : null };
  setStatus(`${smite.nome} armada: entra no próximo ataque com arma que acertar.`);
  render();
}
const useAndRoll0 = (sp) => {
  const nv = sp.level > 0 && !sp.noSlot ? slotPara(sp.level)?.level || sp.level : sp.level;
  if (nv > 0) sp = resolverSlot(sp, nv);
  return useAndRoll0b(sp, nv);
};
const useAndRoll0b = (sp, nv) => useAndRoll(
  sp, `conjura ${tr(sp.name)}${sp.comoRitual ? " como ritual" : ""}`,
  [sp.level === 0 ? "Truque" : sp.comoRitual ? "Ritual (+10 min, sem espaço)" : `${nv}º círculo${nv > sp.level ? " (acima)" : ""}`, trTexto(sp.range), sp.concentration && "Concentração", sp.dc != null && sp.attackBonus == null && `CD ${sp.dc}`],
  sp.summary || sp.description, true);
const shareBtn = (verb, name, text) =>
  el("button", { class: "chip-btn", text: "Mostrar a todos", onclick: () => announce(`${verb} ${name}`, [], text) });

function spellCard(sp, combate = false) {
  if (sp.level > 0) sp = resolverSlot(sp, slotPara(sp.level)?.level || sp.level);
  if (RE_LAMINA.test(sp.name)) { const q = Math.floor(((sheet.level || 1) + 1) / 6); sp = { ...sp, damages: [], summary: sp.summary, lamina: `ataque com arma${q ? ` +${q}d8 trovejante` : ""}; se o alvo se mover, ${q + 1}d8 trovejante` }; }
  const livre = usoGratis(sp);
  const semEspaco = !(livre && poolValue(livre) > 0) && !!(sp.level > 0 && !sp.noSlot && sheet.spellSlots.length && !slotPara(sp.level));
  const noSlot = semEspaco && !sp.ritual;
  const meta = [
    ["Tempo", CAST_PT[sp.castingTime] || trTexto(sp.castingTime)],
    ["Alcance", trTexto(sp.range)],
    ["Duração", trTexto(sp.duration)],
    ["Componentes", sp.components],
    ["Escola", SCHOOL_PT[sp.school] || sp.school],
  ].filter(([, v]) => v);
  return entryCard({
    key: `s:${sp.id}`,
    title: sp.name,
    tags: [sp.concentration && { text: "C", cls: "accent" }, sp.ritual && { text: "R" }, usesTag(sp), livre && poolValue(livre) > 0 ? { text: `${poolValue(livre)} grátis`, cls: "accent" } : combate && sp.level > 0 && { text: "1 espaço", cls: semEspaco ? "" : "accent" }],
    sub: (combate && efeitoCurto(sp)) || sp.lamina || rollSummary(sp) || [CAST_PT[sp.castingTime] || trTexto(sp.castingTime), trTexto(sp.range)].filter(Boolean).join(" · "),
    use: el("button", {
      class: "use-btn", text: semEspaco && sp.ritual ? "Ritual" : "Conjurar",
      title: noSlot ? "Sem espaços deste círculo" : "",
      disabled: noSlot,
      onclick: () => castSpell(semEspaco && sp.ritual ? { ...sp, noSlot: true, name: sp.name, comoRitual: true } : sp),
    }),
    body: [
      el("dl", { class: "meta" }, meta.flatMap(([k, v]) => [el("dt", { text: k }), k === "Componentes" && /[a-z]{3}/i.test(v) ? paragrafoPt(v, { tag: "dd", classe: "" }) : el("dd", { text: v })])),
      rollChips(sp),
      sp.summary && paragrafoPt(sp.summary),
      sp.description && paragrafoPt(sp.description),
    ],
  });
}

function tabMagias(s) {
  const out = [];
  const cc = concentracaoCard();
  if (cc) out.push(cc);
  const brc = bruxoCard(s, true);
  if (brc) out.push(brc);
  const bf = buffsCard(); // concentração e efeitos ativos também aparecem aqui
  if (bf) out.push(bf);
  const lists = s.spellLists.filter((l) => l.dc != null || typeof l.attackBonus === "number");
  // Listas com a mesma CD e ataque (ex.: Paladino + magias do Juramento) viram uma linha só.
  const mesma = lists.length > 1 && lists.every((l) => l.dc === lists[0].dc && l.attackBonus === lists[0].attackBonus);
  if (mesma) {
    const prep = lists.find((l) => l.maxPrepared != null);
    const outras = lists.filter((l) => l !== prep).map((l) => tr(l.name));
    out.push(el("div", { class: "spell-stats" },
      el("div", { class: "stat" }, el("b", { text: lists[0].dc != null ? String(lists[0].dc) : "—" }), el("span", { text: "CD" })),
      el("div", { class: "stat" }, el("b", { text: typeof lists[0].attackBonus === "number" ? fmtMod(lists[0].attackBonus) : "—" }), el("span", { text: "Ataque" })),
      el("div", { class: "stat" }, el("b", { text: prep ? String(prep.maxPrepared) : "—" }), el("span", { text: "Preparadas" }))));
    if (outras.length) out.push(el("p", { class: "note small", text: `${outras.join(", ")}: sempre preparadas, não contam no limite.` }));
  }
  for (const l of mesma ? [] : lists) {
    out.push(el("div", { class: "spell-stats" },
      el("div", { class: "stat" }, el("b", { text: l.dc != null ? String(l.dc) : "—" }), el("span", { text: "CD" })),
      el("div", { class: "stat" }, el("b", { text: typeof l.attackBonus === "number" ? fmtMod(l.attackBonus) : "—" }), el("span", { text: "Ataque" })),
      el("div", { class: "stat" }, el("b", { text: l.maxPrepared != null ? String(l.maxPrepared) : "—" }), el("span", { text: lists.length > 1 ? tr(l.name) : "Preparadas" }))));
  }
  if (!s.spells.length) return [...out, el("div", { class: "empty" }, el("b", { text: "Nenhuma magia na ficha" }))];

  const anyPrepared = s.spells.some((x) => x.prepared);
  const visible = s.spells.filter((x) => !anyPrepared || !onlyPrepared || x.prepared || x.level === 0);
  const levels = [...new Set([...visible.map((x) => x.level), ...s.spellSlots.map((x) => x.level)])].sort((a, b) => a - b);
  levels.forEach((level, i) => {
    const slot = s.spellSlots.find((x) => x.level === level);
    const label = level === 0 ? "Truques" : `${level}º círculo`;
    const filter = i === 0 && anyPrepared && el("div", { class: "filter", role: "radiogroup", "aria-label": "Quais magias mostrar" },
      el("button", { class: onlyPrepared ? "active" : "", role: "radio", "aria-checked": String(onlyPrepared), text: "Preparadas", onclick: () => { onlyPrepared = true; render(); } }),
      el("button", { class: onlyPrepared ? "" : "active", role: "radio", "aria-checked": String(!onlyPrepared), text: "Todas", onclick: () => { onlyPrepared = false; render(); } }));
    out.push(sectionTitle(label, filter || null, slot ? counterFor(slot, `espaço de ${label}`) : null));
    if (slot && poolValue(slot) === 0) out.push(el("p", { class: "note small", text: `Espaços deste círculo gastos. Voltam no Descanso ${slot.reset === "shortRest" ? "curto" : "longo"} (aba Ficha) ou clicando nas bolinhas. Rituais ainda podem ser conjurados.` }));
    const spells = visible.filter((x) => x.level === level);
    out.push(spells.length
      ? el("div", { class: "list" }, spells.map((x) => spellCard(x)))
      : el("p", { class: "note small", text: "Nenhuma magia preparada deste círculo." }));
  });
  return out;
}

// ---------- Moedas: pôr e tirar, salvo na sala do Owlbear (vale em qualquer aparelho) e no DiceCloud se entrou ----------
const MOEDAS = [["platinum", "PL", 10], ["gold", "PO", 1], ["electrum", "PE", 0.5], ["silver", "PP", 0.1], ["copper", "PC", 0.01]];
const MOEDAS_KEY = "dicecloud-roller/salvo"; // { [idDaFicha]: { [idDaPropriedade]: { v, base } } }
const moedaDe = (i) => MOEDAS.find(([k]) => new RegExp(`^${k} (pieces?|coins?)$|^${k}$`, "i").test((i.nomeBase || i.name || "").trim()));
const moedas = (s) => (s?.items || []).filter((i) => i.id && moedaDe(i));
// O que não vai para o DiceCloud (jogador não entrou) fica salvo na sala: vida, espaços, usos, flechas, moedas.
// Vale em qualquer aparelho e sobrevive a fechar o navegador.
let salvarTimer;
function salvarNaSala() {
  if (!OBR.isAvailable || !sheet || config.token) return;
  clearTimeout(salvarTimer);
  salvarTimer = setTimeout(async () => {
    try {
      const ficha = extractCreatureId(config.link);
      if (!ficha) return;
      const atual = (await OBR.room.getMetadata())[MOEDAS_KEY] || {};
      await OBR.room.setMetadata({ [MOEDAS_KEY]: { ...atual, [ficha]: { ...overrides } } });
    } catch (err) { console.warn("[sala]", err); }
  }, 600);
}
async function aplicarMoedasDaSala(meta) {
  if (!OBR.isAvailable || !sheet || config.token) return;
  const sala = (meta || (await OBR.room.getMetadata()))[MOEDAS_KEY]?.[extractCreatureId(config.link)] || {};
  const bases = new Map([...allPools(sheet).map((p) => [p.id, p.damage]), ...allActions(sheet).map((a) => [a.id, a.usesUsed]), ...sheet.items.filter((i) => i.id).map((i) => [i.id, i.quantity])]);
  let mudou = false;
  for (const [id, o] of Object.entries(sala)) {
    if (!bases.has(id) || o.base !== bases.get(id)) continue; // a ficha mudou no DiceCloud depois: vale a ficha
    if (overrides[id]?.v !== o.v) { overrides[id] = { ...o }; mudou = true; }
  }
  if (mudou) { store.set(OVR_KEY, overrides); render(); }
}
let moedaQtd = 1;
function moedasCard(s) {
  const ms = moedas(s);
  if (!ms.length) return null;
  const total = ms.reduce((t, m) => t + qtd(m) * moedaDe(m)[2], 0);
  const mexer = async (m, sinal) => {
    const n = Math.max(1, Math.floor(Number(moedaQtd) || 1));
    const antes = qtd(m);
    const depois = Math.max(0, antes + sinal * n);
    if (depois === antes) return setStatus(`Sem ${moedaDe(m)[1]} para tirar.`, true);
    setCounter(m.id, "quantity", m.quantity, depois);
    await announce(`${sinal > 0 ? "recebe" : "gasta"} ${Math.abs(depois - antes)} ${moedaDe(m)[1]}`, [`agora ${depois} ${moedaDe(m)[1]}`], "");
  };
  return el("div", { class: "card smite" },
    el("b", { text: `💰 Moedas · total ${Number(total.toFixed(2)).toLocaleString("pt-BR")} PO` }),
    el("div", { class: "linha" },
      el("span", { class: "desc", text: "Quantidade:" }),
      el("input", { type: "number", min: "1", value: String(moedaQtd), class: "moeda-qtd", style: "width:5em", oninput: (e) => { moedaQtd = e.target.value; } })),
    ms.map((m) => el("div", { class: "linha" },
      el("span", { class: "desc", text: `${moedaDe(m)[1]}: ${qtd(m)}` }),
      el("button", { class: "chip-btn", text: "− tirar", onclick: () => mexer(m, -1) }),
      el("button", { class: "chip-btn heal", text: "+ pôr", onclick: () => mexer(m, 1) }))),
    el("p", { class: "note small", text: config.token ? "Salvo na sala e no DiceCloud." : "Salvo na sala do Owlbear (vale em qualquer aparelho). Entre no DiceCloud em Opções para gravar na ficha." }));
}

// ---------- XP e dado de inspiração ----------
// Cada ficha tem a própria chave nos metadados da sala, assim o mestre e os jogadores podem gravar ao mesmo tempo.
// XP: { v: total, base: XP do DiceCloud na hora, g: XP que já está gravado no DiceCloud }. Se o DiceCloud mudar por fora, vale o de lá.
// Inspiração: { dado: "d6" }, um por vez.
const XP_KEY = "dicecloud-roller/xp/";
const INSP_KEY = "dicecloud-roller/inspiracao/";
const FICHA_META = "dicecloud-roller/ficha"; // metadado do jogador: qual ficha ele está usando
let sala = {}; // última leitura dos metadados da sala
const minhaFicha = () => (sheet ? fichaCarregada : null);
async function gravarNaSala(chave, valor) {
  sala = { ...sala, [chave]: valor };
  if (OBR.isAvailable) await OBR.room.setMetadata({ [chave]: valor });
}

const milhar = (n) => n.toLocaleString("pt-BR");
const fichasLidas = new Map(); // idDaFicha -> { nome, nivel, xp } das fichas dos jogadores (painel do mestre)
const dadosDaFicha = (id) => (id === minhaFicha() ? sheet : fichasLidas.get(id));
const xpValido = (o, base) => !!o && (o.base === base || o.g === base);
/** XP atual da ficha; null se ela ainda não foi lida. */
function xpDe(id) {
  const base = dadosDaFicha(id)?.xp;
  if (base == null) return null;
  const o = sala[XP_KEY + id];
  return xpValido(o, base) ? o.v : base;
}
function textoFalta(xp, nivel) {
  const p = progressoXp(xp, nivel);
  if (!p.proximo) return "nível máximo";
  return p.falta ? `faltam ${milhar(p.falta)} para o nível ${p.proximo}` : `pode subir para o nível ${p.proximo}!`;
}
/** Soma (ou tira) XP. Vale na hora para a sala toda; com login, o que foi somado também vai para o DiceCloud. */
async function mudarXp(id, n) {
  const f = dadosDaFicha(id);
  if (!f) throw new Error("ficha não carregada");
  const o = sala[XP_KEY + id];
  const v = Math.max(0, xpDe(id) + n);
  await gravarNaSala(XP_KEY + id, { v, base: f.xp, g: xpValido(o, f.xp) ? o.g : f.xp });
  if (config.token) gravarXpNoDiceCloud(id);
  return v;
}
let filaXp = Promise.resolve();
function gravarXpNoDiceCloud(id) {
  filaXp = filaXp.then(async () => {
    const o = sala[XP_KEY + id];
    if (!o || o.v <= o.g) return; // o DiceCloud não aceita XP negativo: tirar vale só na sala
    const { v, g } = o;
    await sync.somarXp(id, v - g, "Owlbear");
    const depois = sala[XP_KEY + id];
    if (depois) await gravarNaSala(XP_KEY + id, { ...depois, g: v });
    const f = dadosDaFicha(id);
    if (f?.xp === g) f.xp = v;
  }).catch((err) => setStatus(`O XP ficou salvo na sala, mas não no DiceCloud: ${err.message}`, true));
}
/** A ficha acabou de ser lida: tira da sala o XP que o DiceCloud já tem ou que foi mudado por lá. */
function conferirXpDaSala(id, xp) {
  const o = sala[XP_KEY + id];
  if (!o || o.base === xp) return;
  const valor = o.g === xp && o.v !== xp ? { v: o.v, base: xp, g: xp } : null;
  gravarNaSala(XP_KEY + id, valor).catch(() => {});
}

let xpAberto = false;
let xpQtd = "";
function progressoXpEl(s) {
  const id = minhaFicha();
  const xp = xpDe(id);
  const p = progressoXp(xp, s.level);
  const mexer = async (n) => {
    if (!n) return setStatus("Digite quanto XP somar ou tirar.", true);
    const antes = xpDe(id);
    try {
      const v = await mudarXp(id, n);
      if (v === antes) return;
      xpQtd = ""; xpAberto = false;
      document.activeElement?.blur();
      render();
      await announce(`${v > antes ? "recebe" : "perde"} ${milhar(Math.abs(v - antes))} XP`, [`agora ${milhar(v)} XP`, textoFalta(v, s.level)]);
    } catch (err) { setStatus(`Não salvei o XP: ${err.message}`, true); }
  };
  const digitado = () => Math.max(0, Math.floor(Number(xpQtd) || 0));
  return [
    el("button", { class: `xp${p.proximo && !p.falta ? " cheio" : ""}`, title: "Somar ou tirar XP", "aria-expanded": String(xpAberto), onclick: () => { xpAberto = !xpAberto; render(); } },
      el("span", { class: "xp-texto" },
        el("b", { text: p.alvo ? `${milhar(xp)} / ${milhar(p.alvo)} XP` : `${milhar(xp)} XP` }),
        el("span", { text: textoFalta(xp, s.level) })),
      el("span", { class: "bar" }, el("span", { class: "fill", style: `width:${p.pct}%` }))),
    xpAberto && el("div", { class: "xp-editor" },
      el("input", { type: "number", min: "1", step: "1", inputmode: "numeric", placeholder: "XP", "aria-label": "Quantidade de XP", value: xpQtd,
        oninput: (e) => { xpQtd = e.target.value; }, onkeydown: (e) => { if (e.key === "Enter") mexer(digitado()); } }),
      el("button", { class: "chip-btn heal", text: "+ somar", onclick: () => mexer(digitado()) }),
      el("button", { class: "chip-btn", text: "− tirar", onclick: () => mexer(-digitado()) }),
      xp < p.minimo && el("button", { class: "chip-btn", text: `Começar em ${milhar(p.minimo)}`, title: `XP mínimo do nível ${s.level}`, onclick: () => mexer(p.minimo - xp) })),
  ];
}

const inspiracaoDe = (id) => (id && /^d(4|6|8|10|12)$/.test(sala[INSP_KEY + id]?.dado || "") ? sala[INSP_KEY + id].dado : null);
function inspiracaoEl() {
  const dado = inspiracaoDe(minhaFicha());
  return dado && el("div", { class: "inspiracao", role: "status" }, icon("spark"), el("b", { text: `Inspiração 1${dado}` }), el("span", { text: "pergunto antes da próxima rolagem" }));
}
function desenharProgresso() {
  const caixa = $("progresso");
  if (!sheet) return caixa.replaceChildren();
  if (caixa.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return; // não apaga o que está sendo digitado
  caixa.replaceChildren(...[inspiracaoEl(), ...progressoXpEl(sheet)].filter(Boolean));
}

/** Pergunta se o jogador soma o dado de inspiração nesta rolagem. Devolve o dado gasto ("d6") ou null. */
let filaInspiracao = Promise.resolve();
function perguntarInspiracao(rotulo) {
  const id = minhaFicha();
  if (modoTeste || !inspiracaoDe(id)) return Promise.resolve(null);
  // Uma pergunta por vez: se a anterior gastou o dado, esta nem aparece.
  const vez = filaInspiracao.then(async () => {
    const dado = inspiracaoDe(id);
    if (!dado) return null;
    const usar = await new Promise((resolve) => {
      const fechar = (v) => { document.removeEventListener("keydown", tecla); caixa.remove(); resolve(v); };
      const tecla = (e) => { if (e.key === "Escape") fechar(false); };
      const sim = el("button", { class: "btn primary wide", text: `Somar 1${dado}`, onclick: () => fechar(true) });
      const caixa = el("div", { class: "pergunta", role: "dialog", "aria-modal": "true", "aria-label": "Usar inspiração?" },
        el("div", { class: "card" },
          el("h3", {}, icon("spark"), "Usar a inspiração?"),
          el("p", { class: "note", text: `${rotulo}: somar 1${dado} nesta rolagem? O dado é gasto.` }),
          sim,
          el("button", { class: "btn wide", text: "Rolar sem, guardar o dado", onclick: () => fechar(false) })));
      document.addEventListener("keydown", tecla);
      document.body.append(caixa);
      sim.focus();
    });
    if (!usar || inspiracaoDe(id) !== dado) return null; // o mestre pode ter tirado enquanto a pergunta estava aberta
    await gravarNaSala(INSP_KEY + id, null).catch(() => {});
    desenharProgresso();
    return dado;
  });
  filaInspiracao = vez.catch(() => {});
  return vez;
}

// ---------- Painel do mestre: dar XP e inspiração ----------
/** Fichas do grupo: as definidas pelo mestre, as que os jogadores da sala têm abertas e a que o mestre está vendo. */
async function fichasDoGrupo() {
  const grupo = new Map();
  for (const f of Object.values(sala[FICHAS_KEY] || {})) {
    const id = extractCreatureId(f.link);
    if (id) grupo.set(id, f.nome || "Jogador");
  }
  for (const p of await OBR.party.getPlayers().catch(() => [])) {
    const f = p.role !== "GM" && p.metadata?.[FICHA_META];
    if (f?.id) grupo.set(f.id, f.nome || p.name);
  }
  if (minhaFicha()) grupo.set(minhaFicha(), sheet.name);
  return grupo;
}
let grupoAtual = new Map();
async function abrirPremios() {
  $("premios").hidden = false;
  grupoAtual = await fichasDoGrupo();
  desenharPremios();
  await Promise.all([...grupoAtual.keys()].filter((id) => id !== minhaFicha()).map(async (id) => {
    try {
      const s = parseCreature(JSON.parse(await fetchCreatureText(id, config)));
      fichasLidas.set(id, { nome: s.name, nivel: s.level, xp: s.xp });
      conferirXpDaSala(id, s.xp);
    } catch (err) { console.warn("[xp]", id, err); }
  }));
  desenharPremios();
}
const nomeNoGrupo = (id) => (id === minhaFicha() ? sheet.name : fichasLidas.get(id)?.nome) || grupoAtual.get(id);
const nivelDe = (id) => (id === minhaFicha() ? sheet.level : fichasLidas.get(id)?.nivel);
async function premiarXp(ids) {
  const n = Math.floor(Number($("premioXp").value) || 0);
  if (n <= 0) { $("premioXp").focus(); return setStatus("Digite quanto XP dar.", true); }
  const feitos = [], falhas = [];
  for (const id of ids) {
    try { await mudarXp(id, n); feitos.push(id); } catch { falhas.push(nomeNoGrupo(id)); }
  }
  render();
  if (feitos.length) {
    const v = xpDe(feitos[0]);
    await publish(feitos.length === 1
      ? { kind: "use", character: nomeNoGrupo(feitos[0]), avatar: "", label: `recebe ${milhar(n)} XP`, sub: `agora ${milhar(v)} XP · ${textoFalta(v, nivelDe(feitos[0]))}`, text: "" }
      : { kind: "use", character: "Grupo", avatar: "", label: `recebe ${milhar(n)} XP cada`, sub: feitos.map(nomeNoGrupo).join(", "), text: "" });
  }
  if (falhas.length) setStatus(`Sem XP para ${falhas.join(", ")}: não consegui ler a ficha.`, true);
}
async function darInspiracao(id, dado) {
  try { await gravarNaSala(INSP_KEY + id, dado ? { dado } : null); }
  catch (err) { return setStatus(`Não salvei a inspiração: ${err.message}`, true); }
  render();
  if (dado) await publish({ kind: "use", character: nomeNoGrupo(id), avatar: "", label: `recebe inspiração (1${dado})`, sub: "soma em um ataque, teste ou resistência", text: "" });
}
function desenharPremios() {
  if ($("premios").hidden) return;
  const ids = [...grupoAtual.keys()];
  $("premioTodos").disabled = !ids.length;
  $("premiosLista").replaceChildren(...(ids.length ? ids.map((id) => {
    const xp = xpDe(id), dado = inspiracaoDe(id);
    return el("div", { class: "gm-ficha" },
      el("div", {}, el("b", { text: nomeNoGrupo(id) }), el("div", { class: "note small", text: xp == null ? "XP ainda não lido" : `Nível ${nivelDe(id)} · ${milhar(xp)} XP · ${textoFalta(xp, nivelDe(id))}` })),
      el("div", { class: "row" },
        el("button", { class: "chip-btn heal", text: "+ XP", disabled: xp == null, onclick: () => premiarXp([id]) }),
        dado
          ? el("button", { class: "chip-btn", text: `Tirar inspiração (1${dado})`, onclick: () => darInspiracao(id, null) })
          : el("button", { class: "chip-btn", text: "Dar inspiração", onclick: () => darInspiracao(id, $("premioDado").value) })));
  }) : [el("p", { class: "note", text: "Nenhuma ficha ainda. Defina o link de cada jogador em Opções, ou espere os jogadores abrirem a extensão." })]));
}

/** Avisa o mestre qual ficha este jogador está usando. */
function avisarFicha() {
  if (OBR.isAvailable && sheet) OBR.onReady(() => OBR.player.setMetadata({ [FICHA_META]: { id: fichaCarregada, nome: sheet.name } }).catch(() => {}));
}
let xpBuscado = "";
function salaMudou(meta) {
  sala = meta;
  const o = sala[XP_KEY + minhaFicha()];
  if (sheet && o && !xpValido(o, sheet.xp)) { // o DiceCloud andou: busca o valor novo (uma vez por mudança)
    const sinal = JSON.stringify([o, sheet.xp]);
    if (sinal !== xpBuscado) { xpBuscado = sinal; loadSheet({ silent: true }); }
  }
  desenharProgresso();
  desenharPremios();
}

// ---------- Poções de cura: beber (cura aplicada nos seus PV) ou dar a alguém; desconta do inventário ----------
const POCOES = [
  [/supreme healing|cura suprema/i, "10d4+20", "Poção de Cura Suprema"],
  [/superior healing|cura superior/i, "8d4+8", "Poção de Cura Superior"],
  [/greater healing|cura maior/i, "4d4+4", "Poção de Cura Maior"],
  [/potions? of healing|po[cç](ão|ões) de cura|healing potion/i, "2d4+2", "Poção de Cura"],
];
const pocaoDe = (i) => POCOES.find(([re]) => re.test(i.nomeBase || i.name || ""));
const pocoes = (s) => (s?.items || []).filter((i) => i.id && pocaoDe(i));
async function usarPocao(it, emMim) {
  if (busy) return setStatus("Espere a rolagem anterior terminar.", true);
  const [, dados, nome] = pocaoDe(it);
  const alvos = emMim ? [] : await escolherAliados(`${nome}: quem bebe?`);
  if (!alvos) return;
  const antes = qtd(it);
  if (antes <= 0) return setStatus(`Sem ${nome} no inventário.`, true);
  busy = true;
  try {
    setCounter(it.id, "quantity", it.quantity, antes - 1);
    await announce(emMim ? `bebe uma ${nome}` : `dá uma ${nome} a um aliado`, ["ação bônus", `${dados} PV`, `restam ${antes - 1}`], "");
    const o = await rollDice(`${nome} (cura)`, dados);
    if (o && typeof o.total === "number") {
      const hp = mainHp();
      if (emMim && hp) {
        const ganho = Math.min(o.total, hp.total - poolValue(hp));
        changePool(hp, ganho);
        setStatus(`${nome}: +${o.total} PV${ganho < o.total ? ` (${ganho} até o máximo)` : ""}. Restam ${antes - 1}.`);
      } else if (alvos.length) await aplicarCura(alvos, { nome, valor: o.total });
      else setStatus(`${nome}: ${o.total} PV para quem bebeu (aplique na ficha dele). Restam ${antes - 1}.`);
      await publish({ kind: "resultado", res: "dano", label: `${nome}${emMim ? "" : " (para um aliado)"}`, sub: `${o.total} cura`, total: o.total, cura: true });
    }
  } finally { busy = false; render(); }
}
function pocoesCard(s) {
  const ps = pocoes(s);
  if (!ps.length) return null;
  return el("div", { class: "card smite" },
    el("b", { text: "🧪 Poções de cura" }),
    ps.map((it) => {
      const [, dados, nome] = pocaoDe(it);
      const n = qtd(it);
      return el("div", { class: "linha" },
        el("span", { class: "desc", text: `${nome} ×${n} · ${dados} PV` }),
        el("button", { class: "use-btn", text: "Beber", disabled: n <= 0, onclick: () => usarPocao(it, true) }),
        el("button", { class: "chip-btn", text: "Dar", title: "Escolhe o aliado, rola a cura e soma na vida dele", disabled: n <= 0, onclick: () => usarPocao(it, false) }));
    }),
    el("p", { class: "note small", text: "Beber ou dar uma poção é uma ação bônus (regra de 2024). Desconta do inventário sozinho." }));
}

function tabItens(s) {
  if (!s.items.length) return [el("div", { class: "empty" }, el("b", { text: "Inventário vazio" }))];
  const out = [];
  const pc = pocoesCard(s);
  if (pc) out.push(pc);
  const mc = moedasCard(s);
  if (mc) out.push(mc);
  const groups = new Map();
  for (const it of s.items) groups.set(it.container, [...(groups.get(it.container) || []), it]);
  for (const [container, items] of groups) {
    out.push(sectionTitle(container || "Com você"));
    out.push(el("div", { class: "list" }, items.map((it, i) => {
      const weapon = it.actions.find((a) => a.attackBonus != null || a.damages.length);
      return entryCard({
        key: `i:${container}:${i}:${it.name}`,
        title: qtd(it) !== 1 ? `${qtd(it)}× ${tr(it.name)}` : it.name,
        tags: [it.equipped && { text: "equipado", cls: "good" }, it.attuned && { text: "sintonizado", cls: "accent" }],
        sub: weapon ? rollSummary(weapon) : [it.weight && `${it.weight} lb`, it.value && `${it.value} po`].filter(Boolean).join(" · "),
        use: weapon ? el("button", { class: "use-btn", text: "Usar", onclick: () => useAction(weapon) }) : null,
        body: [
          ...it.actions.map(rollChips),
          el("div", { class: "actions" }, shareBtn("mostra", it.name, it.description)),
          it.description && paragrafoPt(it.description),
        ],
      });
    })));
  }
  return out;
}

function tabMais(s) {
  const out = [];
  const list = (title, entries, verb, prefix) => {
    if (!entries.length) return;
    out.push(sectionTitle(title), el("div", { class: "list" }, entries.map((x, i) => entryCard({
      key: `${prefix}:${i}:${tr(x.name)}`,
      title: x.name,
      sub: x.summary ? clip(x.summary, 90) : "",
      body: [
        el("div", { class: "actions" }, shareBtn(verb, tr(x.name), x.summary || x.description)),
        x.summary && paragrafoPt(x.summary),
        x.description && paragrafoPt(x.description),
      ],
    }))));
  };
  list("Efeitos ativos", s.buffs, "está sob o efeito de", "b");
  list("Características", s.features, "usa", "f");
  const profs = [["Armaduras", s.proficiencies.armor], ["Armas", s.proficiencies.weapon], ["Ferramentas", s.proficiencies.tool], ["Idiomas", s.proficiencies.language]]
    .filter(([, names]) => names.length);
  if (profs.length) {
    out.push(sectionTitle("Proficiências"), el("div", { class: "card" },
      el("dl", { class: "meta", style: "margin:0" }, profs.flatMap(([k, names]) => [el("dt", { text: k }), el("dd", { text: names.join(", ") })]))));
  }
  list("Anotações", s.notes, "mostra", "n");
  return out.length ? out : [el("div", { class: "empty" }, el("b", { text: "Nada mais na ficha" }))];
}

function tabLog() {
  if (!log.length) {
    return [el("div", { class: "empty" }, el("b", { text: "Nenhuma rolagem ainda" }), "As rolagens de toda a mesa aparecem aqui.")];
  }
  return [sectionTitle("Últimas rolagens da mesa"), el("div", { class: "list" }, log.slice(-30).reverse().map((e) => {
    const use = e.kind === "use";
    if (e.kind === "resultado") {
      return el("div", { class: `log-item resultado ${e.res}` },
        el("div", { class: "log-total" }, e.res === "erro" ? "✗" : String(e.total)),
        el("div", { class: "log-text" },
          el("b", { text: `${e.res === "erro" ? "ERROU" : e.res === "critico" ? "CRÍTICO" : e.res === "acerto" ? "ACERTOU" : e.cura ? "CURA" : "DANO"} · ${e.label}` }),
          el("span", { text: [e.res === "erro" ? e.sub : `total ${e.total}${e.sub ? " = " + e.sub : ""}`, e.character, e.player].filter(Boolean).join(" · ") })));
    }
    return el("div", { class: `log-item${use ? " use" : e.nat === 20 ? " crit" : e.nat === 1 ? " fumble" : ""}` },
      el("div", { class: "log-total" }, use ? icon("spark") : String(e.total)),
      el("div", { class: "log-text" },
        el("b", { text: use ? `${e.character} ${e.label}` : e.label }),
        el("span", { text: [use ? e.sub : e.detail, !use && e.character, e.player].filter(Boolean).join(" · ") })));
  }))];
}

function welcome() {
  return el("div", { class: "welcome" },
    el("span", { html: `<svg viewBox="0 0 24 24" class="d20" aria-hidden="true">${ICONS.d20}</svg>` }),
    el("h2", { text: "Traga sua ficha para a mesa" }),
    el("p", { text: "Role testes, ataques e magias do DiceCloud direto no Owlbear, com o resultado para todos." }),
    el("ol", { class: "steps" },
      el("li", {}, el("span", {}, "No DiceCloud, abra sua ficha e em ", el("b", { text: "Compartilhar" }), " deixe visível para quem tem o link.")),
      el("li", {}, el("span", {}, "Copie o endereço da ficha no navegador.")),
      el("li", {}, el("span", {}, "Cole abaixo e toque em ", el("b", { text: "Carregar ficha" }), "."))),
    el("div", { class: "card" },
      el("input", { id: "welcomeLink", type: "url", placeholder: "https://dicecloud.com/character/…", value: config.link }),
      el("button", { class: "btn primary wide", text: "Carregar ficha", onclick: () => saveLink($("welcomeLink").value) })));
}

const TABS = { ficha: tabFicha, acoes: tabAcoes, magias: tabMagias, itens: tabItens, mais: tabMais, log: tabLog };

function render() {
  const has = !!sheet;
  document.querySelector(".tabs").hidden = !has;
  $("modes").hidden = !has || !["ficha", "acoes", "magias"].includes(tab);
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
    b.setAttribute("aria-selected", String(b.dataset.tab === tab));
  });
  if (has) {
    $("charName").textContent = sheet.name;
    $("charSub").textContent = [
      sheet.level ? `Nível ${sheet.level}` : "",
      sheet.classes.map((c) => tr(c.name)).join(" / "),
    ].filter(Boolean).join(" · ") || "Personagem";
    const av = $("avatar");
    if (sheet.avatar) { av.style.backgroundImage = `url("${sheet.avatar.replace(/"/g, "%22")}")`; av.textContent = ""; }
    else { av.style.backgroundImage = ""; av.textContent = sheet.name.trim().charAt(0).toUpperCase() || "?"; }
    if (formaSalva() && nivelDruida(sheet) && !feraAtual()) voltarDaForma("acabou o tempo").catch(() => {});
    $("quick").replaceChildren(...quickStats(comForma(sheet)));
  } else {
    $("quick").replaceChildren();
  }
  desenharProgresso();
  desenharPremios();
  const scroll = $("sheet").scrollTop;
  $("sheet").replaceChildren(...(has ? [pendenteCard(), laminaCard(), ...TABS[tab](sheet)] : [welcome()]).filter(Boolean));
  $("sheet").scrollTop = scroll;
}

// ---------- Rolagens ----------

const SOURCE = "dicecloud-roller";
const pending = new Map(); // rollId -> { label, mod, kind, timer, resolve }
let dicePlusReady = false;
let dicePlusMissingUntil = 0; // sem Dice+: não procura de novo por 30 s (evita atrasar cada rolagem)

function checkDicePlus() {
  if (dicePlusReady) return Promise.resolve(true);
  if (Date.now() < dicePlusMissingUntil) return Promise.resolve(false);
  return new Promise((resolve) => {
    const requestId = crypto.randomUUID();
    const done = (ok) => {
      clearTimeout(timer); unsubscribe(); dicePlusReady = ok;
      if (!ok) dicePlusMissingUntil = Date.now() + 30000;
      resolve(ok);
    };
    const unsubscribe = OBR.broadcast.onMessage("dice-plus/isReady", (event) => {
      if (event.data?.requestId === requestId && "ready" in event.data) done(true);
    });
    const timer = setTimeout(() => done(false), 1000);
    OBR.broadcast.sendMessage("dice-plus/isReady", { requestId, timestamp: Date.now() }, { destination: "ALL" });
  });
}

/** Pede a rolagem ao Dice+; a promessa termina quando o resultado (ou erro) chega. */
let dadosLivresEm = 0;
let ultimoDicePlus = null; // o Dice+ ainda anima os dados por um tempo depois de mandar o resultado
async function sendToDicePlus(diceNotation, info) {
  const espera = dadosLivresEm - Date.now();
  if (espera > 0) await new Promise((r) => setTimeout(r, espera));
  return new Promise((resolve) => {
    const rollId = crypto.randomUUID();
    const timer = setTimeout(() => {
      if (pending.delete(rollId)) setStatus("O Dice+ não respondeu a tempo.", true);
      resolve();
    }, 30000);
    const enviar = () => Promise.all([OBR.player.getId(), OBR.player.getName()]).then(([playerId, playerName]) =>
      OBR.broadcast.sendMessage("dice-plus/roll-request", {
        rollId,
        playerId,
        playerName,
        rollTarget: "everyone",
        diceNotation,
        showResults: false, // o resultado aparece no nosso cartão de notificação
        timestamp: Date.now(),
        source: SOURCE,
      }, { destination: "ALL" }));
    pending.set(rollId, { ...info, diceNotation, timer, resolve, enviar, tentativas: 0 });
    enviar();
  });
}

async function onDicePlusResult(data) {
  const p = pending.get(data?.rollId);
  if (!p) return; // rolagem de outro jogador
  clearTimeout(p.timer);
  pending.delete(data.rollId);
  dadosLivresEm = Date.now() + 1800;
  const result = data.result || {};
  ultimoDicePlus = { em: new Date().toLocaleTimeString("pt-BR"), rotulo: p.label, result };
  // Total: o número do Dice+; se não vier como número, lê do resumo ("… = 13") ou soma os dados.
  const resumoTxt = String(result.rollSummary || "");
  const doResumo = Number((resumoTxt.match(/=\s*(-?\d+)\s*$/) || [])[1]);
  const somaDados = (result.groups || []).flatMap((g) => g.dice || []).filter((d) => d.kept !== false).reduce((t, d) => t + (Number(d.value) || 0), 0);
  const totalDP = Number.isFinite(Number(result.totalValue)) && result.totalValue !== null && result.totalValue !== "" ? Number(result.totalValue) : Number.isFinite(doResumo) ? doResumo : somaDados;
  result.totalValue = totalDP;
  let outcome;
  if (p.kind === "d20") {
    const d20s = (result.groups || []).filter((g) => g.diceType === "d20").flatMap((g) => g.dice || []);
    const values = d20s.map((d) => d.value);
    const kept = d20s.find((d) => d.kept)?.value ?? (typeof result.totalValue === "number" ? result.totalValue - p.mod : values[0]);
    outcome = d20Result(values.length ? values : [kept], kept, p.mod);
    if (p.extraDados && typeof result.totalValue === "number") {
      outcome.detail += ` ${p.extraDados} [${result.totalValue - outcome.total}]`;
      outcome.total = result.totalValue;
    }
  } else {
    const summary = String(result.rollSummary || "");
    const cut = summary.lastIndexOf(" = ");
    outcome = { detail: cut > 0 ? summary.slice(0, cut) : summary || p.notation, total: result.totalValue, nat: null };
  }
  await publish({ label: p.label, ...outcome });
  p.resolve(outcome);
}

async function publish(partial) {
  const entry = {
    player: OBR.isAvailable ? await OBR.player.getName() : "",
    character: sheet?.name || "",
    avatar: sheet?.avatar || "",
    at: Date.now(),
    ...partial,
  };
  if (modoTeste && entry.label && !/^🧪/.test(entry.label)) entry.label = `🧪 TESTE · ${entry.label}`;
  if (OBR.isAvailable) await OBR.broadcast.sendMessage(CHANNEL, entry, { destination: "ALL" });
  else addToLog(entry); // modo de teste fora do Owlbear
}

/** Avisa a todos que algo foi usado (ação, magia, característica, item, efeito). */
function announce(label, subParts = [], text = "") {
  return publish({ kind: "use", label, sub: subParts.filter(Boolean).join(" · "), text: clip(text) });
}

let noDicePlusNotice = "pending"; // avisa uma vez, junto com o primeiro resultado
async function useDicePlus() {
  if (!OBR.isAvailable) return false;
  const ok = await checkDicePlus();
  if (ok) noDicePlusNotice = "done";
  return ok;
}

/** d20 + modificador. Vantagem: o seletor manda; em "Normal" vale o que a ficha define. */
// Status no token (aplicados pelo mestre no menu do token ou pela Bênção conjurada): somam dados nas rolagens.
const STATUS_DADOS = [
  { cond: "bênção", nome: "Bênção", dado: "+1d4", em: ["ataque", "resistencia"] },
  { cond: "perdição", nome: "Perdição", dado: "-1d4", em: ["ataque", "resistencia"] },
  { cond: "orientação", nome: "Orientação", dado: "+1d4", em: ["teste"] },
  { cond: "vigilante", nome: "Vontade do Vigilante", dado: "", em: [], vantagemResist: /int|wis|sab|cha|car/i },
];
async function statusDoToken() {
  if (!OBR.isAvailable) return [];
  const t = await meuToken([]).catch(() => null);
  return t?.metadata?.["mesa-do-mestre/ficha"]?.cond || [];
}
const tipoDaRolagem = (label) => /\(ataque/.test(label) ? "ataque" : /^Resist/.test(label) ? "resistencia" : /^Iniciativa/.test(label) ? "iniciativa" : "teste";

async function rollCheck(label, mod, sheetAdvantage = 0, extraDados = "", { semSeletor = false } = {}) {
  const tipo = tipoDaRolagem(label);
  // Fúria: vantagem em testes e resistências de Força (Atletismo incluso).
  if (tipo !== "ataque" && furiaAtiva() && /^(teste|resist[eê]ncia) de for[cç]a|^atletismo|^strength|^athletics/i.test(label)) { sheetAdvantage = sheetAdvantage < 0 ? 0 : 1; label += " + Fúria"; }
  const conds = await statusDoToken();
  const vig = tipo === "resistencia" && conds.map((c) => STATUS_DADOS.find((x) => x.cond === c)).find((x) => x?.vantagemResist?.test(label));
  if (vig) { sheetAdvantage = sheetAdvantage < 0 ? 0 : 1; label += ` + ${vig.nome}`; }
  const st = conds.map((c) => STATUS_DADOS.find((x) => x.cond === c && x.em.includes(tipo))).filter(Boolean);
  if (st.length) {
    extraDados += st.map((x) => x.dado).join("");
    label += ` + ${st.map((x) => x.nome).join(", ")}`;
  }
  if (tipo === "resistencia" && /destreza|dexterity/i.test(label) && buffsValidos().some((x) => x.vantagemDes)) { sheetAdvantage = sheetAdvantage < 0 ? 0 : 1; label += " + Defesa Paciente"; }
  const inspiracao = await perguntarInspiracao(label);
  if (inspiracao) { extraDados += `+1${inspiracao}`; label += " + Inspiração"; }
  // semSeletor: rolagem automática (concentração); o Vantagem/Desvantagem deixado ligado para outra jogada não vale nela.
  const effective = !semSeletor && mode !== "normal" ? mode : sheetAdvantage > 0 ? "adv" : sheetAdvantage < 0 ? "dis" : "normal";
  const fullLabel = label + (effective === "adv" ? " (vantagem)" : effective === "dis" ? " (desvantagem)" : "");
  if (await useDicePlus()) {
    const dice = effective === "adv" ? "2d20kh1" : effective === "dis" ? "2d20kl1" : "1d20";
    const ficha = minhaFicha();
    const r = await sendToDicePlus(`${dice}${extraDados}${mod >= 0 ? "+" : "-"}${Math.abs(mod)}`, { label: fullLabel, mod, kind: "d20", extraDados, effective });
    if (!r && inspiracao) { await gravarNaSala(INSP_KEY + ficha, { dado: inspiracao }).catch(() => {}); desenharProgresso(); } // a rolagem não saiu: devolve o dado
    anotarPericia(label, tipo, r);
    return r;
  }
  const outcome = rolarD20Aqui(mod, effective, extraDados);
  await publish({ label: fullLabel, ...outcome });
  anotarPericia(label, tipo, outcome);
  return outcome;
}

/** d20 sorteado pela própria extensão, com os dados extras (Bênção, Inspiração…). */
function rolarD20Aqui(mod, effective, extraDados = "") {
  const outcome = rollD20(mod, effective);
  const ex = extraDados && rollNotation(extraDados);
  if (ex) { outcome.total += ex.total; outcome.detail += ` ${extraDados} [${ex.total}]`; }
  return outcome;
}

/** Crítico: dobra a quantidade de dados, não os bônus ("1d8+3" → "2d8+3"). */
const dobrarDados = (n) => n.replace(/(\d*)d(\d+)/g, (_, q, f) => `${2 * (Number(q) || 1)}d${f}`);

/** Dados livres (dano), ex.: "2d6+3". */
async function rollDice(label, notation) {
  if (await useDicePlus()) return sendToDicePlus(notation, { label, notation, kind: "dice" });
  const outcome = rollNotation(notation);
  if (!outcome) return setStatus(`Não sei rolar "${notation}".`, true);
  await publish({ label, ...outcome });
  return outcome;
}

function addToLog(entry) {
  log.push(entry);
  log = log.slice(-30);
  if (tab === "log") render();
  // Confirmação discreta das próprias rolagens dentro do painel
  if (entry.kind !== "use" && entry.character === sheet?.name) {
    const notice = noDicePlusNotice === "pending" && OBR.isAvailable && !dicePlusReady;
    if (notice) noDicePlusNotice = "done";
    setStatus("", false, [
      entry.label, ":", el("b", { text: String(entry.total) }),
      notice && el("small", { class: "notice", text: "Dice+ não está na sala, então os dados 3D não aparecem. A rolagem vale normalmente." }),
    ]);
    if (notice) { clearTimeout(statusTimer); statusTimer = setTimeout(() => { $("status").hidden = true; }, 7000); }
  }
}

// ---------- Carregamento ----------

let fichaCarregada = null;
async function loadSheet({ silent = false } = {}) {
  const id = extractCreatureId(config.link);
  if (!id) {
    sheet = null;
    render();
    if (config.link) setStatus("Esse link não parece ser de uma ficha do DiceCloud.", true);
    return;
  }
  const reload = $("reload");
  const minha = ++cargaAtual; // ignora respostas de cargas antigas que chegarem depois
  if (!silent) { reload.classList.add("spin"); if (!sheet) setStatus("Carregando a ficha…"); }
  try {
    let text;
    try { text = await fetchCreatureText(id, config); }
    catch (err) { await new Promise((r) => setTimeout(r, 1500)); if (minha !== cargaAtual) return; text = await fetchCreatureText(id, config); }
    if (minha !== cargaAtual) return;
    if (text === lastText && sheet) return;
    // Trocou de ficha: efeitos e golpes armados da anterior (Irritar, Bênção, Destruição…) não passam para esta.
    if (fichaCarregada && fichaCarregada !== id) {
      buffsAtivos = []; smite = null; furtivoArmado = false; arcanoArmado = null; arcanoPendente = null;
      laminaArmada = null; laminaPendente = null; ataquePendente = null; editandoMaestria = false;
      ecoToken = null; origemEco = false; ultimoTeste = null; testeReforco = null; surpresaManual = false; rajadaResta = 0; deflexao = null; magiaPsiquica = false;
    }
    fichaCarregada = id;
    sheet = parseCreature(JSON.parse(text));
    if (!sheet.healthBars.some((p) => p.ignoreUpper)) {
      // A ficha não tem barra de vida temporária: usa um contador local (não vai para o DiceCloud).
      sheet.healthBars.push({ id: `local-temp-${id}`, key: "", name: "Vida temporária", total: 0, damage: 0, reset: "", ignoreUpper: true, ignoreLower: false, local: true });
    }
    garantirCanalizar(sheet, id);
    garantirEco(sheet, id);
    garantirPsi(sheet, id);
    garantirPoderes(sheet, id);
    garantirDruida(sheet, id);
    garantirMagiasGratis(sheet, id);
    for (const a of sheet.actions) if (RE_SURTO.test(a.name)) a.actionType = "free"; // muitas fichas marcam como ação
    garantirBracadeiras(sheet);
    garantirAuxilio(sheet, id);
    lerEco().catch(() => {});
    aplicarHexWarrior(sheet);
    gravarCaNoToken().catch(() => {});
    lastText = text;
    pruneOverrides(sheet);
    conferirXpDaSala(id, sheet.xp);
    avisarFicha();
    curasPendentes().catch(() => {});
    aplicarMoedasDaSala().catch(() => {});
    render();
    if (!silent) setStatus("");
  } catch (err) {
    if (!silent && minha === cargaAtual) setStatus(err.message, true);
  } finally {
    if (minha === cargaAtual) reload.classList.remove("spin");
  }
}

function saveLink(value) {
  config.link = String(value || "").trim();
  store.set(CFG_KEY, config);
  $("link").value = config.link;
  lastText = "";
  loadSheet();
}

// ---------- O mestre define a ficha de cada jogador (fica nos metadados da sala) ----------
const FICHAS_KEY = "dicecloud-roller/fichas"; // { [playerId]: { nome, link } }
let linkDoMestre = "";
async function aplicarFichaDoMestre(meta) {
  if (!OBR.isAvailable) return;
  const [me, nome, papel] = await Promise.all([OBR.player.getId(), OBR.player.getName(), OBR.player.getRole()]);
  const fichas = meta?.[FICHAS_KEY] || {};
  const norm = (x) => String(x || "").trim().toLowerCase();
  const e = fichas[me] || Object.values(fichas).find((x) => norm(x.nome) && norm(x.nome) === norm(nome));
  linkDoMestre = papel !== "GM" && e?.link && extractCreatureId(e.link) ? e.link : "";
  const nota = $("linkDoMestre");
  nota.hidden = !linkDoMestre;
  nota.textContent = linkDoMestre ? "Ficha definida pelo mestre. Para trocar, peça ao mestre." : "";
  $("link").disabled = !!linkDoMestre;
  if (linkDoMestre && extractCreatureId(linkDoMestre) !== extractCreatureId(config.link)) {
    saveLink(linkDoMestre);
    setStatus("O mestre definiu a sua ficha: carregando…");
  }
  const sig = JSON.stringify(fichas);
  if (papel === "GM" && sig !== assinaturaFichas) { assinaturaFichas = sig; desenharFichasDoMestre(fichas); }
}
let assinaturaFichas = null;
async function desenharFichasDoMestre(fichas) {
  $("gmFichas").hidden = false;
  const jogadores = (await OBR.party.getPlayers().catch(() => [])).filter((p) => p.role !== "GM");
  const linhas = new Map();
  for (const [id, f] of Object.entries(fichas)) linhas.set(id, { id, nome: f.nome || "Jogador", link: f.link || "", online: false });
  for (const p of jogadores) linhas.set(p.id, { id: p.id, nome: p.name || linhas.get(p.id)?.nome || "Jogador", link: linhas.get(p.id)?.link || "", online: true });
  const salvar = async (id, nome, link) => {
    const atual = { ...((await OBR.room.getMetadata())[FICHAS_KEY] || {}) };
    link = String(link || "").trim();
    if (link && !extractCreatureId(link)) return setStatus("Esse link não parece ser de uma ficha do DiceCloud.", true);
    if (link) atual[id] = { nome, link }; else delete atual[id];
    await OBR.room.setMetadata({ [FICHAS_KEY]: atual });
    setStatus(link ? `Ficha de ${nome} definida.` : `Ficha de ${nome} liberada: ele volta a usar o próprio link.`);
  };
  $("gmFichasLista").replaceChildren(...(linhas.size ? [...linhas.values()].map((l) => {
    const input = el("input", { type: "url", placeholder: "https://dicecloud.com/character/…", value: l.link });
    return el("div", { class: "gm-ficha" },
      el("div", { class: "row between" }, el("b", { text: l.nome }), el("small", { class: "note", text: l.online ? "na sala" : "fora da sala" })),
      input,
      el("div", { class: "row" },
        el("button", { class: "btn", text: "Salvar", onclick: () => salvar(l.id, l.nome, input.value) }),
        l.link && el("button", { class: "btn ghost", text: "Remover", onclick: () => salvar(l.id, l.nome, "") })));
  }) : [el("p", { class: "note", text: "Nenhum jogador na sala agora. Quando entrarem, aparecem aqui." })]));
}

function showLoginState() {
  $("loginForm").hidden = !!config.token;
  $("loggedIn").hidden = !config.token;
}

function setupUi() {
  $("link").value = config.link;
  $("proxy").value = config.proxy;
  showLoginState();

  const openSettings = (open) => {
    $("settings").hidden = !open;
    if (open && !ultimoFoiToque) $("link").focus(); // no tablet, o foco abriria o teclado por cima das opções
  };
  $("openSettings").addEventListener("click", () => openSettings(true));
  $("closeSettings").addEventListener("click", () => openSettings(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { openSettings(false); $("premios").hidden = true; } });
  $("openPremios").addEventListener("click", () => abrirPremios());
  $("closePremios").addEventListener("click", () => { $("premios").hidden = true; });
  $("premioTodos").addEventListener("click", () => premiarXp([...grupoAtual.keys()]));

  $("save").addEventListener("click", () => {
    config.proxy = $("proxy").value.trim();
    openSettings(false);
    saveLink($("link").value);
  });
  $("larguraPainel").addEventListener("click", () => { store.set(LARGO_KEY, !store.get(LARGO_KEY, false)); ajustarPainel(); });
  $("reload").addEventListener("click", () => { lastText = ""; loadSheet(); });

  $("embersOn").checked = embersAtivo();
  $("embersOn").addEventListener("change", (e) => setEmbersAtivo(e.target.checked));
  $("traduzirOn").checked = traducaoLigada();
  $("traduzirOn").addEventListener("change", (e) => { setTraducao(e.target.checked); render(); });
  const showToken = async () => {
    let nome = "";
    if (config.tokenId && OBR.isAvailable) {
      const [item] = await OBR.scene.items.getItems([config.tokenId]).catch(() => []);
      nome = item ? item.name || "token sem nome" : "";
    }
    $("tokenState").textContent = nome ? `Vinculado: ${nome}` : "Nenhum token vinculado: uso o token com o nome do personagem.";
    $("unlinkToken").hidden = !config.tokenId;
  };
  $("linkToken").addEventListener("click", async () => {
    if (!OBR.isAvailable) return;
    const sel = await itensSelecionados();
    const item = sel.find((i) => i.layer === "CHARACTER") || sel[0];
    if (!item) return setStatus("Selecione o seu token no mapa e clique de novo.", true);
    config.tokenId = item.id;
    store.set(CFG_KEY, config);
    showToken();
    gravarCaNoToken().catch(() => {});
  });
  $("testEmbers").addEventListener("click", async () => {
    const diag = $("embersDiag");
    try {
      const sel = await itensSelecionados();
      const caster = await meuToken(sel);
      if (!caster) { diag.textContent = "Não achei o seu token: vincule um ou dê ao token o nome da ficha."; return; }
      const alvo = sel.find((i) => i.layer === "CHARACTER" && i.id !== caster.id);
      const instr = alvo
        ? instrucoes({ kind: "proj", id: "fire_bolt" }, caster, [alvo])
        : instrucoes({ kind: "self", id: "generic.healing.green", radius: 10 }, caster, []);
      const ok = await enviar(instr, "Teste");
      const ult = (ultimoEfeito ? ` Último uso: ${JSON.stringify(ultimoEfeito)}` : "")
        + (ultimoAtaque ? ` Último ataque: ${JSON.stringify(ultimoAtaque)}` : "")
        + (ultimoDicePlus ? ` Último Dice+: ${JSON.stringify(ultimoDicePlus).slice(0, 600)}` : "");
      diag.textContent = ok
        ? `Enviei ${alvo ? "um raio de fogo até " + alvo.name : "um brilho verde em " + caster.name}. Se nada apareceu, confira se a extensão Embers está instalada nesta sala.${ult}`
        : `Não enviei: ${!embersAtivo() ? "a opção Animar com o Embers está desligada" : "nenhuma instrução gerada"}.${ult}`;
    } catch (err) { diag.textContent = `Erro: ${err?.message || err}`; }
  });
  $("unlinkToken").addEventListener("click", () => { config.tokenId = ""; store.set(CFG_KEY, config); showToken(); });
  if (OBR.isAvailable) OBR.onReady(showToken);

  $("doLogin").addEventListener("click", async () => {
    $("loginState").textContent = "Entrando…";
    try {
      config.token = await login($("user").value.trim(), $("pass").value, $("proxy").value.trim());
      $("pass").value = "";
      store.set(CFG_KEY, config);
      $("loginState").textContent = "";
      showLoginState();
      render();
    } catch (err) {
      $("loginState").textContent = err.message;
    }
  });
  $("logout").addEventListener("click", () => {
    config.token = "";
    store.set(CFG_KEY, config);
    showLoginState();
    render();
  });

  for (const b of document.querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => {
      mode = b.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-checked", String(x === b));
      });
    });
  }
  for (const b of document.querySelectorAll("[data-tab]")) {
    b.addEventListener("click", () => { tab = b.dataset.tab; $("sheet").scrollTop = 0; render(); });
  }
}

/** O Owlbear guarda a versão com que a sala abriu: se já saiu outra, oferece trocar sem recarregar a sala. */
async function avisarVersaoNova() {
  const minha = new URL(import.meta.url).searchParams.get("v");
  const { version } = await (await fetch(`./manifest.json?t=${Date.now()}`, { cache: "no-store" })).json();
  const num = (v) => String(v).split(".").reduce((t, x) => t * 1000 + Number(x), 0);
  if (!minha || !(num(version) > num(minha))) return;
  $("versaoNova").replaceChildren(el("span", { class: "desc", text: `Saiu a versão ${version} (esta é a ${minha}).` }),
    el("button", { class: "use-btn", text: "Atualizar", onclick: () => { const u = new URL(location.href); u.searchParams.set("v", version); location.replace(u); } }));
  $("versaoNova").hidden = false;
}

setupUi();
render();
loadSheet();
avisarVersaoNova().catch(() => {});
// Recarrega sozinha para acompanhar mudanças feitas no DiceCloud.
setInterval(() => { if (!document.hidden) loadSheet({ silent: true }); }, REFRESH_MS);

if (OBR.isAvailable) {
  OBR.onReady(async () => {
    const applyTheme = (theme) => (document.documentElement.dataset.theme = theme.mode === "LIGHT" ? "light" : "dark");
    ajustarPainel();
    OBR.action.onOpenChange((aberto) => { if (aberto) ajustarPainel(); });
    screen.orientation?.addEventListener?.("change", () => setTimeout(ajustarPainel, 300)); // espera o Owlbear redesenhar o mapa
    applyTheme(await OBR.theme.getTheme());
    OBR.theme.onChange(applyTheme);
    OBR.broadcast.onMessage(CHANNEL, (event) => addToLog(event.data));
    OBR.broadcast.onMessage(CANAL_BUFF, (event) => receberBuff(event.data || {}));
    OBR.broadcast.onMessage(CANAL_CURA, (event) => receberCura(event.data || {}).catch(() => {}));
    const papel = (role) => { const mestre = role === "GM"; $("openPremios").hidden = !mestre; if (!mestre) $("premios").hidden = true; };
    papel(await OBR.player.getRole());
    OBR.player.onChange((p) => papel(p.role));
    const metaInicial = await OBR.room.getMetadata();
    salaMudou(metaInicial);
    aplicarFichaDoMestre(metaInicial).catch(() => {});
    OBR.room.onMetadataChange((m) => { salaMudou(m); aplicarFichaDoMestre(m).catch(() => {}); aplicarMoedasDaSala(m).catch(() => {}); maestriaSala = m[MAESTRIA_KEY] || {}; });
    OBR.room.getMetadata().then((m) => { maestriaSala = m[MAESTRIA_KEY] || {}; render(); }).catch(() => {});
    OBR.party.onChange(async () => { if ((await OBR.player.getRole()) === "GM") desenharFichasDoMestre((await OBR.room.getMetadata())[FICHAS_KEY] || {}); });
    const lerCombate = () => OBR.scene.getMetadata().then(aoMudarCombateMesa).catch(() => {});
    OBR.scene.onReadyChange((pronta) => { if (pronta) lerCombate(); lerEco(pronta ? undefined : []).catch(() => {}); });
    OBR.scene.isReady().then((pronta) => { if (pronta) lerCombate(); }).catch(() => {});
    OBR.scene.onMetadataChange((m) => aoMudarCombateMesa(m));
    let assinaturaStatus = "";
    OBR.scene.items.onChange(async (itens) => {
      if (!sheet) return;
      lerEco(itens).catch(() => {});
      if (itens.some((i) => i.metadata?.[K_CURAS]?.length)) curasPendentes().catch(() => {});
      const sig = JSON.stringify(await statusDoToken());
      if (sig !== assinaturaStatus) { assinaturaStatus = sig; if (tab === "acoes") render(); }
    });
    OBR.broadcast.onMessage(`${SOURCE}/roll-result`, (event) => onDicePlusResult(event.data));
    OBR.broadcast.onMessage(`${SOURCE}/roll-error`, (event) => {
      const p = pending.get(event.data?.rollId);
      if (!p) return;
      const erro = String(event.data.error || "");
      // Os dados do ataque ainda estão rolando: espera e pede de novo.
      if (/in progress|andamento/i.test(erro) && p.tentativas < 15) {
        p.tentativas++;
        setTimeout(p.enviar, 1200);
        return;
      }
      clearTimeout(p.timer);
      pending.delete(event.data.rollId);
      // Recusou de vez: rola aqui mesmo para não perder a rolagem.
      const local = p.kind === "d20" ? rolarD20Aqui(p.mod, p.effective, p.extraDados) : rollNotation(p.diceNotation);
      if (local) { publish({ label: p.label, ...local }); p.resolve(local); return; }
      setStatus(`Dice+ recusou a rolagem: ${erro || "erro desconhecido"}`, true);
      p.resolve();
    });
  });
}
