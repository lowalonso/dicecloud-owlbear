// Gera uma ficha do DiceCloud v2 no formato de arquivo que a página "Files" do site restaura.
// Sem dependências: roda no navegador e no Node. As escolhas e contas vêm de regras.js.
// Magias, perícias, armas e classe ficam com o nome em inglês porque a extensão usa esse nome por baixo
// e mostra a tradução (pt.js). Os textos são resumos próprios.

const LETRAS = "23456789ABCDEFGHJKLMNPQRSTWXYZabcdefghijkmnopqrstuvwxyz";
/** Id aleatório de 17 letras, como os do DiceCloud. O site recusa ids repetidos, então cada ficha gera os seus. */
function novoId() {
  let s = "";
  while (s.length < 17) {
    for (const b of crypto.getRandomValues(new Uint8Array(24))) {
      if (b < 220 && s.length < 17) s += LETRAS[b % 55];
    }
  }
  return s;
}

const c = (calculation) => ({ calculation: String(calculation) });
const txt = (text) => ({ text });

const ATRIBUTOS = ATR.map(([k]) => [k, k[0].toUpperCase() + k.slice(1)]);
const PERICIAS = PER.map(([k, , a]) => [k, k.replace(/^./, (x) => x.toUpperCase()).replace(/([a-z])([A-Z])/g, "$1 $2").replace(" Of ", " of "), ATR[a][0]]);

// ---------- Peças ----------
// Cada peça é a propriedade do DiceCloud com os filhos em "filhos".

const pasta = (name, filhos, extra = {}) => ({ type: "folder", name, ...extra, filhos });
const efeito = (name, operation, stats, amount) => ({ type: "effect", name, operation, stats: [].concat(stats), amount: c(amount) });
const proficiencia = (name, stats, value = 1) => ({ type: "proficiency", name, stats: [].concat(stats), value });
const caracteristica = (name, texto, filhos = []) => ({ type: "feature", name, summary: txt(texto), filhos });
const treino = (skillType, name, variableName) => ({ type: "skill", skillType, name, variableName, baseProficiency: 1 });
const recurso = (name, variableName, total, reset) => ({ type: "attribute", attributeType: "resource", name, variableName, baseValue: c(total), reset });
const dano = (amount, damageType) => ({ type: "damage", amount: c(amount), damageType, target: "target" });
/** Círculo do espaço gasto. Fora da conjuração o DiceCloud trata slotLevel como 0, então usa o círculo da magia. */
const circulo = (nivel) => `max(${nivel}, slotLevel)`;
/** Teste de resistência com o dano de quem falha. Metade para quem passa vai só no texto: a extensão somaria os dois. */
const resistencia = (stat, dc, amount, damageType) => ({
  type: "savingThrow", name: stat, stat: `${stat}Save`, dc: c(dc), target: "target",
  filhos: amount ? [{ type: "branch", branchType: "failedSave", filhos: [dano(amount, damageType)] }] : [],
});
function acao(name, actionType, texto, { gasta, ataque, usos, reset, alvo = "singleTarget", filhos = [] } = {}) {
  return {
    type: "action", name, actionType, target: alvo, summary: txt(texto),
    ...(ataque && { attackRoll: c(ataque) }), ...(usos && { uses: c(usos) }), ...(reset && { reset }),
    resources: { itemsConsumed: [], conditions: [], attributesConsumed: gasta ? [{ _id: novoId(), variableName: gasta, quantity: c(1) }] : [] },
    filhos,
  };
}
const item = (name, { filhos = [], texto = descItem(name), ...extra } = {}) => ({ type: "item", name, quantity: 1, ...extra, ...(texto && { description: txt(texto) }), filhos });
const arma = (name, dado, tipo, { atributo = "strength", peso, preco, texto = "", equipada = true } = {}) => item(name, {
  weight: peso, value: preco, equipped: equipada, tags: ["weapon"],
  filhos: [acao(name, "attack", texto, { ataque: `${atributo}.modifier + proficiencyBonus`, filhos: [dano(`${dado} + ${atributo}.modifier`, tipo)] })],
});
function magia(name, level, school, { tempo = "action", alcance, duracao = "Instantaneous", comp = "VS", material, conc, ritual, sempre, texto, superior, ataque, alvo = "singleTarget", filhos = [] }) {
  return {
    type: "spell", name, level, school, castingTime: tempo, actionType: tempo === "bonus action" ? "bonus" : tempo === "reaction" ? "reaction" : "action",
    range: alcance, duration: duracao, verbal: comp.includes("V"), somatic: comp.includes("S"), ...(material && { material }),
    ...(conc && { concentration: true }), ...(ritual && { ritual: true }), target: alvo,
    prepared: true, ...((sempre || level === 0) && { alwaysPrepared: true }),
    ...(ataque && { attackRoll: c("#spellList.attackRollBonus"), hasAttackRoll: true }),
    summary: txt(texto), ...(superior && { description: txt(superior) }), resources: { itemsConsumed: [], attributesConsumed: [], conditions: [] }, filhos,
  };
}

// ---------- Descrição dos itens comuns ----------
// Regras do SRD 5.2.1 (CC BY 4.0), em palavras próprias.
const PACOTES = {
  assaltante: "mochila, esferas de metal, sino, 10 velas, pé de cabra, lanterna coberta, 7 frascos de óleo, 5 dias de rações, corda, isqueiro e cantil",
  diplomata: "baú, roupas finas, tinta, 5 penas de escrever, lâmpada, 2 estojos de mapa ou pergaminho, 4 frascos de óleo, 5 folhas de papel, 5 folhas de pergaminho, perfume e isqueiro",
  masmorra: "mochila, estrepes, pé de cabra, 2 frascos de óleo, 10 dias de rações, corda, isqueiro, 10 tochas e cantil",
  artista: "mochila, saco de dormir, sino, lanterna furta-fogo, 3 fantasias, espelho, 8 frascos de óleo, 9 dias de rações, isqueiro e cantil",
  aventureiro: "mochila, saco de dormir, 2 frascos de óleo, 10 dias de rações, corda, isqueiro, 10 tochas e cantil",
  sacerdote: "mochila, cobertor, água benta, lâmpada, 7 dias de rações, túnica e isqueiro",
  estudioso: "mochila, livro, tinta, pena de escrever, lâmpada, 10 frascos de óleo, 10 folhas de pergaminho e isqueiro",
};
const DESC_ITENS = [
  [/^pacote de (\w+)/i, (m) => PACOTES[m[1].toLowerCase()] && `Contém: ${PACOTES[m[1].toLowerCase()]}.`],
  [/ferramentas de ladr/i, "Para abrir fechaduras e desarmar armadilhas: teste de Destreza, com o bônus de proficiência se você tiver treino. Com treino também em Prestidigitação, o teste tem vantagem."],
  [/kit de herbalismo/i, "Para identificar plantas e preparar remédios: teste de Inteligência. Permite fabricar antitoxina e poção de cura."],
  [/kit de disfarce/i, "Maquiagem, tinturas e adereços para mudar a aparência: teste de Carisma."],
  [/kit de falsifica/i, "Tintas, papéis e selos para copiar letras e documentos: teste de Destreza."],
  [/material de caligrafia/i, "Tintas, penas e pergaminhos finos para escrita decorada e para reconhecer quem escreveu um texto: teste de Destreza."],
  [/material de pintura/i, "Tintas, pincéis e tela para pintar um retrato ou uma cena reconhecível: teste de Sabedoria."],
  [/de cart[óo]grafo/i, "Para desenhar mapas e estimar distâncias e direções: teste de Sabedoria."],
  [/de navegador/i, "Para traçar rotas e achar a posição pelas estrelas: teste de Sabedoria."],
  [/de cozinheiro/i, "Panelas e temperos para preparar refeições e melhorar o sabor da comida: teste de Sabedoria."],
  [/de cervejeiro/i, "Para fazer cerveja e perceber veneno ou impureza em uma bebida: teste de Inteligência."],
  [/de funileiro/i, "Para consertar e montar pequenos objetos e mecanismos: teste de Destreza."],
  [/de (ferreiro|carpinteiro|coureiro|joalheiro|tecel[ãa]o|entalhador|pedreiro|vidreiro|oleiro|sapateiro|alquimista)/i, "Ferramentas de artesão. Com treino, você soma o bônus de proficiência nos testes do ofício e pode fabricar os itens ligados a ele."],
  [/instrumento musical/i, "Para tocar uma música conhecida ou improvisar: teste de Carisma, com o bônus de proficiência se você tiver treino."],
  [/^um jogo|jogo de|baralho|dados de osso/i, "Jogo de mesa. Com treino, você soma o bônus de proficiência nos testes para jogar."],
  [/foco arcano/i, "Foco arcano: substitui os componentes materiais das suas magias que não têm custo e não são consumidos. Precisa estar na mão."],
  [/foco dru[íi]dico/i, "Foco druídico: substitui os componentes materiais das suas magias que não têm custo e não são consumidos. Precisa estar na mão."],
  [/s[íi]mbolo sagrado/i, "Foco de conjuração de clérigos e paladinos: substitui os componentes materiais sem custo. Pode ficar na mão, à mostra no corpo ou no escudo."],
  [/livro de magias/i, "Guarda as magias de mago que você conhece. Você prepara as magias do dia a partir dele e pode copiar magias novas."],
  [/livro de ocultismo/i, "Livro de saber oculto, com anotações sobre o seu patrono e a sua magia."],
  [/^aljava/i, "Guarda até 20 flechas."],
  [/^(flechas?|arrows?)$/i, "Munição de arco. Depois do combate, você recupera metade das flechas gastas com 1 minuto de busca."],
  [/^virotes?$/i, "Munição de besta. Depois do combate, você recupera metade dos virotes gastos com 1 minuto de busca."],
  [/^manto$/i, "Manto de viagem comum."],
];
const PROP_ARMA = { l: "leve", a: "acuidade", d: "duas mãos", v: "versátil", r: "arremesso", p: "pesada" };
const FURTIVA = ["Scale Mail", "Chain Mail"];
function descItem(nome) {
  const baixo = nome.toLowerCase(), w = ARMAS.find((x) => x.en === nome || x.n.toLowerCase() === baixo || x.n.toLowerCase() === baixo.replace(/s$/, ""));
  if (w) {
    const pr = [...w.pr].map((x) => PROP_ARMA[x]).filter(Boolean);
    return `${w.n}: ${w.dado} de dano ${{ c: "cortante", p: "perfurante", e: "de concussão" }[w.tipo]}. Arma ${w.pr.includes("m") ? "marcial" : "simples"} ${w.pr.includes("t") ? "à distância" : "corpo a corpo"}.${pr.length ? ` Propriedades: ${pr.join(", ")}.` : ""}${w.mae ? ` Maestria: ${w.mae}.` : ""}`;
  }
  const a = ARMADURAS.find((x) => x[1] && x[1] === nome);
  if (a) return `${a[0]}: armadura ${{ l: "leve", m: "média", p: "pesada" }[a[4]]}. CA ${a[2]}${a[3] === 0 ? "" : a[3] > 5 ? " + Destreza" : ` + Destreza (máximo ${a[3]})`}.${a[5] ? ` Exige Força ${a[5]}.` : ""}${FURTIVA.includes(nome) ? " Desvantagem em Furtividade." : ""}`;
  if (nome === "Shield") return "Escudo: +2 na CA enquanto estiver empunhado. Ocupa uma mão.";
  if (nome === "Unarmed Strike") return "Ataque desarmado: soco, chute ou cabeçada. No lugar do dano, pode agarrar ou empurrar o alvo.";
  for (const [re, t] of DESC_ITENS) { const m = nome.match(re); if (m) return (typeof t === "function" ? t(m) : t) || undefined; }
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
const espacos = (nivel) => ({
  type: "attribute", attributeType: "spellSlot", name: `${ORD[nivel]} Level Spell Slots`, variableName: `slotLevel${nivel}`,
  spellSlotLevel: c(nivel), baseValue: c(0), hideWhenTotalZero: true, reset: "longRest",
});

/** Monta o arquivo. e = { nome, xp, atributos, raca, antecedente, classe, magias, equipamento, carregado } */
function montarArquivo(e, agora = new Date()) {
  const id = novoId();
  const root = { id, collection: "creatures" };
  const props = [];
  let conta = 1;
  // Formato 2 do arquivo, o que o dicecloud.com aceita hoje: cada peça guarda o pai, os ancestrais e a ordem.
  const por = (peca, acima = [root]) => {
    const { filhos = [], ...resto } = peca;
    const doc = { _id: novoId(), tags: [], ...resto, order: conta++, parent: acima[acima.length - 1], ancestors: acima };
    props.push(doc);
    const meus = [...acima, { id: doc._id, collection: "creatureProperties" }];
    for (const f of filhos.filter(Boolean)) por(f, meus);
  };
  [
    ...base(e),
    pasta(e.raca.nome, e.raca.pecas),
    pasta(e.antecedente.nome, [
      ...Object.entries(e.antecedente.bonus).map(([atr, n]) => efeito(e.antecedente.nome, "add", atr, n)),
      ...e.antecedente.pecas,
    ]),
    ...e.classes.map((c) => ({
      type: "class", name: c.nome, variableName: c.variavel, slotTags: [], extraTags: [], filhos: c.niveis.map((filhos, i) => ({
        type: "classLevel", name: c.nome, variableName: c.variavel, level: i + 1, filhos,
      })),
    })),
    pasta(`${e.classes.map((c) => c.nome).join(" / ")}: base`, e.pecas),
    ...(e.magias || []),
    pasta("Inventory", [
      pasta("Equipment", e.equipamento, { tags: ["equipment"] }),
      pasta("Carried", e.carregado, { tags: ["carried"] }),
    ], { tags: ["inventory"] }),
  ].forEach((p) => por(p));

  return {
    meta: { type: "DiceCloud V2 Creature Archive", schemaVersion: 2, archiveDate: agora.toISOString(), criador: e.escolhas },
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

// ---------- Das escolhas do criador para o arquivo ----------

const RESISTENCIAS = { Dwarf: ["poison"], Aasimar: ["necrotic", "radiant"], Kalashtar: ["psychic"], Warforged: ["poison"], Dhampir: ["necrotic"], Flamekin: ["fire"], Rimekin: ["cold"], Earthen: ["poison"], Forsaken: ["necrotic"], Mechagnome: ["poison"], Vulpera: ["fire"], Duergar: ["poison"], "Sea Elf": ["cold"], Githyanki: ["psychic"], Githzerai: ["psychic"], "Shadar-kai": ["necrotic"], Triton: ["cold"], "Yuan-ti": ["poison"], Autognome: ["poison"], Plasmoid: ["acid", "poison"] };
const RESISTE_OPCAO = { Ar: "lightning", Água: "acid", Ácido: "acid", Elétrico: "lightning", Fogo: "fire", Frio: "cold", Veneno: "poison", Abissal: "poison", Ctônico: "necrotic", Infernal: "fire" };
const ESCOLA = { A: "abjuration", C: "conjuration", D: "divination", E: "enchantment", V: "evocation", I: "illusion", N: "necromancy", T: "transmutation" };
const SAVE = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };
const limpo = (s) => s.replace(/\*\*|[~*]/g, "");
const partes = (s) => { const m = s.match(/^\*\*(.+?):?\*\*:?\s*(.*)$/); return m && m[2].length > 20 ? [m[1], limpo(m[2])] : [null, limpo(s)]; };
const duracao = (d) => {
  if (d === "i") return "Instantaneous";
  if (d === "p") return "Until dispelled";
  const con = d[0] === "C", x = con ? d.slice(1) : d, n = parseInt(x, 10), u = { r: "round", m: "minute", h: "hour", d: "day" }[x.slice(-1)];
  return `${con ? "Concentration, up to " : ""}${n} ${u}${n > 1 ? "s" : ""}`;
};

// Magias montadas como na biblioteca do DiceCloud: os filhos ficam inativos até a magia ser conjurada.
// Os nomes em inglês são os que a extensão do Owlbear reconhece.
const MONTADAS = {
  "Armor of Agathys": () => [{
    type: "buff", name: "Armor of Agathys", target: "self", silent: true,
    description: txt("Gelo mágico protetor: **{5*slotLevel}** pontos de vida temporários. Quem acertar você com um ataque corpo a corpo enquanto eles durarem sofre **{5*slotLevel}** de dano de frio."),
    filhos: [efeito("Armor of Agathys", "add", "tempHP", "5 * max(slotLevel, 1)"),
      acao("Armor of Agathys Damage", "free", "Quem acertar você com um ataque corpo a corpo enquanto durarem os pontos de vida temporários sofre **{slotLevel * 5}** de dano de frio.", { filhos: [dano("5 * max(slotLevel, 1)", "cold")] })],
  }],
  Hex: () => [{
    type: "buff", name: "Hex Active", target: "self", silent: true,
    description: txt("Se o alvo cair a 0 pontos de vida antes de a magia acabar, você pode usar uma ação bônus em um turno seguinte para amaldiçoar outra criatura."),
    filhos: [acao("Change Hex Target", "bonus", "Se o alvo cair a 0 pontos de vida antes de a magia acabar, você pode usar uma ação bônus para amaldiçoar outra criatura."),
      acao("Hex Damage", "free", "Você causa 1d6 de dano necrótico extra ao alvo sempre que o acertar com uma jogada de ataque.", { filhos: [dano("1d6", "necrotic")] })],
  }, { type: "buff", name: "Hex", target: "target", silent: true, filhos: [] }],
};

function pecaMagia([pt, en, nivel, , esc, tempo, alc, dur, ef], atr, sempre) {
  const circ = circulo(nivel), modA = `${atr}.modifier`, cd = `8 + proficiencyBonus + ${modA}`, filhos = [];
  const [tipo, base, a, b] = (ef || "").split(":");
  const T = typeof MAGIA_TEXTO === "undefined" ? null : MAGIA_TEXTO[en];
  const cresce = (dados, extra) => {
    const [, n, f, resto] = dados.match(/^(\d+)d(\d+)(.*)$/), fim = resto.replace("mod", modA);
    if (!nivel) return n === "1" ? `(floor((level + 7) / 6))d${f}${fim}` : dados;
    if (!extra) return `${n}d${f}${fim}`;
    const x = +extra.split("d")[0], fixo = n - x * nivel;
    return `(${x} * ${circ}${fixo ? ` ${fixo > 0 ? "+" : "-"} ${Math.abs(fixo)}` : ""})d${f}${fim}`;
  };
  if (tipo === "cura") filhos.push(dano(`${cresce(base, a)} + ${modA}`, "healing"));
  else if (tipo === "atk" || tipo === "auto") filhos.push(dano(cresce(base, b), a));
  else if (tipo) filhos.push(resistencia(SAVE[tipo], cd, base && cresce(base, b), a));
  return magia(en, nivel, ESCOLA[esc], {
    tempo: { a: "action", b: "bonus action", r: "reaction" }[tempo] || duracao(tempo), alcance: alc === "S" ? "Self" : alc === "T" ? "Touch" : `${alc} feet`,
    duracao: duracao(dur), conc: dur[0] === "C", sempre, ataque: tipo === "atk", filhos: filhos.concat(MONTADAS[en] ? MONTADAS[en]() : []),
    texto: T ? T.r : `${pt}. Consulte o texto completo no livro.`, superior: T?.s, comp: T?.c ?? "VS", material: T?.m, ritual: !!T?.rit,
  });
}

// Subclasses com ações e recursos próprios no DiceCloud. Os nomes em inglês são os que a extensão do Owlbear reconhece.
const LAMINA_PSI = (nome, tipo, dado, texto) => acao(nome, tipo, texto, { ataque: "max(strength.modifier, dexterity.modifier) + proficiencyBonus", filhos: [dano(`${dado} + max(strength.modifier, dexterity.modifier)`, "psychic")] });
const ACOES_SUB = {
  "Fighter:Echo Knight": () => [
    recurso("Unleash Incarnation", "unleashIncarnation", "max(1, constitution.modifier)", "longRest"),
    acao("Manifest Echo", "bonus", "O eco aparece a até 4,5 m: CA 14 + proficiência, 1 PV. Anda até 9 m no seu turno, sem ação, e some se terminar o turno a mais de 9 m de você.", { alvo: "self" }),
    acao("Swap Places with Echo", "bonus", "Você e o eco trocam de lugar, a qualquer distância. Custa 4,5 m do seu deslocamento.", { alvo: "self" }),
    acao("Unleash Incarnation", "free", "Na ação de Ataque, faz um ataque corpo a corpo a mais a partir do eco.", { gasta: "unleashIncarnation" }),
  ],
  "Rogue:Soulknife": () => [
    recurso("Psionic Energy Dice", "psionicEnergyDice", "4", "longRest"),
    recurso("Psychic Whispers (free)", "psychicWhispersFree", "1", "longRest"),
    LAMINA_PSI("Psychic Blade", "attack", "1d6", "Acuidade e arremesso (18/36 m). Maestria: Vex."),
    LAMINA_PSI("Psychic Blade (second blade)", "bonus", "1d4", "Depois de atacar com a primeira lâmina, se a outra mão estiver livre."),
    acao("Psi-Bolstered Knack", "free", "Falhou num teste de perícia ou ferramenta em que é proficiente: some um dado psiônico. Só gasta o dado se passar.", { alvo: "self" }),
    acao("Psychic Whispers", "action", "Telepatia com criaturas que você vê, até o bônus de proficiência, por tantas horas quanto der um dado psiônico. O primeiro uso depois do descanso longo é grátis.", { alvo: "multipleTargets" }),
  ],
};

/** Arquivo do DiceCloud pronto a partir das escolhas do criador. */
function montarFicha(e, agora = new Date()) {
  const k = calcular(e), R = k.c;
  // atributo do teste de cada ferramenta, para o site mostrar a rolagem pronta
  const ATR_FER = [[/ferreiro|carpinteiro|pedreiro/, "strength"], [/ladrão|calígraf|sapateiro|coureiro|funileiro|tecelão|entalhador|falsifica/, "dexterity"], [/cozinheiro|cartógraf|pintor|navega|jogo/, "wisdom"], [/disfarce|instrumento/, "charisma"], [/alquimi|cervejeiro|herbalismo|vidreiro|joalheiro|oleiro|envenenador/, "intelligence"]];
  const lista = (kind, nomes) => nomes.filter(Boolean).map((n, i) => ({ ...treino(kind, n[0].toUpperCase() + n.slice(1), `${kind}Treino${i + 1}`), ...(kind === "tool" && (ATR_FER.find(([r]) => r.test(n.toLowerCase())) || [])[1] && { ability: ATR_FER.find(([r]) => r.test(n.toLowerCase()))[1] }) }));
  const resist = [...(RESISTENCIAS[e.raca] || []), RESISTE_OPCAO[["Dragonborn", "Tiefling", "Genasi"].includes(e.raca) ? e.opcao.split(" ")[0] : ""]].filter(Boolean);
  const poder = ([n, texto, rec, dona = e.classe]) => {
    const f = caracteristica(n, texto);
    if (!rec) return [f];
    const [v, total, descanso, nome] = rec, gasto = { gasta: v, alvo: "self" };
    const usa = { secondWind: [acao(n, "bonus", texto, { ...gasto, filhos: [{ ...dano("1d10 + fighter.level", "healing"), target: "self" }] })],
      channelDivinity: dona !== "Cleric" ? [acao("Canalizar Divindade", "action", texto, gasto)] : [
        acao("Canalizar Divindade: Centelha Divina (cura)", "action", "Uma criatura a até 9 metros recupera vida.", { gasta: v, filhos: [dano("1d8 + wisdom.modifier", "healing")] }),
        acao("Canalizar Divindade: Centelha Divina (dano)", "action", "Resistência de Constituição, a até 9 metros. Dano radiante ou necrótico, metade se passar.", { gasta: v, filhos: [resistencia("constitution", "8 + proficiencyBonus + wisdom.modifier", "1d8 + wisdom.modifier", "radiant")] }),
        acao("Canalizar Divindade: Expulsar Mortos-Vivos", "action", "Mortos-vivos a até 9 metros fazem resistência de Sabedoria ou ficam amedrontados e incapacitados por 1 minuto.", { gasta: v, alvo: "multipleTargets", filhos: [resistencia("wisdom", "8 + proficiencyBonus + wisdom.modifier")] })],
      sorceryPoints: [], focusPoints: [], layOnHands: [], rages: [], arcaneRecovery: [] }[v]
      ?? [acao(n, /^Ação bônus/.test(texto) ? "bonus" : "action", texto, gasto)];
    return [f, recurso(nome, v, total, descanso), ...usa];
  };
  const feats = [];
  if (k.sub) feats.push(caracteristica(`${k.sub[1]}: ${k.sub[0]}`, `Subclasse${typeof SUB_LIVRO === "object" && SUB_LIVRO[`${e.classe}:${k.sub[1]}`] ? ` (${SUB_LIVRO[`${e.classe}:${k.sub[1]}`]})` : ""}. ${k.sub[2][0].toUpperCase() + k.sub[2].slice(1)}. ` + (typeof poderesSub === "function" && poderesSub(e.classe, k.sub[1]) ? poderesSub(e.classe, k.sub[1]).map(([n, d]) => `\n\n**${n}.** ${d.replace(/~/g, "*")}`).join("") : "Acrescente os poderes de nível 3 do livro.") + (k.notas.length ? `\n\n**Já contado na ficha.** ${k.notas.join("; ")}.` : "")));
  if (k.sub) feats.push(...(ACOES_SUB[`${e.classe}:${k.sub[1]}`]?.() || []));
  if (e.ordem) feats.push(caracteristica(`Ordem: ${e.ordem}`, k.taum ? "Um truque a mais e bônus de Sabedoria em duas perícias." : "Treino em armas marciais e em armadura melhor."));
  if (e.estilo) feats.push(caracteristica(`Estilo de luta: ${e.estilo}`, ESTILOS[e.estilo]));

  const NUM = { duas: 2, três: 3, quatro: 4, cinco: 5, seis: 6, oito: 8 }, qtd = {}, carregado = [];
  for (const p of (e.equipamento || "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean)) {
    const [w0, ...resto] = p.split(" "), n = NUM[w0.toLowerCase()] || (/^\d+$/.test(w0) ? +w0 : 0), nome = n ? resto.join(" ") : p;
    const w = ARMAS.find((x) => x.n.toLowerCase() === nome.toLowerCase().replace(/ \(.*/, "").replace(/s$/, "") || x.n.toLowerCase() === nome.toLowerCase().replace(/ \(.*/, ""));
    if (w && e.armas.includes(w.en)) { qtd[w.en] = n || 1; continue; }
    if (/^PO$/i.test(nome)) carregado.push(item("Gold piece", { plural: "Gold pieces", quantity: n, weight: 0.02, value: 1 }));
    else if (/^flechas?$/i.test(nome)) carregado.push(item("Arrow", { plural: "Arrows", quantity: n || 1, weight: 0.05, value: 0.05 }));
    else carregado.push(item(nome[0].toUpperCase() + nome.slice(1).slice(0, 120), { quantity: n || 1 }));
  }
  if (e.itemMagico.trim()) carregado.push(item(e.itemMagico.trim().slice(0, 120), { texto: "Item mágico inicial. Acrescente os efeitos conforme o livro." }));

  const acha1 = magiaDe;
  const sempre = { Paladin: [2, ["Destruição Divina", "Divine Smite", 1, "", "V", "b", "S", "i", "auto:2d8:radiant:1d8"]], Ranger: [1, magiaDe("Hunter's Mark")], Druid: [1, acha1("Speak with Animals")] };
  const esp = (n, total) => ({ ...espacos(n), baseValue: { calculation: String(total) } });
  // um bloco de classe por classe, com a vida de cada nível e os poderes no último
  const classes = k.ordemCl.map((cl) => {
    const meus = k.dados.filter((d) => d[0] === cl), v = cl.toLowerCase();
    return { nome: cl, variavel: v, niveis: meus.map(([, d], i) => [efeito(`${cl} ${i + 1}`, "add", "hitPoints", `${d} + constitution.modifier`),
      ...(i === meus.length - 1 ? [...R.f.filter((x) => (x[3] || e.classe) === cl).flatMap(poder), ...(cl === e.classe ? feats : [])] : [])]) };
  });
  const dv = [...new Set(k.ordemCl.map((cl) => REGRAS[cl].d))].map((d) => ({ type: "attribute", attributeType: "hitDice", hitDiceSize: `d${d}`, name: `d${d} Hit Dice`, variableName: `d${d}HitDice`,
    baseValue: { calculation: k.ordemCl.filter((cl) => REGRAS[cl].d === d).map((cl) => `${cl.toLowerCase()}.level`).join(" + ") } }));
  const listas = k.listas.map((l) => {
    const atr = ATR[l.a][0], ex = sempre[l.cl] && k.niveis[l.cl] >= sempre[l.cl][0] ? [sempre[l.cl][1]] : [];
    ex.push(...l.fixas.map(acha1).filter((x) => !ex.includes(x)));
    return { type: "spellList", name: l.soSub ? `${e.sub} Spells` : `${l.cl} Spells`, ability: atr, maxPrepared: { calculation: String(l.prep) },
      attackRollBonus: { calculation: `proficiencyBonus + ${atr}.modifier` }, dc: { calculation: `8 + proficiencyBonus + ${atr}.modifier` },
      filhos: [...[...l.sel.t, ...l.sel.m].map(acha1).filter(Boolean).map((x) => pecaMagia(x, atr)), ...ex.filter((x) => !l.sel.m.includes(x[1]) && !l.sel.t.includes(x[1])).map((x) => pecaMagia(x, atr, true))] };
  });

  return montarArquivo({
    escolhas: e, nome: e.nome.trim() || "Sem nome", xp: 900,
    atributos: Object.fromEntries(ATR.map(([a], i) => [a, e.base[i]])),
    raca: { nome: `Raça: ${k.r.n}`, pecas: [
      efeito("Deslocamento", "base", "speed", Math.round(k.vel / 0.3)),
      ...k.r.h.map((h, i) => { const [n, x] = partes(h); return caracteristica(n || `${k.r.n} (${i + 1})`, x); }),
      ...(k.r.h.length ? [] : [caracteristica(k.r.n, `${k.r.o} Acrescente os poderes do livro, sem o bônus de atributo.`)]),
      ...(e.opcao ? [caracteristica(`${(RACA[e.raca] || {}).t || "Escolha"}: ${e.opcao}`, "Escolha da raça.")] : []),
      ...(resist.length ? [{ type: "damageMultiplier", name: k.r.n, damageTypes: resist, value: 0.5 }] : []),
      ...(k.pvMais ? [efeito("Vida extra por nível", "add", "hitPoints", `${k.pvMais} * level`)] : []),
      ...lista("language", k.idiomas),
    ] },
    antecedente: { nome: `Background: ${k.bg.n}`, bonus: Object.fromEntries(e.bonus.map((b, i) => [ATR[i][0], b]).filter((x) => x[1])), pecas: [
      ...lista("tool", [k.bg.f, ...(R.fer || "").split(", ")]),
      ...k.tal.map((t) => caracteristica(t.n, t.d ? t.d[0].toUpperCase() + t.d.slice(1) + "." : "Talento de origem.")),
      ...(k.talentos.some((t) => t.startsWith("Alerta")) ? [efeito("Alerta", "add", "initiative", "proficiencyBonus")] : []),
      ...(e.historia ? [{ type: "note", name: "História", description: { text: e.historia } }] : []),
    ] },
    classes, pecas: [
      ...dv,
      proficiencia(e.classe, R.r.map((i) => `${ATR[i][0]}Save`)),
      proficiencia("Perícias", [...k.prof]),
      ...(k.per.some((p) => p.x) ? [proficiencia("Especialização", k.per.filter((p) => p.x).map((p) => p.k), 2)] : []),
      ...(k.fx.perMais && k.subPer.concat(k.fx.perMais[1] === "esc" ? [] : k.fx.perMais[1]).length ? [efeito(k.sub[0], "add", k.fx.perMais[1] === "esc" ? k.subPer : k.fx.perMais[1], `max(1, ${ATR[k.fx.perMais[0]][0]}.modifier)`)] : []),
      ...(k.fx.ini != null ? [efeito(k.sub[0], "add", "initiative", `${ATR[k.fx.ini][0]}.modifier`)] : []),
      ...(k.fx.res.length ? [{ type: "damageMultiplier", name: k.sub[0], damageTypes: k.fx.res, value: 0.5 }] : []),
      ...(k.niveis.Bard >= 2 ? [proficiencia("Pau para toda obra", TODAS, 0.49)] : []),
      ...(k.taum ? [efeito(e.ordem, "add", k.clOrdem === "Cleric" ? ["arcana", "religion"] : ["arcana", "nature"], "max(1, wisdom.modifier)")] : []),
      ...(k.semArm ? [efeito("Sem armadura", "base", "armor", k.caF)] : []),
      ...(k.caMais ? [efeito("Bônus de CA", "add", "armor", k.caMais)] : []),
      ...lista("armor", [...k.arms].map((x) => ({ l: "Light Armor", m: "Medium Armor", p: "Heavy Armor", e: "Shields" })[x])),
      ...lista("weapon", ["Simple Weapons", k.mar === "*" ? "Martial Weapons" : k.mar === "l" ? "Martial Weapons (Light)" : k.mar === "t" ? "Martial Ranged Weapons" : k.mar ? "Martial Weapons (Finesse or Light)" : "", { cim: "Scimitar", bs: "Martial Melee Weapons (no Two-Handed or Heavy)", ken: "Kensei Weapons" }[k.fx.marX]]),
      ...(k.pacto ? [{ ...esp(k.pacto[1], k.pacto[0]), name: "Pact Spell Slots", variableName: "pactSlot", reset: "shortRest" }] : []),
      ...(k.esp1 && !(k.pacto && !k.multi) ? [esp(1, k.esp1)] : []), ...(k.esp2 && !(k.pacto && !k.multi) ? [esp(2, k.esp2)] : []),
    ],
    magias: listas,
    equipamento: [
      ...k.armas.map((w) => ({ ...item(w.en, { equipped: true, quantity: qtd[w.en] || 1, tags: ["weapon"] }), filhos: [acao(w.en, "attack", [w.mae && `Maestria: ${w.mae}.`, w.pr.includes("d") && "Duas mãos.", w.pr.includes("v") && "Versátil.", w.pr.includes("r") && "Arremesso."].filter(Boolean).join(" "), {
        ataque: [`${ATR[w.i][0]}.modifier`, w.p && "proficiencyBonus", w.atkMais].filter(Boolean).join(" + "),
        filhos: [dano([w.dado, `${ATR[w.i][0]}.modifier`, w.danoMais].filter(Boolean).join(" + "), DANO[w.tipo][1])] })] })),
      ...(k.semArm ? [] : [item(k.arm[1], { equipped: true, filhos: [efeito(k.arm[1], "base", "armor", k.arm[3] === 0 ? k.arm[2] : k.arm[3] > 5 ? `${k.arm[2]} + dexterity.modifier` : `${k.arm[2]} + min(dexterity.modifier, ${k.arm[3]})`)] })]),
      ...(e.escudo ? [item("Shield", { equipped: true, filhos: [efeito("Shield", "add", "armor", 2)] })] : []),
    ],
    carregado,
  }, agora);
}
