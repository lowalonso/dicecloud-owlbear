// Camada do Firebase: login anônimo + Firestore em tempo real.
// Estrutura:
//   campanhas/{campanha}/diario/{id}       entradas do diário (sessões, pistas, rumores...)
//   campanhas/{campanha}/missoes/{id}      missões e objetivos
//   campanhas/{campanha}/npcs/{id}         NPCs que os jogadores conhecem
//   campanhas/{campanha}/npcs/{id}/notas   anotações dos jogadores sobre o NPC
//   campanhas/{campanha}/historico/{id}    versões anteriores (para desfazer)
//   campanhas/{campanha}/mestre/{sha256 da senha}/{npcs|lugares|missoes}/{id}   catálogo do mestre (ocultos + segredos)
const SDK = "https://www.gstatic.com/firebasejs/13.4.0";

let F = null; // funções do Firestore
let fs = null;
let campanha = "fora-do-abismo";
export let uid = null;

// Cada catálogo do mestre: para onde vai ao revelar e quais campos os jogadores recebem (`segredo` e `capitulo` nunca vão).
// As regras do Firestore só abrem diario, missoes, npcs e historico: um lugar revelado é uma entrada do diário do tipo "lugar".
export const CATALOGOS = {
  npcs: { publica: "npcs", campos: ["nome", "pronuncia", "grupo", "papel", "local", "faccao", "atitude", "status", "texto", "retrato", "ordem"] },
  lugares: { publica: "diario", campos: ["lugar", "tipoLugar", "titulo", "texto", "dia", "sessao", "fixado", "ordem"], fixos: { tipo: "lugar" } },
  missoes: { publica: "missoes", campos: ["titulo", "categoria", "status", "origem", "recompensa", "texto", "xp", "xpGanho", "ordem"] },
};

export async function conectar(config, camp) {
  const [{ initializeApp, getApps }, auth, firestore] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  F = firestore;
  if (camp) campanha = camp;
  const nome = `abismo-diario-${config.projectId}`;
  const app = getApps().find((a) => a.name === nome) ?? initializeApp(config, nome);
  const a = auth.getAuth(app);
  const cred = a.currentUser ? { user: a.currentUser } : await auth.signInAnonymously(a);
  uid = cred.user.uid;
  fs = F.getFirestore(app);
  return uid;
}

const col = (...p) => F.collection(fs, "campanhas", campanha, ...p);
const ref = (...p) => F.doc(fs, "campanhas", campanha, ...p);
const lista = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

export function ouvir(nome, cb, erro) {
  return F.onSnapshot(col(nome), (s) => cb(lista(s)), erro);
}

export function ouvirNotas(npcId, cb) {
  return F.onSnapshot(col("npcs", npcId, "notas"), (s) => cb(lista(s)));
}

export async function criar(nome, dados, quem) {
  const r = await F.addDoc(col(nome), {
    ...dados,
    apagado: false,
    autor: quem,
    autorUid: uid,
    criado: F.serverTimestamp(),
    editado: F.serverTimestamp(),
    editadoPor: quem,
  });
  return r.id;
}

// Grava só os campos alterados e guarda a versão anterior no histórico.
export async function salvar(nome, id, campos, antes, quem) {
  const anterior = {};
  for (const k of Object.keys(campos)) anterior[k] = antes?.[k] ?? null;
  await F.updateDoc(ref(nome, id), { ...campos, editado: F.serverTimestamp(), editadoPor: quem });
  const titulo = antes?.titulo || antes?.nome || "";
  F.addDoc(col("historico"), {
    col: nome,
    docId: id,
    titulo,
    campos: Object.keys(campos).join(", "),
    antes: JSON.stringify(anterior).slice(0, 50000),
    por: quem,
    porUid: uid,
    quando: F.serverTimestamp(),
  }).catch(() => {});
}

export async function restaurarVersao(h, quem) {
  const antes = JSON.parse(h.antes || "{}");
  await F.updateDoc(ref(h.col, h.docId), { ...antes, editado: F.serverTimestamp(), editadoPor: `${quem} (desfez)` });
}

export async function criarNota(npcId, texto, quem) {
  await F.addDoc(col("npcs", npcId, "notas"), { texto, autor: quem, autorUid: uid, criado: F.serverTimestamp() });
}

export async function apagarNota(npcId, notaId) {
  await F.deleteDoc(ref("npcs", npcId, "notas", notaId));
}

// ---------- Catálogo do mestre ----------
export function ouvirCatalogo(chave, tipo, cb, erro) {
  return F.onSnapshot(col("mestre", chave, tipo), (s) => cb(lista(s)), erro);
}

export async function salvarCatalogo(chave, tipo, id, campos) {
  await F.setDoc(ref("mestre", chave, tipo, id), { ...campos, editado: F.serverTimestamp() }, { merge: true });
}

/** Grava itens novos, sempre ocultos. */
export async function importarCatalogo(chave, tipo, itens) {
  for (let i = 0; i < itens.length; i += 400) {
    const lote = F.writeBatch(fs);
    for (const { id, ...x } of itens.slice(i, i + 400)) {
      lote.set(ref("mestre", chave, tipo, id), limpo({ ...x, revelado: false, editado: F.serverTimestamp() }), { merge: true });
    }
    await lote.commit();
  }
  return itens.length;
}

export function camposPublicos(tipo, x) {
  return Object.fromEntries(CATALOGOS[tipo].campos.filter((k) => x?.[k] !== undefined).map((k) => [k, x[k]]));
}

export async function revelar(chave, tipo, x, quem) {
  const { publica, fixos } = CATALOGOS[tipo];
  await F.setDoc(
    ref(publica, x.id),
    { ...camposPublicos(tipo, x), ...fixos, apagado: false, revelado: true, autor: quem, autorUid: uid, criado: F.serverTimestamp(), editado: F.serverTimestamp(), editadoPor: quem },
    { merge: true },
  );
  await salvarCatalogo(chave, tipo, x.id, { revelado: true });
}

// Antes de ocultar, leva para o catálogo o que está público: os jogadores podem ter escrito ali,
// e revelar de novo grava por cima com o que está no catálogo.
export async function ocultar(chave, tipo, id, publico, quem) {
  if (publico) await F.updateDoc(ref(CATALOGOS[tipo].publica, id), { apagado: true, editado: F.serverTimestamp(), editadoPor: quem });
  await salvarCatalogo(chave, tipo, id, { ...camposPublicos(tipo, publico), revelado: false });
}

/** Todas as anotações de um NPC, uma vez só (para o PDF). */
export async function lerNotas(npcId) {
  return lista(await F.getDocs(col("npcs", npcId, "notas")));
}

/** Uma coleção pública inteira, uma vez só (para o PDF em outra aba). */
export async function ler(nome) {
  return lista(await F.getDocs(col(nome)));
}

export function novoId() {
  return F.doc(col("npcs")).id;
}

export function slug(s) {
  return String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

// Remove campos undefined (o Firestore recusa).
export function limpo(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}
