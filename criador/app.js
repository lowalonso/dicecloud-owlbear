// Tela do criador: desenha os passos, guarda as escolhas neste navegador e baixa a ficha.
{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]);
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/~(.+?)~/g, "<i>$1</i>");
  const m1 = (n) => String(n).replace(".", ",") + " m";
  const GUARDA = "criador-de-personagem/1";
  const PADRAO = [15, 14, 13, 12, 10, 8];
  const PONTOS = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

  let e = escolhasVazias(), metodo = "padrao", aberto = "classe", limparEm = 0, insistiu = "";

  // ---------- Guardar e abrir ----------
  function aceita(o) {
    if (!o || typeof o !== "object") return null;
    const v = escolhasVazias(), n = { ...v };
    for (const k in v) if (k !== "mc" && (Array.isArray(v[k]) ? Array.isArray(o[k]) : typeof o[k] === typeof v[k])) n[k] = o[k];
    if (!REGRAS[n.classe] || !acha(RACAS, n.raca) || (n.bg !== "antigo" && !acha(BACKGROUNDS, n.bg))) return null;
    const nums = (l, min, max) => l.length === 6 && l.every((x) => Number.isInteger(x) && x >= min && x <= max);
    if (!nums(n.base, 3, 18) || !nums(n.bonus, 0, 2)) return null;
    const per = (l) => l.filter((k) => TODAS.includes(k));
    n.pericias = per(n.pericias); n.extras = per(n.extras); n.esp = per(n.esp); n.bgPer = per(n.bgPer); n.subPer = per(n.subPer);
    n.armas = n.armas.filter((x) => acha(ARMAS, x));
    for (const k of ["truques", "magias"]) n[k] = n[k].filter((x) => MAGIAS.some((g) => g[1] === x));
    n.multi = n.multi.slice(0, 2).map((x) => (REGRAS[x] ? x : ""));
    const mc = {}, o2 = o.mc && typeof o.mc === "object" ? o.mc : {};
    for (const cl in REGRAS) if (o2[cl]) mc[cl] = { t: [], m: [] }, ["t", "m"].forEach((q) => { if (Array.isArray(o2[cl][q])) mc[cl][q] = o2[cl][q].filter((x) => MAGIAS.some((g) => g[1] === x)); });
    n.mc = mc;
    n.idiomas = [0, 1].map((i) => String(n.idiomas[i] || ""));
    return n;
  }
  const salvar = () => { try { localStorage.setItem(GUARDA, JSON.stringify({ e, metodo })); } catch { /* sem armazenamento */ } };
  const ler = (d) => { const n = aceita(d?.e); if (n) { e = n; metodo = ["padrao", "pontos", "livre"].includes(d.metodo) ? d.metodo : "padrao"; } };
  try { ler(JSON.parse(localStorage.getItem(GUARDA))); } catch { /* nada salvo */ }

  let some;
  function avisar(t) { $("aviso").textContent = t; $("aviso").classList.add("on"); clearTimeout(some); some = setTimeout(() => $("aviso").classList.remove("on"), 3500); }

  // ---------- Regras de troca ----------
  function trocarClasse(en) {
    const R = REGRAS[en];
    Object.assign(e, { classe: en, sub: "", subOp: "", subPer: [], ordem: "", estilo: "", multi: [], mc: {}, pericias: [], esp: [], truques: [], magias: [], armadura: R.kit[0], escudo: !!R.kit[1], armas: [...R.kit[2]], equipamento: R.kit[3] });
    if (metodo === "padrao") e.base = [...R.at];
  }
  function arrumar() {
    const k = calcular(e);
    e.pericias = e.pericias.filter((x) => !k.fixas.includes(x));
    e.subPer = k.subPer.filter((x) => !k.fixas.includes(x) && !e.pericias.includes(x));
    if (!(k.fx.op && k.fx.op[1][e.subOp])) e.subOp = "";
    e.extras = e.extras.filter((x) => !k.fixas.includes(x) && !e.pericias.includes(x) && !e.subPer.includes(x));
    const n = calcular(e);
    e.extras = e.extras.slice(0, n.nExtra);
    e.esp = e.esp.filter((x) => n.prof.has(x) && !n.espSub.includes(x)).slice(0, n.c.esp || 0);
    const cabe = (l, g0, lim, zero) => l.filter((x) => { const g = MAGIAS.find((y) => y[1] === x); return g && g0.pode(g) && !g[2] === zero; }).slice(0, lim);
    if (n.multi) {
      e.sub = ""; e.truques = []; e.magias = []; const mc = {};
      for (const l of n.listas) mc[l.cl] = { t: cabe(l.sel.t, l, l.truques, true), m: cabe(l.sel.m, l, l.prep, false) };
      e.mc = mc;
    } else {
      e.mc = {}; e.multi = [];
      if (n.magia) { e.truques = cabe(e.truques, n.magia, n.magia.truques, true); e.magias = cabe(e.magias, n.magia, n.magia.prep, false); } else e.truques = e.magias = [];
    }
    if (!n.c.ordem) e.ordem = ""; if (!n.c.estilo || (n.c.estilos && !n.c.estilos.includes(e.estilo))) e.estilo = "";
  }
  const um = (l) => l[Math.floor(Math.random() * l.length)];
  const pega = (l, n) => { const x = [...l]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x.slice(0, n); };
  function sortear() {
    const { nome, jogador, historia, itemMagico } = e;
    e = { ...escolhasVazias(), nome, jogador, historia, itemMagico }; metodo = "padrao";
    trocarClasse(um(CLASSES).en);
    const R = REGRAS[e.classe];
    e.sub = um(acha(CLASSES, e.classe).sub)[1];
    if (R.ordem) e.ordem = um(R.ordem);
    const fx0 = SUB_FX[`${e.classe}:${e.sub}`] || {};
    if (fx0.op) e.subOp = um(Object.keys(fx0.op[1]));
    if (R.estilo || fx0.estilo) e.estilo = um(fx0.estilo || ["Arquearia", "Defesa", "Duelo", "Armas Grandes"]);
    e.raca = um(RACAS.filter((r) => r.g === "Raças de 2024")).en;
    e.bg = um(BACKGROUNDS.filter((b) => b.g === "Para qualquer aventura")).en;
    const rx = RACA[e.raca] || {}, bons = TALENTOS.filter((t) => /Player/.test(t.g));
    if (rx.o) e.opcao = um(rx.o);
    if (rx.tal) e.talento2 = um(bons).n;
    const ordem = [0, 1, 2, 3, 4, 5].sort((a, b) => e.base[b] - e.base[a]);
    e.bonus[ordem[0]] = 2; e.bonus[ordem[1]] = 1;
    let k = calcular(e);
    e.pericias = pega(R.p[1].filter((x) => !k.fixas.includes(x)), R.p[0]);
    k = calcular(e);
    if (k.escN) { e.subPer = pega(k.escDe.filter((x) => !k.prof.has(x)), k.escN); k = calcular(e); }
    e.extras = pega((rx.el || TODAS).filter((x) => !k.prof.has(x)), Math.min(k.nExtra, rx.e || 0));
    e.extras.push(...pega(TODAS.filter((x) => !k.prof.has(x) && !e.extras.includes(x)), k.nExtra - e.extras.length));
    if (R.esp) e.esp = pega([...calcular(e).prof].filter((x) => !k.espSub.includes(x)), R.esp);
    if (k.magia) {
      const M = MAGIAS.filter((x) => k.magia.pode(x));
      e.truques = pega(M.filter((x) => !x[2]), k.magia.truques).map((x) => x[1]);
      e.magias = pega(M.filter((x) => x[2]), k.magia.prep).map((x) => x[1]);
    }
    e.idiomas = pega(["Anão", "Élfico", "Gigante", "Gnômico", "Goblin", "Halfling", "Orc", "Dracônico"], 2);
  }

  // ---------- Peças da tela ----------
  const sel = (id, rot, ops, val, vazio) => `<label for="${id}">${rot}</label><select id="${id}">${vazio ? `<option value="">${vazio}</option>` : ""}${ops.map((o) => (o.grupo ? `<optgroup label="${esc(o.grupo)}">${o.l.map(opt(val)).join("")}</optgroup>` : opt(val)(o))).join("")}</select>`;
  const opt = (val) => ([v, t]) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(t)}</option>`;
  const grupos = (l, f) => [...new Set(l.map((x) => x.g))].map((g) => ({ grupo: g, l: l.filter((x) => x.g === g).map(f) }));
  const texto = (id, rot, val, dica = "") => `<label for="${id}">${rot}</label><input type="text" id="${id}" maxlength="120" value="${esc(val)}" placeholder="${esc(dica)}" autocomplete="off">`;
  const marcas = (nome, l, tem, max, trava = () => false) => `<div class="grade">${l.map(([v, t, s]) => { const on = tem.includes(v), tr = trava(v); return `<label class="op"><input type="checkbox" id="${nome}-${esc(v).replace(/[^\w]/g, "")}" data-lista="${nome}" value="${esc(v)}"${on || tr ? " checked" : ""}${tr || (!on && tem.length >= max) ? " disabled" : ""}><span>${esc(t)}</span>${s ? `<small>${esc(s)}</small>` : ""}</label>`; }).join("")}</div>`;
  const nomePer = (k) => PER.find((x) => x[0] === k)[1];
  const talentoSel = (id, rot, val) => sel(id, rot, grupos(TALENTOS, (t) => [t.n, t.n]), val, "Escolha") + (val ? `<div class="info"><b>${esc(val)}:</b> ${esc(TALENTOS.find((t) => t.n === val)?.d || "")}.</div>` : "");

  const TEM = typeof RETRATOS === "object" ? RETRATOS : {};
  const retrato = (en, n, cls = "") => (TEM[en] ? `<img class="ret ${cls}" src="${TEM[en]}" alt="" width="96" height="96">` : `<span class="ret sem ${cls}" aria-hidden="true">${esc(n[0])}</span>`);
  const fatos = (l) => `<dl class="fatos">${l.filter((x) => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`;
  const ARM = { l: "leve", m: "média", p: "pesada", e: "escudo" };

  const dest = (falta, h) => `<div class="esc${falta ? " falta" : ""}">${h}${falta ? `<small>Falta escolher.</small>` : ""}</div>`;
  function passoClasse(k) {
    const s = k.sub, R = k.c, C = k.C, B = REGRAS[C.en], M = CLASSE_MAIS[C.en] || [], pod = s && poderesSub(C.en, s[1]);
    return `<p class="dica">Toque em uma classe para ver como ela joga.</p><div class="cartas">${CLASSES.map((c) => `<button type="button" class="carta" id="cl-${c.en}" data-set="classe" data-v="${c.en}" aria-pressed="${c.en === e.classe}"><b>${esc(c.n)}</b><small>${esc(c.dif)} · ${esc(c.at)}</small></button>`).join("")}</div>`
      + (k.multi ? "" : dest(!e.sub, sel("sub", "Subclasse (obrigatória)", [{ grupo: "De 2024", l: C.sub.map((x) => [x[1], `${x[0]} (${x[1]})`]) }, ...(C.ant.length ? [{ grupo: "De livros antigos", l: C.ant.map((x) => [x[1], `${x[0]} (${x[1]})`]) }] : [])], e.sub, "Escolha")) + (k.fx.op ? dest(!e.subOp, sel("subOp", k.fx.op[0], Object.keys(k.fx.op[1]).map((x) => [x, x]), e.subOp, "Escolha")) : ""))
      + (R.ordem ? dest(!e.ordem, sel("ordem", "Ordem (obrigatória)", R.ordem.map((x) => [x, x === "Protetor" ? "Protetor: armas marciais e armadura melhor" : `${x}: um truque a mais e bônus em perícias`]), e.ordem, "Escolha")) : "")
      + (R.estilo ? dest(!e.estilo, sel("estilo", "Estilo de luta (obrigatório)", (R.estilos || Object.keys(ESTILOS)).map((x) => [x, x]), e.estilo, "Escolha")) + (e.estilo ? `<div class="info">${esc(ESTILOS[e.estilo])}</div>` : "") : "")
      + `<div class="info"><h3>${esc(C.n)} <small>${esc(C.en)}</small></h3><p><b>${esc(C.o)}</b> ${esc(M[0] || "")}</p><p><i>Para quem ${esc(C.q)}</i></p>`
      + fatos([["Dificuldade", C.dif], ["Dado de vida", `${C.dado}`], ["Atributo principal", C.at], ["Resistências", B.r.map((i) => ATR[i][1]).join(" e ")], ["Armadura", [...B.arm].map((x) => ARM[x]).join(", ") || "nenhuma"], ["Armas", B.mar === "*" ? "simples e marciais" : B.mar ? "simples e algumas marciais" : "simples"], ["Perícias", `${B.p[0]} à escolha`], ["Magia", B.mag ? `sim, com ${ATR[B.mag[0]][1]}` : "não"]])
      + (M[1] ? `<p><b>Na luta.</b> ${esc(M[1])}</p><p><b>Fora da luta.</b> ${esc(M[2])}</p><p><b>Mais para a frente.</b> ${esc(M[3])}</p>` : "")
      + `<h4>Poderes até o nível 3, sem multiclasse</h4><ul>${REGRAS[C.en].f.map(([n, d]) => `<li><b>${esc(n)}.</b> ${esc(d)}</li>`).join("")}</ul></div>`
      + (k.multi ? "" : (s ? `<div class="info"><h3>${esc(s[0])} <small>${esc(s[1])}</small></h3><p>${esc(s[2][0].toUpperCase() + s[2].slice(1))}.${SUB_LIVRO[`${C.en}:${s[1]}`] ? ` <i>Livro: ${esc(SUB_LIVRO[`${C.en}:${s[1]}`])}.</i>` : ""}</p>${pod ? `<h4>No nível 3 você ganha</h4><ul>${pod.map(([n, d]) => `<li><b>${esc(n)}.</b> ${md(d)}</li>`).join("")}</ul>` : `<p class="dica">Ainda não tenho o resumo desta subclasse. Os poderes de nível 3 estão no livro dela.</p>`}${k.notas.length ? `<p class="dica"><b>Já entra sozinho na ficha:</b> ${esc(k.notas.join("; "))}.</p>` : ""}</div>${k.fx.esc ? `<p class="dica">A subclasse dá ${k.fx.esc[0]} ${k.fx.esc[0] > 1 ? "perícias" : "perícia"} à escolha, no passo de perícias.</p>` : ""}${k.fx.tr || k.fx.ext.length || k.fx.extL ? `<p class="dica">A subclasse abre mais opções no passo de magias.</p>` : ""}` : `<p class="dica">A subclasse é a especialidade do personagem. Cada uma dá poderes próprios no nível 3.</p>`))
      + `<h4 class="sep">Multiclasse (opcional)</h4><p class="dica">O nível 1 é sempre de ${esc(C.n)}. Troque a classe dos níveis 2 e 3 só se quiser misturar. Quem mistura no nível 3 fica sem subclasse, porque nenhuma classe chega ao nível 3.</p><div class="grade dois">${[0, 1].map((i) => `<div>${sel("nv" + (i + 2), `Nível ${i + 2}`, CLASSES.map((x) => [x.en === e.classe ? "" : x.en, x.n]), REGRAS[e.multi[i]] && e.multi[i] !== e.classe ? e.multi[i] : "")}</div>`).join("")}</div>`
      + (k.multi ? `<div class="info"><h3>${esc(k.titulo)}</h3>${fatos([["Pontos de vida", String(k.pv)], ["Resistências", R.r.map((i) => ATR[i][1]).join(" e ")], ["Armadura", [...R.arm].map((x) => ARM[x]).join(", ") || "nenhuma"], ["Armas", R.mar === "*" ? "simples e marciais" : R.mar ? "simples e algumas marciais" : "simples"]])}<p>As resistências e as perícias vêm da primeira classe. Cada classe nova pede 13 no atributo principal dela e no da primeira.</p><h4>Poderes que você tem</h4><ul>${R.f.map(([n, d, , cl]) => `<li><b>${esc(n)}</b> <small>(${esc(acha(CLASSES, cl).n)})</small>. ${esc(d)}</li>`).join("")}</ul></div>` : "");
  }
  function passoBg(k) {
    const b = k.bg, t = k.tal[0];
    return `<p class="dica">O que o personagem fazia antes de virar aventureiro. Os atributos são livres, então escolha pela história.</p>`
      + sel("bg", "Background", [...grupos(BACKGROUNDS, (x) => [x.en, `${x.n} (${x.en})`]), ["antigo", "Outro, de livro antigo"]], e.bg)
      + (k.antigo ? texto("bgNome", "Nome do background", e.bgNome, "Ex.: Herói do Povo") + `<span class="rot">Perícias dele (2)</span>` + marcas("bgPer", PER.map((x) => [x[0], x[1]]), e.bgPer, 2)
        : `<div class="info"><h3>${esc(b.n)} <small>${esc(b.en)}</small></h3><p><b>${esc(b.o)}</b> ${esc(BG_MAIS[b.en] || "")}</p>${fatos([["Perícias", b.p.join(" e ")], ["Ferramenta", b.f], ["Talento", b.t]])}${t?.d && !k.talLivre ? `<p><b>${esc(t.n)}.</b> ${esc(t.d[0].toUpperCase() + t.d.slice(1))}.</p>` : ""}</div>`)
      + (k.talLivre ? talentoSel("talento", "Talento de origem", e.talento) : "");
  }
  function passoRaca(k) {
    const r = k.r, rx = k.rx, vitrine = RACAS.filter((x) => x.g === "Raças de 2024" || (TEM[x.en] && RACAS.find((y) => y.en === x.en) === x));
    return `<div class="rolo">${vitrine.map((x) => `<button type="button" class="tile" id="ra-${x.en.replace(/\W/g, "")}" data-set="raca" data-v="${esc(x.en)}" aria-pressed="${x.en === e.raca}">${retrato(x.en, x.n)}<span>${esc(x.n)}</span></button>`).join("")}</div>`
      + sel("raca", "Todas as raças", grupos(RACAS, (x) => [x.en, x.n === x.en ? x.n : `${x.n} (${x.en})`]), e.raca)
      + `<div class="info">${retrato(r.en, r.n, "grande")}<h3>${esc(r.n)} <small>${esc(r.en)}</small></h3><p><b>${esc(r.o)}</b> ${esc(RACA_MAIS[r.en] || "")}</p>${fatos([["Deslocamento", m1(k.vel)], ["Livro", r.g]])}${r.h.length ? `<ul>${r.h.map((h) => `<li>${md(h)}</li>`).join("")}</ul>` : ""}${r.a ? "<p class=\"dica\">Raça de livro antigo, sem o bônus de atributo dela: os atributos vêm do background.</p>" : ""}</div>`
      + (rx.o ? sel("opcao", rx.t, rx.o.map((x) => [x, x]), e.opcao, "Escolha") : "")
      + (rx.tal ? talentoSel("talento2", "Talento extra do humano", e.talento2) : "");
  }
  function passoAtr(k) {
    const gasto = e.base.reduce((s, b) => s + (PONTOS[b] ?? 99), 0);
    const ops = metodo === "padrao" ? PADRAO : metodo === "pontos" ? [15, 14, 13, 12, 11, 10, 9, 8] : Array.from({ length: 16 }, (_, i) => 18 - i);
    return `<div class="mod">${[["padrao", "Valores prontos"], ["pontos", "Comprar pontos"], ["livre", "Digitar os meus"]].map(([v, t]) => `<button type="button" id="met-${v}" data-metodo="${v}" aria-pressed="${metodo === v}">${t}</button>`).join("")}</div>`
      + `<p class="dica">${metodo === "padrao" ? "Distribua 15, 14, 13, 12, 10 e 8. Já deixei a ordem sugerida para a classe. Ao escolher um valor, ele troca de lugar com o outro." : metodo === "pontos" ? `Você tem 27 pontos. Gastou <b>${gasto}</b>${gasto > 27 ? ", passou do limite" : ""}.` : "Use se o mestre pediu para rolar dados."}</p>`
      + `<div class="atr"><b>Atributo</b><b>Valor</b><b>Bônus</b><b>Total</b></div>`
      + ATR.map(([, n], i) => `<div class="atr"><label for="base-${i}" style="margin:0">${n}</label><select id="base-${i}">${ops.map((v) => opt(String(e.base[i]))([String(v), v])).join("")}</select><select id="bonus-${i}" aria-label="Bônus em ${n}">${[0, 1, 2].map((v) => opt(String(e.bonus[i]))([String(v), v ? "+" + v : "–"])).join("")}</select><b>${k.at[i]}</b></div>`).join("")
      + `<p class="dica">Bônus: +2 em um atributo e +1 em outro, ou +1 em três. Você escolhe quais.</p>`;
  }
  function passoPer(k) {
    const ja = (v) => k.fixas.includes(v), [n, l] = k.c.p, porN = (x, y) => nomePer(x).localeCompare(nomePer(y));
    let h = `<p class="dica">Já vêm do background, da raça e da subclasse: <b>${k.fixas.map(nomePer).join(", ") || "nenhuma"}</b>.</p><span class="rot">Da classe: escolha ${n}</span>`
      + marcas("pericias", l.filter((x) => !ja(x)).sort(porN).map((x) => [x, nomePer(x)]), e.pericias, n, (v) => e.extras.includes(v) || k.subPer.includes(v));
    if (k.escN) h += `<span class="rot">Da subclasse (${esc(k.sub[0])}): escolha ${k.escN}</span>` + marcas("subPer", k.escDe.filter((x) => !ja(x) && !e.pericias.includes(x)).sort(porN).map((x) => [x, nomePer(x)]), k.subPer, k.escN, (v) => e.extras.includes(v));
    if (k.nExtra) h += `<span class="rot">Extras, de raça, talento ou repetição: escolha ${k.nExtra}</span>${k.rx.el ? `<p class="dica">${esc(k.r.n)}: ${k.rx.e} ${k.rx.e > 1 ? "delas" : "dela"} entre ${k.rx.el.map(nomePer).join(", ")}.</p>` : ""}` + marcas("extras", TODAS.filter((x) => !ja(x) && !e.pericias.includes(x) && !k.subPer.includes(x)).map((x) => [x, nomePer(x)]), e.extras, k.nExtra);
    if (k.c.esp) h += `<span class="rot">Especialização, que dobra o bônus: escolha ${k.c.esp}</span>` + marcas("esp", [...k.prof].filter((x) => !k.espSub.includes(x)).sort(porN).map((x) => [x, nomePer(x)]), e.esp, k.c.esp);
    return h;
  }
  function passoEq(k) {
    return `<p class="dica">Já coloquei o equipamento inicial da classe. Mude se quiser.</p>`
      + sel("armadura", "Armadura", ARMADURAS.map((a) => [a[1], `${a[0]}${a[1] ? ` (CA ${a[2]}${a[3] > 5 ? " + DES" : a[3] ? " + DES até 2" : ""})` : ""}`]), e.armadura)
      + `<label class="op" style="margin-top:10px"><input type="checkbox" id="escudo"${e.escudo ? " checked" : ""}>Escudo (+2 na CA)</label>`
      + `<span class="rot">Armas (até 6)</span>` + marcas("armas", ARMAS.map((w) => [w.en, w.n, w.dado]), e.armas, 6)
      + `<label for="equipamento">Resto do equipamento</label><textarea id="equipamento" maxlength="2000">${esc(e.equipamento)}</textarea>`
      + texto("itemMagico", "Item mágico inicial", e.itemMagico, "Combine com o mestre");
  }
  const LIVRO = { XGE: "Xanathar", TCE: "Tasha", SCC: "Strixhaven", FTD: "Fizban", AAG: "Spelljammer", AI: "Acquisitions Inc.", AU: "Arcana Unleashed", LLK: "Kwalish", IDRotF: "Icewind Dale", FRHoF: "Heroes of Faerûn", EFA: "Eberron", BMT: "Many Things", SatO: "Sigil", WoW: "Warcraft" };
  function resumoMagia(x) {
    const t = { a: "ação", b: "ação bônus", r: "reação" }[x[5]] || x[5].replace("m", " min").replace("h", " h");
    const al = x[6] === "S" ? "pessoal" : x[6] === "T" ? "toque" : m1(Math.round(x[6] * 3) / 10);
    const d = x[7] === "i" ? "" : (x[7][0] === "C" ? "concentração, " : "") + x[7].replace("C", "").replace(/(\d+)m/, "$1 min").replace(/(\d+)h/, "$1 h").replace(/(\d+)r/, "$1 rodada");
    const [q, dado, tipo] = (x[8] || "").split(":"), SG = { str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR" };
    const ef = !q ? "" : q === "cura" ? `cura ${dado}` : (q === "atk" ? "ataque" : `resiste com ${SG[q]}`) + (dado ? `, ${dado} ${DANO_PT[tipo] || ""}` : "");
    return [t, al, d, ef, LIVRO[x[9]] || x[9]].filter(Boolean).join(" · ");
  }
  function passoMag(k) {
    const esp = [k.pacto ? `${k.pacto[0]} de pacto, de ${k.pacto[1]}º círculo` : "", k.esp1 && !(k.pacto && !k.multi) ? `${k.esp1} de 1º círculo` : "", k.esp2 && !(k.pacto && !k.multi) ? `${k.esp2} de 2º` : ""].filter(Boolean).join(", ");
    return `<p class="dica">Espaços de magia por dia: ${esp || "nenhum"}. As magias da subclasse, da raça e dos talentos entram além destas. O efeito completo de cada uma está no livro. As que não mostram livro são do Player’s Handbook de 2024.</p>` + k.listas.map((g) => {
      const M = MAGIAS.filter((x) => g.pode(x)), nt = k.multi ? `mc|${g.cl}|t` : "truques", nm = k.multi ? `mc|${g.cl}|m` : "magias";
      const lista = (nome, n, tem, max) => `<div class="grade mag">${M.filter((x) => x[2] === n).map((x) => { const on = tem.includes(x[1]); return `<label class="op"><input type="checkbox" id="${nome.replace(/\W/g, "")}-${x[1].replace(/\W/g, "")}" data-lista="${nome}" value="${esc(x[1])}"${on ? " checked" : ""}${!on && tem.length >= max ? " disabled" : ""}><span><b>${esc(x[0])}</b> <i>${esc(x[1])}</i><small>${esc(resumoMagia(x))}</small></span></label>`; }).join("")}</div>`;
      return (k.multi ? `<h4 class="sep">Magias de ${esc(g.n.toLowerCase())}</h4>` : "") + `<p class="dica">Você conjura com ${ATR[g.a][1]}. CD ${g.cd}, ataque ${sinal(g.atk)}.</p>`
        + (g.fixas.length ? `<div class="info"><b>Da subclasse, sempre prontas e sem gastar escolha:</b> ${g.fixas.map((x) => esc(magiaDe(x)[0])).join(", ")}.</div>` : "")
        + (k.fx.tr && g === k.listas[0] ? `<p class="dica">A subclasse dá ${k.fx.tr[0]} ${k.fx.tr[0] > 1 ? "truques" : "truque"} a mais${k.fx.tr[2] ? ", de necromancia, de qualquer lista" : `, da lista de ${k.fx.tr[1] === "D" ? "druida" : "mago"}`}. Eles já aparecem abaixo.</p>` : "")
        + (g.soSub ? "" : (g.truques ? `<span class="rot">Truques: ${g.sel.t.length} de ${g.truques}</span><p class="dica">Truques não gastam nada e podem ser usados à vontade.</p>` + lista(nt, 0, g.sel.t, g.truques) : "")
        + (g.soSub ? "" : `<span class="rot">Magias preparadas: ${g.sel.m.length} de ${g.prep}</span><p class="dica">1º círculo</p>` + lista(nm, 1, g.sel.m, g.prep))
        + (g.max > 1 ? `<p class="dica">2º círculo</p>` + lista(nm, 2, g.sel.m, g.prep) : ""));
    }).join("");
  }
  const passoFim = () => texto("nome", "Nome do personagem", e.nome) + texto("jogador", "Nome do jogador", e.jogador)
    + `<span class="rot">Idiomas: Comum e mais dois</span><div class="grade"><input type="text" id="idioma-0" aria-label="Primeiro idioma" maxlength="40" value="${esc(e.idiomas[0])}" placeholder="Ex.: Anão"><input type="text" id="idioma-1" aria-label="Segundo idioma" maxlength="40" value="${esc(e.idiomas[1])}" placeholder="Ex.: Élfico"></div>`
    + `<label for="historia">História e aparência</label><textarea id="historia" maxlength="8000" placeholder="Quem é, de onde veio, o que quer">${esc(e.historia)}</textarea>`;

  // ---------- Desenho ----------
  const passos = (k) => [
    ["classe", "Classe", k.multi ? k.titulo : k.C.n + (k.sub ? `, ${k.sub[0]}` : ""), passoClasse], ["bg", "Background", k.bg.n, passoBg], ["raca", "Raça", k.r.n + (e.opcao ? `, ${e.opcao}` : ""), passoRaca],
    ["atributos", "Atributos", k.at.join(" "), passoAtr], ["pericias", "Perícias", `${k.prof.size} treinadas`, passoPer], ["equipamento", "Equipamento", `CA ${k.ca}`, passoEq],
    ...(k.listas.some((l) => l.truques || l.prep) ? [["magias", "Magias", `${k.listas.reduce((s, l) => s + l.sel.t.length + l.sel.m.length, 0)} escolhidas`, passoMag]] : []), ["fim", "Nome e história", e.nome, passoFim],
  ];

  function ficha(k) {
    const li = (n, d) => `<li><b>${esc(n)}.</b> ${d}</li>`, g = k.magia;
    const nomes = (l) => l.map((x) => MAGIAS.find((m) => m[1] === x)).sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0])).map((m) => `${esc(m[0])} <small>(${esc(m[1])})</small>`).join(", ") || "nenhum escolhido";
    return `${k.av.length ? `<div class="pend" role="alert"><b>Ficha incompleta. Falta:</b>${k.av.map(([p, t]) => `<button type="button" data-ir="${p}">${esc(t)}</button>`).join("")}</div>` : ""}
${TEM[k.r.en] ? retrato(k.r.en, k.r.n, "grande") : ""}<h2>${esc(e.nome || "Sem nome ainda")}</h2><p class="sub">${esc(k.r.n)}${e.opcao ? ` (${esc(e.opcao)})` : ""}, ${esc(k.titulo)}${k.sub ? ` (${esc(k.sub[0])})` : k.multi ? "" : " (sem subclasse)"}, ${esc(k.bg.n)}${e.jogador ? `. Jogador: ${esc(e.jogador)}` : ""}</p>
<div class="hab">${ATR.map((a, i) => `<div><small>${a[2]}</small><b>${sinal(k.m[i])}</b><small>${k.at[i]}</small></div>`).join("")}</div>
<div class="num">${[[k.pv, "Pontos de vida"], [k.ca, "CA"], [sinal(k.ini), "Iniciativa"], [m1(k.vel), "Deslocamento"], ["+2", "Proficiência"], [k.passiva, "Percepção passiva"], [Object.entries(k.dados.reduce((o, [cl]) => (o[REGRAS[cl].d] = (o[REGRAS[cl].d] || 0) + 1, o), {})).map(([d, n]) => `${n}d${d}`).join(" "), "Dados de vida"]].map(([v, t]) => `<div><b>${v}</b><small>${t}</small></div>`).join("")}</div>
<h3>Ataques</h3><table><tr><th>Arma</th><th>Ataque</th><th>Dano</th></tr>${k.armas.map((w) => `<tr><td>${esc(w.n)}${w.mae && k.c.mae ? `<br><small>${esc(w.mae)}</small>` : ""}</td><td>${sinal(w.atk)}${w.p ? "" : "<br><small>sem treino</small>"}</td><td>${w.dano} ${DANO[w.tipo][0]}</td></tr>`).join("") || "<tr><td colspan=3>Nenhuma arma escolhida</td></tr>"}</table>${k.c.mae ? `<p><small>Maestria: escolha ${k.c.mae} tipos de arma para usar o efeito.</small></p>` : ""}
<h3>Resistências</h3><div class="cols">${ATR.map((a, i) => `<div class="${k.c.r.includes(i) ? "p" : ""}">${a[1]}<b>${sinal(k.res[i])}</b></div>`).join("")}</div>
<h3>Perícias</h3><div class="cols">${k.per.map((p) => `<div class="${p.p ? "p" : ""} ${p.x ? "x" : ""}">${p.n}<b>${sinal(p.v)}</b></div>`).join("")}</div>
${g ? `<h3>Magias</h3><p>Espaços: ${g.soSub ? "nenhum, são magias da subclasse" : [k.pacto && `${k.pacto[0]} de pacto (${k.pacto[1]}º)`, k.esp1 && !(k.pacto && !k.multi) && `${k.esp1} de 1º`, k.esp2 && !(k.pacto && !k.multi) && `${k.esp2} de 2º`].filter(Boolean).join(", ")}.</p>${k.listas.map((l) => `<p><b>${k.multi ? esc(l.n) + ": " : ""}CD ${l.cd}</b>, ataque ${sinal(l.atk)}, com ${ATR[l.a][1]}.</p>${l.truques ? `<p><b>Truques:</b> ${nomes(l.sel.t)}.</p>` : ""}${l.soSub ? "" : `<p><b>Preparadas:</b> ${nomes(l.sel.m)}.</p>`}${l.fixas.length ? `<p><b>Sempre prontas, da subclasse:</b> ${l.fixas.map((x) => `${esc(magiaDe(x)[0])} <small>(${esc(x)})</small>`).join(", ")}.</p>` : ""}`).join("")}` : ""}
<h3>Poderes da classe</h3><ul>${k.c.f.map(([n, d, r]) => li(n, esc(d) + (r && /^\d+$/.test(r[1]) ? ` <b>${r[1]} por descanso ${r[2] === "shortRest" ? "curto" : "longo"}.</b>` : ""))).join("")}${e.ordem ? li(`Ordem: ${e.ordem}`, k.taum ? "Um truque a mais e bônus de Sabedoria em duas perícias." : "Armas marciais e armadura melhor.") : ""}${e.estilo ? li(e.estilo, esc(ESTILOS[e.estilo])) : ""}</ul>${k.sub ? `<h3>${esc(k.sub[0])}</h3>${SUB_LIVRO[`${e.classe}:${k.sub[1]}`] ? `<p><small>${esc(SUB_LIVRO[`${e.classe}:${k.sub[1]}`])}</small></p>` : ""}${poderesSub(e.classe, k.sub[1]) ? `<ul>${poderesSub(e.classe, k.sub[1]).map(([n, d]) => li(n, md(d))).join("")}</ul>` : `<p>Subclasse: ${esc(k.sub[2])}. Anote aqui os poderes de nível 3 do livro.</p>`}${k.notas.length ? `<p><small><b>Já contado na ficha:</b> ${esc(k.notas.join("; "))}.</small></p>` : ""}` : ""}
<h3>Raça e talentos</h3><ul>${k.r.h.map((h) => `<li>${md(h)}</li>`).join("") || li(k.r.n, esc(k.r.o))}${k.tal.map((t) => li(t.n, t.d ? esc(t.d[0].toUpperCase() + t.d.slice(1)) + "." : "")).join("")}</ul>
<h3>Equipamento e idiomas</h3><p>${esc([k.arm[1] && k.arm[0], e.escudo && "escudo", ...k.armas.filter((w) => w.en !== "Unarmed Strike").map((w) => w.n.toLowerCase())].filter(Boolean).join(", "))}${e.equipamento ? ", " + esc(e.equipamento) : ""}</p>${e.itemMagico ? `<p><b>Item mágico:</b> ${esc(e.itemMagico)}</p>` : ""}<p><b>Ferramentas:</b> ${esc([k.bg.f, k.c.fer].filter(Boolean).join(", "))}.</p><p><b>Idiomas:</b> ${esc(k.idiomas.join(", "))}.</p>
${e.historia ? `<h3>História</h3><p style="white-space:pre-wrap">${esc(e.historia)}</p>` : ""}
<div class="baixar"><button type="button" class="pri" id="baixar">Baixar ficha</button><button type="button" id="imprimir">Imprimir ou PDF</button></div><p class="dica">O arquivo baixado é o que você manda para o mestre. Dá para abrir de novo aqui e continuar.</p>`;
  }

  function desenhar(soFicha) {
    const k = calcular(e);
    insistiu = "";
    if (!soFicha) {
      const foco = document.activeElement?.id;
      const l = passos(k); if (!l.some((p) => p[0] === aberto)) aberto = l[0][0];
      const i = l.findIndex((p) => p[0] === aberto), [id, t, , f] = l[i], falta = (p) => k.av.some((x) => x[0] === p);
      $("passos").innerHTML = `<nav class="trilha" aria-label="Passos">${l.map(([p, n], j) => `<button type="button" id="t-${p}" data-ir="${p}"${p === aberto ? ' aria-current="step"' : ""} class="${falta(p) ? "falta" : "ok"}"><i>${falta(p) ? j + 1 : "✓"}</i>${n}</button>`).join("")}</nav>`
        + `<article class="painel" id="p-${id}"><h2><i>${i + 1}</i>${t}</h2>${f(k)}<div class="nav">${i ? `<button type="button" id="ant" data-ir="${l[i - 1][0]}">Voltar</button>` : "<span></span>"}<button type="button" id="prox" class="pri" data-ir="${l[i + 1] ? l[i + 1][0] : "ficha"}">${l[i + 1] ? `Próximo: ${l[i + 1][1].toLowerCase()}` : "Ver a ficha"}</button></div></article>`;
      $(`t-${aberto}`).scrollIntoView({ block: "nearest", inline: "center" });
      if (foco) $(foco)?.focus({ preventScroll: true });
    }
    const y = $("ficha").scrollTop;
    $("ficha").innerHTML = ficha(k); $("ficha").scrollTop = y;
    $("resumo").textContent = `PV ${k.pv}  CA ${k.ca}${k.av.length ? `  Faltam ${k.av.length}` : "  Pronta"}`;
    salvar();
  }
  function ir(id) {
    if (id === "ficha") return $("ficha").scrollIntoView();
    aberto = id; desenhar(); $("passos").scrollIntoView();
  }

  // ---------- Eventos ----------
  $("passos").addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.ir) return ir(b.dataset.ir);
    if (b.dataset.set) {
      if (b.dataset.set === "classe") trocarClasse(b.dataset.v); else Object.assign(e, { raca: b.dataset.v, opcao: "", talento2: "" });
      arrumar(); desenhar(); $(b.id)?.focus({ preventScroll: true });
      if (b.dataset.set === "classe") document.querySelector("#passos .esc")?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (b.dataset.metodo) { metodo = b.dataset.metodo; if (metodo === "padrao" || (metodo === "pontos" && e.base.some((x) => !(x in PONTOS)))) e.base = [...REGRAS[e.classe].at]; desenhar(); }
  });
  $("passos").addEventListener("change", (ev) => {
    const x = ev.target, id = x.id;
    if (x.type === "text" || x.tagName === "TEXTAREA") return;
    if (x.dataset.lista?.startsWith("mc|")) { const [, cl, q] = x.dataset.lista.split("|"), o = e.mc[cl] || (e.mc[cl] = { t: [], m: [] }); o[q] = x.checked ? [...o[q], x.value] : o[q].filter((v) => v !== x.value); }
    else if (x.dataset.lista) { const l = e[x.dataset.lista]; e[x.dataset.lista] = x.checked ? [...l, x.value] : l.filter((v) => v !== x.value); }
    else if (id === "nv2" || id === "nv3") { const m = [e.multi[0] || "", e.multi[1] || ""]; m[id === "nv2" ? 0 : 1] = x.value; e.multi = m.some(Boolean) ? m : []; }
    else if (id === "classe") trocarClasse(x.value);
    else if (id === "sub") Object.assign(e, { sub: x.value, subOp: "", subPer: [] });
    else if (id === "escudo") e.escudo = x.checked;
    else if (id === "raca") Object.assign(e, { raca: x.value, opcao: "", talento2: "" });
    else if (id === "bg") Object.assign(e, { bg: x.value, talento: "", bgPer: [] });
    else if (id.startsWith("base-")) { const i = +id.slice(5), v = +x.value; if (metodo === "padrao") { const j = e.base.indexOf(v); if (j >= 0) e.base[j] = e.base[i]; } e.base[i] = v; }
    else if (id.startsWith("bonus-")) e.bonus[+id.slice(6)] = +x.value;
    else e[id] = x.value;
    arrumar(); desenhar();
  });
  $("passos").addEventListener("input", (ev) => {
    const x = ev.target;
    if (x.type !== "text" && x.tagName !== "TEXTAREA") return;
    if (x.id.startsWith("idioma-")) e.idiomas[+x.id.slice(7)] = x.value; else e[x.id] = x.value;
    desenhar(true);
  });
  $("ficha").addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.ir) return ir(b.dataset.ir);
    if (b.id !== "baixar" && b.id !== "imprimir") return;
    const falta = calcular(e).av;
    if (falta.length && insistiu !== b.id) {
      insistiu = b.id; const p = document.querySelector("#ficha .pend");
      p.classList.add("pisca"); p.scrollIntoView({ block: "center" }); p.querySelector("button").focus({ preventScroll: true });
      b.textContent = b.id === "baixar" ? "Baixar incompleta mesmo assim" : "Imprimir incompleta mesmo assim";
      return avisar(`Ainda ${falta.length > 1 ? `faltam ${falta.length} escolhas` : "falta 1 escolha"}. Toque no item da lista para ir até ele.`);
    }
    insistiu = "";
    if (b.id === "imprimir") return window.print();
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify(montarFicha(e))], { type: "application/json" }));
    a.href = url; a.download = `${(e.nome.trim() || "Personagem").replace(/[\\/:*?"<>|]/g, "")} - ficha.json`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    const n = calcular(e).av.length;
    avisar(n ? `Baixei, mas ainda falta preencher ${n} ${n > 1 ? "itens" : "item"}.` : "Ficha baixada. Mande o arquivo para o mestre.");
  });
  $("sortear").onclick = () => { sortear(); desenhar(); avisar("Personagem sorteado. Mude o que quiser."); };
  $("abrir").onclick = () => $("arquivo").click();
  $("arquivo").onchange = async (ev) => {
    const f = ev.target.files[0]; ev.target.value = ""; if (!f) return;
    try { const n = aceita(JSON.parse(await f.text())?.meta?.criador); if (!n) throw 0; e = n; metodo = "livre"; const o = [...e.base].sort((a, b) => b - a); if (o.join() === PADRAO.join()) metodo = "padrao"; desenhar(); avisar("Ficha aberta."); }
    catch { avisar("Esse arquivo não é uma ficha feita aqui."); }
  };
  $("limpar").onclick = () => {
    if (Date.now() - limparEm > 4000) { limparEm = Date.now(); $("limpar").textContent = "Apagar tudo? Toque de novo"; setTimeout(() => { $("limpar").textContent = "Começar de novo"; }, 4000); return; }
    limparEm = 0; $("limpar").textContent = "Começar de novo"; e = escolhasVazias(); metodo = "padrao"; aberto = "classe"; desenhar();
  };
  desenhar();
}
