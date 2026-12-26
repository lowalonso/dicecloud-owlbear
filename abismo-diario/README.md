# Diário: Fora do Abismo

Diário, NPCs, lugares e missões da campanha, adaptado do [Diário da Tumba](https://github.com/lowalonso/tumba-diario-owlbear). Instale pelo manifest e ative na sala:

`https://lowalonso.github.io/dicecloud-owlbear/abismo-diario/manifest.json`

## O que muda em relação ao da Tumba
- **Lugares** no lugar do mapa de hexágonos: cada entrada tem nome e tipo, e a aba agrupa pelo nome do lugar.
- **Dia no Subterrâneo**: se a [Mesa do Mestre](../abismo/README.md) estiver na sala, segue o dia da aba Jornada. Sem ela, o mestre muda na aba Mestre.
- **Conexão**: se a Mesa do Mestre já usa o Firebase nesta sala, um toque conecta o diário. No navegador do mestre, a senha
  digitada na Mesa também abre o catálogo de NPCs.
- **Usar retratos dos tokens da cena** (aba Mestre): acha os tokens pelo nome, usa a imagem deles como retrato e liga os tokens às
  fichas já reveladas. Fichas ocultas não são ligadas, porque os dados do token chegam aos jogadores.
- O arquivo de NPCs pode trazer o retrato em `retrato`, como link ou imagem pequena embutida (`data:`, até uns 13 mil caracteres: o aviso do Owlbear à mesa aceita 16 KB).
- Importar o mesmo arquivo de NPCs de novo só acrescenta os NPCs e os retratos que faltam. Ocultar e revelar um NPC mantém o que os jogadores escreveram.

## Dados
Usa as mesmas regras do Firestore do Diário da Tumba. Tudo fica em `campanhas/{campanha}`: `diario`, `missoes`, `npcs` e `historico`,
e o catálogo do mestre em `mestre/{sha256(campanha::senha)}/npcs`. A Mesa do Mestre só usa coleções `mesa-*`, então as duas podem
dividir a campanha `fora-do-abismo`. O Diário da Tumba usa outra campanha e outro ID de extensão.

## Para quem mexer no código
- O site é público. Os NPCs e os segredos **não** ficam aqui: são um arquivo privado, importado na aba Mestre como uma lista JSON de
  `{ nome, pronuncia, grupo, papel, local, faccao, atitude, status, texto, segredo, ordem }`. Tudo menos `segredo` aparece ao revelar.
- `GRUPOS`, em `util.js`, aparece no filtro dos jogadores: não ponha nomes que entreguem a história.
- A cada publicação: `python3 versionar.py X.Y.Z abismo-diario`, e suba também a `version` do manifest.
