// Regras de 2024 para um personagem de nível 3, em resumo próprio. Sem telas: também roda no Node.
const NIVEL = 3, BP = 2;
const ATR = [["strength", "Força", "FOR"], ["dexterity", "Destreza", "DES"], ["constitution", "Constituição", "CON"], ["intelligence", "Inteligência", "INT"], ["wisdom", "Sabedoria", "SAB"], ["charisma", "Carisma", "CAR"]];
const PER = [["acrobatics", "Acrobacia", 1], ["animalHandling", "Lidar com Animais", 4], ["arcana", "Arcanismo", 3], ["athletics", "Atletismo", 0], ["performance", "Atuação", 5], ["deception", "Enganação", 5], ["stealth", "Furtividade", 1], ["history", "História", 3], ["intimidation", "Intimidação", 5], ["insight", "Intuição", 4], ["investigation", "Investigação", 3], ["medicine", "Medicina", 4], ["nature", "Natureza", 3], ["perception", "Percepção", 4], ["persuasion", "Persuasão", 5], ["sleightOfHand", "Prestidigitação", 1], ["religion", "Religião", 3], ["survival", "Sobrevivência", 4]];

// nome, inglês, dado, tipo (c cortante, p perfurante, e esmagamento), propriedades, maestria
// l leve, a acuidade, d duas mãos, v versátil, r arremesso, t à distância, m marcial, p pesada
const ARMAS = `Adaga|Dagger|1d4|p|lar|Agilidade (Nick)
Azagaia|Javelin|1d6|p|r|Lentidão (Slow)
Bordão|Quarterstaff|1d6|e|v|Derrubar (Topple)
Clava|Club|1d4|e|l|Lentidão (Slow)
Clava Grande|Greatclub|1d8|e|d|Empurrar (Push)
Foice Curta|Sickle|1d4|c|l|Agilidade (Nick)
Lança|Spear|1d6|p|rv|Enfraquecer (Sap)
Maça|Mace|1d6|e||Enfraquecer (Sap)
Machadinha|Handaxe|1d6|c|lr|Afligir (Vex)
Martelo Leve|Light Hammer|1d4|e|lr|Agilidade (Nick)
Arco Curto|Shortbow|1d6|p|td|Afligir (Vex)
Besta Leve|Light Crossbow|1d8|p|td|Lentidão (Slow)
Dardo|Dart|1d4|p|tar|Afligir (Vex)
Funda|Sling|1d4|e|t|Lentidão (Slow)
Alabarda|Halberd|1d10|c|mdp|Trespassar (Cleave)
Chicote|Whip|1d4|c|ma|Lentidão (Slow)
Cimitarra|Scimitar|1d6|c|mla|Agilidade (Nick)
Espada Curta|Shortsword|1d6|p|mla|Afligir (Vex)
Espada Grande|Greatsword|2d6|c|mdp|Raspar (Graze)
Espada Longa|Longsword|1d8|c|mv|Enfraquecer (Sap)
Glaive|Glaive|1d10|c|mdp|Raspar (Graze)
Machado de Batalha|Battleaxe|1d8|c|mv|Derrubar (Topple)
Machado Grande|Greataxe|1d12|c|mdp|Trespassar (Cleave)
Mangual|Flail|1d8|e|m|Enfraquecer (Sap)
Malho|Maul|2d6|e|mdp|Derrubar (Topple)
Martelo de Guerra|Warhammer|1d8|e|mv|Empurrar (Push)
Picareta de Guerra|War Pick|1d8|p|mv|Enfraquecer (Sap)
Rapieira|Rapier|1d8|p|ma|Afligir (Vex)
Tridente|Trident|1d8|p|mrv|Derrubar (Topple)
Arco Longo|Longbow|1d8|p|mtdp|Lentidão (Slow)
Besta de Mão|Hand Crossbow|1d6|p|mtl|Afligir (Vex)
Besta Pesada|Heavy Crossbow|1d10|p|mtdp|Empurrar (Push)`.split("\n").map((l) => { const [n, en, dado, tipo, pr, mae] = l.split("|"); return { n, en, dado, tipo, pr, mae }; });
const DANO = { c: ["cortante", "slashing"], p: ["perfurante", "piercing"], e: ["esmagamento", "bludgeoning"] };
const DANO_PT = { acid: "ácido", force: "energia", necrotic: "necrótico", fire: "fogo", psychic: "psíquico", poison: "veneno", cold: "frio", radiant: "radiante", lightning: "raio", piercing: "perfurante", thunder: "trovão", slashing: "cortante", bludgeoning: "esmagamento" };

// nome, inglês, CA, máximo de Destreza, tipo (l leve, m média, p pesada), Força mínima
const ARMADURAS = [["Sem armadura", "", 10, 9, ""], ["Couro", "Leather Armor", 11, 9, "l"], ["Couro Batido", "Studded Leather Armor", 12, 9, "l"], ["Gibão de Peles", "Hide Armor", 12, 2, "m"], ["Camisão de Malha", "Chain Shirt", 13, 2, "m"], ["Brunea", "Scale Mail", 14, 2, "m"], ["Peitoral", "Breastplate", 14, 2, "m"], ["Cota de Malha", "Chain Mail", 16, 0, "p", 13]];

const ESTILOS = { "Arquearia": "+2 no ataque com armas à distância.", "Defesa": "+1 na CA usando armadura.", "Duelo": "+2 no dano com uma arma de uma mão e nada na outra.", "Armas Grandes": "Resultados 1 e 2 no dano de arma de duas mãos contam como 3.", "Duas Armas": "Soma o atributo no dano do segundo ataque.", "Combate às Cegas": "Percebe quem está a até 3 m, mesmo sem ver.", "Interceptação": "Reação: reduz em 1d10 + 2 o dano em alguém a até 1,5 m.", "Proteção": "Reação com escudo: atrapalha ataques contra um aliado ao lado.", "Combate com Arremesso": "+2 no dano com armas de arremesso.", "Combate Desarmado": "Soco de 1d6, ou 1d8 com as mãos livres." };

// at: arranjo sugerido (FOR DES CON INT SAB CAR); r: resistências; p: [quantas, lista]; arm: armaduras; mar: marciais
// kit: [armadura, escudo, armas, resto]; mag: [atributo, truques, preparadas, espaços 1º, espaços 2º, letra]
// f: [nome, texto, recurso?] com recurso [variável, total na fórmula do DiceCloud, descanso]
const TODAS = PER.map((x) => x[0]);
const pk = (n, s) => [n, s === "*" ? TODAS : s.split(" ")];
const REGRAS = {
  Artificer: { d: 8, at: [8, 14, 13, 15, 12, 10], r: [2, 3], p: pk(2, "arcana history investigation medicine nature perception sleightOfHand"), arm: "lme", mar: "", fer: "ferramentas de ladrão, de funileiro e uma de artesão",
    kit: ["Studded Leather Armor", 0, ["Dagger"], "ferramentas de ladrão, ferramentas de funileiro, pacote de masmorra, 16 PO"], mag: [3, 2, 4, 3, 0, "A"],
    f: [["Funilaria mágica", "Cria um pequeno objeto mundano com magia, que some no próximo descanso longo."], ["Replicar item mágico", "Conhece quatro planos e mantém até dois itens mágicos ativos. Escolha com o mestre."]] },
  Barbarian: { d: 12, at: [15, 13, 14, 10, 12, 8], r: [0, 2], p: pk(2, "animalHandling athletics intimidation nature perception survival"), arm: "lme", mar: "*", mae: 2,
    kit: ["", 0, ["Greataxe", "Handaxe"], "quatro machadinhas, pacote de aventureiro, 15 PO"], extra: 1,
    f: [["Fúria", "Ação bônus. Resistência a dano de armas, +2 no dano com Força e vantagem em testes de Força. Volta 1 uso no descanso curto.", ["rages", "3", "longRest", "Rages"]], ["Defesa sem armadura", "Sem armadura, a CA é 10 + Destreza + Constituição. Pode usar escudo."], ["Ataque descuidado", "Vantagem nos ataques de Força do turno, mas atacam você com vantagem."], ["Sentido de perigo", "Vantagem em resistências de Destreza."], ["Conhecimento primitivo", "Uma perícia a mais. Em fúria, usa Força em algumas perícias."]] },
  Bard: { d: 8, at: [8, 14, 12, 13, 10, 15], r: [1, 5], p: pk(3, "*"), arm: "l", mar: "", fer: "três instrumentos musicais", esp: 2,
    kit: ["Leather Armor", 0, ["Dagger"], "duas adagas, instrumento musical, pacote de artista, 19 PO"], mag: [5, 2, 6, 4, 2, "B"],
    f: [["Inspiração de bardo", "Ação bônus: um aliado ganha 1d6 para somar em um teste, ataque ou resistência.", ["bardicInspiration", "max(1, charisma.modifier)", "longRest", "Bardic Inspiration"]], ["Pau para toda obra", "Soma metade do bônus de proficiência (+1) nas perícias em que não é proficiente."], ["Especialização", "Dobra a proficiência em duas perícias."]] },
  Warlock: { d: 8, at: [8, 14, 13, 12, 10, 15], r: [4, 5], p: pk(2, "arcana deception history intimidation investigation nature religion"), arm: "l", mar: "",
    kit: ["Leather Armor", 0, ["Sickle", "Dagger"], "duas adagas, orbe (foco arcano), livro de ocultismo, pacote de estudioso, 15 PO"], mag: [5, 2, 4, 0, 2, "W"],
    f: [["Magia de pacto", "Tem 2 espaços de 2º círculo, que voltam no descanso curto."], ["Invocações místicas", "Escolha três com o mestre. Pacto da Lâmina, da Corrente e do Tomo contam como invocação."], ["Astúcia mágica", "Uma vez por dia, em 1 minuto, recupera um espaço de pacto.", ["magicalCunning", "1", "longRest", "Magical Cunning"]]] },
  Cleric: { d: 8, at: [14, 8, 13, 10, 15, 12], r: [4, 5], p: pk(2, "history insight medicine persuasion religion"), arm: "lme", mar: "",
    kit: ["Chain Shirt", 1, ["Mace"], "símbolo sagrado, pacote de sacerdote, 7 PO"], mag: [4, 3, 6, 4, 2, "C"], ordem: ["Protetor", "Taumaturgo"],
    f: [["Canalizar Divindade", "Centelha Divina (1d8 + Sabedoria de cura ou dano a até 9 m) ou Expulsar Mortos-Vivos. O descanso curto devolve 1 uso.", ["channelDivinity", "2", "longRest", "Channel Divinity"]]] },
  Druid: { d: 8, at: [8, 12, 14, 13, 15, 10], r: [3, 4], p: pk(2, "arcana animalHandling insight medicine nature perception religion survival"), arm: "le", mar: "", fer: "kit de herbalismo",
    kit: ["Leather Armor", 1, ["Sickle", "Quarterstaff"], "bordão (foco druídico), pacote de aventureiro, kit de herbalismo, 9 PO"], mag: [4, 2, 6, 4, 2, "D"], ordem: ["Protetor", "Mágico"],
    f: [["Druídico", "Conhece a língua secreta dos druidas e sempre tem Falar com Animais preparada."], ["Forma selvagem", "Ação bônus: vira um animal que já conhece. O descanso curto devolve 1 uso.", ["wildShape", "2", "longRest", "Wild Shape"]], ["Companheiro selvagem", "Gasta uma forma selvagem ou um espaço para conjurar Convocar Familiar."]] },
  Sorcerer: { d: 6, at: [10, 13, 14, 8, 12, 15], r: [2, 5], p: pk(2, "arcana deception insight intimidation persuasion religion"), arm: "", mar: "",
    kit: ["", 0, ["Spear", "Dagger"], "duas adagas, cristal (foco arcano), pacote de masmorra, 28 PO"], mag: [5, 4, 6, 4, 2, "S"],
    f: [["Feitiçaria inata", "Ação bônus, 1 minuto: +1 na CD das magias e vantagem nos ataques de magia.", ["innateSorcery", "2", "longRest", "Innate Sorcery"]], ["Pontos de feitiçaria", "Servem para criar espaços de magia e usar metamagia.", ["sorceryPoints", "3", "longRest", "Sorcery Points"]], ["Metamagia", "Escolha duas opções, como magia acelerada, gêmea ou sutil."]] },
  Fighter: { d: 10, at: [15, 14, 13, 8, 10, 12], r: [0, 2], p: pk(2, "acrobatics animalHandling athletics history insight intimidation persuasion perception survival"), arm: "lmpe", mar: "*", mae: 3, estilo: 1,
    kit: ["Chain Mail", 0, ["Greatsword", "Flail", "Javelin"], "oito azagaias, pacote de masmorra, 4 PO"],
    f: [["Segundo fôlego", "Ação bônus: cura 1d10 + 3. O descanso curto devolve 1 uso.", ["secondWind", "2", "longRest", "Second Wind"]], ["Surto de ação", "Uma ação a mais no turno, menos para magia.", ["actionSurge", "1", "shortRest", "Action Surge"]], ["Mente tática", "Ao falhar em um teste de atributo, gasta um Segundo Fôlego para somar 1d10."]] },
  Rogue: { d: 8, at: [12, 15, 13, 14, 10, 8], r: [1, 3], p: pk(4, "acrobatics athletics deception insight intimidation investigation perception persuasion sleightOfHand stealth"), arm: "l", mar: "la", fer: "ferramentas de ladrão", mae: 2, esp: 2,
    kit: ["Leather Armor", 0, ["Shortsword", "Shortbow", "Dagger"], "duas adagas, 20 flechas, aljava, ferramentas de ladrão, pacote de assaltante, 8 PO"],
    f: [["Ataque furtivo", "Uma vez por turno, +2d6 de dano com arma de acuidade ou à distância, se tiver vantagem ou um aliado ao lado do alvo."], ["Especialização", "Dobra a proficiência em duas perícias."], ["Ação ardilosa", "Ação bônus para correr, desengajar ou se esconder."], ["Mira firme", "Ação bônus: vantagem no próximo ataque, se não tiver andado no turno."], ["Gíria de ladrão", "Conhece os sinais secretos do crime e mais um idioma."]] },
  Wizard: { d: 6, at: [8, 12, 13, 15, 14, 10], r: [3, 4], p: pk(2, "arcana history insight investigation medicine nature religion"), arm: "", mar: "", esp: 1,
    kit: ["", 0, ["Quarterstaff", "Dagger"], "duas adagas, bordão (foco arcano), manto, livro de magias, pacote de estudioso, 5 PO"], mag: [3, 3, 6, 4, 2, "Z"],
    f: [["Livro de magias", "Guarda dez magias. Prepare seis a cada descanso longo e conjure rituais direto do livro."], ["Recuperação arcana", "Uma vez por dia, no descanso curto, recupera espaços que somem até 2 círculos.", ["arcaneRecovery", "1", "longRest", "Arcane Recovery"]], ["Erudito", "Dobra a proficiência em uma perícia de estudo."]] },
  Monk: { d: 8, at: [12, 15, 13, 10, 14, 8], r: [0, 1], p: pk(2, "acrobatics athletics history insight religion stealth"), arm: "", mar: "l", fer: "uma de artesão ou um instrumento musical",
    kit: ["", 0, ["Spear", "Dagger"], "cinco adagas, ferramenta ou instrumento, pacote de aventureiro, 11 PO"],
    f: [["Artes marciais", "Usa Destreza em socos e armas de monge, com dado 1d6. Soco extra com ação bônus."], ["Defesa sem armadura", "Sem armadura nem escudo, a CA é 10 + Destreza + Sabedoria."], ["Pontos de foco", "Rajada de golpes, defesa paciente ou passo do vento.", ["focusPoints", "3", "shortRest", "Focus Points"]], ["Metabolismo sobrenatural", "Uma vez por dia, ao rolar iniciativa, recupera todo o foco e cura 1d6 + 3.", ["uncannyMetabolism", "1", "longRest", "Uncanny Metabolism"]], ["Defletir ataques", "Reação: reduz o dano de um ataque em 1d10 + Destreza + 3."]] },
  Paladin: { d: 10, at: [15, 10, 13, 8, 12, 14], r: [4, 5], p: pk(2, "athletics insight intimidation medicine persuasion religion"), arm: "lmpe", mar: "*", mae: 2, estilo: 1,
    kit: ["Chain Mail", 1, ["Longsword", "Javelin"], "seis azagaias, símbolo sagrado, pacote de sacerdote, 9 PO"], mag: [5, 0, 4, 3, 0, "P"],
    f: [["Mãos consagradas", "Ação bônus: reserva de 15 pontos de cura. Por 5 pontos, remove envenenado.", ["layOnHands", "15", "longRest", "Lay on Hands"]], ["Destruição do paladino", "Sempre tem Destruição Divina preparada: 2d8 radiante extra ao acertar. Uma vez por dia, sem gastar espaço."], ["Canalizar Divindade", "Sentido Divino ou o poder do seu juramento. O descanso curto devolve 1 uso.", ["channelDivinity", "2", "longRest", "Channel Divinity"]]] },
  Ranger: { d: 10, at: [12, 15, 13, 8, 14, 10], r: [0, 1], p: pk(3, "animalHandling athletics insight investigation nature perception stealth survival"), arm: "lme", mar: "*", mae: 2, estilo: 1, esp: 1,
    kit: ["Studded Leather Armor", 0, ["Scimitar", "Shortsword", "Longbow"], "20 flechas, aljava, foco druídico, pacote de aventureiro, 7 PO"], mag: [4, 0, 4, 3, 0, "R"],
    f: [["Inimigo favorito", "Sempre tem Marca do Caçador preparada, e a conjura 2 vezes por dia sem gastar espaço.", ["favoredEnemy", "2", "longRest", "Favored Enemy"]], ["Explorador hábil", "Dobra a proficiência em uma perícia e sabe mais dois idiomas."]] },
};
const TERCO = { "Eldritch Knight": [3, 2, 3, 2, 0, "Z"], "Arcane Trickster": [3, 3, 3, 2, 0, "Z"] };

// Multiclasse. f: nível de cada poder de REGRAS[x].f; mag: [truques, preparadas] nos níveis 1 e 2; esp: especializações nos níveis 1 e 2;
// rec: total do recurso nos níveis 1 e 2; txt: texto do poder nos níveis 1 e 2; mc: o que a classe dá a quem entra nela depois; req: atributos com 13
const POR_NIVEL = {
  Artificer: { f: [1, 2], mag: [[2, 2], [2, 3]], meio: 1, mc: { arm: "lme" }, req: [3] },
  Barbarian: { f: [1, 1, 2, 2, 3], rec: { rages: [2, 2] }, mc: { arm: "e", mar: "*" }, req: [0] },
  Bard: { f: [1, 2, 2], mag: [[2, 4], [2, 5]], esp: [0, 2], mc: { arm: "l", per: 1 }, req: [5] },
  Warlock: { f: [1, 1, 2], mag: [[2, 2], [2, 3]], pacto: [1, 2], mc: { arm: "l" }, req: [5],
    txt: { "Magia de pacto": ["Tem 1 espaço de 1º círculo, que volta no descanso curto.", "Tem 2 espaços de 1º círculo, que voltam no descanso curto."], "Invocações místicas": ["Escolha uma com o mestre."] } },
  Cleric: { f: [2], mag: [[3, 4], [3, 5]], mc: { arm: "lme" }, req: [4] },
  Druid: { f: [1, 2, 2], mag: [[2, 4], [2, 5]], mc: { arm: "le" }, req: [4] },
  Sorcerer: { f: [1, 2, 2], mag: [[4, 2], [4, 4]], rec: { sorceryPoints: [0, 2] }, req: [5] },
  Fighter: { f: [1, 2, 2], estilo: 1, mc: { arm: "lme", mar: "*" }, req: [0, 1], ou: 1,
    txt: { "Segundo fôlego": ["Ação bônus: cura 1d10 + 1. O descanso curto devolve 1 uso.", "Ação bônus: cura 1d10 + 2. O descanso curto devolve 1 uso."] } },
  Rogue: { f: [1, 1, 2, 3, 1], esp: [2, 2], mc: { arm: "l", per: 1 }, req: [1],
    txt: { "Ataque furtivo": Array(2).fill("Uma vez por turno, +1d6 de dano com arma de acuidade ou à distância, se tiver vantagem ou um aliado ao lado do alvo.") } },
  Wizard: { f: [1, 1, 2], mag: [[3, 4], [3, 5]], esp: [0, 1], req: [3],
    txt: { "Livro de magias": ["Guarda seis magias. Prepare quatro a cada descanso longo e conjure rituais direto do livro.", "Guarda oito magias. Prepare cinco a cada descanso longo e conjure rituais direto do livro."], "Recuperação arcana": Array(2).fill("Uma vez por dia, no descanso curto, recupera um espaço de 1º círculo.") } },
  Monk: { f: [1, 1, 2, 2, 3], rec: { focusPoints: [0, 2] }, req: [1, 4], txt: { "Metabolismo sobrenatural": [, "Uma vez por dia, ao rolar iniciativa, recupera todo o foco e cura 1d6 + 2."] } },
  Paladin: { f: [1, 2, 3], mag: [[0, 2], [0, 3]], meio: 1, estilo: 2, rec: { layOnHands: [5, 10] }, mc: { arm: "lme", mar: "*" }, req: [0, 5],
    txt: { "Mãos consagradas": ["Ação bônus: reserva de 5 pontos de cura. Por 5 pontos, remove envenenado.", "Ação bônus: reserva de 10 pontos de cura. Por 5 pontos, remove envenenado."] } },
  Ranger: { f: [1, 2], mag: [[0, 2], [0, 3]], meio: 1, estilo: 2, esp: [0, 1], mc: { arm: "lme", mar: "*", per: 1 }, req: [1, 4] },
};
/** Níveis por classe, com a primeira classe na frente. */
function niveisDe(e) {
  const n = {};
  for (const cl of [e.classe, ...[0, 1].map((i) => (REGRAS[(e.multi || [])[i]] ? e.multi[i] : e.classe))]) n[cl] = (n[cl] || 0) + 1;
  return n;
}
/** Regra da combinação de classes, no mesmo formato de REGRAS. */
function regraMulti(niveis) {
  const [p] = Object.keys(niveis), P = REGRAS[p];
  const c = { ...P, f: [], mae: 0, esp: 0, estilo: 0, ordem: undefined, extra: 0, mag: undefined };
  for (const cl of Object.keys(niveis)) {
    const R = REGRAS[cl], N = POR_NIVEL[cl], n = niveis[cl];
    R.f.forEach((f, i) => { if (N.f[i] <= n) c.f.push([f[0], (N.txt && N.txt[f[0]] && N.txt[f[0]][n - 1]) || f[1], f[2] && N.rec && N.rec[f[2][0]] ? [f[2][0], String(N.rec[f[2][0]][n - 1]), ...f[2].slice(2)] : f[2], cl]); });
    c.mae = Math.max(c.mae, R.mae || 0); c.esp += N.esp ? N.esp[n - 1] : 0;
    if (N.estilo && n >= N.estilo) c.estilo = 1;
    if (R.ordem && !c.ordem) c.ordem = R.ordem;
    if (cl !== p && N.mc) { c.arm += N.mc.arm || ""; if (N.mc.mar) c.mar = "*"; c.extra += N.mc.per || 0; }
  }
  c.arm = [...new Set(c.arm)].join("");
  return c;
}

// Raça: v deslocamento em metros, e perícias extras, o opções (nome: efeito)
const RACA = {
  Dwarf: { pv: 1 }, Dragonborn: { t: "Ancestral", o: ["Ácido (negro ou cobre)", "Elétrico (azul ou bronze)", "Fogo (vermelho, ouro ou latão)", "Frio (branco ou prata)", "Veneno (verde)"] },
  Elf: { e: 1, el: ["insight", "perception", "survival"], t: "Linhagem", o: ["Alto elfo", "Elfo da floresta", "Drow"] }, Gnome: { t: "Linhagem", o: ["Gnomo da floresta", "Gnomo das rochas"] },
  Goliath: { v: 10.5, t: "Herança", o: ["Nuvem", "Fogo", "Gelo", "Colina", "Pedra", "Tempestade"] }, Human: { e: 1, tal: 1 }, Tiefling: { t: "Legado", o: ["Abissal", "Ctônico", "Infernal"] },
  Changeling: { e: 2, el: ["deception", "insight", "intimidation", "performance", "persuasion"] }, Kalashtar: { e: 1 }, Khoravar: { e: 1 }, Warforged: { e: 1, ca: 1 },
  Shifter: { e: 1, el: ["acrobatics", "athletics", "intimidation", "survival"], t: "Tipo", o: ["Couro", "Presas", "Velocidade", "Caçador"] }, Dhampir: { v: 10.5 }, Lupin: { e: 1, el: ["perception", "stealth", "survival"] }, Reborn: { e: 1 },
  "Lorwyn Changeling": { e: 1, el: ["deception", "performance"] }, "Lorwyn-Shadowmoor Elf": { e: 1, el: ["insight", "perception", "survival"], t: "Linhagem", o: ["Lorwyn", "Shadowmoor"] },
  Bariaur: { v: 10.5, e: 1, el: ["animalHandling", "arcana", "nature", "survival"] }, Draenei: { t: "Linhagem", o: ["Draenei", "Krokul", "Forjado a Luz", "Man’ari"] },
  Haranir: { fixas: ["nature", "survival"] }, Tauren: { t: "Linhagem", o: ["Mulgore", "Alta Montanha", "Taunka"] }, Troll: { t: "Linhagem", o: ["Amani", "Lançanegra", "Zandalari"] },
  "Half-Elf": { e: 2 }, "Half-Orc": { fixas: ["intimidation"] }, Bugbear: { fixas: ["stealth"] }, Centaur: { v: 12, e: 1, el: ["animalHandling", "medicine", "nature", "survival"] },
  Eladrin: { fixas: ["perception"], t: "Estação", o: ["Outono", "Inverno", "Primavera", "Verão"] }, "Sea Elf": { fixas: ["perception"] }, Genasi: { t: "Elemento", o: ["Ar", "Terra", "Fogo", "Água"] },
  Harengon: { fixas: ["perception"] }, Kenku: { e: 2 }, Lizardfolk: { nat: [13, 1], e: 2, el: ["animalHandling", "medicine", "nature", "perception", "stealth", "survival"] },
  Satyr: { v: 10.5, fixas: ["performance", "persuasion"] }, "Shadar-kai": { fixas: ["perception"] }, Tabaxi: { fixas: ["perception", "stealth"] },
  Tortle: { casco: 17, e: 1, el: ["animalHandling", "medicine", "nature", "perception", "stealth", "survival"] }, "Astral Elf": { fixas: ["perception"] }, Autognome: { nat: [13, 1] }, "Thri-kreen": { nat: [13, 1] },
  "Pallid Elf, Lotusden Halfling": { t: "Qual dos dois", o: ["Elfo pálido", "Halfling Lotusden"] }, "Dragonborn (Fizban)": { t: "Tipo", o: ["Cromático", "Metálico", "De gema"] },
  Grung: { v: 7.5, fixas: ["perception"] }, Kender: { e: 1, el: ["insight", "investigation", "sleightOfHand", "stealth", "survival"] }, Leonin: { v: 10.5, e: 1, el: ["athletics", "intimidation", "perception", "survival"] },
  Locathah: { nat: [12, 1], fixas: ["athletics", "perception"] }, Loxodon: { nat: [12, 2] }, Owlin: { fixas: ["stealth"] }, Vedalken: { e: 1 }, Verdan: { fixas: ["persuasion"] },
};

const mod = (n) => Math.floor((n - 10) / 2);
const sinal = (n) => (n >= 0 ? "+" + n : "−" + -n);
const acha = (l, en) => l.find((x) => x.en === en);

function escolhasVazias() {
  return { v: 1, nome: "", jogador: "", classe: "Fighter", sub: "", ordem: "", estilo: "", bg: "Soldier", bgNome: "", bgPer: [], talento: "", talento2: "", multi: [], mc: {}, raca: "Human", opcao: "", base: [...REGRAS.Fighter.at], bonus: [0, 0, 0, 0, 0, 0], pericias: [], extras: [], esp: [], armadura: "Chain Mail", escudo: false, armas: [...REGRAS.Fighter.kit[2]], truques: [], magias: [], idiomas: ["", ""], itemMagico: "", equipamento: REGRAS.Fighter.kit[3], historia: "" };
}

/** Faz todas as contas da ficha a partir das escolhas. */
function calcular(e) {
  const niveis = niveisDe(e), ordemCl = Object.keys(niveis), multi = ordemCl.length > 1, tem = (cl, n = 1) => (niveis[cl] || 0) >= n;
  const c = multi ? regraMulti(niveis) : REGRAS[e.classe], C = acha(CLASSES, e.classe), r = acha(RACAS, e.raca), rx = RACA[e.raca] || {};
  const clOrdem = ordemCl.find((x) => REGRAS[x].ordem), eSub = multi ? "" : e.sub;
  const titulo = multi ? ordemCl.map((x) => `${acha(CLASSES, x).n} ${niveis[x]}`).join(" / ") : `${C.n} 3`;
  const antigo = e.bg === "antigo";
  const bg = antigo ? { n: e.bgNome || "Background antigo", p: e.bgPer.map((k) => PER.find((x) => x[0] === k)[1]), f: "a do livro", t: "" } : acha(BACKGROUNDS, e.bg);
  const talLivre = antigo || / ou |^um /.test(bg.t);
  const talBg = talLivre ? e.talento : bg.t;
  const talentos = [talBg, rx.tal && e.talento2].filter(Boolean);
  const temTal = (n) => talentos.some((t) => t.startsWith(n));
  const at = e.base.map((b, i) => Math.min(20, b + (e.bonus[i] || 0))), m = at.map(mod);
  const bgSk = bg.p.map((n) => PER.find((x) => x[1] === n)?.[0]).filter(Boolean);
  const fixas = [...bgSk, ...(rx.fixas || [])];
  const repetidas = bgSk.length - new Set(bgSk).size;
  const nExtra = (rx.e || 0) + (c.extra || 0) + 3 * talentos.filter((t) => t === "Habilidoso").length + repetidas;
  const prof = new Set([...fixas, ...e.pericias, ...e.extras]);
  const taum = e.ordem === "Taumaturgo" || e.ordem === "Mágico";
  const per = PER.map(([k, n, a]) => {
    const p = prof.has(k), x = p && e.esp.includes(k);
    let v = m[a] + (x ? 2 * BP : p ? BP : tem("Bard", 2) ? 1 : 0);
    if (taum && (clOrdem === "Cleric" ? ["arcana", "religion"] : ["arcana", "nature"]).includes(k)) v += Math.max(1, m[4]);
    return { k, n, a, p, x, v };
  });
  const arm = ARMADURAS.find((a) => a[1] === e.armadura) || ARMADURAS[0];
  const arms = c.arm + (e.ordem === "Protetor" ? (clOrdem === "Cleric" ? "p" : "m") : "");
  const mar = e.ordem === "Protetor" ? "*" : c.mar;
  const semArm = !arm[1];
  let ca = arm[2] + Math.min(arm[3], m[1]), caF = "10 + dexterity.modifier";
  if (semArm) {
    const op = [[10 + m[1], caF]];
    if (tem("Barbarian")) op.push([10 + m[1] + m[2], "10 + dexterity.modifier + constitution.modifier"]);
    if (tem("Monk") && !e.escudo) op.push([10 + m[1] + m[4], "10 + dexterity.modifier + wisdom.modifier"]);
    if ((e.classe === "Sorcerer" && eSub === "Draconic") || (e.classe === "Bard" && eSub === "Dance" && !e.escudo)) op.push([10 + m[1] + m[5], "10 + dexterity.modifier + charisma.modifier"]);
    if (rx.casco) op.push([rx.casco, String(rx.casco)]);
    if (rx.nat) op.push([rx.nat[0] + m[rx.nat[1]], `${rx.nat[0]} + ${ATR[rx.nat[1]][0]}.modifier`]);
    [ca, caF] = op.sort((a, b) => b[0] - a[0])[0];
  }
  const caMais = (e.estilo === "Defesa" && !semArm ? 1 : 0) + (rx.ca || 0);
  ca += (e.escudo ? 2 : 0) + caMais;
  const media = c.d / 2 + 1;
  const pvMais = (rx.pv || 0) + (temTal("Vigoroso") ? 2 : 0) + (e.classe === "Sorcerer" && eSub === "Draconic" ? 1 : 0);
  // dado de cada nível: o primeiro é cheio, os outros valem a média do dado da classe daquele nível
  const dados = ordemCl.flatMap((cl) => Array(niveis[cl]).fill(cl)).map((cl, i) => [cl, i ? REGRAS[cl].d / 2 + 1 : REGRAS[cl].d]);
  const pv = dados.reduce((s, [, d]) => s + Math.max(1, d + m[2]), 0) + 3 * pvMais;
  let vel = rx.v || 9;
  if (e.opcao === "Elfo da floresta" || (e.raca === "Genasi" && e.opcao === "Ar")) vel = 10.5;
  if (tem("Monk", 2) && semArm && !e.escudo) vel += 3;
  if (arm[5] && at[0] < arm[5]) vel -= 3;
  if (temTal("Anatomia Transmutada") || temTal("Marca da Passagem")) vel += 1.5;
  const ini = m[1] + (temTal("Alerta") ? BP : 0);
  const armas = e.armas.map((en) => acha(ARMAS, en)).filter(Boolean).map((w) => {
    const tem = (x) => w.pr.includes(x), dist = tem("t"), monge = tem("Monk") && !dist && (!tem("m") || tem("l"));
    const i = dist ? 1 : (tem("a") || monge) && m[1] > m[0] ? 1 : 0;
    const p = !tem("m") || mar === "*" || (mar && [...mar].some(tem));
    const danoMais = (e.estilo === "Duelo" && !dist && !tem("d") ? 2 : 0) + (e.estilo === "Combate com Arremesso" && tem("r") ? 2 : 0);
    const atkMais = e.estilo === "Arquearia" && dist ? 2 : 0;
    const dado = monge && w.dado === "1d4" ? "1d6" : w.dado;
    return { ...w, dado, i, p, atkMais, danoMais, atk: m[i] + (p ? BP : 0) + atkMais, dano: dado + (m[i] + danoMais ? " " + sinal(m[i] + danoMais).replace(/([+−])/, "$1 ") : "") };
  });
  if (tem("Monk") || e.estilo === "Combate Desarmado" || temTal("Brigão de Taverna")) {
    const i = tem("Monk") && m[1] > m[0] ? 1 : 0, dado = tem("Monk") || e.estilo === "Combate Desarmado" ? "1d6" : "1d4";
    armas.push({ n: "Soco", en: "Unarmed Strike", dado, tipo: "e", pr: "", mae: "", i, p: true, atkMais: 0, danoMais: 0, atk: m[i] + BP, dano: dado + (m[i] ? " " + sinal(m[i]).replace(/([+−])/, "$1 ") : "") });
  }
  // uma lista de magias por classe conjuradora
  const listas = [];
  for (const cl of ordemCl) {
    const R = REGRAS[cl], N = POR_NIVEL[cl], mg = multi ? N.mag && R.mag && [R.mag[0], ...N.mag[niveis[cl] - 1], 0, 0, R.mag[5]] : R.mag || TERCO[e.sub];
    if (!mg) continue;
    const sel = multi ? { t: ((e.mc || {})[cl] || {}).t || [], m: ((e.mc || {})[cl] || {}).m || [] } : { t: e.truques, m: e.magias };
    listas.push({ cl, n: acha(CLASSES, cl).n, a: mg[0], truques: mg[1] + (taum && (!multi || cl === clOrdem) ? 1 : 0), prep: mg[2], letra: mg[5], max: !multi && mg[4] ? 2 : 1, cd: 8 + BP + m[mg[0]], atk: BP + m[mg[0]], sel, esp1: mg[3], esp2: mg[4] });
  }
  let esp1 = listas[0] ? listas[0].esp1 : 0, esp2 = listas[0] ? listas[0].esp2 : 0, pacto = !multi && e.classe === "Warlock" ? [2, 2] : null;
  if (multi) {
    const con = listas.filter((l) => l.cl !== "Warlock"), nc = con.reduce((s, l) => s + (POR_NIVEL[l.cl].meio ? Math.ceil(niveis[l.cl] / 2) : niveis[l.cl]), 0);
    [esp1, esp2] = con.length === 1 ? [POR_NIVEL[con[0].cl].meio || niveis[con[0].cl] === 1 ? 2 : 3, 0] : [[0, 0], [2, 0], [3, 0], [4, 2]][nc];
    pacto = tem("Warlock") ? [POR_NIVEL.Warlock.pacto[niveis.Warlock - 1], 1] : null;
  }
  const magia = listas[0] && { ...listas[0], esp1, esp2 };
  const sub = multi ? undefined : C.sub.find((s) => s[1] === e.sub) || C.ant.find((s) => s[1] === e.sub);
  const tal = talentos.map((t) => { const d = TALENTOS.find((x) => t.startsWith(x.n)); return { n: t, d: d ? d.d : "" }; });
  // avisos do que falta ou não fecha
  const av = [];
  const soma = e.bonus.reduce((a, b) => a + b, 0), forma = [...e.bonus].filter(Boolean).sort().join("");
  const falta = (tem, quer, um, muitos, passo) => { if (tem < quer) av.push([passo, `Falta escolher ${quer - tem} ${quer - tem > 1 ? muitos : um}`]); else if (tem > quer) av.push([passo, `Tire ${tem - quer} ${tem - quer > 1 ? muitos : um}`]); };
  if (!e.nome.trim()) av.push(["fim", "Falta o nome do personagem"]);
  if (!multi && !e.sub) av.push(["classe", "Falta a subclasse"]);
  if (multi) for (const cl of ordemCl) { const N = POR_NIVEL[cl], ok = N.ou ? N.req.some((i) => at[i] >= 13) : N.req.every((i) => at[i] >= 13); if (!ok) av.push(["atributos", `Multiclasse com ${acha(CLASSES, cl).n} pede 13 em ${N.req.map((i) => ATR[i][1]).join(N.ou ? " ou " : " e ")}`]); }
  if (c.ordem && !e.ordem) av.push(["classe", "Falta a ordem"]);
  if (c.estilo && !e.estilo) av.push(["classe", "Falta o estilo de luta"]);
  if (talLivre && !e.talento) av.push(["bg", "Falta o talento"]);
  if (antigo && !e.bgNome.trim()) av.push(["bg", "Falta o nome do background"]);
  if (antigo) falta(e.bgPer.length, 2, "perícia do background", "perícias do background", "bg");
  if (rx.o && !e.opcao) av.push(["raca", `Falta escolher: ${rx.t.toLowerCase()}`]);
  if (rx.tal && !e.talento2) av.push(["raca", "Falta o talento extra do humano"]);
  if (!(soma === 3 && (forma === "12" || forma === "111"))) av.push(["atributos", "Distribua o bônus: +2 e +1, ou +1 em três"]);
  falta(e.pericias.length, c.p[0], "perícia da classe", "perícias da classe", "pericias");
  falta(e.extras.length, nExtra, "perícia extra", "perícias extras", "pericias");
  if (c.esp) falta(e.esp.filter((k) => prof.has(k)).length, c.esp, "especialização", "especializações", "pericias");
  if (arm[4] && !arms.includes(arm[4])) av.push(["equipamento", "A classe não treina essa armadura"]);
  if (e.escudo && !arms.includes("e")) av.push(["equipamento", "A classe não treina escudo"]);
  if (arm[5] && at[0] < arm[5]) av.push(["equipamento", `${arm[0]} pede Força ${arm[5]}: −3 m de deslocamento`]);
  for (const l of listas) { const de = multi ? ` de ${l.n.toLowerCase()}` : ""; falta(l.sel.t.length, l.truques, "truque" + de, "truques" + de, "magias"); falta(l.sel.m.length, l.prep, "magia" + de, "magias" + de, "magias"); }
  return { c, C, niveis, ordemCl, multi, titulo, clOrdem, listas, esp1, esp2, pacto, dados, r, rx, bg, antigo, talLivre, tal, talentos, at, m, fixas, nExtra, prof, per, arm, arms, mar, semArm, ca, caF, caMais, media, pv, pvMais, vel, ini, armas, magia, sub, taum, av, res: m.map((x, i) => x + (c.r.includes(i) ? BP : 0)), passiva: 10 + per.find((x) => x.k === "perception").v };
}
