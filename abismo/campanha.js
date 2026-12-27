// Dados de campanha da Mesa do Mestre para Fora do Abismo.
// O site é público: aqui só entram nomes e números de regra, nunca fichas nem textos do livro.

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); // comum.js importa este arquivo

/** Onde cada parte da Jornada fica nos metadados da sala. */
export const CHAVES_JORNADA = { viagem: "mesa-abismo/viagem", pers: "mesa-abismo/perseguicao", loucura: "mesa-abismo/loucura", comp: "mesa-abismo/companheiros" };

/** Fichas do SRD que aparecem na campanha (filtro "Abismo"). */
export const SRD_ABISMO = new Set([
  "aboleth", "acolyte", "adult-red-dragon", "animated-armor", "archmage", "assassin", "awakened-tree", "balor", "bandit", "bandit-captain", "basilisk",
  "behir", "black-pudding", "brown-bear", "bugbear", "bulette", "chuul", "cloaker", "commoner", "cult-fanatic", "cultist", "darkmantle",
  "death-dog", "deep-gnome-svirfneblin", "dretch", "drider", "drow", "druid", "duergar", "dust-mephit", "earth-elemental", "ettin",
  "fire-elemental", "gargoyle", "gelatinous-cube", "ghast", "ghost", "ghoul", "giant-badger", "giant-bat", "giant-centipede",
  "giant-fire-beetle", "giant-lizard", "giant-octopus", "giant-rat", "giant-spider", "giant-wolf-spider", "gibbering-mouther", "glabrezu",
  "gnoll", "goblin", "gray-ooze", "green-hag", "grick", "grimlock", "hezrou", "hobgoblin", "hyena", "knight", "kobold", "mage", "magmin", "marilith",
  "medusa", "merrow", "mimic", "minotaur", "mummy", "nalfeshnee", "noble", "ochre-jelly", "ogre", "orc", "otyugh", "phase-spider", "polar-bear", "priest",
  "purple-worm", "quasit", "quipper", "roper", "rust-monster", "salamander", "scout", "shadow", "shrieker", "skeleton", "specter", "spider",
  "spirit-naga", "spy", "stirge", "stone-giant", "stone-golem", "succubus-incubus", "swarm-of-bats", "swarm-of-insects",
  "swarm-of-centipedes", "swarm-of-quippers", "swarm-of-rats", "swarm-of-spiders", "thug", "troll", "veteran", "violet-fungus", "vrock",
  "wererat-human", "wererat-hybrid", "wererat-rat", "wight", "wraith", "xorn", "zombie",
]);

/** Criaturas da campanha fora do SRD 5.1. O nome em português é igual ao do arquivo do token, para a ligação ser automática. */
export const FORA_DO_SRD = [
  ["Barlgura"], ["Chasme"], ["Goristro"], ["Yochlol"], ["Demônio das Sombras", "Shadow Demon"],
  ["Guerreiro de Elite Drow", "Drow Elite Warrior"], ["Mago Drow", "Drow Mage"], ["Sacerdotisa Drow", "Drow Priestess of Lolth"],
  ["Quaggoth"], ["Quaggoth Thonot"], ["Derro"], ["Derro Sábio", "Derro Savant"],
  ["Kuo-toa"], ["Kuo-toa Chicote", "Kuo-toa Whip"], ["Kuo-toa Arquissacerdote", "Kuo-toa Archpriest"],
  ["Broto Miconídeo", "Myconid Sprout"], ["Miconídeo adulto", "Myconid Adult"], ["Soberano Miconídeo", "Myconid Sovereign"],
  ["Troglodita", "Troglodyte"], ["Horror de Gancho", "Hook Horror"], ["Perfurador", "Piercer"], ["Ixitxachitl"],
  ["Observador", "Beholder"], ["Espectador", "Spectator"], ["Devorador de Mentes", "Mind Flayer"], ["Devorador de Intelecto", "Intellect Devourer"],
  ["Flumph"], ["Galeb Duhr"], ["Grell"], ["Nothic"], ["Orog"], ["Verme da Carniça", "Carrion Crawler"], ["Anomalia da Água", "Water Weird"], ["Serpente de Fogo", "Fire Snake"],
  ["Baphomet"], ["Demogorgon"], ["Fraz-Urb'luu"], ["Graz'zt"], ["Juiblex"], ["Orcus"], ["Yeenoghu"], ["Zuggtmoy"],
].map(([pt, en]) => ({ pt, en: en || pt }));

/** Criaturas do suplemento OotA Expanded que têm token (nome igual ao do arquivo). */
export const EXPANDED = `Abyssal Ghoul Gatherer|Abyssal Ghoul|Agarat|Alvarez|Anguillian Chief|Anguillian|Aspect of Juiblex|Avolakia|Baphitaur|Blue Ring Octopus|Brain Golem|Brak Twan|Brass Minotaur|Bronze Serpent|Caligrosto|Caller in Darkness|Carapace Fungus|Carnevus|Casurua|Cavvekan|Cerebrilith|Charnal Hound|Choleric Imp|Colchiln|Crypt Thing|Dagon|Demon Drake|Destrachan|Doresain|Dread Harpoon Spider|Drowned|Dwarf Ancestor|Elghonn|Ferrolith|Fire Troll|Gadacro|Ghaunadan|Ghoul War Machine|Ghour|Gloura Songstress|Goop Ghoul|Gray Troll|Gresil|Haagenti|Haures|Hullathoin|Imaskari Archmage|Imaskari Lord Enactor|Inferno Spider|Jovoc|Kostchtchie|Lissa'aere|Lupercio|Mahataa|Malcanthet|Melancholic Imp|Minwhelgo|Mohrg|Mole Dragon|Mozgriken|Necrophidius|Nifern|Nighthunter|Obox-ob|Orlath|Pazuzu|Phantom Fungus|Phaze Troll|Phlegmatic Imp|Plaguechanged Ghoul|Plaguechanged Gibberling|Rockhound|Rukarazyll|Sanguine Imp|Sea Wraith|Shadar-Kai Dawnkiller|Shadar-Kai Witch|Shadesteel Golem|Shadestriker|Shadow Ghoul Priest|Shadow Ghoul Royal|Shadow Ghoul|Sharn|Skurcher|Slithermorph|Sonic Mold|Spitting Crawler|Sporebat|Steel Shadow|Thoul|Tojanida|Twill|Tzakandi|Uchuulon|Uridezu|Urophion|Ustilagor|Uzollru|Vathugu|Venom Ooze|Verakia|Visage|Whisper Demon|Whispering Moths|Wingless Wonder|Wraith Spider`
  .split("|").map((n) => ({ pt: n, en: n }));

/** Outros nomes em português para fichas do SRD (a edição brasileira do Manual usa alguns destes). */
export const APELIDOS = {
  "cloaker": ["Mantor"], "darkmantle": ["Manto Negro"], "ochre-jelly": ["Gosma Ocre"], "gray-ooze": ["Limo Cinzento"], "shrieker": ["Guinchador"],
};

/** Token com nome próprio → criatura cuja ficha ele usa. Se a ficha não é do SRD, só liga depois de colada em "Meus". */
export const FICHA_DO_PERSONAGEM = {
  "Buppido": "Derro", "Príncipe Derendil": "Quaggoth", "Eldeth Feldrun": "Batedor", "Jimjar": "Svirfneblin", "Ront": "Orc",
  "Sarith Kzekarit": "Drow", "Shuushar": "Kuo-toa", "Stool": "Broto Miconídeo", "Topsy": "Svirfneblin", "Turvy": "Svirfneblin",
  "Ilvara Mizzrym": "Sacerdotisa Drow", "Asha Vandree": "Sacerdote", "Jorlan Duskryn": "Guerreiro de Elite Drow", "Shoor Vandree": "Guerreiro de Elite Drow",
  "Themberchaud": "Dragão Vermelho Adulto", "Rumpadump": "Broto Miconídeo", "Basidia": "Soberano Miconídeo",
};
const PERSONAGENS = new Map(Object.entries(FICHA_DO_PERSONAGEM).map(([p, c]) => [norm(p), norm(c)]));
/** Nome (normalizado) da criatura cuja ficha o personagem usa, ou null. */
export const criaturaDoPersonagem = (nome) => PERSONAGENS.get(norm(nome)) || null;

/** Lista de quem começa preso com o grupo. Salvo na sala: { n, st, quem, nota, ini?, m? (ficha escolhida), v? (vida sem token) }. */
export const COMPANHEIROS_INICIAIS = ["Buppido", "Derendil", "Eldeth", "Jimjar", "Ront", "Sarith", "Shuushar", "Stool", "Topsy", "Turvy"]
  .map((n) => ({ n, st: "preso", quem: "", nota: "" }));

const palavras = (s) => norm(s).replace(/\.(png|jpe?g|webp|gif)$/, "").split(/[^a-z0-9]+/).filter(Boolean).join(" ");
/** O nome completo contém o nome do companheiro? "Príncipe Derendil" é o "Derendil"; "Stoolig" não é o "Stool". */
export const ehOCompanheiro = (nomeCompleto, companheiro) => !!palavras(companheiro) && ` ${palavras(nomeCompleto)} `.includes(` ${palavras(companheiro)} `);
/** Nome completo e criatura padrão do companheiro, se ele for da aventura. */
export const personagemDoCompanheiro = (n) => Object.entries(FICHA_DO_PERSONAGEM).find(([p]) => ehOCompanheiro(p, n)) || null;
/** O Stool fica fora da iniciativa, a não ser que o mestre marque. */
export const entraNaIniciativa = (c) => c.ini ?? norm(c.n) !== "stool";

// ---------- Loucura (tabelas do SRD 5.1, CC-BY 4.0) ----------
// Cada linha: [até quanto no d100, efeito].

export const LOUCURA = {
  1: { nome: "Curta duração", efeitos: [
    [20, "Fecha-se na própria mente e fica paralisado. Acaba se sofrer qualquer dano."],
    [30, "Fica incapacitado: passa o tempo todo gritando, rindo ou chorando."],
    [40, "Fica amedrontado e usa a ação e o movimento de cada rodada para fugir da fonte do medo."],
    [50, "Balbucia sem parar: não consegue falar normalmente nem conjurar magias."],
    [60, "Usa a ação de cada rodada para atacar a criatura mais próxima."],
    [70, "Tem alucinações vívidas: desvantagem em testes de atributo."],
    [75, "Faz tudo o que mandarem, desde que não seja claramente autodestrutivo."],
    [80, "Sente uma vontade irresistível de comer algo estranho, como terra, limo ou restos."],
    [90, "Fica atordoado."],
    [100, "Cai inconsciente."],
  ] },
  2: { nome: "Longa duração", efeitos: [
    [10, "Repete sem parar uma atividade, como lavar as mãos, tocar em coisas, rezar ou contar moedas."],
    [20, "Tem alucinações vívidas: desvantagem em testes de atributo."],
    [30, "Paranoia extrema: desvantagem em testes de Sabedoria e Carisma."],
    [40, "Sente repulsa intensa por algo (em geral a fonte da loucura), como o efeito de antipatia da magia antipatia/simpatia."],
    [45, "Delírio forte: escolha uma poção. O personagem acredita estar sob o efeito dela."],
    [55, "Apega-se a um amuleto (pessoa ou objeto): desvantagem em ataques, testes e resistências a mais de 9 m dele."],
    [65, "Fica cego (25%) ou surdo (75%)."],
    [75, "Tremores ou tiques: desvantagem em ataques, testes e resistências que usem Força ou Destreza."],
    [85, "Amnésia parcial: sabe quem é e mantém suas habilidades, mas não reconhece ninguém nem lembra do que houve antes da loucura."],
    [90, "Sempre que sofrer dano, faz resistência de Sabedoria CD 15 ou fica 1 minuto como se tivesse falhado contra a magia confusão."],
    [95, "Perde a capacidade de falar."],
    [100, "Cai inconsciente, e nem sacudidas nem dano o acordam."],
  ] },
  3: { nome: "Permanente", efeitos: [
    [15, "“Só bêbado eu continuo são.”"],
    [25, "“O que eu acho é meu.”"],
    [30, "“Tento ficar igual a alguém que conheço: roupas, trejeitos e nome.”"],
    [35, "“Preciso distorcer a verdade, exagerar ou mentir para ser interessante.”"],
    [45, "“Só me importa alcançar meu objetivo; ignoro todo o resto.”"],
    [50, "“É difícil me importar com o que acontece à minha volta.”"],
    [55, "“Não gosto de como as pessoas me julgam o tempo todo.”"],
    [70, "“Sou a pessoa mais esperta, sábia, forte, rápida e bonita que conheço.”"],
    [80, "“Inimigos poderosos me caçam, e os agentes deles me vigiam aonde quer que eu vá.”"],
    [85, "“Só confio em uma pessoa, e só eu consigo ver esse amigo especial.”"],
    [95, "“Não levo nada a sério. Quanto mais grave a situação, mais engraçada ela fica.”"],
    [100, "“Descobri que gosto muito de matar pessoas.”"],
  ] },
};
export const efeitoLoucura = (tabela, d100) => LOUCURA[tabela].efeitos.find(([ate]) => d100 <= ate)[1];

// ---------- Viagem e perseguição ----------

export const RITMOS = {
  rapido: { nome: "Rápido", km: 12, pers: -1, nota: "−5 na Percepção passiva; não dá para forragear" },
  normal: { nome: "Normal", km: 9, pers: 0, nota: "dá para forragear" },
  lento: { nome: "Lento", km: 6, pers: 1, nota: "forrageio melhor ou viagem furtiva" },
};
export const COMIDA_DIA = 0.5; // kg por pessoa
export const AGUA_DIA = 4;     // litros por pessoa
export const PERS_MAX = 5;
export const PERS_INICIO = 4;
export const PERS_TEXTO = ["Rastro perdido", "Muito longe", "Longe", "Perto", "Logo atrás", "Alcançaram o grupo!"];
/** Motivos que mudam a perseguição (o ritmo entra sozinho ao passar o dia). */
export const PERS_MOTIVOS = [
  [-1, "Cobriram os rastros", "Sabedoria (Sobrevivência) CD 16"],
  [-1, "Cruzaram água", "Terreno aquático que esconde o rastro"],
  [-1, "Grupo se dividiu", ""],
  [-1, "Outro motivo", "Armadilha, distração, terreno a favor"],
  [1, "Encontro com criaturas", "A menos que o encontro tenha sido evitado"],
  [1, "Outro motivo", "Barulho, rastro óbvio, terreno contra"],
];
const limite = (n) => Math.max(0, Math.min(PERS_MAX, n));
/** Com o rastro perdido (0), nada sobe sozinho: os drows precisam reencontrar o grupo. */
export const mudarNivel = (nivel, delta) => (nivel === 0 && delta > 0 ? 0 : limite(nivel + delta));

const redondo = (n) => Math.round(n * 10) / 10;
/** Passa um dia: gasta comida e água e, se viajou, aplica o ritmo na perseguição. Não altera os objetos recebidos. */
export function passarDia(viagem, pers, bocas, viajou) {
  const r = RITMOS[viagem.ritmo] || RITMOS.normal;
  const precisaC = bocas * COMIDA_DIA, precisaA = bocas * AGUA_DIA;
  const v = { ...viagem, dia: viagem.dia + 1, km: viagem.km + (viajou ? r.km : 0), comida: redondo(Math.max(0, viagem.comida - precisaC)), agua: redondo(Math.max(0, viagem.agua - precisaA)) };
  const nivel = viajou ? mudarNivel(pers.nivel, r.pers) : pers.nivel;
  const p = nivel === pers.nivel ? pers : { ...pers, nivel, hist: anotar(pers.hist, v.dia, nivel, `ritmo ${r.nome.toLowerCase()}`) };
  const linhas = [`Dia ${v.dia}${viajou ? `: ${r.km} km em ritmo ${r.nome.toLowerCase()}` : ": parados"}.`];
  if (nivel !== pers.nivel) linhas.push(`Perseguição ${pers.nivel} → ${nivel}.`);
  if (viagem.comida < precisaC) linhas.push(`Faltaram ${redondo(precisaC - viagem.comida)} kg de comida.`);
  if (viagem.agua < precisaA) linhas.push(`Faltaram ${redondo(precisaA - viagem.agua)} L de água: confira a exaustão.`);
  return { viagem: v, pers: p, linhas, faltou: viagem.comida < precisaC || viagem.agua < precisaA };
}
export const anotar = (hist, dia, nivel, motivo) => [...(hist || []), { dia, nivel, motivo: motivo.slice(0, 60) }].slice(-6);

/** Falha na resistência: 0→1→2→3 e, no 3, volta para 1 (os efeitos se acumulam). */
export const proximoNivelLoucura = (nv) => (nv >= 3 ? 1 : nv + 1);
