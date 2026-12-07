# Mesa do Mestre (D&D 5e) para Owlbear Rodeo

Painel do mestre que mora no mesmo site da ficha do DiceCloud. Instale pelo manifest:

`https://lowalonso.github.io/dicecloud-owlbear/mestre/manifest.json`

Ative na sala para todos (os jogadores só veem a ordem de iniciativa; o resto é só do mestre).

## Combate e iniciativa
- **＋ Selecionados** (ou botão direito no token → **Adicionar ao combate**) põe tokens na ordem.
  Monstros com ficha entram com a iniciativa rolada em segredo; nomes repetidos viram "Grung 1", "Grung 2".
- A **iniciativa rolada na ficha do DiceCloud entra sozinha** no combate (pelo nome do personagem).
- **Começar / Próximo / ◀**: passa o turno, pula quem está com 0 PV, conta as rodadas, leva a câmera ao token
  da vez, desenha um anel dourado no token e avisa todo mundo ("É a sua vez!" para o dono do token).
- 👁 / 🙈 esconde um combatente da lista dos jogadores. ✕ tira do combate.
- Cada monstro tem barra de vida (só o mestre vê, no painel e sobre o token), campo de dano/cura e condições
  (os emojis das condições aparecem sobre o token para todos).
- Botão direito no token → **Vida e condições**: dano, cura e condições sem abrir o painel.

## Ataques, danos e efeitos
- Abra o monstro na lista do combate: cada ação vira botão. **⚔ Atacar** rola o ataque contra a CA do alvo
  (acertou/errou/crítico), rola o dano (dobra os dados no crítico) e oferece **Aplicar** no token alvo.
- Ações com teste de resistência (sopros, venenos): rola o dano uma vez, rola a resistência de cada monstro
  alvo e calcula metade; jogadores alvo recebem um aviso na tela com a CD.
- Recarga (5–6) tem botão próprio. Magias de monstros conjuradores (Mago, Sacerdote...) têm botão **Conjurar**.
- Alvo: a seleção no mapa (selecione os alvos antes de clicar) ou um combatente escolhido na lista.
- **Rolagens pelo Dice+** (dados 3D), iguais às da ficha. 🔒 deixa as rolagens secretas (só o mestre vê o dado
  e o resultado). Sem o Dice+, o painel sorteia sozinho. As abertas aparecem no mesmo cartão de rolagens da ficha.
- ✨ **Embers**: cada ataque ou magia anima do token do monstro até o alvo (golpes por tipo de arma, mordidas,
  garras, projéteis, sopros em cone, explosões). Crítico, falha crítica e erro ganham um marcador.

## Bestiário
- 334 fichas do SRD 5.1 com nomes em português; o filtro **Tumba** mostra as 108 que aparecem na campanha.
- As criaturas exclusivas dos livros (yuan-ti, grungs, dinossauros do Volo, girallon, Acererak...) não podem ir
  num site público: em **Criaturas da Tumba que não são do SRD**, clique no nome, copie a ficha do seu PDF e cole.
  O leitor entende português e inglês e transforma ataques, danos, CDs e recargas em botões.
- **Vincular aos selecionados** liga a ficha aos tokens (PV pela média ou rolados). Fichas próprias podem ser
  editadas, exportadas e importadas em JSON (ficam no navegador do mestre).

## Tokens dos monstros
- Na ficha do monstro, **Pôr no mapa**: na primeira vez abre a biblioteca de imagens do Owlbear já buscando pelo nome;
  a imagem escolhida fica guardada e das próximas vezes os tokens (quantos quiser) vão direto para o centro da tela,
  com a ficha ligada e, se marcado, já no combate.
- Arrastar da biblioteca um token cujo nome é o de um monstro do bestiário (em português ou inglês, ou o nome entre
  parênteses) ou cuja imagem já foi escolhida antes liga a ficha sozinho.

## Mapa
- **Marcadores**: quebra-cabeça, armadilha, porta secreta, tesouro, perigo, nota. Cada um é uma caixa escura com o texto,
  do tamanho da grade. **📍 Clicar no mapa** ativa a ferramenta Marcador do Mestre e o marcador nasce onde você
  clicar. Começam escondidos dos jogadores; revele, esconda, vá até ou apague pela lista.
- **Notas do mestre no marcador**: selecione o marcador no mapa (ou clique no nome dele na lista, ou use o menu
  "Notas do puzzle") e o painel mostra resumo, como funciona, pistas, solução (escondida até clicar), testes e CDs,
  consequências e recompensa. Dados no texto (ex.: 4d10) viram botões de rolar. Dá para anexar uma imagem da sua
  biblioteca do Owlbear e pô-la no mapa escondida, para revelar aos jogadores. As notas ficam no marcador, na cena.
- **Importar notas de puzzles** (arquivo .json, link ou texto colado): `[{ "nome": "Cubo de Moa", "titulo", "resumo", "funcionamento",
  "pistas": [..], "solucao", "testes": [{ "teste", "cd", "efeito" }], "consequencias", "recompensa", "obs", "imagem": "url" }]`.
  O `nome` casa com o texto do marcador (sem diferença de acento/maiúscula). Notas sem marcador na cena ficam guardadas
  neste navegador e entram sozinhas quando você criar um marcador com esse nome.
- **Cubos dos nove deuses trapaceiros** de Omu: quem pegou cada cubo, salvo na sala.
- Rolagem livre, esconder/revelar tokens selecionados.

Fichas do SRD 5.1: Wizards of the Coast, licença CC-BY 4.0 (dados de 5e-bits/5e-database).
