// Gera uma ficha do DiceCloud v2 no formato de arquivo que a página "Files" do site restaura.
// Sem dependências: roda no navegador e no Node. Os dados de regras vêm de fora (veja exemplo-clerigo.js).
// Magias, perícias, armas e classe ficam com o nome em inglês porque a extensão usa esse nome por baixo
// e mostra a tradução (pt.js). Os textos são resumos próprios.

const LETRAS = "23456789ABCDEFGHJKLMNPQRSTWXYZabcdefghijkmnopqrstuvwxyz";
/** Id aleatório de 17 letras, como os do DiceCloud. O site recusa ids repetidos, então cada ficha gera os seus. */
export function novoId() {
  let s = "";
  while (s.length < 17) {
    for (const b of crypto.getRandomValues(new Uint8Array(24))) {
      if (b < 220 && s.length < 17) s += LETRAS[b % 55];
    }
  }
  return s;
}

const c = (calculation) => ({ calculation: String(calculation) });
const t = (text) => ({ text });

export const ATRIBUTOS = [
  ["strength", "Strength"], ["dexterity", "Dexterity"], ["constitution", "Constitution"],
  ["intelligence", "Intelligence"], ["wisdom", "Wisdom"], ["charisma", "Charisma"],
];
export const PERICIAS = [
  ["acrobatics", "Acrobatics", "dexterity"], ["animalHandling", "Animal Handling", "wisdom"], ["arcana", "Arcana", "intelligence"],
  ["athletics", "Athletics", "strength"], ["deception", "Deception", "charisma"], ["history", "History", "intelligence"],
  ["insight", "Insight", "wisdom"], ["intimidation", "Intimidation", "charisma"], ["investigation", "Investigation", "intelligence"],
  ["medicine", "Medicine", "wisdom"], ["nature", "Nature", "intelligence"], ["perception", "Perception", "wisdom"],
  ["performance", "Performance", "charisma"], ["persuasion", "Persuasion", "charisma"], ["religion", "Religion", "intelligence"],
  ["sleightOfHand", "Sleight of Hand", "dexterity"], ["stealth", "Stealth", "dexterity"], ["survival", "Survival", "wisdom"],
];

// ---------- Peças ----------
// Cada peça é a propriedade do DiceCloud com os filhos em "filhos".

export const pasta = (name, filhos, extra = {}) => ({ type: "folder", name, ...extra, filhos });
export const efeito = (name, operation, stats, amount) => ({ type: "effect", name, operation, stats: [].concat(stats), amount: c(amount) });
export const proficiencia = (name, stats, value = 1) => ({ type: "proficiency", name, stats: [].concat(stats), value });
export const caracteristica = (name, texto, filhos = []) => ({ type: "feature", name, summary: t(texto), filhos });
export const treino = (skillType, name, variableName) => ({ type: "skill", skillType, name, variableName, baseProficiency: 1 });
export const recurso = (name, variableName, total, reset) => ({ type: "attribute", attributeType: "resource", name, variableName, baseValue: c(total), reset });
export const dano = (amount, damageType) => ({ type: "damage", amount: c(amount), damageType, target: "target" });
/** Círculo do espaço gasto. Fora da conjuração o DiceCloud trata slotLevel como 0, então usa o círculo da magia. */
export const circulo = (nivel) => `max(${nivel}, slotLevel)`;
/** Teste de resistência com o dano de quem falha. Metade para quem passa vai só no texto: a extensão somaria os dois. */
export const resistencia = (stat, dc, amount, damageType) => ({
  type: "savingThrow", name: stat, stat: `${stat}Save`, dc: c(dc), target: "target",
  filhos: amount ? [{ type: "branch", branchType: "failedSave", filhos: [dano(amount, damageType)] }] : [],
});
export function acao(name, actionType, texto, { gasta, ataque, usos, reset, alvo = "singleTarget", filhos = [] } = {}) {
  return {
    type: "action", name, actionType, target: alvo, summary: t(texto),
    ...(ataque && { attackRoll: c(ataque) }), ...(usos && { uses: c(usos) }), ...(reset && { reset }),
    resources: { itemsConsumed: [], conditions: [], attributesConsumed: gasta ? [{ _id: novoId(), variableName: gasta, quantity: c(1) }] : [] },
    filhos,
  };
}
export const item = (name, { filhos = [], texto, ...extra } = {}) => ({ type: "item", name, quantity: 1, ...extra, ...(texto && { description: t(texto) }), filhos });
export const arma = (name, dado, tipo, { atributo = "strength", peso, preco, texto = "", equipada = true } = {}) => item(name, {
  weight: peso, value: preco, equipped: equipada, tags: ["weapon"],
  filhos: [acao(name, "attack", texto, { ataque: `${atributo}.modifier + proficiencyBonus`, filhos: [dano(`${dado} + ${atributo}.modifier`, tipo)] })],
});
export function magia(name, level, school, { tempo = "action", alcance, duracao = "Instantaneous", comp = "VS", material, conc, ritual, sempre, texto, ataque, alvo = "singleTarget", filhos = [] }) {
  return {
    type: "spell", name, level, school, castingTime: tempo, actionType: tempo === "bonus action" ? "bonus" : tempo === "reaction" ? "reaction" : "action",
    range: alcance, duration: duracao, verbal: comp.includes("V"), somatic: comp.includes("S"), ...(material && { material }),
    ...(conc && { concentration: true }), ...(ritual && { ritual: true }), target: alvo,
    prepared: true, ...((sempre || level === 0) && { alwaysPrepared: true }),
    ...(ataque && { attackRoll: c("#spellList.attackRollBonus"), hasAttackRoll: true }),
    summary: t(texto), resources: { itemsConsumed: [], attributesConsumed: [], conditions: [] }, filhos,
  };
}

// ---------- Base igual para todos ----------

function base(e) {
  const at = (attributeType, name, variableName, baseValue, extra = {}) => ({ type: "attribute", attributeType, name, variableName, baseValue: c(baseValue), ...extra });
  return [
    pasta("Atributos", ATRIBUTOS.map(([v, n]) => at("ability", n, v, e.atributos[v]))),
    pasta("Combate", [
      at("healthBar", "Hit Points", "hitPoints", 0, { reset: "longRest", color: "#4caf50", healthBarDamageOrder: 2, healthBarHealingOrder: 1 }),
      at("healthBar", "Temporary Hit Points", "tempHP", 0, { reset: "longRest", ignoreUpperLimit: true, healthBarNoHealing: true, healthBarDamageOrder: 1, color: "#2196f3" }),
      at("stat", "Armor Class", "armor", "10 + dexterity.modifier"),
      at("stat", "Speed", "speed", 0),
      at("stat", "Passive Perception", "passivePerception", "10 + perception.value"),
      at("modifier", "Proficiency Bonus", "proficiencyBonus", "floor((level + 7) / 4)"),
      { type: "skill", skillType: "check", name: "Initiative", variableName: "initiative", ability: "dexterity" },
    ]),
    pasta("Resistências", ATRIBUTOS.map(([v, n]) => ({ type: "skill", skillType: "save", name: `${n} Save`, variableName: `${v}Save`, ability: v }))),
    pasta("Perícias", PERICIAS.map(([v, n, ability]) => ({ type: "skill", skillType: "skill", name: n, variableName: v, ability }))),
  ];
}

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
export const espacos = (nivel) => ({
  type: "attribute", attributeType: "spellSlot", name: `${ORD[nivel]} Level Spell Slots`, variableName: `slotLevel${nivel}`,
  spellSlotLevel: c(nivel), baseValue: c(0), hideWhenTotalZero: true, reset: "longRest",
});

/** Monta o arquivo. e = { nome, xp, atributos, raca, antecedente, classe, magias, equipamento, carregado } */
export function montarFicha(e, agora = new Date()) {
  const id = novoId();
  const root = { id, collection: "creatures" };
  const props = [];
  let conta = 1;
  const por = (peca, parentId) => {
    const { filhos = [], ...resto } = peca;
    const doc = { _id: novoId(), tags: [], ...resto, root, ...(parentId && { parentId }), left: conta++ };
    props.push(doc);
    for (const f of filhos.filter(Boolean)) por(f, doc._id);
    doc.right = conta++;
  };
  [
    ...base(e),
    pasta(e.raca.nome, e.raca.pecas),
    pasta(e.antecedente.nome, [
      ...Object.entries(e.antecedente.bonus).map(([atr, n]) => efeito(e.antecedente.nome, "add", atr, n)),
      ...e.antecedente.pecas,
    ]),
    {
      type: "class", name: e.classe.nome, variableName: e.classe.variavel, slotTags: [], extraTags: [], filhos: e.classe.niveis.map((filhos, i) => ({
        type: "classLevel", name: e.classe.nome, variableName: e.classe.variavel, level: i + 1, filhos,
      })),
    },
    pasta(`${e.classe.nome}: base`, e.classe.pecas),
    ...(e.magias ? [e.magias] : []),
    pasta("Inventory", [
      pasta("Equipment", e.equipamento, { tags: ["equipment"] }),
      pasta("Carried", e.carregado, { tags: ["carried"] }),
    ], { tags: ["inventory"] }),
  ].forEach((p) => por(p));

  return {
    meta: { type: "DiceCloud V2 Creature Archive", schemaVersion: 3, archiveDate: agora.toISOString() },
    creature: {
      _id: id, name: e.nome, type: "pc", owner: novoId(), // o site troca o dono por quem sobe o arquivo
      readers: [], writers: [], public: true, // a extensão lê fichas públicas sem login
      denormalizedStats: { xp: e.xp || 0, milestoneLevels: 0 }, propCount: props.length,
      settings: { hitDiceResetMultiplier: 1 }, // 2024: o descanso longo devolve todos os Dados de Vida
    },
    properties: props,
    experiences: e.xp ? [{ _id: novoId(), name: "Nível inicial", xp: e.xp, date: agora.toISOString(), creatureId: id }] : [],
    logs: [],
  };
}
