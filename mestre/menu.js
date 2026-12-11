// Menu de contexto do token (mestre): vida rápida e condições, direto no clique com o botão direito.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CONDICOES, fichaDe, setFicha, aplicarPV, nomeDoItem } from "./comum.js?v=2.1.47";

const raiz = document.getElementById("menu");
let ids = [];

function el(tag, props = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) n.append(f);
  return n;
}

async function desenhar() {
  const itens = await OBR.scene.items.getItems(ids);
  const comFicha = itens.filter((i) => fichaDe(i)?.max);
  const titulo = itens.length === 1
    ? `${nomeDoItem(itens[0])}${comFicha.length ? ` · ${fichaDe(itens[0]).pv}/${fichaDe(itens[0]).max} PV` : ""}`
    : `${itens.length} tokens${comFicha.length ? ` · ${comFicha.length} com ficha` : ""}`;
  const valor = el("input", { type: "number", placeholder: "PV", class: "pv-input" });
  const aplicar = async (sinal) => {
    const v = Number(valor.value);
    if (!v) { valor.focus(); return OBR.notification.show("Digite quantos PV antes de clicar em Dano ou Cura.", "WARNING"); }
    if (!comFicha.length) return;
    await setFicha(comFicha.map((i) => i.id), (f) => aplicarPV(f, sinal * v));
    valor.value = "";
  };
  valor.addEventListener("keydown", (e) => { if (e.key === "Enter") aplicar(1); });
  const condAtivas = new Set(itens.flatMap((i) => fichaDe(i)?.cond || []));
  raiz.replaceChildren(
    el("div", { class: "menu-topo" }, el("b", { text: titulo })),
    comFicha.length
      ? el("div", { class: "linha" }, valor,
          el("button", { class: "mini perigo", onclick: () => aplicar(1) }, "Dano"),
          el("button", { class: "mini bom", onclick: () => aplicar(-1) }, "Cura"))
      : el("p", { class: "nota pequena", text: "Sem ficha: vincule pelo Bestiário para controlar a vida." }),
    comFicha.some((i) => fichaDe(i)?.m)
      ? el("button", { class: "mini", title: "Desliga a ficha de monstro deste token (as condições ficam)", onclick: async () => {
          await setFicha(comFicha.filter((i) => fichaDe(i)?.m).map((i) => i.id), (f) => (f.cond?.length ? { cond: f.cond } : null));
          OBR.notification.show("Ficha de monstro tirada do token.", "INFO");
        } }, "Tirar ficha de monstro")
      : null,
    el("div", { class: "conds" }, CONDICOES.map(([c, emoji]) => el("button", {
      class: `cond ${condAtivas.has(c) ? "ativo" : ""}`, title: c,
      onclick: async () => {
        const ligar = !condAtivas.has(c);
        await setFicha(ids, (f) => {
          const s = new Set(f.cond || []);
          ligar ? s.add(c) : s.delete(c);
          return { ...f, cond: [...s] };
        });
      },
    }, emoji))),
  );
}

OBR.onReady(async () => {
  const tema = (t) => (document.documentElement.dataset.theme = t.mode === "LIGHT" ? "light" : "dark");
  tema(await OBR.theme.getTheme());
  ids = (await OBR.player.getSelection()) || [];
  await desenhar();
  // Só redesenha quando a ficha dos tokens deste menu muda: efeitos do Embers, névoa e dados
  // mexem na cena o tempo todo e apagavam o número que o mestre estava digitando.
  let assinatura = "";
  const sig = (its) => JSON.stringify(its.filter((i) => ids.includes(i.id)).map((i) => [i.id, fichaDe(i), i.name, i.text?.plainText]));
  assinatura = sig(await OBR.scene.items.getItems(ids));
  OBR.scene.items.onChange((its) => {
    const nova = sig(its);
    if (nova === assinatura) return;
    assinatura = nova;
    const digitado = raiz.querySelector(".pv-input")?.value || "";
    const focado = document.activeElement?.classList.contains("pv-input");
    desenhar().then(() => {
      const inp = raiz.querySelector(".pv-input");
      if (inp && digitado) inp.value = digitado;
      if (inp && focado) inp.focus();
    });
  });
});
