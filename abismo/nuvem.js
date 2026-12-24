// Cópia permanente no Firebase, feita pelo segundo plano do mestre. Os dados do Owlbear e do navegador podem sumir;
// aqui eles voltam sozinhos. Usa o mesmo projeto e as mesmas regras do Diário (firestore.rules de lá):
//   campanhas/{campanha}/mestre/{sha256 de "campanha::senha"}/{coleção}/{id}   → { json, em, apagado }
// Só quem sabe a senha monta esse caminho. Coleções: mesa-jornada, mesa-fichas, mesa-notas, mesa-tokens, mesa-cenas.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { ID, K_COMBATE, K_FICHA, K_MARCADOR, K_MEUS, K_NOTAS, K_TOKENS, fichaDe, nomeDoItem, novaChave } from "./comum.js?v=2.2.1";
import { CHAVES_JORNADA } from "./campanha.js?v=2.2.1";
import { CANAL_NUVEM, K_CENAS, K_ESTADO, configDaSala, lerLocal } from "./nuvem-config.js?v=2.2.1";

const SDK = "https://www.gstatic.com/firebasejs/13.4.0";
const K_BASE_SALA = `${ID}/nuvem-base`; // sala: { c: conexão, d: { doc: { em, h } } }
const K_CENA = `${ID}/cena`;            // cena: identificador próprio, porque o Owlbear não informa o dele
const LIMITE = 900000;                  // um documento do Firestore vai até 1 MB

let F, fs, cfg = null, conexao = "", paradas = [], nuvem = {}, prontas = new Set(), tentar = null;
let souDaVez = async () => true;
let rodando = null, deNovo = false;

// ---------- Utilidades ----------

const estavel = (v) => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** Resumo curto do conteúdo, para saber se mudou desde a última cópia (não é segurança). */
export function resumo(v) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of estavel(v)) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

/**
 * Decide o que fazer com um registro. local: valor aqui (undefined = não há); base: { em, h } da última cópia feita daqui;
 * remoto: { em, valor, apagado } no Firebase; podeApagar: a falta do valor foi o mestre que apagou, não uma perda.
 */
export function decidir(local, base, remoto, podeApagar) {
  const tem = local !== undefined;
  if (!remoto) return tem ? "enviar" : "nada";
  if (tem && !remoto.apagado && resumo(local) === resumo(remoto.valor)) return base?.em === remoto.em ? "nada" : "igual";
  if (!base) return remoto.apagado ? (tem ? "enviar" : "nada") : "baixar"; // dados perdidos ou sala nova: vale o Firebase
  if (base.em !== remoto.em) return remoto.apagado ? (tem ? "apagarAqui" : "nada") : "baixar"; // mudou em outro aparelho
  if (!tem) return remoto.apagado ? "nada" : podeApagar ? "apagarLa" : "baixar";
  return "enviar";
}

const gravarLocal = (k, v) => { const t = JSON.stringify(v); if (localStorage.getItem(k) !== t) localStorage.setItem(k, t); };
const estado = (st, extra = {}) => gravarLocal(K_ESTADO, { st, sala: OBR.room.id, ...extra });
const doc = (col, id) => F.doc(fs, "campanhas", cfg.campanha, "mestre", cfg.chave, col, encodeURIComponent(id));

async function enviar(col, id, valor) {
  const json = valor === undefined ? "" : JSON.stringify(valor);
  if (json.length > LIMITE) throw new Error(`"${id}" é grande demais para o Firebase.`);
  const em = Date.now();
  await F.setDoc(doc(col, id), { json, em, apagado: valor === undefined });
  nuvem[col].set(id, { em, valor, apagado: valor === undefined });
  return { em, h: valor === undefined ? "" : resumo(valor) };
}

// ---------- Conexão ----------

function desligar() {
  clearTimeout(tentar);
  paradas.forEach((p) => p());
  paradas = []; nuvem = {}; prontas = new Set(); conexao = "";
}

async function conectar() {
  const nova = await configDaSala();
  const id = nova ? `${nova.firebase.projectId}/${nova.campanha}/${nova.chave}` : "";
  if (id && id === conexao) return;
  desligar();
  cfg = nova; conexao = id;
  if (!cfg) return estado("desligado");
  estado("conectando");
  try {
    const [app, auth, firestore] = await Promise.all(["app", "auth", "firestore"].map((m) => import(`${SDK}/firebase-${m}.js`)));
    if (conexao !== id) return;
    F = firestore;
    const nome = `mesa-abismo-${cfg.firebase.projectId}`;
    const a = app.getApps().find((x) => x.name === nome) || app.initializeApp(cfg.firebase, nome);
    const au = auth.getAuth(a);
    await au.authStateReady();
    if (!au.currentUser) await auth.signInAnonymously(au);
    if (conexao !== id) return;
    fs = F.getFirestore(a);
    for (const col of ["mesa-jornada", "mesa-fichas", "mesa-notas", "mesa-tokens", "mesa-cenas"]) {
      nuvem[col] = new Map();
      const aqui = nuvem[col];
      paradas.push(F.onSnapshot(F.collection(fs, "campanhas", cfg.campanha, "mestre", cfg.chave, col), { includeMetadataChanges: true }, (s) => {
        if (nuvem[col] !== aqui) return;
        if (s.metadata.fromCache && !prontas.has(col)) return; // sem internet a lista vem vazia: não é o que está salvo
        for (const d of s.docs) {
          if (d.metadata.hasPendingWrites) continue; // só vale depois que o servidor confirmar
          const x = d.data();
          try { aqui.set(decodeURIComponent(d.id), { em: x.em, apagado: !!x.apagado, valor: x.apagado ? undefined : JSON.parse(x.json) }); } catch { /* registro estragado: ignora */ }
        }
        prontas.add(col);
        if (col === "mesa-cenas") indiceDeCenas();
        sincronizar();
      }, (e) => falhou(e, id)));
    }
  } catch (e) { falhou(e, id); }
}

function falhou(e, id) {
  if (conexao !== id) return;
  console.warn("[Abismo] Firebase", e);
  desligar();
  const semAcesso = /permission|operation-not-allowed|admin-restricted|api-key/i.test(`${e?.code} ${e?.message}`);
  estado("erro", { msg: semAcesso ? "O Firebase recusou o acesso. Confira o bloco colado, o login anônimo e as regras do Diário." : `Sem conexão com o Firebase (${e?.code || e?.message || e}). Tento de novo em 30 s.` });
  tentar = setTimeout(conectar, 30000);
}

// ---------- Sincronizar ----------

/** Listas do navegador: cada item é um documento, então dois computadores não apagam as fichas um do outro. */
const LISTAS = [
  { col: "mesa-fichas", k: K_MEUS, ler: (v) => new Map(v.map((m) => [m.id, m])), montar: (m) => [...m.values()] },
  { col: "mesa-notas", k: K_NOTAS, ler: (v) => new Map(Object.entries(v)), montar: (m) => Object.fromEntries(m) },
  { col: "mesa-tokens", k: K_TOKENS, ler: (v) => new Map(Object.entries(v)), montar: (m) => Object.fromEntries(m) },
];

async function sincronizarLista({ col, k, ler, montar }) {
  if (!prontas.has(col)) return;
  const kBase = `${ID}/base/${cfg.chave.slice(0, 12)}/${col}`;
  const bruto = lerLocal(k);
  const locais = bruto ? ler(bruto) : new Map();
  const base = (bruto && lerLocal(kBase)) || {}; // sem a lista inteira, houve perda: não é o mestre apagando
  for (const id of new Set([...locais.keys(), ...nuvem[col].keys()])) {
    const r = nuvem[col].get(id);
    const o = decidir(locais.get(id), base[id], r, true);
    if (o === "nada") continue;
    if (o === "enviar" || o === "apagarLa") base[id] = await enviar(col, id, o === "enviar" ? locais.get(id) : undefined);
    else {
      base[id] = { em: r.em, h: "" };
      if (o === "igual") { gravarLocal(kBase, base); continue; }
      // Relê antes de mexer: o painel pode ter gravado outra ficha enquanto o Firebase respondia.
      const agora = lerLocal(k), mapa = agora ? ler(agora) : new Map();
      if (o === "baixar") mapa.set(id, r.valor); else mapa.delete(id);
      gravarLocal(k, montar(mapa));
    }
    gravarLocal(kBase, base);
  }
}

async function sincronizarJornada() {
  if (!prontas.has("mesa-jornada")) return;
  const c = cfg.chave.slice(0, 12);
  const sala = await OBR.room.getMetadata();
  const base = sala[K_BASE_SALA]?.c === c ? { ...sala[K_BASE_SALA].d } : {};
  const mudou = {};
  let mexeu = false;
  for (const [nome, k] of Object.entries(CHAVES_JORNADA)) {
    const local = sala[k] ?? undefined, r = nuvem["mesa-jornada"].get(nome);
    const o = decidir(local, base[nome], r, false);
    if (o === "nada") continue;
    mexeu = true;
    if (o === "enviar") base[nome] = await enviar("mesa-jornada", nome, local);
    else { base[nome] = { em: r.em, h: "" }; if (o === "baixar") mudou[k] = r.valor; }
  }
  if (mexeu) await OBR.room.setMetadata({ ...mudou, [K_BASE_SALA]: { c, d: Object.fromEntries(Object.entries(base).map(([n, b]) => [n, { em: b.em }])) } });
}

// ---------- Cenas: combate, vida e condições dos tokens, marcadores com notas ----------

let vezDaCena = 0; // muda a cada troca de cena, para não misturar os dados de duas
let cenaPendente = null, timerFoto = null;

async function fotografarCena() {
  if (!cfg || !prontas.has("mesa-cenas") || !(await OBR.scene.isReady())) return;
  const vez = vezDaCena;
  const [itens, meta] = await Promise.all([OBR.scene.items.getItems(), OBR.scene.getMetadata()]);
  if (vez !== vezDaCena) return;
  const mapas = itens.filter((i) => i.layer === "MAP");
  const maior = mapas.sort((a, b) => (b.image?.width || 0) * (b.scale?.x || 1) - (a.image?.width || 0) * (a.scale?.x || 1))[0];
  const marcados = new Set(itens.filter((i) => i.metadata?.[K_MARCADOR]).map((i) => i.id));
  const foto = {
    nome: maior?.name || "Cena sem mapa",
    combate: meta[K_COMBATE] || null,
    fichas: itens.filter((i) => fichaDe(i)).map((i) => ({ id: i.id, nome: nomeDoItem(i), ficha: fichaDe(i) })),
    marcadores: itens.filter((i) => marcados.has(i.id) || marcados.has(i.attachedTo)),
  };
  let id = meta[K_CENA];
  const antes = id && nuvem["mesa-cenas"].get(id)?.valor;
  if (antes && antes.nome !== foto.nome) id = null; // cena duplicada com outro mapa
  if (antes && id) for (const k of ["combate", "fichas", "marcadores"]) if (!foto[k] || foto[k].length === 0) foto[k] = antes[k]; // sumiu tudo: guarda o que havia
  if (!foto.combate?.ordem?.length && !foto.fichas.length && !foto.marcadores.length) return;
  if (!id) {
    id = `${novaChave()}${novaChave()}`;
    await OBR.scene.setMetadata({ [K_CENA]: id });
    if (vez !== vezDaCena) return;
  }
  if (antes && resumo(antes) === resumo(foto)) return;
  cenaPendente = { id, foto };
  sincronizar();
}
const agendarFoto = () => { clearTimeout(timerFoto); timerFoto = setTimeout(() => fotografarCena().catch((e) => console.warn("[Abismo] cena", e)), 2000); };

function indiceDeCenas() {
  gravarLocal(K_CENAS, [...nuvem["mesa-cenas"]].filter(([, r]) => r.valor).sort((a, b) => b[1].em - a[1].em).slice(0, 30)
    .map(([id, { em, valor: v }]) => ({ id, em, nome: v.nome, fichas: v.fichas.length, marcadores: v.marcadores.filter((m) => m.metadata?.[K_MARCADOR]).length, combate: v.combate?.ordem?.length || 0 })));
}

/** Completa a cena aberta com o que falta nela; não troca o que já está lá. Acha o token pelo id ou, se só houver um, pelo nome. */
async function restaurarCena(id) {
  const foto = nuvem["mesa-cenas"]?.get(id)?.valor;
  if (!foto) throw new Error("Essa cópia ainda não chegou do Firebase.");
  if (!(await OBR.scene.isReady())) throw new Error("Abra uma cena antes.");
  const itens = await OBR.scene.items.getItems();
  const ids = new Set(itens.map((i) => i.id));
  const tokens = itens.filter((i) => i.layer === "CHARACTER" || i.layer === "MOUNT");
  const destino = new Map();
  for (const f of foto.fichas) {
    const iguais = tokens.filter((t) => nomeDoItem(t) === f.nome);
    const alvo = ids.has(f.id) ? f.id : iguais.length === 1 ? iguais[0].id : null;
    if (alvo) destino.set(f.id, alvo);
  }
  const por = foto.fichas.filter((f) => destino.has(f.id) && !fichaDe(itens.find((i) => i.id === destino.get(f.id))));
  if (por.length) {
    await OBR.scene.items.updateItems(por.map((f) => destino.get(f.id)), (xs) => {
      for (const x of xs) x.metadata[K_FICHA] = por.find((f) => destino.get(f.id) === x.id).ficha;
    });
  }
  const novos = foto.marcadores.filter((m) => !ids.has(m.id));
  if (novos.length) await OBR.scene.items.addItems(novos);
  const meta = await OBR.scene.getMetadata();
  const combate = foto.combate?.ordem?.length && !meta[K_COMBATE]?.ordem?.length;
  if (combate) {
    const ordem = foto.combate.ordem.map((e) => (e.itemId && !ids.has(e.itemId) ? { ...e, itemId: destino.get(e.itemId) } : e));
    await OBR.scene.setMetadata({ [K_COMBATE]: { ...foto.combate, ordem } });
  }
  const n = novos.filter((m) => m.metadata?.[K_MARCADOR]).length;
  return `Cena recuperada: ${por.length} fichas, ${n} marcadores${combate ? " e o combate" : ""}. O que já estava na cena ficou como está.`;
}

// ---------- Laço ----------

/** Uma sincronização por vez; se algo mudar no meio, roda outra no fim. */
function sincronizar() {
  if (rodando) { deNovo = true; return; }
  const id = conexao;
  if (!id || !cfg || !prontas.size) return;
  const lento = setTimeout(() => estado("salvando"), 1500);
  rodando = (async () => {
    for (const l of LISTAS) await sincronizarLista(l);
    if (await souDaVez()) {
      await sincronizarJornada();
      const p = cenaPendente;
      if (p) { await enviar("mesa-cenas", p.id, p.foto); if (cenaPendente === p) cenaPendente = null; indiceDeCenas(); }
    }
    if (conexao === id && prontas.size === 5) {
      const ultimo = Math.max(0, ...Object.values(nuvem).flatMap((m) => [...m.values()].map((r) => r.em)));
      estado("salvo", { em: ultimo, vazio: !ultimo });
    }
  })().catch((e) => {
    if (conexao === id) { console.warn("[Abismo] salvar", e); estado("erro", { msg: `Não salvei no Firebase: ${e?.message || e}` }); }
  }).finally(() => {
    clearTimeout(lento);
    rodando = null;
    if (deNovo) { deNovo = false; sincronizar(); }
  });
}

/** Chamado uma vez pelo segundo plano, só para o mestre. */
export function iniciarNuvem(ehDaVez) {
  souDaVez = ehDaVez;
  conectar();
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key.startsWith(`${ID}/firebase`)) conectar();
    if (!e.key || LISTAS.some((l) => l.k === e.key)) sincronizar();
  });
  OBR.room.onMetadataChange(() => sincronizar());
  OBR.scene.onReadyChange((ok) => { vezDaCena++; clearTimeout(timerFoto); if (ok) agendarFoto(); });
  OBR.scene.items.onChange(agendarFoto);
  OBR.scene.onMetadataChange(agendarFoto);
  OBR.broadcast.onMessage(CANAL_NUVEM, async (e) => {
    if (!e.data?.restaurar) return;
    let texto, tipo = "SUCCESS";
    try { texto = await restaurarCena(e.data.restaurar); } catch (err) { texto = err.message; tipo = "ERROR"; }
    OBR.notification.show(texto, tipo);
  });
  setInterval(() => { sincronizar(); if (prontas.has("mesa-cenas")) agendarFoto(); }, 20000); // rede de segurança se algum aviso se perder
}
