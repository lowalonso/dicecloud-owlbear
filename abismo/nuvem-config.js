// Conexão com o Firebase: o que o painel e o segundo plano dividem. A senha nunca é salva, só o resumo dela, e só neste navegador.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { ID } from "./comum.js?v=2.2.1";

export const K_FIREBASE = `${ID}/firebase`;      // navegador (por sala): { firebase, campanha, chave }; sala: { firebase, campanha }
export const K_ESTADO = `${ID}/nuvem-estado`;    // navegador: { st, em, msg } escrito pelo segundo plano
export const K_CENAS = `${ID}/nuvem-cenas`;      // navegador: lista de cenas salvas
export const CANAL_NUVEM = `${ID}/nuvem`;
const K_DIARIO = "com.lowalonso.tumba-diario/config"; // configuração do Diário na mesma sala, se houver
export const CAMPANHA_PADRAO = "fora-do-abismo";

export function lerLocal(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
const daqui = () => `${K_FIREBASE}/${OBR.room.id}`;

export async function configDaSala() {
  const c = lerLocal(daqui());
  return c?.chave && c?.firebase?.projectId ? c : null;
}

/** O que já dá para preencher no formulário: a conexão da sala ou o Firebase do Diário (com campanha separada). */
export async function sugestao() {
  const sala = await OBR.room.getMetadata();
  const minha = lerLocal(daqui()) || sala[K_FIREBASE];
  const diario = sala[K_DIARIO];
  return { firebase: minha?.firebase || diario?.firebase || null, campanha: minha?.campanha || CAMPANHA_PADRAO };
}

/** Aceita o trecho do console do Firebase (const firebaseConfig = {...}) ou JSON. */
export function lerBloco(texto) {
  const cfg = {};
  for (const c of ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"]) {
    const m = String(texto).match(new RegExp(`["']?${c}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) cfg[c] = m[1];
  }
  if (!cfg.apiKey || !cfg.projectId || !cfg.appId) return null;
  cfg.authDomain ||= `${cfg.projectId}.firebaseapp.com`;
  return cfg;
}

export const slug = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

async function sha256(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function salvarConexao(firebase, campanha, senha) {
  localStorage.removeItem(K_ESTADO);
  localStorage.setItem(daqui(), JSON.stringify({ firebase, campanha, chave: await sha256(`${campanha}::${senha}`) }));
  await OBR.room.setMetadata({ [K_FIREBASE]: { firebase, campanha } }); // sem a senha: os jogadores também leem a sala
}
export const esquecerConexao = () => localStorage.removeItem(daqui());
