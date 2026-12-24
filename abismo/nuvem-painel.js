// Cartão "Salvar no Firebase" da aba Jornada.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CANAL_NUVEM, K_CENAS, K_ESTADO, esquecerConexao, lerBloco, lerLocal, salvarConexao, slug, sugestao } from "./nuvem-config.js?v=2.2.1";

const estado = () => { const e = lerLocal(K_ESTADO); return e?.sala === OBR.room.id ? e : { st: "conectando" }; };
const quando = (ms) => new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function abrirConexao({ el, btn, aviso, abrirModal }) {
  sugestao().then((s) => abrirModal("Conectar ao Firebase", (fechar) => {
    const bloco = el("textarea", { rows: "5", class: "mono", id: "fbBloco", placeholder: 'const firebaseConfig = { apiKey: "…", projectId: "…", appId: "…" }' });
    if (s.firebase) bloco.value = JSON.stringify(s.firebase, null, 1);
    const campanha = el("input", { type: "text", id: "fbCampanha", value: s.campanha, maxlength: "60" });
    const senha = el("input", { type: "password", id: "fbSenha", autocomplete: "off", placeholder: "Pelo menos 6 caracteres" });
    const conectar = async () => {
      const f = lerBloco(bloco.value), c = slug(campanha.value);
      if (!f) return aviso("Não achei apiKey, projectId e appId no texto colado.", true);
      if (!c) return aviso("Dê um nome para a campanha.", true);
      if (senha.value.trim().length < 6) return aviso("Use uma senha com pelo menos 6 caracteres.", true);
      try { await salvarConexao(f, c, senha.value.trim()); } catch { return aviso("Não consegui salvar a conexão na sala.", true); }
      fechar();
    };
    return el("div", {},
      el("p", { class: "nota" }, s.firebase ? "O bloco do Firebase desta sala já está preenchido. " : "Pode ser o mesmo Firebase do Diário: ",
        s.firebase ? "" : el("a", { href: "https://console.firebase.google.com/project/tumba-aniquilacao/settings/general", target: "_blank", rel: "noopener", text: "abra as configurações do projeto" }),
        s.firebase ? "" : ", copie o bloco firebaseConfig em Seus apps e cole aqui."),
      el("label", { class: "campo" }, el("b", { text: "firebaseConfig" }), bloco),
      el("label", { class: "campo" }, el("b", { text: "Nome da campanha" }), campanha),
      el("label", { class: "campo" }, el("b", { text: "Senha do mestre" }), senha),
      el("p", { class: "nota", text: "Guarde a senha: campanha e senha juntas são o que traz os dados de volta em outra sala ou computador. Ela não tem como ser recuperada." }),
      btn("Conectar", conectar, "btn primario", { id: "fbConectar" }));
  }));
}

export function cartaoNuvem(ui) {
  if (!OBR.isAvailable) return null;
  const { el, btn } = ui;
  const e = estado();
  const ligado = e.st !== "desligado";
  const cenas = ligado ? lerLocal(K_CENAS) || [] : [];
  const texto = {
    desligado: "Os dados ficam só no Owlbear e neste navegador, e podem se perder. Conecte para guardar uma cópia permanente.",
    conectando: "Conectando…",
    salvando: "Salvando… se demorar, confira a internet.",
    salvo: e.vazio ? "Conectado. Ainda não há nada salvo com essa campanha e senha." : `Tudo salvo. Última mudança: ${quando(e.em)}.`,
    erro: e.msg,
  }[e.st];
  return el("div", { class: "card", id: "nuvem" },
    el("div", { class: "linha-topo" }, el("h3", { text: "☁ Salvar no Firebase" }), ligado ? btn("Trocar", () => abrirConexao(ui), "mini") : null),
    el("p", { class: `nota ${e.st === "erro" ? "ruim" : ""}`, role: "status", text: texto }),
    ligado ? null : btn("Conectar", () => abrirConexao(ui), "btn primario"),
    cenas.length ? el("details", {}, el("summary", { text: `Cenas salvas (${cenas.length})` }),
      el("p", { class: "nota", text: "Se uma cena perder dados, abra-a e recupere. Só entra o que estiver faltando." }),
      cenas.map((c) => el("div", { class: "efeito" },
        el("span", {}, el("b", { text: c.nome }), el("br"), el("small", { text: `${quando(c.em)} · fichas: ${c.fichas} · marcadores: ${c.marcadores}${c.combate ? ` · combate: ${c.combate} na ordem` : ""}` })),
        btn("Recuperar", () => { if (confirm(`Recuperar "${c.nome}" na cena que está aberta agora?`)) OBR.broadcast.sendMessage(CANAL_NUVEM, { restaurar: c.id }, { destination: "LOCAL" }); }, "mini")))) : null,
    ligado ? btn("Desconectar este navegador", () => { if (confirm("Parar de salvar no Firebase? O que já está lá continua guardado.")) { esquecerConexao(); ui.render(); } }, "btn fantasma") : null);
}
/** Conectado e sem erro: o cartão pode ir para o fim da aba. */
export const nuvemTranquila = () => ["salvo", "salvando", "conectando"].includes(estado().st);
