// Constantes e funções compartilhadas entre o painel, o plano de fundo e o cartão.
export const ID = "com.lowalonso.abismo-diario";
export const META_CONFIG = `${ID}/config`; // metadados da sala: { firebase, campanha, dia }
export const ITEM_KEY = `${ID}/npc`; // metadados do token: { id, nome, retrato, papel }
export const CH_MOSTRAR = `${ID}/mostrar`; // mostra o cartão de um NPC para a mesa
export const CH_AVISO = `${ID}/aviso`; // aviso rápido ("Fulano escreveu no diário")
export const CH_ABRIR = `${ID}/abrir`; // pede ao painel para abrir um NPC
export const CARD_ID = `${ID}/cartao`;
export const CARTAO_KEY = `${ID}/cartao-npc`; // navegador: o NPC que o cartão aberto mostra
export const CH_MISSAO = `${ID}/missao`; // mostra a todos que uma missão terminou: { titulo, status, xp }
export const MISSAO_ID = `${ID}/missao-cartao`;
export const MISSAO_KEY = `${ID}/missao-encerrada`; // navegador: a missão que o cartão aberto mostra
export const PENDENTE_KEY = `${ID}/abrir-pendente`;

export const TIPOS_DIARIO = {
  sessao: { nome: "Sessão", cor: "#bb99ff" },
  pista: { nome: "Pista", cor: "#f2c46b" },
  rumor: { nome: "Rumor", cor: "#7cc7ff" },
  tesouro: { nome: "Tesouro", cor: "#6fdc96" },
  nota: { nome: "Nota", cor: "#a39dbb" },
  lugar: { nome: "Lugar", cor: "#6fcf9f" },
};

// O que os jogadores escolhem ao registrar um lugar. Eles veem a lista desde a primeira sessão: nada que entregue a história.
export const TIPOS_LUGAR = {
  tunel: "Túnel ou passagem",
  caverna: "Caverna",
  agua: "Rio, lago ou costa",
  cidade: "Cidade ou povoado",
  posto: "Posto ou acampamento",
  construcao: "Templo ou construção",
  ruina: "Ruína ou tumba",
  fungos: "Bosque ou floresta",
  superficie: "Estrada ou campo",
  outro: "Outro",
};

// Mesa do Mestre de Fora do Abismo, se estiver na mesma sala: daqui vêm o dia da viagem e a conexão com o Firebase.
export const MESA_VIAGEM = "mesa-abismo/viagem"; // sala: { dia, ... }
export const MESA_FIREBASE = "mesa-abismo/firebase"; // sala: { firebase, campanha }; navegador do mestre (por sala): + chave
export const CAMPANHA_PADRAO = "fora-do-abismo";

export const ATITUDES = {
  aliado: { nome: "Aliado", cor: "#6fdc96" },
  amigavel: { nome: "Amigável", cor: "#9be0b2" },
  neutro: { nome: "Neutro", cor: "#a39dbb" },
  desconfiado: { nome: "Desconfiado", cor: "#f2c46b" },
  hostil: { nome: "Hostil", cor: "#ff8a8a" },
};

export const STATUS_NPC = {
  vivo: "Vivo",
  morto: "Morto",
  desaparecido: "Desaparecido",
  desconhecido: "Desconhecido",
};

export const STATUS_MISSAO = {
  ativa: { nome: "Ativa", cor: "#bb99ff" },
  pausada: { nome: "Em espera", cor: "#f2c46b" },
  concluida: { nome: "Concluída", cor: "#6fdc96" },
  falhou: { nome: "Falhou", cor: "#ff8a8a" },
};

export const CATEGORIAS_MISSAO = { principal: "Principal", secundaria: "Secundária" };
export const categoriaDa = (m) => (m.categoria === "principal" ? "principal" : "secundaria"); // as anotadas antes desta divisão ficam nas secundárias

/** XP que cada personagem ganhou: só missões encerradas valem, então reabrir uma tira o XP dela da soma. */
export const encerrada = (m) => m.status === "concluida" || m.status === "falhou";
export const xpGanho = (m) => (encerrada(m) ? Number(m.xpGanho) || 0 : 0);
export const xpTotal = (missoes) => missoes.reduce((t, m) => t + (m.apagado ? 0 : xpGanho(m)), 0);
export const xpTexto = (n) => `${Number(n || 0).toLocaleString("pt-BR")} XP`;

export const GRUPOS = [
  "Companheiros de prisão",
  "Drows",
  "Povos do Subterrâneo",
  "Cidades e povoados",
  "Facções",
  "Superfície",
  "Outros",
];
// Os outros grupos entregam a história: os jogadores só os veem depois que alguém de lá é revelado.
export const GRUPOS_NEUTROS = ["Cidades e povoados", "Facções", "Outros"];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Formatação leve: **negrito**, *itálico*, ## título, - lista, > citação e [[Nome do NPC]].
export function formatar(texto) {
  const linhas = esc(texto).split(/\r?\n/);
  const out = [];
  let lista = false;
  const inline = (l) =>
    l
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/\[\[(.+?)\]\]/g, (_, n) => `<a href="#" class="npc-link" data-npc="${n}">${n}</a>`);
  for (const l of linhas) {
    const item = l.match(/^\s*[-•]\s+(.*)$/);
    if (item) {
      if (!lista) { out.push("<ul>"); lista = true; }
      out.push(`<li>${inline(item[1])}</li>`);
      continue;
    }
    if (lista) { out.push("</ul>"); lista = false; }
    if (/^##\s+/.test(l)) out.push(`<h3>${inline(l.replace(/^##\s+/, ""))}</h3>`);
    else if (/^&gt;\s?/.test(l)) out.push(`<blockquote>${inline(l.replace(/^&gt;\s?/, ""))}</blockquote>`);
    else if (l.trim() === "") out.push("<br>");
    else out.push(`<p>${inline(l)}</p>`);
  }
  if (lista) out.push("</ul>");
  return out.join("").replace(/(<br>){2,}/g, "<br>");
}

export function resumo(texto, max = 180) {
  const t = String(texto ?? "").replace(/\[\[(.+?)\]\]/g, "$1").replace(/[*#>]/g, "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

export function iniciais(nome) {
  return String(nome || "?")
    .replace(/['"]/g, "")
    .split(/\s+/)
    .filter((p) => p && p[0] === p[0].toUpperCase())
    .slice(0, 2)
    .map((p) => p[0])
    .join("") || "?";
}

export function corDoNome(nome) {
  let h = 0;
  for (const c of String(nome)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 42%)`;
}

export function quando(ts) {
  const d = ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
  if (!d) return "agora";
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 7) return `há ${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function ms(ts) {
  return ts?.toMillis ? ts.toMillis() : ts?.seconds ? ts.seconds * 1000 : typeof ts === "number" ? ts : 0;
}

export async function sha256(texto) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Aceita o trecho que o console do Firebase mostra (const firebaseConfig = { apiKey: "...", ... })
// ou um JSON puro, e devolve só os campos que o SDK usa.
export function lerConfig(texto) {
  const campos = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  const cfg = {};
  for (const c of campos) {
    const m = String(texto).match(new RegExp(`["']?${c}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) cfg[c] = m[1];
  }
  if (!cfg.apiKey || !cfg.projectId || !cfg.appId) return null;
  if (!cfg.authDomain) cfg.authDomain = `${cfg.projectId}.firebaseapp.com`;
  return cfg;
}

export function normalizar(s) {
  return String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
