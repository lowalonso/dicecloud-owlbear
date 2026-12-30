# DiceCloud Roller para Owlbear Rodeo

Extensão do Owlbear Rodeo que traz sua ficha do DiceCloud v2 (D&D 5e) para dentro da mesa.

- **Topo:** retrato, nível e classes, CA, iniciativa (toque para rolar), deslocamento e proficiência.
- **Ficha:** vida com botões −10 a +10 (e vida temporária), atributos com teste e resistência,
  perícias, recursos com bolinhas e descansos.
- **Combate:** vida, armas e ataques, ações bônus, reações.
- **Magias:** CD e ataque, espaços de magia como bolinhas em cada círculo, magias com Conjurar.
- **Itens:** inventário por recipiente, armas com Usar.
- **Mais:** efeitos ativos, características, proficiências e anotações.
- **Log:** últimas rolagens de toda a mesa.

Toda rolagem e todo uso (Usar, Conjurar, Mostrar a todos) aparece para a sala inteira
num cartão no topo da tela. **Usar** e **Conjurar** avisam a mesa, gastam o que a ação consome
(espaço de magia do círculo, usos, recursos como pontos de ki) e já rolam o ataque e os danos.

## Contagem de vida, espaços e recursos

- Vida: botões **−10 −5 −1 +1 +5 +10** em cada barra.
- Vida temporária: usa a barra da ficha quando existe; senão, um contador local.
  O dano na vida normal consome primeiro a vida temporária.
- Espaços de magia, dados de vida e recursos: botões **−** e **+**.
- **Descanso curto / longo** restauram o que a ficha marca para cada descanso
  (o longo também restaura vida e espaços de magia; dados de vida ficam por sua conta).
- Sem login, a contagem fica só no seu navegador. Com login (Opções → Entrar no DiceCloud),
  cada alteração também é gravada na ficha do DiceCloud. A gravação usa a mesma conexão do
  site do DiceCloud (não é uma API oficial) e exige permissão de edição na ficha.
- Se a ficha for alterada no DiceCloud, o valor de lá passa a valer (atualização em até 1 minuto).

## Como instalar

A extensão é só um site estático (sem build). Ela precisa estar hospedada em HTTPS.

1. Publique esta pasta em um host estático (Netlify, Vercel, Cloudflare Pages ou GitHub Pages).
2. No Owlbear Rodeo: perfil → **Extensions** → **Add Extension** → cole a URL do
   `manifest.json` (ex.: `https://seu-site.netlify.app/manifest.json`).
3. Ative a extensão na sala. Cada jogador abre o ícone do d20, cola o link da própria
   ficha em **Opções** e clica em **Salvar e carregar**.

**GitHub Pages em repositório de projeto** (`usuario.github.io/repo/`): os caminhos do
`manifest.json` começam com `/`, então troque para `/repo/icon.svg`, `/repo/index.html`
e `/repo/background.html`.

Para testar localmente: `npx serve .` e use `http://localhost:3000/manifest.json`.
Abrir `index.html` fora do Owlbear também funciona (as rolagens só aparecem no histórico local).

## Ficha

- A ficha precisa estar pública no DiceCloud (**Compartilhar → qualquer pessoa com o link pode ver**),
  ou você entra com usuário e senha em **Opções → Ficha privada**.
- Mudou a ficha? Clique em ↻ para recarregar os modificadores.

## Dados 3D (Dice+)

Se a extensão **Dice+** estiver ativa na sala, as rolagens são enviadas para ela
(`1d20+mod`, `2d20kh1+mod`, `2d20kl1+mod`) e os dados 3D rolam na tela de todos.
O resultado aparece no cartão de notificação. Sem o Dice+, a extensão sorteia os dados sozinha.
A extensão Dice oficial do Owlbear não aceita rolagens vindas de outras extensões.

## Rolagem

- **Normal** respeita vantagem/desvantagem já definida na ficha para aquela perícia.
- **Vantagem / Desvantagem** forçam 2d20 ficando com o maior / menor.
- 20 e 1 naturais são destacados.

## Arquivos

- `manifest.json` — manifesto da extensão
- `index.html`, `main.js`, `style.css` — painel
- `background.html`, `background.js` — notificações e histórico para todos na sala
- `toast.html`, `toast.js` — cartão de notificação
- `dicecloud.js` — API do DiceCloud, leitura da ficha e rolagem
- `eco.js` — token do Cavaleiro do Eco (painel e segundo plano)
- `ddp.js` — gravação das alterações na ficha do DiceCloud

## Efeitos do Embers

Com a extensão **Embers** ativa na sala, **Usar** e **Conjurar** animam a magia ou o golpe do seu token até os tokens
selecionados (selecione os alvos antes de clicar). Há receitas próprias para as magias mais comuns (Raio de Fogo,
Bola de Fogo, Mãos Flamejantes, Mísseis Mágicos, Curar Ferimentos, Raio Guia...), golpes por tipo de arma, flechas e
virotes, e, para o resto, um efeito escolhido pelo tipo de dano e pela área. Crítico e falha crítica ganham um marcador.
Em **Opções → Efeitos visuais** dá para desligar e para vincular o seu token (senão vale o token com o nome do personagem).

## Bárbaro (regra de 2024)

Na aba Combate, o cartão **🪓 Bárbaro** junta tudo:
- **Fúria** (Entrar/Encerrar): gasta 1 uso, soma o dano da Fúria (+2) nos ataques com Força, dá vantagem em testes e
  resistências de Força e, na barra de vida, aparece **🔥 Levei [n] Físico (½)** para o dano contundente, perfurante e cortante.
  Com **Conhecimento Primitivo**, Acrobacia, Intimidação, Percepção, Furtividade e Sobrevivência viram teste de Força (com vantagem).
- **Ataque Descuidado**: vantagem nos ataques com Força até o começo do seu próximo turno.
- **Frenesi** (Berserker): com Fúria e Descuidado, o 1º acerto com Força do turno soma 2d6 sozinho.
- **Atacante Selvagem** (talento): no 1º acerto com arma do turno, o dano rola 2 vezes e fica o maior.
- **Embers:** explosão laranja ao entrar em Fúria, marcador vermelho no Ataque Descuidado, fogo no alvo no Frenesi, impacto no Atacante Selvagem e teia no alvo da Rede.
- **Rede**: pede a resistência de Destreza (CD 8 + Des + proficiência) ao mestre; quem falha fica Contido.
- "1 vez por turno" zera quando começa o seu turno no combate da Mesa do Mestre (fora de combate, depois de 20 s).

## Cavaleiro do Eco (guerreiro)

O cartão **👥 Eco** aparece na aba Combate, mesmo se a ficha só trouxer a subclasse como texto:
- **Manifestar**: põe na cena o token "Eco", cópia do token do guerreiro com um véu azulado, com CA 14 + proficiência e 1 PV na Mesa do Mestre.
  O guerreiro ganha o status 👥 enquanto o eco existir. Manifestar de novo troca o eco antigo pelo novo.
- **Trocar**: inverte a posição dos dois tokens. **Você / Eco** escolhe de onde saem os ataques com arma e o golpe do Embers.
- **Desencadear Encarnação**: gasta 1 uso e faz um ataque corpo a corpo a mais pelo eco.
- O eco some sozinho com 0 PV, se o guerreiro cair ou ficar incapacitado, ou se terminar o turno a mais de 9 m (no combate da Mesa do Mestre).
- Jogador sem permissão para criar ou mover tokens: a extensão pede ao mestre, que precisa estar na sala.

## Ladino e Lâmina da Alma (regra de 2024)

Todo ladino tem Ação Ardilosa (nível 2) e golpe desarmado, e Mira Firme se a ficha citar. O resto é da Lâmina da Alma.

- **Lâminas psíquicas** (1d6 e, na ação bônus, 1d4) com Vex e Ataque Furtivo. O Embers corta de perto e arremessa de longe.
- Nome próprio: se o jogador trocar o título em negrito das lâminas no texto da subclasse, a extensão usa esse nome. Com "cartas" ou "baralho", o Embers arremessa.
- **Dados psiônicos**: contador próprio; o descanso curto devolve 1 e o longo devolve todos.
- **Reforço Psiônico**: depois de rolar uma perícia proficiente, o cartão oferece somar o dado, que só é gasto se o teste passar.
- **Sussurros Psíquicos**: escolhe os alvos, rola as horas e usa primeiro o uso grátis do descanso longo.
- **Mira Firme**: vantagem no próximo ataque.
- **Ação Ardilosa** com Disparada, Desengajar e Esconder (rola Furtividade), e **Golpe Desarmado** se a ficha não tiver um. As lâminas aparecem primeiro na lista de armas.
- **Bugbear**: o Ataque Surpresa (+2d6 por acerto) entra sozinho na 1ª rodada do combate da Mesa contra quem ainda não teve turno. Fora dela, há um botão.
- **Maestria**: as escolhas anotadas pelo criador ("Tipos escolhidos") valem mesmo sem a arma no inventário.
- O que a ficha não tiver (dados, lâminas, ações) a extensão completa com contadores locais.

## Druida

- **Forma Selvagem**: 83 animais do SRD 5.1 (`feras.js`), filtrados por nível (ND, voo e Círculo da Lua), com busca, ficha e estrela para marcar as formas conhecidas. Ao virar, gasta 1 uso, dá os PV temporários, troca CA, Força, Destreza e Constituição, põe o token do tamanho do animal com o status 🐾 e mostra os ataques dele. Transformado, só conjura o que a regra permite.
- **Formas conhecidas**: lidas da ficha, na frase "Formas conhecidas: Cavalo de Montaria, Gato." da característica Forma Selvagem. Mexer nas estrelas passa a valer no lugar dela.
- **Regra**: 2024 por padrão. Se a Forma Selvagem da ficha é ação ou volta toda no descanso curto, segue a de 2014 (os PV do animal entram como temporários, e a forma acaba com eles).
- **Círculos**: Terra (Auxílio da Terra), Lua, Mar (Ira do Mar), Estrelas (Forma Estrelada, Raio Guia grátis), Esporos (Halo, Entidade Simbiótica), Fogo Selvagem (token do espírito), Pastor (Totem) e Sonhos (Bálsamo).
- **Golpe Certeiro** (2024, qualquer classe): aparece por arma em Armas e ataques, com o atributo de conjuração, opção de dano radiante e o dado extra dos níveis 5, 11 e 17. O de 2014 (com concentração) segue como vantagem.
- **Magias com resistência** (Constrição, Onda Trovejante, Raio Lunar, Esquentar Metal…): o mestre rola pela Mesa. Valem também para o bruxo.

## Magias de área

Vale para qualquer classe. Formas e medidas em `areas.js`; magia fora da lista usa a medida escrita na ficha ("esfera de 3 m de raio", "cubo de 6 m", "cone de 4,5 m", "linha de 18 m").

- Ao conjurar, a forma certa (círculo, quadrado, cone, cubo ou linha) segue o mouse no mapa. Clique para escolher; Esc cancela sem gastar nada.
- Quem está dentro vira alvo sozinho, aliados inclusive: a extensão rola o dano, o mestre rola as resistências pela Mesa e o efeito aparece na área.
- A área fica no mapa enquanto a magia dura e some com a concentração. Nas instantâneas, some em 6 segundos.
- Raio Lunar e Esfera Flamejante: "Causar dano" move a área. Braços de Hadar e afins saem em volta do token, sem mira.
- Sem mapa, sem token ou sem a ferramenta de mira, abre a lista de alvos.

## Cura e suporte

Vale para qualquer classe. As magias aparecem também na aba Combate.

- **Cura** (Curar Ferimentos, Palavra Curativa, poções dadas, Cura pelas Mãos, Bálsamo…): você escolhe quem recebe, e a extensão rola, mostra o efeito e soma. Em outro jogador, entra na ficha dele; se a extensão dele estiver fechada, fica anotada no token até abrir. Em NPC com vida na Mesa, o mestre soma no token. "Só rolar" mantém a cura na mão.
- **Auxílio**: até 3 criaturas ganham PV atuais e máximos (+5 por círculo acima do 1º). Na ficha de jogador, o máximo extra só aparece na extensão, até o descanso longo.
- **Restauração Menor**: tira do token cego, surdo, paralisado ou envenenado.
- **Resistência** (2024): escolhe o aliado e o tipo de dano, e um botão rola o 1d4 a menos.
- **Mente Tática** (guerreiro) e **Vida Passada** (renascido): depois de um teste de atributo ou perícia, um cartão soma o dado. A Mente Tática só gasta o Retomar o Fôlego se o teste passar.
- **Retomar o Fôlego** soma a cura na sua vida e volta 1 uso no descanso curto (2024).
- **Bom Fruto**: 10 frutos por 24 horas, entregues pelo cartão 🍓.
- **Uma vez por dia sem espaço**: se a característica da ficha disser isso de uma magia, ela ganha um uso grátis.
- **Braçadeiras de Arqueiro** equipadas somam +2 no dano dos arcos, também no Golpe Certeiro. Se a ação da ficha citar as braçadeiras ou já tiver o +2, nada é somado.

## Bruxo

Vale para todo bruxo; Mente Desperta e Magias Psíquicas são só do Grande Antigo (2024).

- Cartão com os espaços de pacto, Astúcia Mágica, Pérola do Poder (se tiver o item), Mente Desperta e a troca de dano das Magias Psíquicas.
- As magias de combate aparecem também na aba Combate, em Ações e Ações bônus, com o efeito resumido. Gastam o mesmo espaço da aba Magias.
- Sussurros Dissonantes, Riso Histérico, Força Fantasmagórica e Fogo das Fadas pedem a resistência ao mestre e põem o status em quem falhar.
  Quem brilha com o Fogo das Fadas (🎆) dá vantagem a todos os ataques feitos pela extensão. Com a linhagem drow, há um uso grátis por dia.
- Invisibilidade põe o status no token, dá vantagem ao ataque e acaba sozinha. Armadura de Agathys devolve o frio com um botão.
- Rajada Agonizante e Rajada Repulsiva são lidas das características da ficha; o Carisma só entra se o dano ainda não tiver o bônus.

## Monge

Vale para todo monge; a Técnica Bêbada é só do Mestre Bêbado. Ficha com pontos de ki segue a regra de 2014, com foco, a de 2024. Ação que a ficha já traz não se repete.

- Cartão com os pontos de foco. Em Ações bônus: Rajada de Golpes (golpe a golpe, com a Técnica Bêbada), Defesa Paciente, Passo do Vento e soco extra. Em Reações: Defletir Ataques e Devolver o ataque.
- Metabolismo Sobrenatural enche o foco e cura.

## Ferramentas

As ferramentas em que o personagem é proficiente aparecem com 🛠️ depois das perícias e rolam do mesmo jeito. O atributo vem da ficha;
se ela só tiver a proficiência, vale o do livro de 2024 (ladrão com Destreza, cervejeiro com Inteligência, cozinheiro com Sabedoria, ferreiro com Força).

## Versão nova

O Owlbear guarda a versão com que a sala abriu. Se sair outra, o painel avisa e o botão **Atualizar** troca na hora.

## Tablet e toque

- Em tela de toque, os botões, abas, bolinhas e campos ficam maiores. Tocar rápido em −1 ou +1 não dá zoom na página.
- O painel usa a altura livre do tablet. O botão **↔** no topo alterna entre estreito e largo; no largo, a ficha se arruma em mais colunas. A escolha fica salva no aparelho.
- **Magia de área com o dedo:** o painel encolhe, o toque no mapa posiciona a área (dá para tocar em outro ponto ou arrastar) e **Confirmar aqui** conjura.
  Tocar de novo no mesmo ponto também confirma. **Cancelar** não gasta nada. Com mouse nada muda: um clique escolhe e Esc cancela.

## XP e inspiração

- **XP:** a barra no topo mostra o XP, a meta e quanto falta para o próximo nível (tabela do 5e). Toque nela para somar ou tirar.
  O valor começa no que está registrado no DiceCloud e fica salvo na sala; com login, o que for somado também vira um registro
  de experiência na ficha. O DiceCloud não aceita XP negativo, então tirar vale só na sala.
- **Dado de inspiração:** o mestre abre 🎁 (no alto do painel), escolhe o dado (d4 a d12) e dá a um jogador. Antes do próximo
  ataque, teste, resistência ou iniciativa, a extensão pergunta se ele soma o dado. Se não usar, o dado fica guardado. Um por vez.
- Em 🎁 o mestre também dá XP a um jogador ou a todos.

## Concentração

Toda magia de concentração conjurada pelo painel vira a concentração atual, com o cartão **🔮 Concentrando em…** (Combate e
Magias) e o status 🔮 no token. Conjurar outra encerra a anterior (e os efeitos dela, como Bênção e Marca do Caçador).
Dano tirado na barra de vida pede sozinho a resistência de Constituição (CD 10 ou metade do dano, até 30; os cliques
seguidos contam como um dano só). Falhar, cair a 0 PV ou entrar em Fúria encerra. Conjurador de Guerra dá vantagem. Ao acabar, a área que a magia
desenhou no mapa (Escuridão, Teia…) é apagada. As magias de destruição de 2014 (Golpe Abrasador…) entram na concentração
quando acertam. A Maldição do Hexblade não é de concentração: fica junto com a Bruxaria.

## Mão inábil

Armas leves (adaga, espada curta, cimitarra, machadinha, clava, foice, martelo leve, besta de mão) ganham o botão
**Mão inábil**: ataque de ação bônus sem somar o modificador no dano (com o estilo Combate com Duas Armas, soma).
Se a ficha já tem a versão "segunda mão" da arma, vale a da ficha.

## Mesa do Mestre

A pasta [`mestre/`](mestre/README.md) tem a extensão do mestre (iniciativa, bestiário, combate dos monstros com Dice+
e Embers, marcadores no mapa). Manifest: `https://lowalonso.github.io/dicecloud-owlbear/mestre/manifest.json`.

A pasta [`abismo/`](abismo/README.md) tem a versão para a campanha Fora do Abismo, com viagem, perseguição, loucura e companheiros.
Manifest: `https://lowalonso.github.io/dicecloud-owlbear/abismo/manifest.json`.

## Publicar uma versão nova

O iframe das extensões no Owlbear guarda os arquivos em cache. A cada publicação rode
`python3 versionar.py X.Y.Z` (põe `?v=X.Y.Z` em todos os imports e nos manifests) e suba a versão nos `manifest.json`.

