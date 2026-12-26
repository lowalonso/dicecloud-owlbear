# Diário da Campanha (Fora do Abismo)

Diário, NPCs, lugares e missões da campanha, adaptado do [Diário da Tumba](https://github.com/lowalonso/tumba-diario-owlbear). Instale pelo manifest e ative na sala:

`https://lowalonso.github.io/dicecloud-owlbear/abismo-diario/manifest.json`

## O que muda em relação ao da Tumba
- **Lugares** no lugar do mapa de hexágonos: cada entrada tem nome e tipo, e a aba agrupa pelo nome do lugar.
- **Dia da campanha**: se a [Mesa do Mestre](../abismo/README.md) estiver na sala, segue o dia da aba Jornada. Sem ela, o mestre muda na aba Mestre.
- **Conexão**: se a Mesa do Mestre já usa o Firebase nesta sala, um toque conecta o diário. No navegador do mestre, a senha
  digitada na Mesa também abre o catálogo de NPCs.
- **Catálogo do mestre** com NPCs, lugares e missões: tudo começa oculto e aparece para os jogadores com **Revelar**. O segredo nunca vai junto.
- **Missões principais e secundárias**, separadas na lista. As antigas, sem tipo, contam como secundárias.
- **XP**: cada missão vale um XP por personagem (`xp`), que os jogadores veem quando ela é revelada. O mestre conclui (ganham esse valor) ou
  marca que falhou e escolhe quanto dar, o que só aparece depois. O ganho vai em `xpGanho` e o total é sempre somado das missões encerradas: reabrir tira.
- **Aviso de missão**: ao concluir ou falhar, um cartão (`missao.html`) abre na tela de todos, mesmo com o Diário fechado, e some em 9 segundos
  ou com um toque. Reabrir não avisa, e uma missão oculta não pode ser encerrada.
- **Versão nova**: ao abrir, o painel compara o `?v=` dele com a `version` do manifest publicado e troca sozinho; se já estava aberto, avisa.
- **PDF**: o botão ao lado do dia baixa um arquivo só, com diário, missões, NPCs e lugares. Usa apenas o que os jogadores leem, também
  quando quem baixa é o mestre. Se o Owlbear bloquear o download, o link abre `pdf.html` em outra aba e baixa por lá.
- **Usar retratos dos tokens da cena** (aba Mestre): acha os tokens pelo nome, usa a imagem deles como retrato e liga os tokens às
  fichas já reveladas. Fichas ocultas não são ligadas, porque os dados do token chegam aos jogadores.
- O arquivo de NPCs pode trazer o retrato em `retrato`, como link ou imagem pequena embutida (`data:`, até uns 13 mil caracteres: o aviso do Owlbear à mesa aceita 16 KB).
- Importar o mesmo arquivo de novo só acrescenta o que falta. Ocultar e revelar mantém o que os jogadores escreveram.

## Dados
Usa as mesmas regras do Firestore do Diário da Tumba. Tudo fica em `campanhas/{campanha}`: `diario`, `missoes`, `npcs` e `historico`,
e o catálogo do mestre em `mestre/{sha256(campanha::senha)}`, em `npcs`, `lugares` e `missoes`. Um lugar revelado vira uma entrada de `diario` com `tipo: "lugar"`. A Mesa do Mestre só usa coleções `mesa-*`, então as duas podem
dividir a campanha `fora-do-abismo`. O Diário da Tumba usa outra campanha e outro ID de extensão.

## Para quem mexer no código
- O site é público. O conteúdo da campanha **não** fica aqui: é um arquivo privado, importado na aba Mestre, no formato
  `{ npcs: [...], lugares: [...], missoes: [...] }` (ou só a lista de NPCs). Os campos que os jogadores recebem estão em `CATALOGOS`, em
  `db.js`; `segredo` e `capitulo` ficam só no catálogo.
- Nada do que os jogadores veem antes de o mestre revelar pode dar pista da história. Vale para o nome da
  extensão, exemplos nos campos e opções dos filtros (`GRUPOS_NEUTROS`, `TIPOS_LUGAR`).
- `vendor/jspdf.umd.min.js` é o jsPDF 4.2.1 (licença MIT), carregado só na hora de montar o PDF.
- A cada publicação: `python3 versionar.py X.Y.Z abismo-diario`, e suba também a `version` do manifest.
