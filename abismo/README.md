# Mesa do Mestre: Fora do Abismo

Versão da [Mesa do Mestre](../mestre/README.md) para a campanha Fora do Abismo. Instale pelo manifest:

`https://lowalonso.github.io/dicecloud-owlbear/abismo/manifest.json`

Combate, bestiário, ataques, condições, marcadores e Dice+/Embers funcionam como na original. **Use uma ou outra na sala, não as duas.**

## Aba Jornada (só o mestre vê)
- **Viagem:** dia, km, ritmo, comida e água. *Passar 1 dia* desconta 0,5 kg e 4 L por pessoa (personagens + companheiros
  com o grupo) e aplica o ritmo na perseguição. *Desfazer* vale até a próxima mudança na viagem ou na perseguição.
- **Perseguição drow:** nível de 0 a 5, começa em 4. Em 0 o rastro está perdido e nada sobe até os drows o reencontrarem.
- **Loucura:** *Falhou no teste* sobe o nível (do 3 volta ao 1) e rola efeito e duração em segredo. Tabelas do SRD 5.1.

## Aba NPCs (só o mestre vê)
- Os companheiros de viagem: situação, quem controla, nota, ficha com ataques, vida e condições. Os dez da aventura já vêm na lista.
- A ficha é a da criatura (`FICHA_DO_PERSONAGEM`) ou a que tiver o nome do NPC; **Trocar ficha** escolhe outra do bestiário. As que não são do SRD precisam ser importadas.
- **Iniciativa dos NPCs**, nesta aba e no Combate, rola a iniciativa em segredo de quem está com o grupo e põe no combate, com ou sem token.
  O Stool só entra se *Entra com o grupo* estiver marcado; **🎲 Iniciativa** rola a de um só.
- Com token na cena, a vida é a do token. O segundo plano copia as mudanças para a lista, e um token novo já entra com a vida guardada.

## Salvar no Firebase
No cartão **☁ Salvar no Firebase** da aba Jornada, cole o `firebaseConfig` (pode ser o do Diário; se ele estiver na sala, já vem
preenchido), dê o nome da campanha e crie a senha do mestre. O segundo plano do mestre passa a guardar:
- a Jornada, as fichas de "Meus", as notas de marcadores e as imagens escolhidas, que **voltam sozinhas** se sumirem;
- por cena: combate, fichas, vida e condições dos tokens e marcadores. Voltam em **Cenas salvas → Recuperar**, que só completa o que falta.

Campanha e senha juntas dão acesso aos dados em outra sala ou computador; a senha não tem recuperação. Os documentos ficam em
`campanhas/{campanha}/mestre/{sha256(campanha::senha)}/mesa-*`, caminho que as regras do Diário já aceitam. Mapas, imagens e tokens
não são copiados. Duas cenas duplicadas com o mesmo mapa dividem a mesma cópia.

Sem o Firebase, a Jornada fica só nos metadados da sala. O painel não mostra aos jogadores, mas não é um cofre: não escreva senhas nas notas.

## Bestiário
- O filtro **Abismo** mostra as criaturas do SRD que aparecem na campanha; ao buscar pelo nome, aparece também o que só está em **Todos**. As que não são do SRD ficam em listas de nomes:
  clique, cole a ficha do seu livro e ela vai para "Meus", só no seu navegador.
- O token arrastado da biblioteca liga na ficha de mesmo nome. Personagens como Jimjar e Ront usam a ficha da criatura
  e mantêm o próprio nome (`FICHA_DO_PERSONAGEM` em `campanha.js`).

## Para quem mexer no código
- O site é público: em `campanha.js` só entram nomes e números de regra, nunca fichas ou textos dos livros.
- Navegador, sala, menus e ferramenta usam o prefixo `mesa-abismo`. Só a ficha do token e o combate da cena mantêm as chaves
  `mesa-do-mestre/…`, porque a ficha do DiceCloud lê CA, condições e turno por elas. São dados de cada cena.
- O botão ✨ do Embers é uma preferência do navegador compartilhada com a ficha do DiceCloud e a Mesa do Mestre.
- Vêm de `../mestre`: o bestiário SRD, o leitor de fichas, o estilo base e os ícones. O resto é cópia adaptada.

Fichas e tabelas de loucura do SRD 5.1: Wizards of the Coast, licença CC-BY 4.0 (dados de 5e-bits/5e-database).
