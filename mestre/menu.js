// Menu de contexto do token (mestre): vida rápida e condições, direto no clique com o botão direito.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { CONDICOES, fichaDe, setFicha, aplicarPV, nomeDoItem } from "./comum.js?v=1.1.2";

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
    if (!v || !comFicha.length) return;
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
  OBR.scene.items.onChange(desenhar);
});
