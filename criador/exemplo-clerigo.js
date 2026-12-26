// Personagem de teste: clériga anã de nível 3 (regras de 2024, SRD 5.2.1, CC-BY-4.0).
// Usa a regra da casa: +2/+1 do antecedente em atributos livres (Soldado daria só FOR, DES ou CON).
import { acao, arma, caracteristica, circulo, dano, efeito, espacos, item, magia, pasta, proficiencia, recurso, resistencia, treino } from "./ficha.js";

const CD = "8 + proficiencyBonus + wisdom.modifier";
const canalizar = (nome, texto, extra = {}) => acao(`Canalizar Divindade: ${nome}`, "action", texto, { gasta: "channelDivinity", ...extra });
// Discípulo da Vida (2 + círculo) já entra nas curas.
const cura = (dados) => [dano(`${dados} + wisdom.modifier + 2 + ${circulo(1)}`, "healing")];

export const clerigo = {
  nome: "Dagna Teste",
  xp: 900,
  atributos: { strength: 14, dexterity: 12, constitution: 13, intelligence: 8, wisdom: 15, charisma: 10 },
  raca: {
    nome: "Dwarf",
    pecas: [
      efeito("Dwarf", "base", "speed", 30),
      caracteristica("Visão no Escuro", "Enxerga no escuro até 36 metros."),
      caracteristica("Resiliência Anã", "Resistência a dano de veneno. Vantagem para evitar ou encerrar a condição envenenado.", [
        { type: "damageMultiplier", name: "Resiliência Anã", damageTypes: ["poison"], value: 0.5 },
      ]),
      caracteristica("Tenacidade Anã", "+1 ponto de vida máximo por nível.", [efeito("Tenacidade Anã", "add", "hitPoints", "level")]),
      acao("Sentir a Pedra", "bonus", "Por 10 minutos, sente vibrações a até 18 metros enquanto toca uma superfície de pedra.", { usos: "proficiencyBonus", reset: "longRest", alvo: "self" }),
      treino("language", "Common", "common"), treino("language", "Dwarvish", "dwarvish"),
    ],
  },
  antecedente: {
    nome: "Soldier",
    bonus: { wisdom: 2, constitution: 1 },
    pecas: [
      proficiencia("Soldier", ["athletics", "intimidation"]),
      treino("tool", "Dice Set", "diceSet"),
      caracteristica("Savage Attacker", "Uma vez por turno, ao acertar com uma arma, role os dados de dano da arma duas vezes e use o resultado que preferir."),
    ],
  },
  classe: {
    nome: "Cleric",
    variavel: "cleric",
    niveis: [
      [
        efeito("Cleric 1", "add", "hitPoints", "8 + constitution.modifier"),
        efeito("Cleric 1", "add", "slotLevel1", 2),
        caracteristica("Ordem Divina: Taumaturgo", "Um truque a mais, e soma a Sabedoria (mínimo +1) em Arcanismo e Religião.", [
          efeito("Ordem Divina", "add", ["arcana", "religion"], "max(1, wisdom.modifier)"),
        ]),
      ],
      [
        efeito("Cleric 2", "add", "hitPoints", "5 + constitution.modifier"),
        efeito("Cleric 2", "add", "slotLevel1", 1),
        recurso("Channel Divinity", "channelDivinity", 2, "longRest"),
        caracteristica("Canalizar Divindade", "2 usos. O descanso curto devolve 1 uso (marque à mão). O descanso longo devolve todos."),
        canalizar("Centelha Divina (cura)", "Uma criatura a até 9 metros recupera vida.", { filhos: [dano("1d8 + wisdom.modifier", "healing")] }),
        canalizar("Centelha Divina (dano)", "Uma criatura a até 9 metros faz resistência de Constituição. Dano radiante ou necrótico, metade se passar.", { filhos: [resistencia("constitution", CD, "1d8 + wisdom.modifier", "radiant")] }),
        canalizar("Expulsar Mortos-Vivos", "Mortos-vivos a até 9 metros fazem resistência de Sabedoria. Quem falha fica amedrontado e incapacitado por 1 minuto, ou até sofrer dano.", { alvo: "multipleTargets", filhos: [resistencia("wisdom", CD)] }),
      ],
      [
        efeito("Cleric 3", "add", "hitPoints", "5 + constitution.modifier"),
        efeito("Cleric 3", "add", "slotLevel1", 1),
        efeito("Cleric 3", "add", "slotLevel2", 2),
        caracteristica("Life Domain: Discípulo da Vida", "Curas feitas com espaço de magia recuperam mais 2 + o círculo do espaço. Já está somado nas magias."),
        canalizar("Preservar a Vida", "Divida {5 * cleric.level} pontos de vida entre criaturas sangrando a até 9 metros. Ninguém passa da metade da vida máxima.", { alvo: "multipleTargets" }),
      ],
    ],
    pecas: [
      { type: "attribute", attributeType: "hitDice", hitDiceSize: "d8", name: "d8 Hit Dice", variableName: "d8HitDice", baseValue: { calculation: "cleric.level" } },
      espacos(1), espacos(2),
      proficiencia("Cleric", ["wisdomSave", "charismaSave", "insight", "religion"]),
      treino("armor", "Light Armor", "lightArmor"), treino("armor", "Medium Armor", "mediumArmor"), treino("armor", "Shields", "shields"),
      treino("weapon", "Simple Weapons", "simpleWeapons"),
    ],
  },
  magias: {
    type: "spellList", name: "Cleric Spells", ability: "wisdom", maxPrepared: { calculation: "6" },
    attackRollBonus: { calculation: "proficiencyBonus + wisdom.modifier" }, dc: { calculation: CD },
    filhos: [
      magia("Sacred Flame", 0, "evocation", { alcance: "60 feet", texto: "Resistência de Destreza ou sofre dano radiante. Cobertura não ajuda.", filhos: [resistencia("dexterity", CD, "(floor((level + 7) / 6))d8", "radiant")] }),
      magia("Guidance", 0, "divination", { alcance: "Touch", duracao: "Concentration, up to 1 minute", conc: true, texto: "Escolha uma perícia. O alvo soma 1d4 nos testes dela." }),
      magia("Light", 0, "evocation", { alcance: "Touch", duracao: "1 hour", comp: "V", material: "vaga-lume ou musgo fosforescente", texto: "Um objeto emite luz plena por 6 metros e penumbra por mais 6 metros." }),
      magia("Thaumaturgy", 0, "transmutation", { alcance: "30 feet", duracao: "Up to 1 minute", comp: "V", alvo: "self", texto: "Um pequeno prodígio: voz trovejante, tremor, chamas que mudam de cor, porta que se abre." }),
      magia("Bless", 1, "enchantment", { sempre: true, alcance: "30 feet", duracao: "Concentration, up to 1 minute", conc: true, material: "símbolo sagrado (5+ PO)", alvo: "multipleTargets", texto: "Até três criaturas somam 1d4 em ataques e testes de resistência. +1 criatura por círculo acima do 1º." }),
      magia("Cure Wounds", 1, "abjuration", { sempre: true, alcance: "Touch", texto: "O alvo recupera vida. +2d8 por círculo acima do 1º.", filhos: cura(`(2 * ${circulo(1)})d8`) }),
      magia("Healing Word", 1, "abjuration", { tempo: "bonus action", alcance: "60 feet", comp: "V", texto: "Uma criatura à vista recupera vida. +2d4 por círculo acima do 1º.", filhos: cura(`(2 * ${circulo(1)})d4`) }),
      magia("Guiding Bolt", 1, "evocation", { alcance: "120 feet", duracao: "1 round", ataque: true, texto: "Dano radiante, e o próximo ataque contra o alvo antes do fim do seu próximo turno tem vantagem. +1d6 por círculo acima do 1º.", filhos: [dano(`(3 + ${circulo(1)})d6`, "radiant")] }),
      magia("Sanctuary", 1, "abjuration", { tempo: "bonus action", alcance: "30 feet", duracao: "1 minute", material: "caco de espelho", texto: "Quem quiser atacar o alvo faz resistência de Sabedoria ou escolhe outro. Acaba se o protegido atacar, conjurar magia ou causar dano." }),
      magia("Shield of Faith", 1, "abjuration", { tempo: "bonus action", alcance: "60 feet", duracao: "Concentration, up to 10 minutes", conc: true, material: "pergaminho de oração", texto: "O alvo ganha +2 na Classe de Armadura." }),
      magia("Aid", 2, "abjuration", { sempre: true, alcance: "30 feet", duracao: "8 hours", material: "tira de pano branco", alvo: "multipleTargets", texto: "Até três criaturas ganham 5 pontos de vida atuais e máximos. +5 por círculo acima do 2º." }),
      magia("Lesser Restoration", 2, "abjuration", { sempre: true, tempo: "bonus action", alcance: "Touch", texto: "Encerra uma condição: cego, surdo, paralisado ou envenenado." }),
      magia("Hold Person", 2, "enchantment", { alcance: "60 feet", duracao: "Concentration, up to 1 minute", conc: true, material: "pedaço reto de ferro", texto: "Um humanoide faz resistência de Sabedoria ou fica paralisado. Repete no fim de cada turno. +1 alvo por círculo acima do 2º.", filhos: [resistencia("wisdom", CD)] }),
      magia("Spiritual Weapon", 2, "evocation", { tempo: "bonus action", alcance: "60 feet", duracao: "Concentration, up to 1 minute", conc: true, ataque: true, texto: "Arma espectral que ataca ao surgir e, como ação bônus, anda 6 metros e ataca de novo. +1d8 por círculo acima do 2º.", filhos: [dano(`(${circulo(2)} - 1)d8 + wisdom.modifier`, "force")] }),
    ],
  },
  equipamento: [
    arma("Mace", "1d6", "bludgeoning", { peso: 4, preco: 5, texto: "Corpo a corpo." }),
    item("Chain Shirt", { weight: 20, value: 50, equipped: true, filhos: [efeito("Chain Shirt", "base", "armor", "13 + min(dexterity.modifier, 2)")] }),
    item("Shield", { weight: 6, value: 10, equipped: true, filhos: [efeito("Shield", "add", "armor", 2)] }),
    item("Holy Symbol", { weight: 1, value: 5, equipped: true }),
  ],
  carregado: [
    item("Spear", { weight: 3, value: 1, equipped: false, filhos: arma("Spear", "1d6", "piercing", { texto: "Versátil (1d8). Arremesso 6/18 metros." }).filhos }),
    item("Shortbow", { weight: 2, value: 25, equipped: false, filhos: arma("Shortbow", "1d6", "piercing", { atributo: "dexterity", texto: "Alcance 24/96 metros. Duas mãos." }).filhos }),
    item("Arrow", { plural: "Arrows", quantity: 20, weight: 0.05, value: 0.05 }),
    item("Quiver", { weight: 1, value: 1 }), item("Healer's Kit", { weight: 3, value: 5 }), item("Priest's Pack", { weight: 29, value: 33 }),
    item("Dice Set", { value: 0.1 }), item("Traveler's Clothes", { weight: 4, value: 2 }),
    item("Gold piece", { plural: "Gold pieces", quantity: 21, weight: 0.02, value: 1 }),
  ],
};
