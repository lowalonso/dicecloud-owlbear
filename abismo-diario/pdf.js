// Monta o PDF do diário no navegador, só com as listas públicas (as que os jogadores leem) e só com os campos escolhidos aqui.
import { TIPOS_DIARIO, TIPOS_LUGAR, ATITUDES, STATUS_NPC, STATUS_MISSAO, CATEGORIAS_MISSAO, categoriaDa, encerrada, xpGanho, xpTotal, xpTexto, GRUPOS, iniciais, ms, normalizar } from "./util.js?v=1.3.0";

const LARG = 210, ALT = 297, MARG = 18, UTIL = LARG - MARG * 2; // A4 em mm
const TINTA = [42, 34, 22], CINZA = [115, 103, 82], OURO = [150, 100, 20];
const PT = 0.3528; // 1 ponto em mm

let carregando;
function carregarJsPDF() {
  carregando ??= new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = new URL("./vendor/jspdf.umd.min.js?v=1.3.0", import.meta.url).href;
    s.onload = () => ok(window.jspdf.jsPDF);
    s.onerror = () => { carregando = null; erro(new Error("jsPDF não carregou")); };
    document.head.append(s);
  });
  return carregando;
}

// As fontes do PDF cobrem o português, mas não emoji nem símbolos soltos.
const limpar = (s) => String(s ?? "").normalize("NFC").replace(/→/g, "->").replace(/←/g, "<-").replace(/−/g, "-").replace(/✓/g, "x")
  .replace(/[^\n\x20-\x7e\xa1-\xff–—‘’“”„•…€™ŒœŠšŽžŸ]/g, "");

/** Retrato quadrado em JPEG, cortado como na ficha. null se a imagem não deixa ser copiada. */
function lerRetrato(url) {
  return new Promise((ok) => {
    const img = new Image();
    const fim = setTimeout(() => ok(null), 10000);
    img.crossOrigin = "anonymous";
    img.onerror = () => { clearTimeout(fim); ok(null); };
    img.onload = () => {
      clearTimeout(fim);
      try {
        const c = document.createElement("canvas"), lado = Math.min(img.width, img.height);
        c.width = c.height = Math.min(360, lado);
        const x = c.getContext("2d");
        x.fillStyle = "#e9dfc8";
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, (img.width - lado) / 2, (img.height - lado) * 0.2, lado, lado, 0, 0, c.width, c.height);
        ok(c.toDataURL("image/jpeg", 0.85));
      } catch { ok(null); }
    };
    img.src = url;
  });
}

export async function gerarPdf({ diario, missoes, npcs }, lerNotas) {
  const JsPDF = await carregarJsPDF();
  const vivos = (l) => l.filter((x) => !x.apagado);
  const pessoas = vivos(npcs).sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || String(a.nome).localeCompare(b.nome));
  const [retratos, notas] = await Promise.all([
    Promise.all(pessoas.map((n) => (n.retrato ? lerRetrato(n.retrato) : null))),
    Promise.all(pessoas.map((n) => lerNotas(n.id))),
  ]);

  const doc = new JsPDF({ unit: "mm", format: "a4", compress: true });
  let y = MARG;
  const fonte = (estilo, tam, cor = TINTA, familia = "times") => { doc.setFont(familia, estilo); doc.setFontSize(tam); doc.setTextColor(...cor); };
  const cabe = (h) => { if (y + h > ALT - MARG) { doc.addPage(); y = MARG; return false; } return true; };

  /** Escreve um parágrafo com **negrito** e *itálico*, quebrando linha e página. */
  function paragrafo(texto, { tam = 11, cor = TINTA, base = "normal", x = MARG, larg = UTIL, familia = "times", depois = 1.5 } = {}) {
    const alt = tam * PT * 1.35;
    const estilos = { normal: ["normal", "bold", "italic"], italic: ["italic", "bolditalic", "normal"], bold: ["bold", "bold", "bolditalic"] }[base];
    const partes = limpar(texto).replace(/\[\[(.+?)\]\]/g, "$1").split(/(\*\*.+?\*\*|\*(?!\s)[^*]+?\*)/).filter(Boolean)
      .map((p) => (/^\*\*.+\*\*$/.test(p) ? [p.slice(2, -2), estilos[1]] : /^\*[^*]+\*$/.test(p) ? [p.slice(1, -1), estilos[2]] : [p, estilos[0]]));
    let linha = [], usado = 0;
    const soltar = () => {
      while (linha.length && !linha.at(-1)[0].trim()) linha.pop();
      cabe(alt);
      let px = x;
      for (const [t, e, w] of linha) { fonte(e, tam, cor, familia); doc.text(t, px, y + tam * PT); px += w; }
      y += alt;
      linha = [];
      usado = 0;
    };
    for (const [trecho, estilo] of partes) {
      for (let palavra of trecho.split(/(\s+)/).filter(Boolean)) {
        fonte(estilo, tam, cor, familia);
        if (/^\s+$/.test(palavra)) palavra = " ";
        let w = doc.getTextWidth(palavra);
        if (palavra === " " && !linha.length) continue;
        if (usado + w > larg && linha.length && palavra !== " ") soltar();
        while (w > larg) { // palavra maior que a linha, como um link
          let n = palavra.length;
          while (n > 1 && doc.getTextWidth(palavra.slice(0, n)) > larg) n--;
          linha.push([palavra.slice(0, n), estilo, larg]);
          soltar();
          palavra = palavra.slice(n);
          fonte(estilo, tam, cor, familia);
          w = doc.getTextWidth(palavra);
        }
        linha.push([palavra, estilo, w]);
        usado += w;
      }
    }
    if (linha.length) soltar();
    y += depois;
  }

  /** O mesmo texto com marcações da tela: ## subtítulo, - lista, > citação. */
  function texto(t, op = {}) {
    const x = op.x ?? MARG, larg = op.larg ?? UTIL;
    for (const l of String(t ?? "").split(/\r?\n/)) {
      const item = l.match(/^\s*[-•]\s+(.*)$/);
      if (!l.trim()) y += 1.5;
      else if (/^##\s+/.test(l)) { cabe(14); y += 1; paragrafo(l.replace(/^##\s+/, ""), { ...op, base: "bold", tam: 12, cor: OURO }); }
      else if (/^>\s?/.test(l)) paragrafo(l.replace(/^>\s?/, ""), { ...op, base: "italic", x: x + 6, larg: larg - 6 });
      else if (item) {
        cabe(6);
        fonte("normal", 11);
        doc.text("•", x + 2, y + 11 * PT);
        paragrafo(item[1], { ...op, x: x + 6, larg: larg - 6, depois: 0.5 });
      } else paragrafo(l, op);
    }
  }

  const sumario = [];
  function secao(nome) {
    doc.addPage();
    y = MARG;
    sumario.push([nome, doc.getNumberOfPages()]);
    paragrafo(nome, { tam: 24, base: "bold", cor: OURO, depois: 2 });
    doc.setDrawColor(...OURO);
    doc.setLineWidth(0.4);
    doc.line(MARG, y, LARG - MARG, y);
    y += 6;
  }
  function grupo(nome) { if (cabe(28)) y += 2; paragrafo(nome.toUpperCase(), { tam: 9, base: "bold", cor: CINZA, familia: "helvetica", depois: 2 }); }
  function titulo(nome, detalhe) {
    cabe(24);
    paragrafo(nome || "Sem título", { tam: 14, base: "bold", depois: 0.3 });
    if (detalhe) paragrafo(detalhe, { tam: 9, cor: CINZA, familia: "helvetica", depois: 1.5 });
  }
  const junta = (...p) => p.filter(Boolean).join(" · ");
  const quandoFoi = (d) => junta(d.sessao && `Sessão ${d.sessao}`, d.dia != null && `Dia ${d.dia}`, d.autor && `por ${d.autor}`);

  const entradas = vivos(diario).filter((d) => d.tipo !== "lugar").sort((a, b) => (a.sessao || 0) - (b.sessao || 0) || ms(a.criado) - ms(b.criado));
  if (entradas.length) {
    secao("Diário");
    for (const d of entradas) {
      titulo(d.titulo, junta((TIPOS_DIARIO[d.tipo] || TIPOS_DIARIO.nota).nome, quandoFoi(d)));
      texto(d.texto);
      y += 5;
    }
  }

  const quests = vivos(missoes).sort((a, b) => ms(a.criado) - ms(b.criado));
  if (quests.length) {
    secao("Missões");
    if (xpTotal(quests)) paragrafo(`**XP ganho em missões:** ${xpTexto(xpTotal(quests))} por personagem`, { tam: 12, depois: 4 });
    for (const [cat, nome] of [["principal", "Missões principais"], ["secundaria", "Missões secundárias"]]) {
      const lista = quests.filter((m) => categoriaDa(m) === cat);
      if (!lista.length) continue;
      grupo(nome);
      for (const m of lista) {
        titulo(m.titulo, junta((STATUS_MISSAO[m.status] || STATUS_MISSAO.ativa).nome, m.origem && `Pedido de ${m.origem}`, encerrada(m) ? `Ganharam ${xpTexto(xpGanho(m))} por personagem` : m.xp && `Vale ${xpTexto(m.xp)} por personagem`));
        if (m.recompensa) paragrafo(`**Recompensa:** ${m.recompensa}`);
        texto(m.texto);
        y += 5;
      }
    }
  }

  if (pessoas.length) {
    secao("NPCs");
    const doGrupo = (n) => (GRUPOS.includes(n.grupo) ? n.grupo : "Outros");
    for (const g of GRUPOS) {
      const lista = pessoas.filter((n) => doGrupo(n) === g);
      if (!lista.length) continue;
      grupo(g);
      for (const n of lista) {
        const i = pessoas.indexOf(n), lado = 34, x = MARG + lado + 5, larg = UTIL - lado - 5;
        cabe(lado + 4);
        const topo = y, pagina = doc.getNumberOfPages();
        if (retratos[i]) doc.addImage(retratos[i], "JPEG", MARG, topo, lado, lado);
        else {
          doc.setFillColor(233, 223, 200);
          doc.rect(MARG, topo, lado, lado, "F");
          fonte("bold", 26, OURO);
          doc.text(limpar(iniciais(n.nome)), MARG + lado / 2, topo + lado / 2 + 3, { align: "center" });
        }
        const op = { x, larg };
        paragrafo(n.nome || "Sem nome", { ...op, tam: 14, base: "bold", depois: 0.3 });
        paragrafo(junta(n.papel, (ATITUDES[n.atitude] || ATITUDES.neutro).nome, STATUS_NPC[n.status]), { ...op, tam: 9, cor: CINZA, familia: "helvetica", depois: 1.5 });
        if (n.pronuncia) paragrafo(`Pronúncia: ${n.pronuncia}`, { ...op, base: "italic" });
        if (n.local) paragrafo(`**Onde encontrar:** ${n.local}`, op);
        if (n.faccao) paragrafo(`**Facção:** ${n.faccao}`, op);
        texto(n.texto, op);
        const dele = notas[i].sort((a, b) => ms(a.criado) - ms(b.criado));
        if (dele.length) paragrafo("Anotações dos jogadores", { ...op, tam: 9, base: "bold", cor: OURO, familia: "helvetica" });
        for (const nt of dele) { paragrafo(`${nt.autor || "?"}:`, { ...op, tam: 9, base: "bold", cor: CINZA, familia: "helvetica", depois: 0.3 }); texto(nt.texto, op); }
        if (doc.getNumberOfPages() === pagina) y = Math.max(y, topo + lado);
        y += 6;
      }
    }
  }

  const lugares = vivos(diario).filter((d) => d.tipo === "lugar").sort((a, b) => (a.dia ?? 0) - (b.dia ?? 0) || ms(a.criado) - ms(b.criado));
  if (lugares.length) {
    secao("Lugares");
    const porNome = new Map();
    for (const l of lugares) {
      const k = normalizar(l.lugar).trim();
      porNome.set(k, [...(porNome.get(k) || []), l]);
    }
    for (const lista of porNome.values()) {
      const nome = lista[0].lugar || "Lugar";
      if (lista.length > 1 || (lista[0].titulo && lista[0].titulo !== nome)) grupo(nome);
      for (const l of lista) {
        titulo(l.titulo || l.lugar, junta(TIPOS_LUGAR[l.tipoLugar], quandoFoi(l)));
        texto(l.texto);
        y += 5;
      }
    }
  }

  // Capa com o sumário, e o número nas outras páginas.
  doc.setPage(1);
  y = 80;
  paragrafo("Diário da Campanha", { tam: 34, base: "bold", cor: OURO, depois: 3 });
  paragrafo(new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }), { tam: 12, cor: CINZA, depois: 14 });
  if (!sumario.length) paragrafo("O diário ainda está em branco.");
  for (const [nome, pag] of sumario) {
    fonte("normal", 14);
    doc.text(nome, MARG, y);
    doc.text(String(pag), LARG - MARG, y, { align: "right" });
    doc.link(MARG, y - 6, UTIL, 8, { pageNumber: pag });
    y += 9;
  }
  for (let p = 2; p <= doc.getNumberOfPages(); p++) {
    doc.setPage(p);
    fonte("normal", 9, CINZA, "helvetica");
    doc.text(String(p), LARG / 2, ALT - 9, { align: "center" });
  }
  doc.setProperties({ title: "Diário da Campanha" });
  return { blob: doc.output("blob"), semRetrato: pessoas.filter((n, i) => n.retrato && !retratos[i]).length };
}

export async function baixarPdf(dados, lerNotas) {
  const r = await gerarPdf(dados, lerNotas);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(r.blob);
  a.download = `diario-da-campanha-${new Date().toLocaleDateString("sv-SE")}.pdf`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return r;
}
