// Lê uma ficha de monstro colada como texto (do livro em PDF, D&D Beyond, 5etools...), em português ou inglês.
import { ATRS, norm, novaChave } from "./comum.js?v=2.1.27";

const ATR_PALAVRA = {
  str: "FOR", strength: "FOR", for: "FOR", forca: "FOR",
  dex: "DES", dexterity: "DES", des: "DES", destreza: "DES",
  con: "CON", constitution: "CON", constituicao: "CON",
  int: "INT", intelligence: "INT", inteligencia: "INT",
  wis: "SAB", wisdom: "SAB", sab: "SAB", sabedoria: "SAB",
  cha: "CAR", charisma: "CAR", car: "CAR", carisma: "CAR",
};
const DANO_EN = {
  acid: "ácido", bludgeoning: "contundente", cold: "frio", fire: "fogo", force: "energia", lightning: "elétrico", necrotic: "necrótico",
  piercing: "perfurante", poison: "veneno", psychic: "psíquico", radiant: "radiante", slashing: "cortante", thunder: "trovejante",
};
const DANO_PT = ["ácido", "contundente", "frio", "fogo", "energia", "elétrico", "necrótico", "perfurante", "veneno", "psíquico", "radiante", "cortante", "trovejante"];

const SECOES = [
  [/^(actions|acoes)$/, "acoes"], [/^(bonus actions|acoes bonus|acoes adicionais)$/, "bonus"],
  [/^(reactions|reacoes)$/, "reacoes"], [/^(legendary actions|acoes lendarias)$/, "lend"],
  [/^(lair actions|acoes de covil)$/, "covil"], [/^(mythic actions|acoes miticas)$/, "lend"],
];

function campo(texto, rotulos) {
  for (const r of rotulos) {
    const m = texto.match(new RegExp(`(?:^|\\n)\\s*${r}\\s*[:]?\\s*([^\\n]+)`, "i"));
    if (m) return m[1].trim();
  }
  return "";
}

function tipoDano(txt) {
  const t = norm(txt);
  for (const [en, pt] of Object.entries(DANO_EN)) if (t.startsWith(en)) return pt;
  for (const pt of DANO_PT) if (t.startsWith(norm(pt))) return pt;
  const ALIAS = { concussao: "contundente", gelido: "frio", igneo: "fogo", venenoso: "veneno", eletrico: "elétrico", forca: "energia", acido: "ácido", necrotico: "necrótico", psiquico: "psíquico" };
  for (const [a, pt] of Object.entries(ALIAS)) if (t.startsWith(a)) return pt;
  return "";
}

/** Interpreta o texto de uma ação: ataque, dano, CD, área, recarga. */
export function lerAcao(nome, desc) {
  const o = { n: nome.replace(/\s*\((recharge|recarga)[^)]*\)/i, "").trim(), d: desc };
  const n = norm(desc);
  const atk = desc.match(/([+−–-]\s?\d+)\s*(?:to hit|para (?:acertar|atingir))/i);
  if (atk) o.atk = Number(atk[1].replace(/[−–]/, "-").replace(/\s/g, ""));
  if (/ranged|a distancia/.test(n.split(/hit:|acerto:/)[0]) && !/melee or|corpo a corpo ou/.test(n)) o.dist = true;
  const dano = [];
  const re = /(\d+)\s*\(\s*(\d+d\d+(?:\s*[+−–-]\s*\d+)?)\s*\)\s*(?:de\s+dano\s+(?:de\s+)?)?([A-Za-zÀ-ú]+)/g;
  for (const m of desc.matchAll(re)) {
    dano.push({ dado: m[2].replace(/\s/g, "").replace(/[−–]/g, "-"), tipo: tipoDano(m[3]) });
  }
  if (!dano.length) {
    const m = desc.match(/(\d+d\d+(?:\s*[+−–-]\s*\d+)?)/);
    if (m && /damage|dano/.test(n)) dano.push({ dado: m[1].replace(/\s/g, "").replace(/[−–]/g, "-"), tipo: "" });
  }
  if (dano.length) o.dano = dano;
  let cd = desc.match(/DC\s*(\d+)\s+([A-Za-z]+)\s+saving/i);
  if (cd) o.cd = { v: Number(cd[1]), atr: ATR_PALAVRA[norm(cd[2])] || "DES" };
  if (!cd) {
    cd = desc.match(/(?:resist[eê]ncia|salvaguarda)s? (?:de|à|a) ([A-Za-zÀ-ú]+)\s*(?:com\s*)?(?:CD|DC)\s*(\d+)/i) || desc.match(/CD\s*(\d+)\s*(?:de\s*)?([A-Za-zÀ-ú]+)/i);
    if (cd) {
      const [v, a] = /^\d+$/.test(cd[1]) ? [cd[1], cd[2]] : [cd[2], cd[1]];
      o.cd = { v: Number(v), atr: ATR_PALAVRA[norm(a)] || ATR_PALAVRA[norm(a).slice(0, 3)] || "DES" };
    }
  }
  if (o.cd) o.cd.meia = /half as much|metade (?:do|desse|deste)? ?dano|metade em/.test(n);
  const area = n.match(/(\d+)[- ]?(?:foot|feet|ft|pes)[- ](radius|cone|line|cube|sphere|cylinder)/)
    || n.match(/(cone|linha|cubo|esfera|cilindro|raio) de (\d+(?:,\d+)?) ?(?:m\b|metros)/);
  if (area) {
    if (/^\d/.test(area[1])) o.area = { tipo: area[2], pes: Number(area[1]) };
    else o.area = { tipo: { linha: "line", cubo: "cube", esfera: "sphere", cilindro: "cylinder", raio: "radius" }[area[1]] || area[1], pes: Math.round(Number(area[2].replace(",", ".")) / 0.3) };
  }
  const rec = (nome + " " + desc).match(/(?:recharge|recarga)\s*(\d)/i);
  if (rec) o.recarga = Number(rec[1]);
  return o;
}

/** Junta linhas quebradas do PDF em entradas "Nome. Texto". */
function entradas(linhas) {
  const out = [];
  for (const l of linhas) {
    const m = l.match(/^([A-ZÀ-Ý][^.:!?]{1,70}?(?:\([^)]{1,70}\))?)\s*[.:]\*?\s+(.+)$/);
    const nomeOk = m && !/^(Hit|Acerto|Dano|Corpo|Arma|Dist[aâ]ncia|Corpo a Corpo|Alvo)$/i.test(m[1].trim()) && !/[\d,]/.test(m[1].replace(/\([^)]*\)/g, "")) && m[1].trim().split(/\s+/).length <= 7;
    if (nomeOk) out.push({ n: m[1].trim(), d: m[2].trim() });
    else if (out.length) out[out.length - 1].d += " " + l.trim();
  }
  return out;
}

export function lerFicha(texto) {
  const bruto = String(texto || "").replace(/\r/g, "").replace(/[−–]/g, "-");
  const linhas = bruto.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!linhas.length) throw new Error("Cole o texto da ficha.");
  const m = { id: `meu-${novaChave()}`, n: linhas[0].replace(/\s+/g, " "), en: "", tipo: "", tam: "", ali: "" };

  // linha de tamanho/tipo
  const linhaTipo = linhas[1] || "";
  if (/,/.test(linhaTipo) && !/armor|armadura/i.test(linhaTipo)) {
    const [antes, ali] = linhaTipo.split(/,(.+)/);
    m.tipo = antes.trim(); m.ali = (ali || "").trim();
  }
  const ca = bruto.match(/(?:Armor Class|Classe de Armadura|\bCA\b)\s*:?\s*(\d+)\s*(?:\(([^)]+)\))?/i);
  if (ca) { m.ca = Number(ca[1]); m.caT = ca[2] || ""; }
  const pv = bruto.match(/(?:Hit Points|Pontos de Vida|\bPV\b)\s*:?\s*(\d+)\s*(?:\(([^)]+)\))?/i);
  if (pv) { m.pv = Number(pv[1]); m.dv = (pv[2] || "").replace(/\s/g, ""); }
  m.desl = campo(bruto, ["Speed", "Deslocamento"]);

  // atributos: os 6 primeiros "valor (mod)" depois do cabeçalho FOR/STR
  const ini = bruto.search(/\b(STR|FOR)\b/);
  const trecho = ini >= 0 ? bruto.slice(ini) : bruto;
  const vals = [...trecho.matchAll(/(\d{1,2})\s*\(\s*[+-]?\s*\d+\s*\)/g)].slice(0, 6).map((x) => Number(x[1]));
  m.atr = vals.length === 6 ? vals : [10, 10, 10, 10, 10, 10];

  const salv = campo(bruto, ["Saving Throws", "Testes de Resist[eê]ncia", "Salvaguardas"]);
  if (salv) {
    m.salv = {};
    for (const s of salv.matchAll(/([A-Za-zÀ-ú]+)\s*([+-]\d+)/g)) {
      const a = ATR_PALAVRA[norm(s[1])] || ATR_PALAVRA[norm(s[1]).slice(0, 3)];
      if (a) m.salv[a] = Number(s[2]);
    }
  }
  const peric = campo(bruto, ["Skills", "Per[ií]cias"]);
  if (peric) {
    m.peric = {};
    for (const s of peric.matchAll(/([A-Za-zÀ-ú ]+?)\s*([+-]\d+)/g)) m.peric[s[1].replace(/^[,\s]+/, "").trim()] = Number(s[2]);
  }
  const lista = (rot) => { const v = campo(bruto, rot); return v ? v.split(/[,;]\s*/).filter(Boolean) : undefined; };
  m.vuln = lista(["Damage Vulnerabilities", "Vulnerabilidades? a Dano"]);
  m.resist = lista(["Damage Resistances", "Resist[eê]ncias? a Dano"]);
  m.imun = lista(["Damage Immunities", "Imunidades? a Dano"]);
  m.imunC = lista(["Condition Immunities", "Imunidades? a Condi[cç](?:ão|ões)"]);
  m.sentidos = campo(bruto, ["Senses", "Sentidos"]);
  m.idiomas = campo(bruto, ["Languages", "Idiomas"]);
  const nd = bruto.match(/(?:Challenge|N[ií]vel de Desafio|\bND\b)\s*:?\s*(\d+(?:\/\d+)?)\s*(?:\(([\d.,\s]+)\s*XP)?/i);
  if (nd) {
    m.nd = nd[1].includes("/") ? Number(nd[1].split("/")[0]) / Number(nd[1].split("/")[1]) : Number(nd[1]);
    m.xp = nd[2] ? Number(nd[2].replace(/[.,\s]/g, "")) : 0;
  } else m.nd = 0;
  m.prof = 2 + Math.max(0, Math.floor((Math.max(1, m.nd) - 1) / 4));

  // seções: traços até "Ações", depois cada seção
  let atual = "tracos";
  const blocos = { tracos: [], acoes: [], bonus: [], reacoes: [], lend: [], covil: [] };
  const inicioCorpo = linhas.findIndex((l) => /^(Challenge|N[ií]vel de Desafio|ND\b|Proficiency Bonus|B[oô]nus de Profici)/i.test(l));
  for (const l of linhas.slice(inicioCorpo >= 0 ? inicioCorpo + 1 : 2)) {
    const sec = SECOES.find(([re]) => re.test(norm(l).replace(/[^a-z ]/g, "").trim()));
    if (sec) { atual = sec[1]; continue; }
    if (/^(Proficiency Bonus|B[oô]nus de Profici)/i.test(l)) continue;
    blocos[atual].push(l);
  }
  m.tracos = entradas(blocos.tracos).map((e) => ({ n: e.n, d: e.d }));
  m.acoes = [...entradas(blocos.acoes), ...entradas(blocos.bonus).map((e) => ({ ...e, n: `${e.n} (bônus)` }))].map((e) => lerAcao(e.n, e.d));
  const reac = entradas(blocos.reacoes).map((e) => lerAcao(e.n, e.d));
  if (reac.length) m.reacoes = reac;
  const lend = entradas(blocos.lend).map((e) => lerAcao(e.n, e.d));
  if (lend.length) m.lend = lend;
  for (const k of Object.keys(m)) if (m[k] === undefined || (Array.isArray(m[k]) && !m[k].length && k !== "acoes" && k !== "atr")) delete m[k];
  if (!m.ca || !m.pv) throw new Error("Não achei CA e Pontos de Vida no texto. Confira se colou a ficha inteira.");
  return m;
}

export { ATRS };
