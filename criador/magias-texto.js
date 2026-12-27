// Texto das magias em português, pela regra de 2024. As do SRD 5.2.1 (CC BY 4.0) são tradução; as outras são resumo próprio.
// r: o que a magia faz. s: círculos superiores ou melhoria de truque. c: componentes. m: material. rit: ritual.
const MAGIA_TEXTO = {
 "Friends": {
  "r": "Uma criatura que você possa ver no alcance faz um teste de resistência de Sabedoria. Se falhar, fica com a condição Enfeitiçado por você pela duração. O alvo passa automaticamente se não for Humanoide, se estiver em combate com você ou se você já usou esta magia nele nas últimas 24 horas.\n\nA magia acaba antes se o alvo sofrer dano, ou se você fizer uma jogada de ataque, causar dano ou obrigar alguém a fazer um teste de resistência. Quando a magia acaba, o alvo sabe que foi enfeitiçado por você.",
  "c": "S",
  "m": "um pouco de maquiagem"
 },
 "Druidcraft": {
  "r": "Sussurrando aos espíritos da natureza, você cria um dos efeitos a seguir dentro do alcance.\n\nSensor do clima: você cria um efeito sensorial Miúdo e inofensivo que prevê como estará o tempo no local pelas próximas 24 horas. O efeito pode aparecer como um globo dourado para céu limpo, uma nuvem para chuva, flocos caindo para neve, e assim por diante. Ele dura 1 rodada.\n\nFlorescer: você faz uma flor desabrochar, uma vagem se abrir ou um broto de folha brotar na hora.\n\nEfeito sensorial: você cria um efeito sensorial inofensivo, como folhas caindo, fadas espectrais dançando, uma brisa suave, o som de um animal ou um leve cheiro de gambá. O efeito precisa caber em um cubo de 1,5 m.\n\nBrincar com fogo: você acende ou apaga uma vela, uma tocha ou uma fogueira.",
  "c": "VS"
 },
 "Shillelagh": {
  "r": "Um porrete ou bordão que você possui está imbuído do poder da natureza. Pela duração, você pode usar seu atributo de conjuração em vez de Força para as jogadas de ataque e dano de ataques corpo a corpo usando aquela arma, e o dado de dano da arma se torna um d8. Se o ataque causar dano, pode ser dano de força ou o tipo de dano normal da arma (sua escolha).\n\nA magia termina mais cedo se você conjurá-la novamente ou se largar a arma.",
  "s": "Melhoria de truque: o dado de dano muda quando você alcança os níveis 5 (d10), 11 (d12) e 17 (2d6).",
  "c": "VS",
  "m": "visco"
 },
 "Sacred Flame": {
  "r": "Um brilho semelhante a uma chama desce sobre uma criatura que você pode ver dentro do alcance. O alvo precisa passar em um teste de resistência de Destreza ou sofre 1d8 de dano radiante. O alvo não ganha nenhum benefício de cobertura ou cobertura de Três Quartos para este teste.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Thorn Whip": {
  "r": "Um chicote de cipó cheio de espinhos estala contra uma criatura no alcance. Faça um ataque de magia corpo a corpo. Se acertar, o alvo sofre 1d6 de dano perfurante e, se for Grande ou menor, você pode puxá-lo até 3 m para perto de você.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "VS",
  "m": "o caule de uma planta com espinhos"
 },
 "Frostbite": {
  "r": "Um frio entorpecente se forma sobre uma criatura que você possa ver no alcance. Ela faz um teste de resistência de Constituição. Se falhar, sofre 1d6 de dano de frio e tem desvantagem na próxima jogada de ataque com arma que fizer até o fim do próximo turno dela.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "VS"
 },
 "Mending": {
  "r": "Esta magia repara uma única quebra ou rasgo em um objeto que você toca, como um elo de corrente quebrado, duas metades de uma chave quebrada, uma capa rasgada ou um odre de vinho vazando. Desde que a ruptura ou rasgo não seja superior a 0,3 m em qualquer dimensão, você conserta, sem deixar vestígios do dano anterior.\n\nEsta magia pode reparar fisicamente um item mágico, mas não pode restaurar a magia de tal objeto.",
  "c": "VS",
  "m": "duas magnetitas"
 },
 "Control Flames": {
  "r": "Escolha uma chama não mágica que você veja no alcance e que caiba em um cubo de 1,5 m. Você faz uma destas coisas:\n\n• Espalha a chama 1,5 m em uma direção, na hora, desde que haja madeira ou outro combustível ali.\n• Apaga na hora as chamas dentro do cubo.\n• Dobra ou reduz pela metade a área de luz plena e de penumbra da chama, muda a cor dela, ou as duas coisas. Dura 1 hora.\n• Faz formas simples aparecerem e se mexerem dentro das chamas, como o vulto de uma criatura, um objeto ou um lugar. Dura 1 hora.\n\nConjurando várias vezes, você mantém até três efeitos não instantâneos ativos ao mesmo tempo, e pode encerrar um deles com uma ação.",
  "c": "S"
 },
 "Create Bonfire": {
  "r": "Você cria uma fogueira mágica no chão, em um ponto que veja no alcance. Até a magia acabar, ela ocupa um cubo de 1,5 m. Toda criatura que estiver nesse espaço quando você conjurar faz um teste de resistência de Destreza e sofre 1d8 de dano de fogo se falhar. A criatura também faz o teste quando entra no espaço da fogueira pela primeira vez no turno ou termina o turno ali.\n\nA fogueira incendeia objetos inflamáveis na área que não estejam sendo vestidos nem carregados.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 nos níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Toll the Dead": {
  "r": "Você aponta para uma criatura que veja no alcance, e um único toque de sino fúnebre soa a até 3 m dela. O alvo faz um teste de resistência de Sabedoria e sofre 1d8 de dano necrótico se falhar. Se o alvo já tiver perdido algum ponto de vida, o dano é 1d12.",
  "s": "Melhoria de truque: o dano aumenta em um dado nos níveis 5 (2d8 ou 2d12), 11 (3d8 ou 3d12) e 17 (4d8 ou 4d12).",
  "c": "VS"
 },
 "Elementalism": {
  "r": "Você exerce controle sobre os elementos, criando um dos seguintes efeitos dentro do alcance.\n\nChamar o ar: Você cria uma brisa forte o suficiente para ondular tecidos, agitar poeira, farfalhar folhas e fechar portas e venezianas abertas, tudo em um cubo de 1,5 m. Portas e venezianas mantidas abertas por alguém ou algo não são afetadas.\n\nChamar a terra: Você cria uma fina camada de poeira ou areia que cobre superfícies em uma área de 1,5 m de lado, ou faz com que uma única palavra apareça em sua caligrafia em um pedaço de terra ou areia.\n\nChamar o fogo: Você cria uma fina nuvem de brasas inofensivas e fumaça colorida e perfumada em um cubo de 1,5 m. Você escolhe a cor e o perfume, e as brasas podem acender velas, tochas ou lâmpadas naquela área. O cheiro da fumaça permanece por 1 minuto.\n\nChamar a água: Você cria um spray de névoa fria que umedece levemente criaturas e objetos em um cubo de 1,5 m. Alternativamente, você cria 1 xícara de água limpa em um recipiente aberto ou em uma superfície, e a água evapora em 1 minuto.\n\nEsculpir Elemento: Você faz com que sujeira, areia, fogo, fumaça, névoa ou água que possa caber em um cubo de 0,3 m assumam uma forma grosseira (como a de uma criatura) por 1 hora.",
  "c": "VS"
 },
 "Sorcerous Burst": {
  "r": "Você dispara energia de feiticeiro contra uma criatura ou objeto dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 1d8 de dano de um tipo que você escolher: Ácido, Frio, Fogo, Elétrico, Veneno, Psíquico ou Trovejante.\n\nSe você tirar um 8 em um d8 para esta magia, você pode rolar outro d8 e adicioná-lo ao dano. Quando você conjura esta magia, o número máximo desses d8 que você pode adicionar ao dano da magia é igual ao seu modificador de atributo de conjuração.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Sword Burst": {
  "r": "Um círculo de lâminas espectrais gira em volta de você por um instante. Todas as outras criaturas a até 1,5 m de você fazem um teste de resistência de Destreza e sofrem 1d6 de dano de força se falharem.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "V"
 },
 "Starry Wisp": {
  "r": "Você dispara um ponto de luz contra uma criatura ou objeto dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 1d8 de dano radiante e, até o final do seu próximo turno, ele emite penumbra em um raio de 3 m e não pode se beneficiar da condição Invisível.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Dancing Lights": {
  "r": "Você cria até quatro luzes do tamanho de tochas dentro do alcance, com aparência de tochas, lanternas ou globos brilhantes que flutuam pela duração. Se preferir, você junta as quatro luzes em uma forma brilhante Média, vagamente humanoide. Qualquer que seja a forma, cada luz emite penumbra em um raio de 3 m.\n\nCom uma ação bônus, você pode mover as luzes até 18 m para um espaço dentro do alcance. Cada luz precisa estar a até 6 m de outra luz criada por esta magia, e uma luz some se sair do alcance da magia.",
  "c": "VS",
  "m": "um pouco de fósforo"
 },
 "True Strike": {
  "r": "Guiado por um lampejo de intuição mágica, você faz um ataque com a arma usada na conjuração da magia. O ataque usa o seu atributo de conjuração nas jogadas de ataque e de dano, no lugar de Força ou Destreza. Se o ataque causar dano, ele pode ser radiante ou do tipo normal da arma (você escolhe).",
  "s": "Melhoria de truque: seja o dano radiante ou do tipo normal da arma, o ataque causa dano radiante extra quando você alcança os níveis 5 (1d6), 11 (2d6) e 17 (3d6).",
  "c": "S",
  "m": "uma arma com a qual você tenha proficiência e que valha 1 PC ou mais"
 },
 "Minor Illusion": {
  "r": "Você cria um som ou a imagem de um objeto dentro do alcance, que dura pela duração. A ilusão acaba se você conjurar esta magia de novo.\n\nSe uma criatura usar a ação Estudar para examinar o som ou a imagem, ela pode perceber que é uma ilusão com um teste bem-sucedido de Inteligência (Investigação) contra a CD da sua magia. Se uma criatura perceber a ilusão pelo que ela é, a ilusão fica tênue para ela.\n\nSom: o volume pode ir de um sussurro a um grito. Pode ser a sua voz, a voz de outra pessoa, o rugido de um leão, o rufar de tambores ou qualquer outro som que você escolher. O som continua sem parar pela duração, ou você pode fazer sons separados em momentos diferentes antes de a magia acabar.\n\nImagem: a imagem de um objeto, como uma cadeira, pegadas na lama ou um baú pequeno, não pode ser maior que um cubo de 1,5 m. Ela não cria som, luz, cheiro nem qualquer outro efeito sensorial. Interagir fisicamente com a imagem revela que é uma ilusão, porque as coisas a atravessam.",
  "c": "S",
  "m": "um pouco de lã"
 },
 "Infestation": {
  "r": "Uma nuvem de ácaros, pulgas e outros parasitas aparece por um instante sobre uma criatura que você veja no alcance. Ela faz um teste de resistência de Constituição. Se falhar, sofre 1d6 de dano de veneno e se move 1,5 m em uma direção aleatória, se puder se mover e tiver deslocamento de pelo menos 1,5 m. Role 1d4 para a direção: 1 norte, 2 sul, 3 leste, 4 oeste. Esse movimento não provoca ataques de oportunidade e, se a direção estiver bloqueada, o alvo não se move.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "VS",
  "m": "uma pulga viva"
 },
 "Wrath": {
  "r": "Você arremessa uma esfera de energia contra um alvo no alcance. Faça um ataque de magia à distância. Se acertar, o alvo sofre 1d8 de dano elétrico e o deslocamento dele cai 3 m até o fim do seu próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 nos níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Lightning Lure": {
  "r": "Um laço de energia elétrica atinge uma criatura à sua escolha que você veja a até 4,5 m. Ela faz um teste de resistência de Força. Se falhar, é puxada até 3 m em linha reta na sua direção e, se terminar a até 1,5 m de você, sofre 1d8 de dano elétrico.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 nos níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "V"
 },
 "Mind Sliver": {
  "r": "Você crava uma farpa psíquica na mente de uma criatura que veja no alcance. Ela faz um teste de resistência de Inteligência. Se falhar, sofre 1d6 de dano psíquico e subtrai 1d4 do próximo teste de resistência que fizer até o fim do seu próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "V"
 },
 "Light": {
  "r": "Você toca em um objeto Grande ou menor que não esteja sendo vestido nem carregado por outra pessoa. Até a magia terminar, o objeto emite luz plena em um raio de 6 m e penumbra por mais 6 m adicionais. A luz pode ser colorida como você quiser.\n\nCobrir o objeto com algo opaco bloqueia a luz. A magia acaba se você a conjurar de novo.",
  "c": "V",
  "m": "um vaga-lume ou musgo fosforescente"
 },
 "Booming Blade": {
  "r": "Você brande a arma usada na conjuração e faz um ataque corpo a corpo com ela contra uma criatura a até 1,5 m. Se acertar, o alvo sofre os efeitos normais do ataque e fica envolto em energia trovejante até o início do seu próximo turno. Se ele se mover 1,5 m ou mais por vontade própria antes disso, sofre 1d8 de dano trovejante e a magia acaba.",
  "s": "Melhoria de truque: no nível 5, o ataque causa 1d8 de dano trovejante extra ao acertar, e o dano por se mover sobe para 2d8. Os dois aumentam em 1d8 no nível 11 (2d8 e 3d8) e no nível 17 (3d8 e 4d8).",
  "c": "S",
  "m": "uma arma corpo a corpo que valha pelo menos 1 PP"
 },
 "Green-Flame Blade": {
  "r": "Você brande a arma usada na conjuração e faz um ataque corpo a corpo com ela contra uma criatura a até 1,5 m. Se acertar, o alvo sofre os efeitos normais do ataque, e você pode fazer um fogo verde saltar dele para outra criatura à sua escolha que você veja a até 1,5 m dele. Essa segunda criatura sofre dano de fogo igual ao seu modificador de atributo de conjuração.",
  "s": "Melhoria de truque: no nível 5, o ataque causa 1d8 de dano de fogo extra ao acertar, e o dano na segunda criatura sobe para 1d8 + o seu modificador de conjuração. Os dois aumentam em 1d8 no nível 11 (2d8 e 2d8) e no nível 17 (3d8 e 3d8).",
  "c": "S",
  "m": "uma arma corpo a corpo que valha pelo menos 1 PP"
 },
 "Message": {
  "r": "Você aponta para uma criatura dentro do alcance e sussurra uma mensagem. O alvo (e só ele) ouve a mensagem e pode responder em um sussurro que só você escuta.\n\nVocê pode conjurar esta magia através de objetos sólidos se conhecer o alvo e souber que ele está do outro lado da barreira. Silêncio mágico, 30 cm de pedra, metal ou madeira, ou uma folha fina de chumbo bloqueiam a magia.",
  "c": "S",
  "m": "um fio de cobre"
 },
 "Mold Earth": {
  "r": "Escolha uma porção de terra ou pedra que você veja no alcance e que caiba em um cubo de 1,5 m. Você faz uma destas coisas:\n\n• Se for terra solta, você a escava na hora, arrasta pelo chão e deposita a até 1,5 m. O movimento não tem força para causar dano.\n• Faz formas, cores ou as duas coisas aparecerem na terra ou na pedra, escrevendo palavras, criando imagens ou desenhando padrões. Dura 1 hora.\n• Se a terra ou a pedra estiver no chão, ela vira terreno difícil. Ou, se já for terreno difícil, vira terreno normal. Dura 1 hora.\n\nConjurando várias vezes, você mantém no máximo dois efeitos não instantâneos ativos ao mesmo tempo, e pode encerrar um deles com uma ação.",
  "c": "S"
 },
 "Shape Water": {
  "r": "Escolha uma área de água que você veja no alcance e que caiba em um cubo de 1,5 m. Você faz uma destas coisas:\n\n• Move a água ou muda o fluxo dela na hora, até 1,5 m em qualquer direção. O movimento não tem força para causar dano.\n• Faz a água tomar formas simples e se mexer como você mandar. Dura 1 hora.\n• Muda a cor ou a opacidade da água, de modo igual em toda ela. Dura 1 hora.\n• Congela a água, desde que não haja criaturas nela. Ela descongela em 1 hora.\n\nConjurando várias vezes, você mantém no máximo dois efeitos não instantâneos ativos ao mesmo tempo, e pode encerrar um deles com uma ação.",
  "c": "S"
 },
 "Mage Hand": {
  "r": "Uma mão espectral flutuante aparece em um ponto que você escolher dentro do alcance. Ela dura pela duração, e some se ficar a mais de 9 m de você ou se você conjurar esta magia de novo.\n\nAo conjurar a magia, você pode usar a mão para manipular um objeto, abrir uma porta ou recipiente destrancado, guardar ou pegar um item de um recipiente aberto, ou derramar o conteúdo de um frasco.\n\nCom a ação Magia nos seus turnos seguintes, você pode controlar a mão assim de novo. Como parte dessa ação, pode mover a mão até 9 m.\n\nA mão não pode atacar, ativar itens mágicos nem carregar mais de 5 kg.",
  "c": "VS"
 },
 "Guidance": {
  "r": "Você toca uma criatura voluntária e escolhe uma perícia. Até a magia acabar, a criatura soma 1d4 em qualquer teste de atributo que use a perícia escolhida.",
  "c": "VS"
 },
 "Word of Radiance": {
  "r": "Um clarão ardente irrompe de você em uma emanação de 1,5 m. Cada criatura à sua escolha que você veja na área faz um teste de resistência de Constituição e sofre 1d6 de dano radiante se falhar.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "V",
  "m": "um símbolo em forma de sol"
 },
 "Magic Stone": {
  "r": "Você toca de um a três seixos e os imbui de magia. Você ou outra pessoa pode fazer um ataque de magia à distância com um dos seixos, arremessando com a mão ou com uma funda. Arremessado com a mão, o alcance é de 18 m. Se outra pessoa atacar com o seixo, ela soma o seu modificador de atributo de conjuração na jogada de ataque, e não o dela. Se acertar, o alvo sofre dano de concussão igual a 1d6 + o seu modificador de conjuração. Acertando ou errando, a magia acaba naquele seixo.\n\nSe você conjurar esta magia de novo, ela acaba nos seixos que ainda restarem da vez anterior.",
  "c": "VS"
 },
 "Spare the Dying": {
  "r": "Escolha uma criatura dentro do alcance que tenha 0 pontos de vida e não esteja morta. A criatura se torna Estável.",
  "s": "Melhoria de truque: o alcance dobra quando você alcança os níveis 5 (9 m), 11 (18 m) e 17 (36 m).",
  "c": "VS"
 },
 "Prestidigitation": {
  "r": "Você cria um efeito mágico dentro do alcance. Escolha o efeito entre as opções abaixo. Se você conjurar esta magia várias vezes, poderá ter até três de seus efeitos não instantâneos ativos por vez.\n\nEfeito Sensorial: Você cria um efeito sensorial instantâneo e inofensivo, como uma chuva de faíscas, uma lufada de vento, notas musicais fracas ou um odor estranho.\n\nBrincar com fogo: Você acende ou apaga instantaneamente uma vela, uma tocha ou uma pequena fogueira.\n\nLimpar ou Sujar: Você limpa ou suja instantaneamente um objeto de até 30 cm de lado.\n\nSensação Menor: Você resfria, aquece ou dá sabor a até 30 cm cúbicos de material inanimado por 1 hora.\n\nMarca Mágica: Você faz uma cor, uma pequena marca ou um símbolo aparecer em um objeto ou superfície por 1 hora.\n\nCriação Menor: Você cria uma bugiganga não mágica ou uma imagem ilusória que caiba em sua mão. Dura até o final do seu próximo turno. Uma bugiganga não pode causar danos e não tem valor monetário.",
  "c": "VS"
 },
 "Produce Flame": {
  "r": "Uma chama bruxuleante aparece em sua mão e fica lá pela duração. Enquanto estiver lá, a chama não emite calor e não acende nada, e emite luz plena em um raio de 6 m e penumbra por mais 6 m adicionais. A magia termina se você conjurá-la novamente.\n\nAté que a magia termine, você pode realizar uma ação Magia para lançar fogo em uma criatura ou objeto a até 18 m de você. Faça um ataque de magia à distância. Se acertar, o alvo sofre 1d8 de dano de fogo.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Blade Ward": {
  "r": "Até a magia acabar, sempre que uma criatura fizer uma jogada de ataque contra você, ela subtrai 1d4 da jogada.",
  "c": "VS"
 },
 "Arcane Pulse": {
  "r": "Você solta um pulso de energia arcana em uma emanação de 3 m a partir de você. Cada criatura à sua escolha na área faz um teste de resistência de Constituição. Se falhar, sofre 1d8 de dano de força e o deslocamento dela cai 3 m (mínimo 0) até o fim do seu próximo turno.",
  "c": "VS"
 },
 "Fire Bolt": {
  "r": "Você atira um cisco de fogo em uma criatura ou objeto dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 1d10 de dano de fogo. Um objeto inflamável atingido por esta magia começa a queimar se não estiver sendo usado ou carregado.",
  "s": "Melhoria de truque: o dano aumenta em 1d10 quando você alcança os níveis 5 (2d10), 11 (3d10) e 17 (4d10).",
  "c": "VS"
 },
 "Ray of Frost": {
  "r": "Um raio gélido de luz branco-azulada dispara contra uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, ele sofre 1d8 de dano de frio e o deslocamento dele é reduzido em 3 m até o início do seu próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Gust": {
  "r": "Você agarra o ar e cria um destes efeitos em um ponto que veja no alcance:\n\n• Uma criatura Média ou menor à sua escolha faz um teste de resistência de Força e, se falhar, é empurrada até 1,5 m para longe de você.\n• Um sopro move um objeto que ninguém esteja segurando nem carregando e que pese até 2,5 kg, empurrando-o até 3 m para longe de você, sem força para causar dano.\n• Um efeito sensorial inofensivo com o ar, como folhas farfalhando, o vento batendo janelas ou a sua roupa ondulando na brisa.",
  "c": "VS"
 },
 "Eldritch Blast": {
  "r": "Você dispara um raio de energia crepitante. Faça um ataque de magia à distância contra uma criatura ou objeto dentro do alcance. Se acertar, o alvo sofre 1d10 de dano de força.",
  "s": "Melhoria de truque: a magia cria dois raios no nível 5, três no nível 11 e quatro no nível 17. Você pode apontar os raios para o mesmo alvo ou para alvos diferentes. Faça uma jogada de ataque separada para cada raio.",
  "c": "VS"
 },
 "Poison Spray": {
  "r": "Você espalha névoa tóxica em uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 1d12 de dano de veneno.",
  "s": "Melhoria de truque: o dano aumenta em 1d12 quando você alcança os níveis 5 (2d12), 11 (3d12) e 17 (4d12).",
  "c": "VS"
 },
 "Resistance": {
  "r": "Você toca uma criatura voluntária e escolhe um tipo de dano: ácido, concussão, frio, fogo, elétrico, necrótico, perfurante, veneno, radiante, cortante ou trovejante. Quando a criatura sofrer dano do tipo escolhido antes de a magia acabar, ela reduz o dano total sofrido em 1d4. Uma criatura só pode se beneficiar desta magia uma vez por turno.",
  "c": "VS"
 },
 "Acid Splash": {
  "r": "Você cria uma bolha ácida em um ponto dentro do alcance, onde ela explode em uma esfera de 1,5 m de raio. Cada criatura naquela esfera precisa passar em um teste de resistência de Destreza ou sofre 1d6 de dano ácido.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 quando você alcança os níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "VS"
 },
 "Primal Savagery": {
  "r": "Magia primal afia seus dentes ou suas unhas para um golpe corrosivo. Faça um ataque de magia corpo a corpo contra uma criatura a até 1,5 m. Se acertar, o alvo sofre 1d10 de dano ácido. Depois do ataque, dentes e unhas voltam ao normal.",
  "s": "Melhoria de truque: o dano aumenta em 1d10 nos níveis 5 (2d10), 11 (3d10) e 17 (4d10).",
  "c": "S"
 },
 "Thaumaturgy": {
  "r": "Você manifesta um pequeno prodígio: cria um dos efeitos abaixo dentro do alcance. Se você conjurar esta magia várias vezes, poderá ter até três de seus efeitos de 1 minuto ativos por vez.\n\nOlhos Alterados: Você altera a aparência dos seus olhos por 1 minuto.\n\nVoz estrondosa: Sua voz aumenta até três vezes mais alto que o normal por 1 minuto. Pela duração, você terá vantagem em testes de Carisma (Intimidação).\n\nJogo de Fogo: Você faz com que as chamas pisquem, brilhem, diminuam ou mudem de cor por 1 minuto.\n\nMão Invisível: Você instantaneamente faz com que uma porta ou janela destrancada se abra ou feche.\n\nSom Fantasma: Você cria um som instantâneo que se origina de um ponto de sua escolha dentro do alcance, como o estrondo de um trovão, o grito de um corvo ou sussurros ameaçadores.\n\nTremores: Você causa tremores inofensivos no solo por 1 minuto.",
  "c": "V"
 },
 "Chill Touch": {
  "r": "Canalizando o frio da sepultura, faça um ataque de magia corpo a corpo contra um alvo ao seu alcance. Se acertar, o alvo sofre 1d10 de dano necrótico e não pode recuperar pontos de vida até o final do seu próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d10 quando você alcança os níveis 5 (2d10), 11 (3d10) e 17 (4d10).",
  "c": "VS"
 },
 "Shocking Grasp": {
  "r": "Um raio sai de você para uma criatura que você tenta tocar. Faça um ataque de magia corpo a corpo contra o alvo. Se acertar, o alvo sofre 1d8 de dano elétrico e não pode realizar ataques de oportunidade até o início do próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Thunderclap": {
  "r": "Cada criatura em uma emanação de 1,5 m a partir de você faz um teste de resistência de Constituição e sofre 1d6 de dano trovejante se falhar. O estrondo pode ser ouvido a até 30 m.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 nos níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "S"
 },
 "Vicious Mockery": {
  "r": "Você solta uma série de insultos misturados com encantamentos sutis em uma criatura que você pode ver ou ouvir dentro do alcance. O alvo precisa passar em um teste de resistência de Sabedoria ou sofre 1d6 de dano psíquico e terá desvantagem na próxima jogada de ataque antes do final do próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d6 quando você alcança os níveis 5 (2d6), 11 (3d6) e 17 (4d6).",
  "c": "V"
 },
 "Entropic Embrace": {
  "r": "Reação, quando você faz um teste de d20 com vantagem ou desvantagem e tira o mesmo número nos dois dados. A essência do Vazio fortalece você pela duração: você fica envolto em sombras, com aparência azul-escura ou roxa, e ganha estes benefícios.\n\nCalma sobrenatural: você passa automaticamente nos testes de resistência de Constituição para manter a concentração.\n\nManto de sombras: o seu espaço fica levemente obscurecido.\n\nToque do Vazio: uma vez em cada turno seu, você pode causar 1d4 de dano necrótico extra a uma criatura quando causar dano a ela, ou recuperar 1d4 pontos de vida a mais de uma criatura quando a curar.",
  "s": "Com espaço de círculo superior: o dano ou a cura extra do Toque do Vazio aumenta em 1d4 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Absorb Elements": {
  "r": "Reação, quando você sofre dano ácido, de frio, de fogo, elétrico ou trovejante. A magia captura parte da energia e a guarda para o seu próximo golpe. Você tem resistência ao tipo de dano que provocou a reação até o início do seu próximo turno. Além disso, na primeira vez que você acertar um ataque corpo a corpo no seu próximo turno, o alvo sofre 1d6 de dano extra daquele tipo, e a magia acaba.",
  "s": "Com espaço de círculo superior: o dano extra aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "S"
 },
 "Wardaway": {
  "r": "Você lança uma força mágica que desorienta uma criatura no alcance. Ela faz um teste de resistência de Constituição. Constructos e Mortos-vivos passam automaticamente.\n\nSe falhar, o alvo sofre 2d4 de dano de força, o deslocamento dele cai pela metade até o início do seu próximo turno e, no próximo turno dele, ele só pode usar uma ação ou uma ação bônus, não as duas. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 2d4 para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma mãozinha de barro"
 },
 "Alarm": {
  "r": "Você definiu um alarme contra invasões. Escolha uma porta, janela ou área dentro do alcance que não seja maior que um cubo de 6 m. Até que a magia termine, um alarme alertará você sempre que uma criatura tocar ou entrar na área protegida. Ao conjurar a magia, você pode designar criaturas que não dispararão o alarme. Você também escolhe se o alarme será sonoro ou mental:\n\n• Alarme sonoro: O alarme produz o som de uma campainha por 10 segundos dentro de 18 m da área protegida.\n\n• Alarme Mental: Você será alertado por um sinal mental se estiver a 1,5 km da área protegida. Este ping acorda você se você estiver dormindo.",
  "c": "VS",
  "m": "um sino e fio de prata",
  "rit": 1
 },
 "Animal Friendship": {
  "r": "Mire em uma Fera que você possa ver dentro do alcance. O alvo precisa passar em um teste de resistência de Sabedoria ou fica com a condição Enfeitiçado pela duração. Se você ou um de seus aliados causar dano ao alvo, a magia termina.",
  "s": "Com espaço de círculo superior: você pode escolher uma Fera adicional para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um pedaço de comida"
 },
 "Freezing Trap": {
  "r": "Uma armadilha invisível e intangível aparece no chão, em um ponto que você escolher no alcance. Na primeira vez que uma criatura chegar a até 1,5 m dela, a armadilha explode em gelo, a magia acaba e essa criatura faz um teste de resistência de Constituição. Se falhar, fica com a condição Contido por 1 minuto. Se a criatura sofrer qualquer dano, essa condição acaba.",
  "c": "S"
 },
 "Mage Armor": {
  "r": "Você toca uma criatura voluntária que não esteja usando armadura. Até a magia terminar, a CA base do alvo se torna 13 mais seu modificador de Destreza. A magia termina mais cedo se o alvo usar armadura.",
  "c": "VS",
  "m": "um pedaço de couro curado"
 },
 "Armor of Agathys": {
  "r": "Um gelo mágico protetor cobre o seu corpo e dá a você **{5*max(slotLevel, 1)}** pontos de vida temporários. Enquanto a magia durar, toda criatura que acertar você com um ataque corpo a corpo sofre **{5*max(slotLevel, 1)}** de dano de frio. Quando os pontos de vida temporários acabam, a magia termina.",
  "s": "Com espaço de círculo superior: os pontos de vida temporários e o dano de frio sobem 5 para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um caco de vidro azul"
 },
 "Goodberry": {
  "r": "Dez frutos aparecem na sua mão e ficam imbuídos de magia pela duração. Uma criatura pode usar uma ação bônus para comer um fruto. Comer um fruto recupera 1 ponto de vida, e o fruto alimenta o bastante para sustentar uma criatura por um dia. Os frutos que não forem comidos desaparecem quando a magia acaba.",
  "c": "VS",
  "m": "um ramo de visco"
 },
 "Arms of Hadar": {
  "r": "Invocando Hadar, você faz tentáculos irromperem do seu corpo. Cada criatura em uma emanação de 3 m a partir de você faz um teste de resistência de Força. Se falhar, sofre 2d6 de dano necrótico e não pode usar reações até o início do próximo turno dela. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Hex": {
  "r": "Você amaldiçoa uma criatura que possa ver dentro do alcance. Até a magia acabar, você causa 1d6 de dano necrótico extra ao alvo sempre que o acertar com uma jogada de ataque. Além disso, escolha um atributo ao conjurar a magia: o alvo tem desvantagem em testes de atributo feitos com o atributo escolhido.\n\nSe o alvo cair a 0 pontos de vida antes de a magia acabar, você pode usar uma ação bônus em um turno seguinte para amaldiçoar outra criatura.",
  "s": "Com espaço de círculo superior: a concentração pode durar mais com um espaço de 2º círculo (até 4 horas), de 3º ou 4º (até 8 horas) ou de 5º ou superior (24 horas).",
  "c": "VS",
  "m": "o olho petrificado de uma salamandra"
 },
 "Bless": {
  "r": "Você abençoa até três criaturas dentro do alcance. Sempre que um alvo faz uma jogada de ataque ou teste de resistência antes da magia terminar, o alvo adiciona 1d4 à jogada de ataque ou teste de resistência.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um Símbolo Sagrado no valor de 5 PO ou mais"
 },
 "Catapult": {
  "r": "Escolha um objeto no alcance que pese de 0,5 a 2,5 kg e não esteja sendo vestido nem carregado. Ele voa em linha reta até 27 m na direção que você escolher e depois cai, parando antes se bater em uma superfície sólida. Se o objeto fosse atingir uma criatura, ela faz um teste de resistência de Destreza. Se falhar, o objeto a atinge e para. Quando o objeto atinge algo, o objeto e o que foi atingido sofrem 3d8 de dano de concussão cada.",
  "s": "Com espaço de círculo superior: o peso máximo do objeto aumenta em 2,5 kg e o dano aumenta em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "S"
 },
 "Cause Fear": {
  "r": "Você desperta o senso de mortalidade em uma criatura que veja no alcance. Constructos e mortos-vivos são imunes. O alvo faz um teste de resistência de Sabedoria e, se falhar, fica com a condição Amedrontado em relação a você até a magia acabar. No fim de cada turno dele, o alvo pode repetir o teste e encerrar o efeito em si mesmo se passar.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 1º. As criaturas precisam estar a até 9 m umas das outras quando você as escolhe.",
  "c": "V"
 },
 "Ceremony": {
  "r": "Você celebra uma cerimônia religiosa imbuída de magia. Ao conjurar, escolha um dos ritos abaixo. O alvo precisa ficar a até 3 m de você durante toda a conjuração.\n\nExpiação: você toca uma criatura voluntária cuja tendência mudou e faz um teste de Sabedoria (Intuição) CD 20. Se passar, o alvo volta à tendência original.\n\nAbençoar água: você toca um frasco de água e ele vira água benta.\n\nMaioridade: você toca um humanoide jovem adulto. Pelas próximas 24 horas, sempre que fizer um teste de atributo, ele pode rolar 1d4 e somar o resultado. Uma criatura só recebe este rito uma vez.\n\nDedicação: você toca um humanoide que queira se dedicar ao serviço do seu deus. Pelas próximas 24 horas, sempre que fizer um teste de resistência, ele pode rolar 1d4 e somar o resultado. Uma criatura só recebe este rito uma vez.\n\nRito fúnebre: você toca um cadáver e, pelos próximos 7 dias, ele não pode se tornar morto-vivo por nenhum meio abaixo de um Desejo.\n\nCasamento: você toca humanoides adultos dispostos a se unir em casamento. Pelos próximos 7 dias, cada um recebe +2 na CA enquanto estiverem a até 9 m um do outro. Uma criatura só pode receber este rito de novo se enviuvar.",
  "c": "VS",
  "m": "pó de prata no valor de 25 PO, que a magia consome",
  "rit": 1
 },
 "Living Flame": {
  "r": "Chamas trêmulas voam até uma criatura que você escolher no alcance. Escolha uma opção:\n\n• Chamas curativas: o alvo recupera 2d6 pontos de vida.\n• Chamas ardentes: faça uma jogada de ataque à distância contra o alvo. Se acertar, ele sofre 2d8 de dano de fogo.",
  "s": "Com espaço de círculo superior: a cada dois círculos do espaço acima do 1º, você escolhe um alvo a mais (dois alvos com espaço de 3º ou 4º, três com 5º ou 6º, quatro com 7º ou 8º, cinco com 9º). Você escolhe o efeito das chamas para cada alvo em separado.",
  "c": "V"
 },
 "Hail of Thorns": {
  "r": "Ação bônus, logo depois de acertar uma criatura com uma arma à distância. Ao acertar, uma chuva de espinhos brota da arma ou da munição. O alvo do ataque e cada criatura a até 1,5 m dele fazem um teste de resistência de Destreza, sofrendo 1d10 de dano perfurante se falharem, ou metade se passarem.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d10 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Spellfire Flare": {
  "r": "Você dispara um jato de fogo brilhante. Faça um ataque de magia à distância contra um alvo no alcance. O alvo não recebe benefício de cobertura contra essa jogada. Se acertar, ele sofre 2d10 de dano radiante.",
  "s": "Com espaço de círculo superior: você cria um jato a mais para cada círculo do espaço acima do 1º. Os jatos podem ir no mesmo alvo ou em alvos diferentes, com uma jogada de ataque para cada um.",
  "c": "VS"
 },
 "Command": {
  "r": "Você fala um comando de uma palavra para uma criatura que você possa ver dentro do alcance. O alvo precisa passar em um teste de resistência de Sabedoria ou segue o comando em seu próximo turno. Escolha o comando entre estas opções:\n\n• Aproximar: O alvo se move em sua direção pela rota mais curta e direta, encerrando seu turno se ele se mover a até 1,5 m de você.\n\n• Soltar: O alvo larga tudo o que está segurando e então termina seu turno.\n\n• Fugir: O alvo passa seu turno se afastando de você pelos meios mais rápidos disponíveis.\n\n• Rastejar: O alvo fica na condição Caído e então termina seu turno.\n\n• Parar: No seu turno, o alvo não se move e não realiza nenhuma ação ou ação bônus.",
  "s": "Com espaço de círculo superior: você pode afetar uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Comprehend Languages": {
  "r": "Pela duração, você entende o sentido literal de qualquer idioma que ouvir ou vir em sinais. Você também entende qualquer idioma escrito que vir, mas precisa estar tocando a superfície em que as palavras estão escritas. Leva cerca de 1 minuto para ler uma página de texto. Esta magia não decifra símbolos nem mensagens secretas.",
  "c": "VS",
  "m": "uma pitada de fuligem e sal",
  "rit": 1
 },
 "Entangle": {
  "r": "Plantas agarradoras brotam do solo em um quadrado de 6 m dentro do alcance. Pela duração, essas plantas transformam o solo da área em terreno difícil. Elas desaparecem quando a magia termina.\n\nCada criatura (exceto você) na área quando você conjurou a magia precisa passar em um teste de resistência de Força ou fica com a condição Contido até que a magia termine. Uma criatura Contida pode realizar uma ação para fazer um teste de Força (Atletismo) contra a CD da sua magia. Se passar, ela se liberta das plantas que o agarram e não é mais Contido por elas.",
  "c": "VS"
 },
 "Find Familiar": {
  "r": "Você ganha o serviço de um familiar, um espírito que assume uma forma animal que você escolher: Morcego, Gato, Sapo, Falcão, Lagarto, Polvo, Coruja, Rato, Corvo, Aranha, Doninha ou outra Fera que tenha um ND 0. Aparecendo em um espaço desocupado dentro do alcance, o familiar possui as estatísticas da forma escolhida, embora seja um Celestial, Fada ou Corruptor (sua escolha) em vez de uma Fera. Seu familiar age independentemente de você, mas obedece aos seus comandos.\n\nConexão Telepática: Enquanto seu familiar estiver a 30 m de você, você pode se comunicar com ele telepaticamente. Além disso, como uma ação bônus, você pode ver através dos olhos do familiar e ouvir o que ele ouve até o início do seu próximo turno, ganhando os benefícios de quaisquer sentidos especiais que ele possua.\n\nFinalmente, quando você conjura uma magia com alcance de toque, o seu familiar pode entregar o toque. Ele precisa estar a até 30 m de você e usar a reação dele para entregar o toque quando você conjurar a magia.\n\nCombate: O familiar é um aliado para você e seus aliados. Ele rola a própria iniciativa e age no próprio turno. Um familiar não pode atacar, mas pode realizar outras ações normalmente.\n\nDesaparecimento do Familiar: Quando o familiar chega a 0 pontos de vida, ele desaparece. Ele reaparece depois que você conjura esta magia novamente. Com uma ação Magia, você pode dispensar temporariamente o familiar para uma dimensão de bolso. Alternativamente, você pode descartá-lo para sempre. Com uma ação Magia enquanto ele estiver temporariamente dispensado, você pode fazer com que ele reapareça em um espaço desocupado a até 9 m de você. Sempre que o familiar cai para 0 pontos de vida ou desaparece na dimensão do bolso, ele deixa para trás em seu espaço tudo o que estava vestindo ou carregando.\n\nSomente um Familiar: Você não pode ter mais de um Familiar por vez. Se você conjurar esta magia enquanto tiver um familiar, você fará com que ele adote uma nova forma elegível.",
  "c": "VS",
  "m": "incenso para queimar no valor de 10 PO ou mais, que a magia consome",
  "rit": 1
 },
 "Create or Destroy Water": {
  "r": "Você faz uma destas coisas:\n\n• Criar Água: Você cria até 40 litros de água limpa dentro do alcance em um recipiente aberto. Alternativamente, a água cai como chuva em um cubo de 9 m dentro do alcance, extinguindo as chamas expostas ali.\n\n• Destruir Água: Você destrói até 40 litros de água em um recipiente aberto dentro do alcance. Alternativamente, você destrói a névoa em um cubo de 9 m dentro do alcance.",
  "s": "Com espaço de círculo superior: você cria ou destrói 40 litros a mais de água, ou o tamanho do cubo aumenta em 1,5 m, para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma mistura de água e areia"
 },
 "Cure Wounds": {
  "r": "Uma criatura que você tocar recupera pontos de vida iguais a 2d8 mais o seu modificador de atributo de conjuração.",
  "s": "Com espaço de círculo superior: a cura aumenta em 2d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Frost Fingers": {
  "r": "Um frio congelante sai da ponta dos seus dedos em um cone de 4,5 m. Cada criatura na área faz um teste de resistência de Constituição, sofrendo 2d8 de dano de frio se falhar, ou metade se passar.\n\nO frio congela líquidos não mágicos na área que não estejam sendo vestidos nem carregados.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Wrathful Smite": {
  "r": "Ação bônus, logo depois de acertar uma criatura com uma arma corpo a corpo ou um ataque desarmado. O alvo sofre 1d6 de dano necrótico extra do ataque e faz um teste de resistência de Sabedoria. Se falhar, fica com a condição Amedrontado até a magia acabar. No fim de cada turno dele, o alvo repete o teste e encerra a magia em si mesmo se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Searing Smite": {
  "r": "Ação bônus, logo depois de acertar um alvo com uma arma corpo a corpo ou um ataque desarmado. O alvo sofre 1d6 de dano de fogo extra do ataque. No início de cada um de seus turnos até o fim da magia, o alvo sofre 1d6 de dano de fogo e então realiza um teste de resistência de Constituição. Se falhar, a magia continua. Se passar, a magia termina.",
  "s": "Com espaço de círculo superior: todo o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Thunderous Smite": {
  "r": "Ação bônus, logo depois de acertar um alvo com uma arma corpo a corpo ou um ataque desarmado. O golpe ressoa com um trovão que se ouve a até 90 m, e o alvo sofre 2d6 de dano trovejante extra do ataque. Além disso, se o alvo for uma criatura, ele faz um teste de resistência de Força e, se falhar, é empurrado 3 m para longe de você e fica com a condição Caído.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Detect Magic": {
  "r": "Pela duração, você sente a presença de efeitos mágicos a até 9 m de você. Se sentir esses efeitos, você pode usar a ação Magia para ver uma aura tênue em volta de qualquer criatura ou objeto visível na área que carregue a magia e, se o efeito foi criado por uma magia, você descobre a escola de magia dela.\n\nA magia é bloqueada por 30 cm de pedra, terra ou madeira, 2,5 cm de metal ou uma folha fina de chumbo.",
  "c": "VS",
  "rit": 1
 },
 "Detect Poison and Disease": {
  "r": "Pela duração, você sente a localização de venenos, criaturas venenosas ou peçonhentas e contágios mágicos a até 9 m de você. Você sente o tipo de veneno, criatura ou contágio em cada caso.\n\nA magia é bloqueada por 0,3 m de pedra, terra ou madeira; 2,5 cm de metal; ou uma fina folha de chumbo.",
  "c": "VS",
  "m": "uma folha de teixo",
  "rit": 1
 },
 "Detect Evil and Good": {
  "r": "Pela duração, você sente a localização de qualquer Aberração, Celestial, Elemental, Fada, Corruptor ou Morto-vivo a até 9 m de você. Você também sente se a magia Consagrar está ativa lá e, em caso afirmativo, onde.\n\nA magia é bloqueada por 0,3 m de pedra, terra ou madeira; 2,5 cm de metal; ou uma fina folha de chumbo.",
  "c": "VS"
 },
 "Tenser's Floating Disk": {
  "r": "Esta magia cria um plano de força circular e horizontal, com 0,9 m de diâmetro e 2,5 cm de espessura, que flutua 0,9 m acima do solo em um espaço desocupado de sua escolha que você possa ver dentro do alcance. O disco permanece pela duração e pode suportar até 250 kg. Se for colocado mais peso sobre ele, a magia termina e tudo que está no disco cai no chão.\n\nO disco fica imóvel enquanto você estiver a 6 m dele. Se você se afastar mais de 6 m dele, o disco o seguirá de modo que permaneça a 6 m de você. Ele pode se mover em terrenos irregulares, subir ou descer escadas, encostas e similares, mas não pode atravessar uma mudança de elevação de 3 m ou mais. Por exemplo, o disco não pode se mover através de um poço de 3 m de profundidade, nem poderia sair desse poço se fosse criado no fundo.\n\nSe você se mover mais de 30 m do disco (normalmente porque ele não consegue contornar um obstáculo para segui-lo), a magia termina.",
  "c": "VS",
  "m": "uma gota de mercúrio",
  "rit": 1
 },
 "Disguise Self": {
  "r": "Você faz com que você mesmo – incluindo suas roupas, armaduras, armas e outros pertences – pareça diferente até a magia terminar. Você pode parecer 0,3 m mais baixo ou mais alto e pode parecer mais pesado ou mais leve. Você deve adotar uma forma que tenha a mesma disposição básica de membros que você. Caso contrário, a extensão da ilusão depende de você.\n\nAs mudanças provocadas por esta magia não resistem à inspeção física. Por exemplo, se você usar esta magia para adicionar um chapéu à sua roupa, os objetos passarão pelo chapéu e qualquer pessoa que o tocar não sentirá nada.\n\nPara discernir que você está disfarçado, uma criatura deve realizar a ação Estudar para inspecionar sua aparência e ter sucesso em um teste de Inteligência (Investigação) contra a CD da sua magia.",
  "c": "VS"
 },
 "Distort Value": {
  "r": "Você conjura a magia em um objeto de até 30 cm de lado. Detalhes ilusórios fazem o valor aparente dele dobrar (enfeites, polimento) ou cair pela metade (riscos, amassados e outros defeitos). Quem examinar o objeto descobre o valor real com um teste bem-sucedido de Inteligência (Investigação) contra a CD da sua magia.",
  "s": "Com espaço de círculo superior: o tamanho máximo do objeto aumenta em 30 cm para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Compelled Duel": {
  "r": "Você tenta obrigar uma criatura a duelar. Uma criatura que você veja no alcance faz um teste de resistência de Sabedoria. Se falhar, ela tem desvantagem nas jogadas de ataque contra qualquer criatura que não seja você, e não pode se mover por vontade própria para um espaço a mais de 9 m de você.\n\nA magia acaba se você fizer uma jogada de ataque contra outra criatura, se conjurar uma magia em outro inimigo, se um aliado seu causar dano ao alvo ou se você terminar o turno a mais de 9 m do alvo.",
  "c": "V"
 },
 "Charm Person": {
  "r": "Um Humanoide que você possa ver dentro do alcance realiza um teste de resistência de Sabedoria. Ele faz isso com vantagem se você ou seus aliados estiverem lutando contra ele. Se falhar, o alvo fica com a condição Enfeitiçado até que a magia termine ou até que você ou seus aliados o causem dano. A criatura Enfeitiçada é Amigável com você. Quando a magia termina, o alvo sabe que foi encantado por você.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Illusory Script": {
  "r": "Você escreve em pergaminho, papel ou outro material adequado e imbui-o de uma ilusão que dura pela duração. Para você e quaisquer criaturas que você designar quando conjurar a magia, a escrita parece normal, parece estar escrita em sua mão e transmite qualquer significado que você pretendia quando escreveu o texto. Para todos os outros, a escrita parece ter sido escrita em uma escrita desconhecida ou mágica que é ininteligível. Alternativamente, a ilusão pode alterar o significado, a caligrafia e o idioma do texto, embora o idioma deva ser um que você conheça.\n\nSe a magia for dissipada, o roteiro original e a ilusão desaparecem.\n\nUma criatura que tenha visão verdadeira pode ler a mensagem oculta.",
  "c": "S",
  "m": "tinta no valor de 10 PO ou mais, que a magia consome",
  "rit": 1
 },
 "Shield": {
  "r": "Reação, quando você é atingido por uma jogada de ataque ou é alvo da magia Mísseis Mágicos. Uma barreira imperceptível de força mágica protege você. Até o início do seu próximo turno, você tem um bônus de +5 na CA, inclusive contra o ataque que provocou a reação, e não sofre dano de Mísseis Mágicos.",
  "c": "VS"
 },
 "Shield of Faith": {
  "r": "Um campo cintilante envolve uma criatura de sua escolha dentro do alcance, concedendo-lhe um bônus de +2 na CA pela duração.",
  "c": "VS",
  "m": "um pergaminho de oração"
 },
 "Ice Knife": {
  "r": "Você cria um fragmento de gelo e o arremessa em uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 1d10 de dano perfurante. Acertar ou errar, o fragmento explode. O alvo e cada criatura dentro de 1,5 m dele precisam passar em um teste de resistência de Destreza ou sofrerão 2d6 de dano de frio.",
  "s": "Com espaço de círculo superior: o dano de frio aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "S",
  "m": "uma gota de água ou um pedaço de gelo"
 },
 "Speak with Animals": {
  "r": "Pela duração, você compreende as Feras e se comunica verbalmente com elas, e pode usar com elas qualquer opção de perícia da ação Influenciar. A maioria das Feras tem pouco a dizer sobre assuntos que não envolvam sobrevivência ou companhia, mas, no mínimo, uma Fera pode dar informações sobre locais e monstros próximos, incluindo tudo o que ela percebeu no último dia.",
  "c": "VS",
  "rit": 1
 },
 "Silvery Barbs": {
  "r": "Reação, quando uma criatura que você veja a até 18 m tem sucesso em uma jogada de ataque, um teste de atributo ou um teste de resistência. Você distrai essa criatura: ela rola o d20 de novo e fica com o resultado menor.\n\nDepois, você pode escolher outra criatura que veja no alcance (pode ser você). Ela tem vantagem na próxima jogada de ataque, teste de atributo ou teste de resistência que fizer dentro de 1 minuto. Uma criatura só pode estar fortalecida por um uso desta magia de cada vez.",
  "c": "V"
 },
 "Divine Favor": {
  "r": "Até a magia terminar, seus ataques com armas causam 1d4 de dano radiante extra ao acertar.",
  "c": "VS"
 },
 "Moonfire": {
  "r": "Um feixe de luz lunar queima uma criatura que você veja no alcance. Ela faz um teste de resistência de Destreza. Se falhar, sofre 2d8 de dano radiante, emite penumbra em um raio de 3 m e não pode se beneficiar da condição Invisível até o fim do próximo turno dela. No fim desse turno, ela sofre mais 1d8 de dano radiante e a magia acaba. Se passar, sofre apenas metade do dano inicial.",
  "s": "Com espaço de círculo superior: o dano inicial e o dano posterior aumentam em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Faerie Fire": {
  "r": "Os objetos em um cubo de 6 m dentro do alcance ficam delineados por luz azul, verde ou violeta (você escolhe). Cada criatura no cubo também fica delineada se falhar em um teste de resistência de Destreza. Pela duração, os objetos e as criaturas afetadas emitem penumbra em um raio de 3 m e não podem se beneficiar da condição Invisível. As jogadas de ataque contra uma criatura ou objeto afetado têm vantagem se o atacante puder vê-lo.",
  "c": "V"
 },
 "Azure Strike": {
  "r": "Você dispara raios de energia arcana e gélida em até dois alvos no alcance que estejam a até 9 m um do outro. Faça um ataque de magia à distância para cada alvo. Se acertar, o alvo sofre 2d6 de dano de força e o deslocamento dele cai 3 m até o fim do próximo turno dele.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Ensnaring Strike": {
  "r": "Ação bônus, logo depois de acertar uma criatura com uma arma. Trepadeiras aparecem nele e ele realiza um teste de resistência de Força. Uma criatura Grande ou maior tem vantagem neste teste. Se falhar, o alvo fica com a condição Contido até o fim da magia. Se obtiver sucesso, as trepadeiras murcham e a magia termina.\n\nEnquanto Contido, o alvo sofre 1d6 de dano perfurante no início de cada um de seus turnos. O alvo ou uma criatura ao alcance dele pode realizar uma ação para fazer um teste de Força (Atletismo) contra a CD da sua magia. Se passar, a magia termina.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Zephyr Strike": {
  "r": "Você se move como o vento. Até a magia acabar, o seu movimento não provoca ataques de oportunidade.\n\nUma vez antes de a magia acabar, você pode ter vantagem em uma jogada de ataque com arma no seu turno. Esse ataque causa 1d8 de dano de força extra se acertar. Acertando ou errando, o seu deslocamento de caminhada aumenta em 9 m até o fim desse turno.",
  "c": "V"
 },
 "Heroism": {
  "r": "Uma criatura voluntária que você toca está imbuída de bravura. Até que a magia termine, a criatura fica imune à condição Amedrontada e ganha pontos de vida temporários iguais ao seu modificador de atributo de conjuração no início de cada um de seus turnos.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Identify": {
  "r": "Você toca um objeto durante a conjuração da magia. Se o objeto for um item mágico ou algum outro objeto mágico, você aprende suas propriedades e como usá-las, se exige sintonia e quantas cargas ele possui, se houver. Você aprende se alguma magia em andamento está afetando o item e quais são. Se o item foi criado por uma magia, você aprende o nome dessa magia.\n\nSe, em vez disso, você tocar uma criatura durante a conjuração, você aprenderá quais magias em andamento, se houver, a estão afetando no momento.",
  "c": "VS",
  "m": "uma pérola que valha 100 PO ou mais",
  "rit": 1
 },
 "Silent Image": {
  "r": "Você cria a imagem de um objeto, criatura ou algum outro fenômeno visível que não seja maior que um cubo de 4,5 m. A imagem aparece em um ponto dentro do alcance e permanece pela duração. A imagem é puramente visual; não é acompanhado por som, cheiro ou outros efeitos sensoriais.\n\nCom uma ação Magia, você pode fazer com que a imagem se mova para qualquer ponto dentro do alcance. À medida que a imagem muda de local, você pode alterar sua aparência para que seus movimentos pareçam naturais para a imagem. Por exemplo, se você criar a imagem de uma criatura e movê-la, poderá alterar a imagem para que ela pareça estar andando.\n\nA interação física com a imagem revela que ela é uma ilusão, pois coisas podem passar por ela. Uma criatura que realiza uma ação Estudar para examinar a imagem pode determinar que se trata de uma ilusão com um teste bem-sucedido de Inteligência (Investigação) contra a CD da sua magia. Se uma criatura discernir a ilusão pelo que ela é, a criatura poderá ver através da imagem.",
  "c": "VS",
  "m": "um pouco de lã"
 },
 "Inflict Wounds": {
  "r": "Uma criatura que você toca faz um teste de resistência de Constituição, sofrendo 2d10 de dano necrótico se falhar ou metade se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d10 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Snare": {
  "r": "Ao conjurar, você usa a corda para fazer um círculo de 1,5 m de raio no chão. Quando termina, a corda some e o círculo vira uma armadilha mágica, quase invisível: só é notada com um teste bem-sucedido de Inteligência (Investigação) contra a CD da sua magia.\n\nA armadilha dispara quando uma criatura Pequena, Média ou Grande pisa no chão dentro do raio. Ela faz um teste de resistência de Destreza e, se falhar, é içada no ar e fica pendurada de cabeça para baixo, a 90 cm do chão, com a condição Contido até a magia acabar.\n\nA criatura presa pode fazer um teste de resistência de Destreza no fim de cada turno dela e se soltar se passar. Ou então ela, ou alguém que a alcance, pode usar uma ação para fazer um teste de Inteligência (Arcanismo) contra a CD da sua magia e encerrar o efeito se passar.\n\nDepois de disparada, a magia acaba quando não houver criatura presa nela.",
  "c": "S",
  "m": "7,5 m de corda, que a magia consome"
 },
 "Color Spray": {
  "r": "Você dispara um leque ofuscante de luzes coloridas. Cada criatura em um cone de 4,5 m originado de você precisa passar em um teste de resistência de Constituição ou fica com a condição Cego até o final do seu próximo turno.",
  "c": "VS",
  "m": "uma pitada de areia colorida"
 },
 "Burning Hands": {
  "r": "Uma fina camada de chamas brota de você. Cada criatura em um cone de 4,5 m faz um teste de resistência de Destreza, sofrendo 3d6 de dano de fogo se falhar ou metade se passar.\n\nObjetos inflamáveis no cone que não estão sendo usados ou carregados começam a queimar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Magic Missile": {
  "r": "Você cria três dardos brilhantes de força mágica. Cada dardo atinge uma criatura de sua escolha que você possa ver dentro do alcance. Um dardo causa 1d4 + 1 de dano de força ao alvo. Todos os dardos atacam simultaneamente e você pode direcioná-los para atingir uma ou várias criaturas.",
  "s": "Com espaço de círculo superior: a magia cria mais um dardo para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Jim's Magic Missile": {
  "r": "Você cria três dardos de força mágica que voam retorcidos e assobiando. Cada dardo vai em uma criatura à sua escolha que você veja no alcance. Faça um ataque de magia à distância para cada dardo. Se acertar, o dardo causa 2d4 de dano de força.\n\nSe a jogada for um acerto crítico, o alvo daquele dardo sofre 5d4 de dano de força, em vez de você dobrar os dados. Se a jogada de qualquer dardo for 1, todos os dardos erram e explodem na sua cara, causando 1 de dano de força por dardo em você.",
  "s": "Com espaço de círculo superior: a magia cria um dardo a mais, e o componente material aumenta em 1 PO, para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "1 PO, que a magia consome"
 },
 "Frost Nova": {
  "r": "Você libera uma explosão de gelo em uma emanação de 4,5 m a partir de você. Cada criatura à sua escolha na área faz um teste de resistência de Constituição. Se falhar, sofre 2d6 de dano de frio e fica com a condição Contido até o fim do seu próximo turno. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Fog Cloud": {
  "r": "Você cria uma esfera de névoa de 6 m de raio, centrada em um ponto dentro do alcance. A esfera é uma área totalmente obscurecida. Ela dura pela duração ou até que um vento forte (como o criado por Lufada de Vento) a disperse.",
  "s": "Com espaço de círculo superior: o raio da névoa aumenta em 6 m para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Thunderwave": {
  "r": "Você libera uma onda de energia trovejante. Cada criatura em um cubo de 4,5 m que parte de você faz um teste de resistência de Constituição. Se falhar, a criatura sofre 2d8 de dano trovejante e é empurrada 3 m para longe de você. Se passar, sofre apenas metade do dano.\n\nAlém disso, objetos soltos que estejam inteiramente dentro do cubo são empurrados 3 m para longe de você, e um estrondo de trovão pode ser ouvido a até 90 m.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Chromatic Orb": {
  "r": "Você arremessa um orbe de energia em um alvo dentro do alcance. Escolha Ácido, Frio, Fogo, Elétrico, Veneno ou Trovejante para o tipo de orbe que você cria e, em seguida, faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 3d8 de dano do tipo escolhido.\n\nSe você rolar o mesmo número em dois ou mais d8, o orbe salta para um alvo diferente de sua escolha a até 9 m do alvo. Faça uma jogada de ataque contra o novo alvo e faça uma nova jogada de dano. O orbe não pode saltar novamente a menos que você conjure a magia com um espaço de 2º círculo ou superior.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 1º. O orbe pode saltar um número máximo de vezes igual ao círculo do espaço gasto, e uma criatura pode ser alvo apenas uma vez por cada conjuração desta magia.",
  "c": "VS",
  "m": "um diamante no valor de 50 PO ou mais"
 },
 "Healing Word": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance recupera pontos de vida iguais a 2d4 mais o seu modificador de atributo de conjuração.",
  "s": "Com espaço de círculo superior: a cura aumenta em 2d4 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Shadow Word: Pain": {
  "r": "Com uma palavra de poder do Vazio, você faz uma criatura no alcance sentir uma dor atroz. Ela faz um teste de resistência de Sabedoria. Se falhar, sofre dano psíquico igual a 1d10 + o seu modificador de atributo de conjuração e fica amaldiçoada pela duração. Se passar, sofre apenas metade do dano.\n\nEnquanto durar a maldição, o alvo sofre 1d10 de dano psíquico no início de cada turno dele. Ele repete o teste no fim de cada turno dele e encerra a maldição se passar.",
  "s": "Com espaço de círculo superior: o dano inicial aumenta em 1d10 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Longstrider": {
  "r": "Você toca uma criatura. O deslocamento do alvo aumenta em 3 m até a magia terminar.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma pitada de sujeira"
 },
 "Bane": {
  "r": "Até três criaturas de sua escolha que você possa ver dentro do alcance devem realizar, cada uma, um teste de resistência de Carisma. Sempre que um alvo que falhar neste teste de resistência fizer uma jogada de ataque ou teste de resistência antes da magia terminar, o alvo deve subtrair 1d4 da jogada de ataque ou teste de resistência.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma gota de sangue"
 },
 "Ebon Might": {
  "r": "Você invoca a revoada dos dragões negros e um poder dracônico irrompe de você. Cada criatura à sua escolha em uma emanação de 3 m a partir de você fica fortalecida até o fim do seu próximo turno. Enquanto estiver fortalecida, a criatura causa 1d4 de dano de força extra quando acerta um alvo com uma jogada de ataque.",
  "c": "VS"
 },
 "Tasha's Caustic Brew": {
  "r": "Um jato de ácido sai de você em uma linha de 9 m de comprimento e 1,5 m de largura, na direção que escolher. Cada criatura na linha faz um teste de resistência de Destreza e, se falhar, fica coberta de ácido pela duração da magia, ou até alguém usar uma ação para raspar ou lavar o ácido dela. Uma criatura coberta de ácido sofre 2d4 de dano ácido no início de cada turno dela.",
  "s": "Com espaço de círculo superior: o dano aumenta em 2d4 para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um pouco de comida estragada"
 },
 "Protection from Evil and Good": {
  "r": "Até que a magia termine, uma criatura voluntária que você tocar estará protegida contra criaturas que sejam Aberrações, Celestiais, Elementais, Fadas, Corruptores ou Mortos-vivos. A proteção concede vários benefícios. Criaturas desses tipos têm desvantagem nas jogadas de ataque contra o alvo. O alvo também não pode ser possuído ou ganhar as condições Enfeitiçado ou Amedrontado deles. Se o alvo já estiver possuído, Enfeitiçado ou Amedrontado por tal criatura, o alvo terá vantagem em qualquer novo teste de resistência contra o efeito relevante.",
  "c": "VS",
  "m": "um frasco de Água Benta no valor de 25 PO ou mais, que a magia consome"
 },
 "Purify Food and Drink": {
  "r": "Você remove veneno e podridão de comidas e bebidas não mágicas em uma esfera de 1,5 m de raio centrada em um ponto dentro do alcance.",
  "c": "VS",
  "rit": 1
 },
 "Feather Fall": {
  "r": "Reação, quando você ou uma criatura que você veja a até 18 m cai. Escolha até cinco criaturas em queda dentro do alcance. A velocidade de queda de cada uma cai para 18 m por rodada até a magia acabar. Se a criatura pousar antes de a magia acabar, ela não sofre dano da queda, e a magia acaba para ela.",
  "c": "V",
  "m": "uma pequena pena ou pedaço de penugem"
 },
 "Ray of Sickness": {
  "r": "Você atira um raio esverdeado em uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 2d8 de dano de veneno e fica com a condição Envenenado até o final do seu próximo turno.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Guiding Bolt": {
  "r": "Você dispara um raio de luz em direção a uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, ele sofre 4d6 de dano radiante, e a próxima jogada de ataque feita contra ele antes do final do seu próximo turno tem vantagem.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Witch Bolt": {
  "r": "Um raio de energia crepitante voa até uma criatura no alcance e forma um arco elétrico contínuo entre você e ela. Faça um ataque de magia à distância. Se acertar, o alvo sofre 2d12 de dano elétrico.\n\nEm cada turno seu depois disso, você pode usar uma ação bônus para causar 1d12 de dano elétrico ao alvo automaticamente, mesmo que o primeiro ataque tenha errado.\n\nA magia acaba se o alvo sair do alcance ou tiver cobertura total contra você.",
  "s": "Com espaço de círculo superior: o dano inicial aumenta em 1d12 para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um graveto atingido por um raio"
 },
 "Chaos Bolt": {
  "r": "Você arremessa uma massa ondulante de energia caótica em uma criatura no alcance. Faça um ataque de magia à distância. Se acertar, o alvo sofre 2d8 + 1d6 de dano. Escolha um dos d8: o número dele define o tipo de dano.\n\n1 ácido, 2 frio, 3 fogo, 4 força, 5 elétrico, 6 veneno, 7 psíquico, 8 trovejante.\n\nSe os dois d8 derem o mesmo número, a energia salta do alvo para outra criatura à sua escolha a até 9 m dele. Faça uma nova jogada de ataque e uma nova rolagem de dano contra ela, o que pode fazer a energia saltar de novo. Cada criatura só pode ser alvo uma vez por conjuração.",
  "s": "Com espaço de círculo superior: cada alvo sofre 1d6 de dano extra do tipo rolado para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Expeditious Retreat": {
  "r": "Você realiza a ação Disparada e, até que a magia termine, você pode realizar essa ação novamente como uma ação bônus.",
  "c": "VS"
 },
 "Hellish Rebuke": {
  "r": "Reação, em resposta a sofrer dano de uma criatura que você veja a até 18 m. A criatura que causou dano a você fica momentaneamente cercada por chamas verdes. Ela faz um teste de resistência de Destreza, sofrendo 2d10 de dano de fogo se falhar ou metade se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d10 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Tasha's Hideous Laughter": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance faz um teste de resistência de Sabedoria. Se falhar, fica com as condições Caído e Incapacitado pela duração. Nesse tempo, ela ri sem controle, se for capaz de rir, e não consegue encerrar a condição Caído em si mesma.\n\nNo fim de cada turno dela, e cada vez que sofrer dano, ela faz outro teste de resistência de Sabedoria. O alvo tem vantagem no teste se ele foi provocado por dano. Se passar, a magia acaba.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma torta e uma pena"
 },
 "Jump": {
  "r": "Você toca uma criatura voluntária. Uma vez em cada um de seus turnos, até que a magia termine, aquela criatura pode saltar até 9 m gastando 3 m de movimento.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "a perna traseira de um gafanhoto"
 },
 "Sanctuary": {
  "r": "Você protege uma criatura dentro do alcance. Até a magia terminar, qualquer criatura que tenha como alvo a criatura protegida com uma jogada de ataque ou uma magia de dano precisa passar em um teste de resistência de Sabedoria ou escolher um novo alvo ou perder o ataque ou a magia. Esta magia não protege a criatura protegida das áreas de efeito.\n\nA magia termina se a criatura protegida realizar uma jogada de ataque, conjurar uma magia ou causar dano.",
  "c": "VS",
  "m": "um caco de vidro de um espelho"
 },
 "Unseen Servant": {
  "r": "Esta magia cria uma força invisível, sem mente e sem forma, de tamanho Médio, que executa tarefas simples sob seu comando até que a magia termine. O servo surge em um espaço desocupado no chão dentro do alcance. Ele tem CA 10, 1 ponto de vida e Força 2, e não pode atacar. Se cair para 0 pontos de vida, a magia termina.\n\nUma vez em cada um de seus turnos, como uma ação bônus, você pode comandar mentalmente o servo para se mover até 4,5 m e interagir com um objeto. O servo pode realizar tarefas simples que um humano poderia realizar, como buscar coisas, limpar, remendar, dobrar roupas, acender fogueiras, servir comida e servir bebidas. Depois de dar o comando, o servo executa a tarefa da melhor maneira possível até concluí-la e, em seguida, aguarda seu próximo comando.\n\nSe você ordenar que o servo execute uma tarefa que o afaste mais de 18 m de você, a magia termina.",
  "c": "VS",
  "m": "um pedaço de barbante e de madeira",
  "rit": 1
 },
 "Sleep": {
  "r": "Cada criatura, à sua escolha, em uma esfera de 1,5 m de raio centrada em um ponto dentro do alcance, precisa passar em um teste de resistência de Sabedoria ou fica com a condição Incapacitado até o final de seu próximo turno, quando repete o teste. Se o alvo falhar no segundo teste de resistência, ele fica com a condição Inconsciente pela duração. A magia termina em um alvo se ele sofrer dano ou se alguém a 1,5 m dele realizar uma ação para tirá-lo do efeito da magia.\n\nCriaturas que não dormem, como elfos, ou que possuem imunidade à condição de Exaustão são automaticamente bem-sucedidas nos testes de resistência contra esta magia.",
  "c": "VS",
  "m": "uma pitada de areia ou pétalas de rosa"
 },
 "Dissonant Whispers": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance ouve uma melodia dissonante na mente. O alvo faz um teste de resistência de Sabedoria. Se falhar, sofre 3d6 de dano psíquico e precisa usar imediatamente a reação, se tiver, para se afastar de você o máximo que puder, pelo caminho mais seguro. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Earth Tremor": {
  "r": "Você faz o chão tremer a até 3 m de você. Cada criatura na área, menos você, faz um teste de resistência de Destreza. Se falhar, sofre 1d6 de dano de concussão e fica com a condição Caído. Se o chão ali for de terra solta ou pedra, ele vira terreno difícil até ser limpo, e cada trecho de 1,5 m de diâmetro leva pelo menos 1 minuto para ser limpo à mão.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "False Life": {
  "r": "Você ganha 2d4 + 4 pontos de vida temporários.",
  "s": "Com espaço de círculo superior: você ganha 5 pontos de vida temporários adicionais para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma gota de álcool"
 },
 "Beast Bond": {
  "r": "Você cria um elo telepático com uma fera que tocar, desde que ela seja amigável ou esteja enfeitiçada por você. A magia falha se a Inteligência da fera for 4 ou mais. Até a magia acabar, o elo funciona enquanto você e a fera estiverem na linha de visão um do outro. Pelo elo, a fera entende as suas mensagens telepáticas e devolve emoções e ideias simples. Enquanto o elo estiver ativo, a fera tem vantagem nas jogadas de ataque contra qualquer criatura a até 1,5 m de você que você possa ver.",
  "c": "VS",
  "m": "um pouco de pelo enrolado em um pano"
 },
 "Grease": {
  "r": "Graxa não inflamável cobre o solo em um quadrado de 3 m centrado em um ponto dentro do alcance e o transforma em terreno difícil pela duração.\n\nQuando a graxa aparece, cada criatura que estiver em sua área precisa passar em um teste de resistência de Destreza ou fica com a condição Caído. Uma criatura que entre na área ou termine seu turno lá também precisa passar nesse teste ou fica com a condição Caído.",
  "c": "VS",
  "m": "um pouco de couro de porco ou manteiga"
 },
 "Calm Emotions": {
  "r": "Cada Humanoide em uma esfera de 6 m de raio centrada em um ponto que você escolher dentro do alcance precisa passar em um teste de resistência de Carisma ou será afetado por um dos seguintes efeitos (escolha para cada criatura):\n\n• A criatura tem imunidade às condições Enfeitiçado e Amedrontado até a magia terminar. Se a criatura já estava Enfeitiçada ou Amedrontada, essas condições serão suprimidas pela duração.\n\n• A criatura se torna Indiferente em relação a criaturas de sua escolha com as quais ela é Hostil. Essa indiferença termina se o alvo sofrer dano ou testemunhar seus aliados sofrendo dano. Quando a magia termina, a atitude da criatura volta ao normal.",
  "c": "VS"
 },
 "Alter Self": {
  "r": "Você altera sua forma física. Escolha uma das seguintes opções. Os efeitos duram pela duração, e nesse tempo você pode usar a ação Magia para trocar a opção escolhida por outra.\n\nAdaptação Aquática: Você desenvolve guelras e teias entre os dedos. Você pode respirar debaixo d'água e ganha deslocamento de natação igual ao seu deslocamento.\n\nMudar Aparência: Você altera sua aparência. Você decide sua aparência, incluindo altura, peso, características faciais, som da sua voz, comprimento do cabelo, coloração e outras características distintivas. Você pode aparecer como membro de outra espécie, embora nenhuma de suas estatísticas mude. Você não pode aparecer como uma criatura de tamanho diferente e sua forma básica permanece a mesma; se você for bípede, não poderá usar essa magia para se tornar quadrúpede, por exemplo. Pela duração, você pode usar a ação Magia para mudar a aparência assim de novo.\n\nArmas Naturais: Você desenvolve garras (cortante), presas (perfurante), chifres (perfurante) ou cascos (concussão). Quando você usa seu ataque desarmado para causar dano com esse novo crescimento, ele causa 1d6 de dano do tipo entre parênteses em vez de causar o dano normal para seu ataque desarmado, e você usa seu modificador de atributo de conjuração para as jogadas de ataque e dano em vez de usar Força.",
  "c": "VS"
 },
 "Enhance Ability": {
  "r": "Você toca uma criatura e escolhe Força, Destreza, Inteligência, Sabedoria ou Carisma. Pela duração, o alvo tem vantagem em testes de atributo com o atributo escolhido.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 2º. Você pode escolher um atributo diferente para cada alvo.",
  "c": "VS",
  "m": "pele ou pena"
 },
 "Dueling Ground": {
  "r": "Você cria uma arena mágica de duelo, delimitada por um círculo brilhante de runas, em uma esfera de 4,5 m de raio centrada em um ponto do chão que você tocar. Ao criar a arena, você escolhe duas criaturas voluntárias dentro da esfera como alvos. A magia acaba antes se qualquer outra criatura entrar na esfera.\n\nSe um alvo cair a 0 pontos de vida dentro da arena, ele fica estável e é teleportado para o espaço desocupado mais próximo fora dela. Se um alvo sofrer ali um efeito que o mataria na hora sem causar dano, ele não morre: fica com 0 pontos de vida, Inconsciente e estável, e é teleportado para fora do mesmo jeito.\n\nQuando sobra só um alvo na arena, runas iguais às do chão brilham por um instante em volta da cabeça dele, como uma coroa.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura voluntária a mais para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma bandeira de seda que valha 100 PO ou mais",
  "rit": 1
 },
 "Spiritual Weapon": {
  "r": "Você cria uma força espectral flutuante que se assemelha a uma arma de sua escolha e dura pela duração. A força aparece dentro do alcance em um espaço de sua escolha, e você pode realizar imediatamente um ataque de magia corpo a corpo contra uma criatura dentro de 1,5 m da força. Se acertar, o alvo sofre dano de força igual a 1d8 mais seu modificador de atributo de conjuração.\n\nComo uma ação bônus em seus turnos posteriores, você pode mover a força até 6 m e repetir o ataque contra uma criatura a até 1,5 m dela.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Magic Weapon": {
  "r": "Você toca uma arma não mágica. Até que a magia termine, aquela arma se torna uma arma mágica com bônus de +1 nas jogadas de ataque e dano. A magia termina mais cedo se você conjurá-la novamente.",
  "s": "Com espaço de círculo superior: o bônus aumenta para +2 com um espaço de 3º a 5º círculo. O bônus aumenta para +3 com um espaço de 6º círculo ou superior.",
  "c": "VS"
 },
 "Death Armor": {
  "r": "Pela duração, uma aura cor de nanquim envolve uma criatura que você tocar. O alvo tem vantagem nas salvaguardas contra a morte e, uma vez por turno, quando uma criatura a até 1,5 m o acerta com um ataque corpo a corpo, o atacante sofre 2d4 de dano necrótico.",
  "c": "VS",
  "m": "um ônix que valha 50 PO ou mais, que a magia consome"
 },
 "Knock": {
  "r": "Escolha um objeto que você possa ver dentro do alcance. O objeto pode ser uma porta, uma caixa, um baú, um conjunto de algemas, um cadeado ou outro objeto que contenha um meio comum ou mágico de impedir o acesso.\n\nUm alvo que é mantido fechado por uma tranca comum ou que está preso ou barrado fica destrancado, solto ou desbloqueado. Se o objeto tiver várias trancas, só uma é aberta.\n\nSe o alvo for mantido fechado pela Tranca Arcana, essa magia é suprimida por 10 minutos, período durante o qual o alvo pode ser aberto e fechado.\n\nQuando você conjura a magia, uma batida forte, audível a até 90 m de distância, emana do alvo.",
  "c": "V"
 },
 "Augury": {
  "r": "Você recebe de uma entidade de outro mundo um presságio sobre o resultado de um curso de ação que pretende seguir nos próximos 30 minutos. O Mestre escolhe o presságio:\n\n• Bem-aventurança, para resultados bons.\n• Infortúnio, para resultados ruins.\n• Bem-aventurança e infortúnio, para resultados bons e ruins.\n• Indiferença, para resultados nem bons nem ruins.\n\nA magia não leva em conta circunstâncias, como outras magias, que possam mudar o resultado.\n\nSe você conjurar a magia mais de uma vez antes de terminar um descanso longo, há uma chance cumulativa de 25%, para cada conjuração depois da primeira, de você não obter resposta.",
  "c": "VS",
  "m": "paus, ossos, cartas ou outras fichas divinatórias especialmente marcadas no valor de 25 PO ou mais",
  "rit": 1
 },
 "Enlarge/Reduce": {
  "r": "Pela duração, a magia aumenta ou reduz uma criatura ou objeto que você possa ver dentro do alcance (veja o efeito escolhido abaixo). Um objeto alvo não deve ser usado nem carregado. Se o alvo for uma criatura involuntária, ele pode realizar um teste de resistência de Constituição. Se passar, a magia não tem efeito.\n\nTudo o que uma criatura alvo está vestindo e carregando muda de tamanho junto com ela. Qualquer item que cair retorna ao tamanho normal imediatamente. Uma arma ou munição lançada retorna ao tamanho normal imediatamente após atingir ou errar um alvo.\n\nAmpliar: O tamanho do alvo aumenta em uma categoria — de Médio para Grande, por exemplo. O alvo também tem vantagem em testes de Força e testes de resistência de Força. Os ataques do alvo com suas armas ampliadas ou ataques desarmados causam 1d4 de dano extra ao acertar.\n\nReduzir: O tamanho do alvo diminui em uma categoria — de Médio para Pequeno, por exemplo. O alvo também tem desvantagem em testes de Força e testes de resistência de Força. Os ataques do alvo com suas armas reduzidas ou ataques desarmados causam 1d4 a menos de dano ao acertar (isso não pode reduzir o dano abaixo de 1).",
  "c": "VS",
  "m": "uma pitada de ferro em pó"
 },
 "Nystul's Magic Aura": {
  "r": "Com um toque, você coloca uma ilusão em uma criatura voluntária ou em um objeto que não esteja sendo usado ou carregado. Uma criatura ganha o efeito Máscara abaixo, e um objeto ganha o efeito Falsa Aura abaixo. O efeito dura pela duração. Se você conjurar a magia no mesmo alvo todos os dias durante 30 dias, a ilusão durará até ser dissipada.\n\nMáscara (Criatura): Escolha um tipo de criatura diferente do tipo real do alvo. Magias e outros efeitos mágicos tratam o alvo como se fosse uma criatura do tipo escolhido.\n\nFalsa Aura (Objeto): Você altera a forma como o alvo aparece para magias e efeitos mágicos que detectam auras mágicas, como Detectar Magia. Você pode fazer um objeto não mágico parecer mágico, fazer um item mágico parecer não mágico ou alterar a aura do objeto para que ele pareça pertencer a uma escola de magia que você escolher.",
  "c": "VS",
  "m": "um pequeno quadrado de seda"
 },
 "Aid": {
  "r": "Escolha até três criaturas dentro do alcance. O máximo de pontos de vida e os pontos de vida atuais de cada alvo aumentam em 5 pela duração.",
  "s": "Com espaço de círculo superior: os pontos de vida de cada alvo aumentam em mais 5 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma tira de pano branco"
 },
 "Flock of Familiars": {
  "r": "Você convoca por um tempo três familiares, espíritos em formas de animal à sua escolha. Cada um segue as regras e opções de um familiar da magia Convocar Familiar. Todos precisam ser do mesmo tipo de criatura (celestial, fada ou corruptor, você escolhe). Se você já tiver um familiar, esta magia convoca um a menos.\n\nOs familiares desta magia se comunicam com você por telepatia e compartilham a visão ou a audição enquanto estiverem a até 1,5 km de você.\n\nQuando você conjura uma magia de alcance de toque, um desses familiares pode entregá-la, como de costume. Mas você só pode conjurar por um familiar a cada turno.",
  "s": "Com espaço de círculo superior: você convoca um familiar a mais para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Magic Mouth": {
  "r": "Você implanta uma mensagem dentro de um objeto ao alcance – uma mensagem que é emitida quando uma condição de disparo é atendida. Escolha um objeto que você possa ver e que não esteja sendo usado ou carregado por outra criatura. Em seguida, fale a mensagem, que deve ter 25 palavras ou menos, embora possa ser entregue em até 10 minutos. Finalmente, determine a circunstância que acionará a magia para entregar sua mensagem.\n\nQuando esse gatilho ocorre, uma boca mágica aparece no objeto e recita a mensagem na sua voz e no mesmo volume que você falou. Se o objeto que você escolheu tem uma boca ou algo parecido com uma boca (por exemplo, a boca de uma estátua), a boca mágica aparece ali, então as palavras parecem vir da boca do objeto. Ao conjurar esta magia, você pode fazer com que ela termine após entregar sua mensagem, ou ela pode permanecer e repetir sua mensagem sempre que o gatilho ocorrer.\n\nO gatilho pode ser tão geral ou detalhado quanto você desejar, embora deva ser baseado em condições visuais ou sonoras que ocorrem a até 9 m do objeto. Por exemplo, você pode instruir a boca a falar quando qualquer criatura se mover a até 9 m do objeto ou quando um sino prateado tocar a 9 m dele.",
  "c": "VS",
  "m": "pó de jade no valor de 10 PO ou mais, que a magia consome",
  "rit": 1
 },
 "Air Bubble": {
  "r": "Você cria um globo espectral em volta da cabeça de uma criatura voluntária que veja no alcance. O globo fica cheio de ar fresco até a magia acabar. Se a criatura tiver mais de uma cabeça, o globo aparece em só uma delas, o que basta para ela não sufocar se as cabeças dividirem a mesma respiração.",
  "s": "Com espaço de círculo superior: você cria dois globos de ar a mais para cada círculo do espaço acima do 2º.",
  "c": "S"
 },
 "Enthrall": {
  "r": "Você tece uma série de palavras que distrai, fazendo com que criaturas de sua escolha que você possa ver dentro do alcance façam um teste de resistência de Sabedoria. Qualquer criatura que você ou seus companheiros estejam lutando automaticamente obtém sucesso neste teste. Se falhar, o alvo sofre uma penalidade de -10 em testes de Sabedoria (Percepção) e Percepção Passiva até que a magia termine.",
  "c": "VS"
 },
 "Blindness/Deafness": {
  "r": "Uma criatura que você possa ver dentro do alcance precisa passar em um teste de resistência de Constituição ou fica com a condição Cego ou Surdo (sua escolha) pela duração. No final de cada um de seus turnos, o alvo repete o teste de resistência, e encerra a magia em si mesmo se passar.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 2º.",
  "c": "V"
 },
 "Continual Flame": {
  "r": "Uma chama brota de um objeto que você toca. O efeito lança luz plena em um raio de 6 m e penumbra por mais 6 m. Parece uma chama normal, mas não gera calor e não consome combustível. A chama pode ser coberta ou escondida, mas não sufocada ou extinta.",
  "c": "VS",
  "m": "pó de rubi no valor de 50 PO ou mais, que a magia consome"
 },
 "Aganazzar's Scorcher": {
  "r": "Uma linha de chamas rugindo, com 9 m de comprimento e 1,5 m de largura, sai de você na direção que escolher. Cada criatura na linha faz um teste de resistência de Destreza, sofrendo 3d8 de dano de fogo se falhar, ou metade se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma escama de dragão vermelho"
 },
 "Tasha's Mind Whip": {
  "r": "Você chicoteia com a mente uma criatura que veja no alcance. Ela faz um teste de resistência de Inteligência. Se falhar, sofre 3d6 de dano psíquico e não pode usar reações até o fim do próximo turno dela. Além disso, no próximo turno, ela escolhe só um entre movimento, ação ou ação bônus. Se passar, sofre metade do dano e nenhum dos outros efeitos.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 2º. As criaturas precisam estar a até 9 m umas das outras quando você as escolhe.",
  "c": "V"
 },
 "Borrowed Knowledge": {
  "r": "Você recorre ao saber de espíritos do passado. Escolha uma perícia em que você não tenha proficiência: pela duração da magia, você tem proficiência nela. A magia acaba antes se você a conjurar de novo.",
  "c": "VS",
  "m": "um livro que valha pelo menos 25 PO"
 },
 "Consecration": {
  "r": "Você consagra a área em uma emanação de 4,5 m a partir de você. As criaturas à sua escolha que começarem o turno na emanação sofrem 1d8 de dano radiante. A emanação é terreno difícil para Corruptores e Mortos-vivos.",
  "c": "V"
 },
 "Cordon of Arrows": {
  "r": "Você toca até quatro flechas ou virotes não mágicos e os finca no chão, no seu espaço. Até a magia acabar, a munição não pode ser arrancada e, sempre que uma criatura que não seja você entrar pela primeira vez no turno em um espaço a até 9 m da munição, ou terminar o turno ali, uma das peças voa para atingi-la. A criatura faz um teste de resistência de Destreza e sofre 2d4 de dano perfurante se falhar. Aquela peça é destruída. A magia acaba quando não sobrar munição fincada.\n\nAo conjurar, você pode indicar as criaturas que quiser, e a magia as ignora.",
  "s": "Com espaço de círculo superior: a quantidade de munição afetada aumenta em duas peças para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "quatro ou mais flechas ou virotes"
 },
 "Crown of Madness": {
  "r": "Uma criatura que você veja no alcance faz um teste de resistência de Sabedoria e, se falhar, fica com a condição Enfeitiçado pela duração. Ela passa automaticamente se não for Humanoide.\n\nUma coroa espectral aparece na cabeça do alvo enfeitiçado. Em cada turno dele, antes de se mover, ele precisa usar a ação para fazer um ataque corpo a corpo contra uma criatura, que não seja ele mesmo, escolhida mentalmente por você. O alvo age normalmente no turno se você não escolher ninguém ou se não houver criatura ao alcance dele. O alvo repete o teste no fim de cada turno dele e encerra a magia em si mesmo se passar.\n\nNos seus turnos seguintes, você precisa usar a ação Magia para manter o controle do alvo, ou a magia acaba.",
  "c": "VS"
 },
 "Spike Growth": {
  "r": "O chão em uma esfera de 6 m de raio centrada em um ponto dentro do alcance faz brotar espinhos e farpas duras. A área se torna terreno difícil pela duração. Quando uma criatura entra na área ou se move dentro dela, ela sofre 2d4 de dano perfurante para cada 1,5 m que percorrer.\n\nA transformação do solo é camuflada para parecer natural. Qualquer criatura que não possa ver a área quando a magia é conjurada deve realizar uma ação Procurar e ter sucesso em um teste de Sabedoria (Percepção ou Sobrevivência) contra a CD da sua magia para reconhecer o terreno como perigoso antes de entrar nele.",
  "c": "VS",
  "m": "sete espinhos"
 },
 "Shatter": {
  "r": "Um ruído alto irrompe de um ponto à sua escolha dentro do alcance. Cada criatura em uma esfera de 3 m de raio centrada ali faz um teste de resistência de Constituição, sofrendo 3d8 de dano trovejante se falhar, ou metade se passar. Um Constructo tem desvantagem no teste.\n\nUm objeto não mágico que não esteja sendo vestido ou carregado também sofre o dano se estiver na área da magia.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma lasca de mica"
 },
 "Shining Smite": {
  "r": "Ação bônus, logo depois de acertar uma criatura com uma arma corpo a corpo ou um ataque desarmado. O alvo atingido pelo ataque sofre 2d6 de dano radiante extra do ataque. Até a magia terminar, o alvo emite luz plena em um raio de 1,5 m, as jogadas de ataque contra ele têm vantagem e ele não pode se beneficiar da condição Invisível.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "V"
 },
 "Detect Thoughts": {
  "r": "Você ativa um dos efeitos abaixo. Até a magia acabar, você pode ativar qualquer um deles com a ação Magia nos seus turnos seguintes.\n\nSentir pensamentos: você sente a presença de pensamentos, a até 9 m de você, de criaturas que saibam idiomas ou sejam telepáticas. Você não lê os pensamentos, mas sabe que há uma criatura pensante ali. A magia é bloqueada por 30 cm de pedra, terra ou madeira, 2,5 cm de metal ou uma folha fina de chumbo.\n\nLer pensamentos: escolha uma criatura que você possa ver a até 9 m, ou uma que tenha detectado com Sentir pensamentos. Você descobre o que mais ocupa a mente do alvo naquele momento. Se o alvo não souber nenhum idioma e não for telepático, você não descobre nada.\n\nCom a ação Magia no seu próximo turno, você pode tentar sondar mais fundo a mente do alvo. Nesse caso, o alvo faz um teste de resistência de Sabedoria. Se falhar, você percebe o raciocínio, as emoções e algo que pesa muito na mente dele (como uma preocupação, um amor ou um ódio). Se passar, a magia acaba. Nos dois casos, o alvo sabe que você está sondando a mente dele e, até você desviar a atenção, ele pode usar uma ação no turno dele para fazer um teste de Inteligência (Arcanismo) contra a CD da sua magia, encerrando a magia se passar.",
  "c": "VS",
  "m": "1 peça de cobre"
 },
 "Vortex Warp": {
  "r": "Você torce o espaço em volta de outra criatura que veja no alcance. Ela faz um teste de resistência de Constituição (pode escolher falhar). Se falhar, é teleportada para um espaço desocupado à sua escolha que você veja no alcance. O espaço precisa ficar em uma superfície ou em um líquido que sustente o alvo sem que ele precise se espremer.",
  "s": "Com espaço de círculo superior: o alcance da magia aumenta em 9 m para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Gift of Gab": {
  "r": "Reação, quando você diz algo que preferia não ter dito. Você remodela a memória de quem ouviu: cada criatura à sua escolha a até 1,5 m de você esquece tudo o que você falou nos últimos 6 segundos. No lugar, elas se lembram de você ter dito as palavras que pronunciar como componente verbal da magia.",
  "c": "VS"
 },
 "Find Traps": {
  "r": "Você sente qualquer armadilha dentro do alcance que esteja dentro da linha de visão. Uma armadilha, para o propósito desta magia, inclui qualquer objeto ou mecanismo que foi criado para causar dano ou outro perigo. Assim, a magia detectaria a magia Alarme ou Glifo de Proteção ou uma armadilha mecânica, mas não revelaria uma fraqueza natural no chão, um teto instável ou um buraco escondido.\n\nEsta magia revela que uma armadilha está presente, mas não a sua localização. Você aprende a natureza geral do perigo representado por uma armadilha que você sente.",
  "c": "VS"
 },
 "Find Steed": {
  "r": "Você invoca um ser de outro mundo que aparece como um corcel leal em um espaço desocupado de sua escolha dentro do alcance. Esta criatura usa o bloco de estatísticas Corcel Sobrenatural. Se você já possui um corcel desta magia, o corcel será substituído pelo novo.\n\nO corcel se assemelha a um animal grande e montável de sua escolha, como um cavalo, um camelo, um lobo atroz ou um alce. Sempre que você conjurar a magia, escolha o tipo de criatura do corcel – Celestial, Fada ou Corruptor – que determina certas características no bloco de estatísticas.\n\nCombate: O corcel é um aliado para você e seus aliados. Em combate, ele compartilha sua contagem de iniciativa e funciona como uma montaria controlada enquanto você o monta (conforme definido nas regras de combate montado). Se você estiver com a condição Incapacitado, o corcel realiza seu turno imediatamente após o seu e age de forma independente, focando em protegê-lo.\n\nDesaparecimento do Corcel: O corcel desaparece se chegar a 0 pontos de vida ou se você morrer. Quando desaparece, deixa para trás tudo o que estava vestindo ou carregando. Se você conjurar esta magia novamente, você decide se invocará o corcel que desapareceu ou um diferente.",
  "s": "Com espaço de círculo superior: use o círculo do espaço como o círculo da magia no bloco de estatísticas.",
  "c": "VS"
 },
 "Snilloc's Snowball Swarm": {
  "r": "Uma rajada de bolas de neve mágicas explode em um ponto que você escolher no alcance. Cada criatura em uma esfera de 1,5 m de raio centrada ali faz um teste de resistência de Destreza, sofrendo 3d6 de dano de frio se falhar, ou metade se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um pedaço de gelo ou uma lasca de pedra branca"
 },
 "Eruption": {
  "r": "O chão em uma esfera de 6 m de raio, centrada em um ponto no alcance, se abre em chamas. Cada criatura na esfera faz um teste de resistência de Destreza, sofrendo 3d8 de dano de fogo se falhar, ou metade se passar.\n\nAs rachaduras deixam o chão da área como terreno difícil até o fim do seu próximo turno, quando se fecham.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Skywrite": {
  "r": "Você faz até dez palavras se formarem em uma parte do céu que consiga ver. Elas parecem feitas de nuvem e ficam no lugar pela duração da magia, sumindo quando ela acaba. Um vento forte pode dispersar as nuvens e encerrar a magia antes.",
  "c": "VS",
  "rit": 1
 },
 "Darkness": {
  "r": "Pela duração, uma escuridão mágica se espalha de um ponto dentro do alcance e preenche uma esfera de 4,5 m de raio. A visão no escuro não consegue ver através dela e a luz não mágica não consegue iluminá-la.\n\nAlternativamente, você conjura a magia em um objeto que não está sendo usado ou carregado, fazendo com que a escuridão preencha uma emanação de 4,5 m originada daquele objeto. Cobrir esse objeto com algo opaco, como uma tigela ou elmo, bloqueia a escuridão.\n\nSe qualquer área desta magia se sobrepõe a uma área de luz plena ou penumbra criada por uma magia de 2º círculo ou inferior, essa outra magia é dissipada.",
  "c": "V",
  "m": "pele de morcego e um pedaço de carvão"
 },
 "Flaming Sphere": {
  "r": "Você cria uma esfera de fogo de 1,5 m de diâmetro em um espaço desocupado no solo dentro do alcance. Dura pela duração. Qualquer criatura que termine seu turno a até 1,5 m da esfera faz um teste de resistência de Destreza, sofrendo 2d6 de dano de fogo se falhar ou metade se passar.\n\nComo ação bônus, você pode mover a esfera até 9 m, rolando-a pelo chão. Se você mover a esfera para o espaço de uma criatura, aquela criatura faz o teste de resistência contra a esfera, e a esfera para de se mover durante o turno.\n\nAo mover a esfera, você pode direcioná-la sobre barreiras de até 1,5 m de altura e saltar sobre buracos de até 3 m de largura. Objetos inflamáveis que não estão sendo usados ou carregados começam a queimar se tocados pela esfera, e ela emite luz plena em um raio de 6 m e penumbra por mais 6 m adicionais.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma bola de cera"
 },
 "Mind Spike": {
  "r": "Você crava um espinho de energia psíquica na mente de uma criatura que você possa ver dentro do alcance. O alvo faz um teste de resistência de Sabedoria, sofrendo 3d8 de dano psíquico se falhar ou metade se passar. Se falhar, você também sempre saberá a localização do alvo até que a magia termine, mas apenas enquanto vocês dois estiverem no mesmo plano de existência. Enquanto você tiver esse conhecimento, o alvo não pode ficar escondido de você e, se ele tiver a condição Invisível, ele não ganha nenhum benefício dessa condição contra você.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "S"
 },
 "Feral Prowl": {
  "r": "Você muda de forma como se tivesse usado a Forma Selvagem, mas sem gastar um uso dela. Você fica com a condição Invisível até a magia acabar. A magia acaba logo depois que você fizer uma jogada de ataque, causar dano, conjurar uma magia ou voltar à forma natural.",
  "c": "V"
 },
 "Healing Spirit": {
  "r": "Você chama um espírito da natureza para aliviar os feridos. O espírito, intangível, aparece em um cubo de 1,5 m que você veja no alcance, com a aparência de uma fera ou fada transparente (você escolhe).\n\nAté a magia acabar, sempre que você ou uma criatura que você veja entrar no espaço do espírito pela primeira vez no turno, ou começar o turno ali, você pode fazer o espírito recuperar 1d6 pontos de vida dessa criatura, sem gastar ação. O espírito não cura constructos nem mortos-vivos. Ele pode curar um número de vezes igual a 1 + o seu modificador de atributo de conjuração (mínimo duas) e depois desaparece.\n\nCom uma ação bônus no seu turno, você move o espírito até 9 m para um espaço que veja.",
  "s": "Com espaço de círculo superior: a cura aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Heat Metal": {
  "r": "Escolha um objeto de metal manufaturado, como uma arma de metal ou uma armadura de metal Pesado ou Médio, que você possa ver dentro do alcance. Você faz com que o objeto brilhe em brasa. Qualquer criatura em contato físico com o objeto sofre 2d8 de dano de fogo quando você conjura a magia. Até que a magia termine, você pode realizar uma ação bônus em cada um de seus turnos posteriores para causar esse dano novamente se o objeto estiver dentro do alcance.\n\nSe uma criatura estiver segurando ou usando o objeto e sofrer o dano dele, a criatura precisa passar em um teste de resistência de Constituição ou largar o objeto, se puder. Se não deixar cair o objeto, ele terá desvantagem nas jogadas de ataque e testes de atributo até o início do seu próximo turno.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um pedaço de ferro e uma chama"
 },
 "Elminster's Elusion": {
  "r": "Proteções arcanas guardam você contra magia pela duração. Você tem vantagem nos testes de resistência contra magias e efeitos mágicos. Além disso, quando você passa em um teste de resistência contra uma magia ou efeito mágico que causaria metade do dano, você não sofre dano nenhum.",
  "c": "VS"
 },
 "Battle Familiar": {
  "r": "Você conjura um familiar imbuído de poder mágico. Ele aparece em um espaço desocupado no alcance, tem a aparência de um animal à sua escolha, mas é Celestial, Fada ou Corruptor (você escolhe), e usa o bloco de estatísticas de Familiar de Batalha do livro. Ao conjurar, escolha a forma Bruto, Voador ou Espreitador, que define alguns detalhes do bloco.\n\nCombate: o familiar é aliado seu e dos seus companheiros. Ele rola a própria iniciativa e age no próprio turno.\n\nDesaparecimento: o familiar some quando a magia acaba, se cair a 0 pontos de vida ou se você morrer, deixando no espaço dele o que estava vestindo ou carregando. Ao conjurar de novo, você decide se chama o mesmo familiar ou outro.\n\nUm de cada vez: você não pode ter mais de um familiar. Se conjurar esta magia já tendo um familiar dela, o novo substitui o antigo.\n\nSe você já tiver um familiar da magia Convocar Familiar, esta magia o fortalece em vez de criar outro. Pela duração, ele pode atacar além das ações normais e passa a usar o bloco de Familiar de Batalha, mas mantém o tipo de criatura, a tendência, os pontos de vida, os dados de vida e o que a Convocar Familiar concede. Ele ganha pontos de vida temporários iguais aos pontos de vida do familiar de batalha. A magia acaba antes se esses pontos temporários chegarem a zero, e os que sobrarem somem quando ela acaba. O familiar volta à forma anterior no fim da magia.",
  "s": "Com espaço de círculo superior: use o círculo do espaço como o círculo da magia no bloco de estatísticas.",
  "c": "VS",
  "m": "um diamante que valha 25 PO ou mais"
 },
 "Melf's Acid Arrow": {
  "r": "Uma flecha verde brilhante avança em direção a um alvo dentro do alcance e explode em um jato de ácido. Faça um ataque de magia à distância contra o alvo. Se acertar, o alvo sofre 4d4 de dano ácido e 2d4 de dano ácido no final do próximo turno. Em caso de erro, a flecha espirra ácido no alvo, causando apenas metade do dano inicial.",
  "s": "Com espaço de círculo superior: o dano (inicial e posterior) aumenta em 1d4 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "folha de ruibarbo em pó"
 },
 "Phantasmal Force": {
  "r": "Você tenta criar uma ilusão na mente de uma criatura que possa ver dentro do alcance. O alvo faz um teste de resistência de Inteligência. Se falhar, você cria um objeto, criatura ou outro fenômeno ilusório, que não seja maior que um cubo de 3 m e que só o alvo percebe, pela duração. A ilusão inclui som, temperatura e outros estímulos.\n\nO alvo pode usar a ação Estudar para examinar a ilusão com um teste de Inteligência (Investigação) contra a CD da sua magia. Se passar, ele percebe que é uma ilusão e a magia acaba.\n\nEnquanto estiver afetado, o alvo trata a ilusão como real e encontra explicações para qualquer resultado sem lógica ao interagir com ela. Por exemplo, se atravessar uma ponte ilusória e sobreviver à queda, ele acredita que a ponte existe e que outra coisa o fez cair.\n\nO alvo pode até sofrer dano da ilusão, se ela representar uma criatura ou um perigo. Em cada um dos seus turnos, uma ilusão assim pode causar 2d8 de dano psíquico ao alvo, se ele estiver na área dela ou a até 1,5 m dela. O alvo percebe o dano como de um tipo adequado à ilusão.",
  "c": "VS",
  "m": "um pouco de lã"
 },
 "Maximilian's Earthen Grasp": {
  "r": "Escolha um espaço desocupado de 1,5 m de lado no chão, que você veja no alcance. Uma mão Média de terra compactada se ergue ali e tenta agarrar uma criatura que você veja a até 1,5 m dela. O alvo faz um teste de resistência de Força. Se falhar, sofre 2d6 de dano de concussão e fica com a condição Contido pela duração da magia.\n\nCom uma ação, você pode fazer a mão esmagar o alvo contido, que faz um teste de resistência de Força e sofre 2d6 de dano de concussão se falhar, ou metade se passar.\n\nPara se soltar, o alvo contido pode usar a ação dele para fazer um teste de Força contra a CD da sua magia. Se passar, escapa.\n\nCom uma ação, você pode fazer a mão tentar agarrar outra criatura ou ir para outro espaço desocupado no alcance. Nos dois casos, a mão solta quem estava contido.",
  "c": "VS",
  "m": "uma mãozinha esculpida em barro"
 },
 "Rime's Binding Ice": {
  "r": "Uma explosão de energia fria sai de você em um cone de 9 m. Cada criatura na área faz um teste de resistência de Constituição. Se falhar, sofre 3d8 de dano de frio e fica presa por formações de gelo por 1 minuto, ou até que ela ou outra criatura ao alcance use uma ação para quebrar o gelo. Uma criatura presa pelo gelo tem o deslocamento reduzido a 0. Se passar, sofre metade do dano e não fica presa.",
  "s": "Com espaço de círculo superior: o dano de frio aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "S",
  "m": "um frasco de água de degelo"
 },
 "Deryan's Helpful Homunculi": {
  "r": "Você convoca um grupo de espíritos prestativos, que dura pela duração. Eles têm a aparência de homúnculos ou de outro Constructo à sua escolha, mas são intangíveis e invulneráveis. Contam como tendo proficiência em Arcanismo e nas ferramentas de artesão usadas na conjuração.\n\nSe você estiver fabricando um item, os espíritos valem como um assistente na fabricação e reduzem o tempo pela metade.",
  "c": "VS",
  "m": "pó de pedras preciosas que valha 100 PO ou mais, que a magia consome, e um conjunto de ferramentas de artesão em que você tenha proficiência",
  "rit": 1
 },
 "Mirror Image": {
  "r": "Três duplicatas ilusórias de você mesmo aparecem em seu espaço. Até a magia terminar, as duplicatas se movem com você e imitam suas ações, mudando de posição para que seja impossível rastrear qual imagem é real.\n\nCada vez que uma criatura atingir você com uma jogada de ataque pela duração da magia, role um d6 para cada uma de suas duplicatas restantes. Se algum dos d6 obtiver 3 ou mais, uma das duplicatas será atingida em vez de você e a duplicata será destruída. Caso contrário, as duplicatas ignoram todos os outros danos e efeitos. A magia termina quando todas as três duplicatas forem destruídas.\n\nUma criatura não é afetada por esta magia se tiver a condição Cego, percepção às cegas ou visão verdadeira.",
  "c": "VS"
 },
 "Hold Person": {
  "r": "Escolha um humanoide que você possa ver dentro do alcance. O alvo precisa passar em um teste de resistência de Sabedoria ou fica com a condição Paralisado pela duração. No final de cada um de seus turnos, o alvo repete o teste de resistência, e encerra a magia em si mesmo se passar.",
  "s": "Com espaço de círculo superior: você pode escolher um Humanoide adicional para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um pedaço reto de ferro"
 },
 "Invisibility": {
  "r": "Uma criatura que você tocar fica com a condição Invisível até a magia acabar. A magia acaba logo depois que o alvo fizer uma jogada de ataque, causar dano ou conjurar uma magia.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um cílio envolto em goma arábica"
 },
 "Summon Beast": {
  "r": "Você chama um espírito bestial. Ele aparece em um espaço desocupado que você veja no alcance e usa o bloco de Espírito Bestial. Ao conjurar, escolha um ambiente: Ar, Terra ou Água. A criatura lembra um animal desse ambiente à sua escolha. Ela some quando cai a 0 pontos de vida ou quando a magia acaba.\n\nA criatura é aliada sua e dos seus companheiros. Em combate, ela usa a sua contagem de iniciativa, mas age logo depois do seu turno. Ela obedece aos seus comandos verbais, sem gastar ação sua. Sem comando, usa a ação Esquivar e se move para fugir do perigo.\n\nEspírito Bestial (fera Pequena): CA 11 + o círculo da magia. Pontos de vida 20 (Ar) ou 30 (Terra e Água), mais 5 por círculo acima do 2º. Deslocamento 9 m, com escalada 9 m (Terra), voo 18 m (Ar) ou natação 9 m (Água). Força 18, Destreza 11, Constituição 16, Inteligência 4, Sabedoria 14, Carisma 5. Visão no escuro 18 m.\n\nAr: não provoca ataques de oportunidade ao sair voando do alcance de um inimigo. Terra e Água: vantagem na jogada de ataque se um aliado dela estiver a até 1,5 m do alvo e não estiver incapacitado. Água: só respira debaixo d'água.\n\nAtaques: faz um número de ataques igual à metade do círculo da magia, arredondada para baixo. Dilacerar: ataque corpo a corpo com o seu bônus de ataque de magia, alcance 1,5 m, 1d8 + 4 + o círculo da magia de dano perfurante.",
  "s": "Com espaço de círculo superior: use o círculo do espaço como o círculo da magia no bloco de estatísticas.",
  "c": "VS",
  "m": "uma pena, um tufo de pelo e um rabo de peixe dentro de uma bolota dourada que valha 200 PO ou mais"
 },
 "Levitate": {
  "r": "Uma criatura ou objeto solto de sua escolha que você possa ver dentro do alcance sobe verticalmente até 6 m e permanece suspenso lá pela duração. A magia pode levitar um objeto que pesa até 250 kg. Uma criatura involuntária que tenha sucesso em um teste de resistência de Constituição não é afetada.\n\nO alvo só pode se mover empurrando ou puxando um objeto fixo ou superfície ao seu alcance (como uma parede ou teto), o que lhe permite mover-se como se estivesse escalando. Você pode alterar a altitude do alvo em até 6 m em qualquer direção no seu turno. Se você for o alvo, poderá subir ou descer como parte do seu movimento. Caso contrário, você pode realizar uma ação Magia para mover o alvo, que deve permanecer dentro do alcance da magia.\n\nQuando a magia termina, o alvo flutua suavemente até o chão se ainda estiver no ar.",
  "c": "VS",
  "m": "uma mola de metal"
 },
 "Locate Animals or Plants": {
  "r": "Descreva ou nomeie um tipo específico de Fera, criatura Planta ou planta não mágica. Você aprende a direção e a distância até a criatura ou planta mais próxima desse tipo em um raio de 7,5 km, se houver alguma presente.",
  "c": "VS",
  "m": "pele de um cão de caça",
  "rit": 1
 },
 "Locate Object": {
  "r": "Descreva ou nomeie um objeto que lhe seja familiar. Você sente a direção da localização do objeto se ele estiver a 300 m de você. Se o objeto estiver em movimento, você sabe a direção de seu movimento.\n\nA magia pode localizar um objeto específico conhecido por você se você o tiver visto de perto – dentro de 9 m – pelo menos uma vez. Alternativamente, a magia pode localizar o objeto mais próximo de um tipo específico, como um certo tipo de roupa, joia, mobília, ferramenta ou arma.\n\nEsta magia não consegue localizar um objeto se qualquer espessura de chumbo bloquear um caminho direto entre você e o objeto.",
  "c": "VS",
  "m": "um galho bifurcado"
 },
 "Gust of Wind": {
  "r": "Uma linha de vento forte, com 18 m de comprimento e 3 m de largura, sopra de você na direção que escolher, pela duração. Cada criatura na linha precisa passar em um teste de resistência de Força ou é empurrada 4,5 m para longe de você, na direção da linha. Uma criatura que termine o turno na linha faz o mesmo teste.\n\nQualquer criatura na linha gasta 2 m de deslocamento para cada 1 m que se mover ao se aproximar de você.\n\nA lufada dispersa gás ou vapor e apaga velas e chamas desprotegidas parecidas na área. Chamas protegidas, como as de lanternas, dançam violentamente e têm 50% de chance de se apagar.\n\nCom uma ação bônus nos seus turnos seguintes, você pode mudar a direção em que a linha sopra.",
  "c": "VS",
  "m": "uma semente de leguminosa"
 },
 "Flame Blade": {
  "r": "Você evoca uma lâmina de fogo em sua mão livre. A lâmina é semelhante em tamanho e formato a uma cimitarra e dura pela duração. Se você soltar a lâmina, ela desaparece, mas você pode evocá-la novamente como uma ação bônus.\n\nComo uma ação Magia, você pode realizar um ataque de magia corpo a corpo com a lâmina de fogo. Se acertar, o alvo sofre dano de fogo igual a 3d6 mais seu modificador de atributo de conjuração.\n\nA lâmina flamejante emite luz plena em um raio de 3 m e penumbra por mais 3 m.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma folha de sumagre"
 },
 "Shadow Blade": {
  "r": "Você trança fios de sombra e cria uma espada de escuridão sólida na sua mão, que dura até a magia acabar. Ela conta como uma arma simples corpo a corpo com a qual você tem proficiência. Causa 2d8 de dano psíquico ao acertar e tem as propriedades acuidade, leve e arremesso (alcance 6/18 m). Além disso, quando você ataca com ela um alvo que esteja na penumbra ou na escuridão, a jogada de ataque tem vantagem.\n\nSe você soltar ou arremessar a espada, ela se desfaz no fim do turno. Depois, enquanto a magia durar, você pode usar uma ação bônus para fazê-la reaparecer na sua mão.",
  "s": "Com espaço de círculo superior: o dano sobe para 3d8 com um espaço de 3º ou 4º círculo, 4d8 com 5º ou 6º e 5d8 com 7º ou superior.",
  "c": "VS"
 },
 "Curse of Agony": {
  "r": "Você amaldiçoa uma criatura no alcance com uma dor lancinante. O dano da magia começa em 1d4 psíquico. O alvo faz um teste de resistência de Constituição. Se falhar, sofre o dano da magia e o dado de dano cresce: de 1d4 para 1d6, de 1d6 para 1d8, de 1d8 para 1d10 e de 1d10 para 1d12 (o máximo). Se passar, sofre o dano da magia e o efeito acaba. O alvo repete o teste no fim de cada turno dele.",
  "c": "VS"
 },
 "Disruptive Tune": {
  "r": "Uma melodia que distrai enche por um instante uma esfera de 6 m de raio, centrada em um ponto que você escolher no alcance. Cada criatura na esfera faz um teste de resistência de Constituição. Se falhar, perde a concentração e tem desvantagem nos testes de resistência de Constituição para manter a concentração pela duração da magia.",
  "c": "VS"
 },
 "Animal Messenger": {
  "r": "Uma Fera Miúda de sua escolha que você possa ver dentro do alcance precisa passar em um teste de resistência de Carisma ou tentará entregar uma mensagem para você (se o ND do alvo não for 0, ele passa automaticamente). Você especifica um local que visitou e um destinatário que corresponda a uma descrição geral, como “uma pessoa vestida com uniforme da guarda da cidade” ou “um anão ruivo usando um chapéu pontudo”. Você também comunica uma mensagem de até vinte e cinco palavras. A Fera viaja em direção ao local especificado, cobrindo cerca de 37,5 km por 24 horas ou 75 km se a Fera puder voar.\n\nQuando a Fera chega, ela entrega sua mensagem à criatura que você descreveu, imitando sua comunicação. Se a Fera não chegar ao seu destino antes da magia terminar, a mensagem será perdida e a Fera retornará para onde você conjurou a magia.",
  "s": "Com espaço de círculo superior: a duração da magia aumenta em 48 horas para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um pedaço de comida",
  "rit": 1
 },
 "Jim's Glowing Coin": {
  "r": "Ao conjurar, você arremessa a moeda do componente material em qualquer ponto no alcance. Ela se acende como se estivesse sob a magia Luz. Cada criatura à sua escolha que você veja a até 9 m da moeda faz um teste de resistência de Sabedoria e, se falhar, fica distraída pela duração. Uma criatura distraída tem desvantagem em testes de Sabedoria (Percepção) e em jogadas de iniciativa.",
  "c": "S",
  "m": "uma moeda"
 },
 "Wither and Bloom": {
  "r": "Você invoca morte e vida em uma esfera de 3 m de raio, centrada em um ponto no alcance. Cada criatura à sua escolha na área faz um teste de resistência de Constituição, sofrendo 3d6 de dano necrótico se falhar, ou metade se passar. Plantas não mágicas na área que não sejam criaturas, como árvores e arbustos, murcham.\n\nAlém disso, uma criatura à sua escolha na área pode rolar um dos dados de vida que ainda não gastou e recuperar pontos de vida iguais ao resultado + o seu modificador de atributo de conjuração. Esse dado fica gasto.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 e a quantidade de dados de vida que podem ser rolados e gastos aumenta em um para cada círculo do espaço acima do 2º. O seu modificador de conjuração entra na cura uma vez só, não importa quantos dados sejam rolados.",
  "c": "VS",
  "m": "um cipó murcho torcido em laço"
 },
 "Blur": {
  "r": "Seu corpo fica embaçado. Pela duração, qualquer criatura terá desvantagem nas jogadas de ataque contra você. Um atacante fica imune a esse efeito se perceber você com percepção às cegas ou visão verdadeira.",
  "c": "V"
 },
 "Cloud of Daggers": {
  "r": "Você conjura adagas giratórias em um cubo de 1,5 m, centrado em um ponto no alcance. Cada criatura na área sofre 4d4 de dano cortante. Uma criatura também sofre esse dano se entrar no cubo, se terminar o turno ali ou se o cubo entrar no espaço dela. Cada criatura sofre esse dano no máximo uma vez por turno.\n\nNos seus turnos seguintes, você pode usar a ação Magia para teleportar o cubo até 9 m.",
  "s": "Com espaço de círculo superior: o dano aumenta em 2d4 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma lasca de vidro"
 },
 "Prayer of Healing": {
  "r": "Até cinco criaturas de sua escolha que permanecerem dentro do alcance durante todo a conjuração da magia ganham os benefícios de um descanso curto e também recuperam 2d8 pontos de vida. Uma criatura não pode ser afetada por esta magia novamente até que termine um descanso longo.",
  "s": "Com espaço de círculo superior: a cura aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "V"
 },
 "Kinetic Jaunt": {
  "r": "Você dá força mágica ao seu movimento, com passos de dança, e ganha estes benefícios pela duração:\n\n• O seu deslocamento de caminhada aumenta em 3 m.\n• Você não provoca ataques de oportunidade.\n• Você pode atravessar o espaço de outra criatura, e ele não conta como terreno difícil. Se terminar o turno no espaço de outra criatura, você é jogado para o último espaço desocupado em que esteve e sofre 1d8 de dano de força.",
  "c": "S"
 },
 "Uncertain Footing": {
  "r": "Você cria obstáculos ilusórios, como pedras ou espinhos, para confundir até três criaturas que veja no alcance. Cada alvo faz um teste de resistência de Inteligência. Se falhar, o deslocamento dele cai pela metade e ele não pode usar a ação Disparada. O alvo afetado repete o teste no fim de cada turno dele e encerra a magia em si mesmo se passar.",
  "c": "VS",
  "m": "uma lente distorcida"
 },
 "Misty Step": {
  "r": "Envolto por um instante em névoa prateada, você se teleporta até 9 m para um espaço desocupado que possa ver.",
  "c": "V"
 },
 "Pass without Trace": {
  "r": "Você irradia uma aura de ocultação em uma emanação de 9 m pela duração. Enquanto estiverem na aura, você e cada criatura que você escolher recebem +10 de bônus em testes de Destreza (Furtividade) e não deixam rastros.",
  "c": "VS",
  "m": "cinzas de visco queimado"
 },
 "Spider Climb": {
  "r": "Até a magia terminar, uma criatura voluntária que você tocar ganha a habilidade de se mover para cima, para baixo e através de superfícies verticais e tetos, deixando suas mãos livres. O alvo também ganha deslocamento de Escalada igual ao seu deslocamento.",
  "s": "Com espaço de círculo superior: você pode escolher uma criatura adicional para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma gota de betume e uma aranha"
 },
 "Barkskin": {
  "r": "Você toca uma criatura voluntária. Até a magia terminar, a pele do alvo assume uma aparência semelhante a uma casca de árvore, e o alvo tem uma CA 17 se sua CA for menor que isso.",
  "c": "VS",
  "m": "um punhado de casca de carvalho"
 },
 "Pyrotechnics": {
  "r": "Escolha uma área de chama não mágica que você veja no alcance e que caiba em um cubo de 1,5 m. Você pode apagar o fogo ali e, ao fazer isso, cria fogos de artifício ou fumaça.\n\nFogos de artifício: o alvo explode em um espetáculo de cores. Cada criatura a até 3 m dele faz um teste de resistência de Constituição e, se falhar, fica com a condição Cego até o fim do seu próximo turno.\n\nFumaça: uma fumaça preta e espessa se espalha a partir do alvo em um raio de 6 m, contornando cantos. A área da fumaça fica totalmente obscurecida. Ela dura 1 minuto ou até um vento forte dispersá-la.",
  "c": "VS"
 },
 "Earthbind": {
  "r": "Escolha uma criatura que você veja no alcance. Faixas amarelas de energia mágica a envolvem. O alvo faz um teste de resistência de Força e, se falhar, o deslocamento de voo dele (se tiver) cai para 0 pela duração da magia. Uma criatura no ar afetada pela magia desce em segurança a 18 m por rodada, até chegar ao chão ou a magia acabar.",
  "c": "V"
 },
 "Protection from Poison": {
  "r": "Você toca uma criatura e encerra a condição Envenenado dela. Pela duração, o alvo tem vantagem em testes de resistência para evitar ou encerrar a condição Envenenado e tem resistência a dano de veneno.",
  "c": "VS"
 },
 "Scorching Ray": {
  "r": "Você dispara três raios de fogo. Pode lançá-los contra um alvo dentro do alcance ou contra vários. Faça um ataque de magia à distância para cada raio. Se acertar, o alvo sofre 2d6 de dano de fogo.",
  "s": "Com espaço de círculo superior: você cria um raio adicional para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Moonbeam": {
  "r": "Um feixe prateado de luz pálida brilha em um cilindro de 1,5 m de raio e 12 m de altura, centrado em um ponto dentro do alcance. Até a magia terminar, penumbra preenche o cilindro, e você pode realizar uma ação Magia em turnos posteriores para mover o cilindro até 18 m.\n\nQuando o cilindro aparece, cada criatura nele faz um teste de resistência de Constituição. Se falhar, uma criatura sofre 2d10 de dano radiante, e se a criatura mudar de forma (como resultado da magia Polimorfo, por exemplo), ela reverte à sua forma verdadeira e não pode mudar de forma até deixar o cilindro. Se passar, a criatura sofre apenas metade do dano. Uma criatura também faz este teste quando a área da magia se move para seu espaço e quando ela entra na área da magia ou termina seu turno lá. Uma criatura faz este teste apenas uma vez por turno.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d10 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma folha de semente lunar"
 },
 "Ray of Enfeeblement": {
  "r": "Um feixe de energia enervante é disparado de você em direção a uma criatura dentro do alcance. O alvo deve fazer um teste de resistência de Constituição. Se passar, o alvo tem desvantagem na próxima jogada de ataque que fizer até o início do seu próximo turno.\n\nSe falhar no teste de resistência, o alvo terá desvantagem nos testes de d20 baseados em Força pela duração. Pela duração, ele também subtrai 1d8 de todas as suas jogadas de dano. O alvo repete o teste de resistência no final de cada um de seus turnos, e encerra a magia se passar.",
  "c": "VS"
 },
 "Spray of Cards": {
  "r": "Você espalha cartas espectrais em um cone de 4,5 m. Cada criatura na área faz um teste de resistência de Destreza. Se falhar, sofre 2d10 de dano de força e fica com a condição Cego até o fim do próximo turno dela. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d10 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um baralho"
 },
 "Dust Devil": {
  "r": "Escolha um cubo de ar desocupado de 1,5 m que você veja no alcance. Uma força elemental parecida com um redemoinho de poeira aparece ali e dura pela duração da magia.\n\nToda criatura que terminar o turno a até 1,5 m do redemoinho faz um teste de resistência de Força. Se falhar, sofre 1d8 de dano de concussão e é empurrada 3 m para longe dele. Se passar, sofre metade do dano e não é empurrada.\n\nCom uma ação bônus, você move o redemoinho até 9 m em qualquer direção. Se ele passar sobre areia, poeira, terra solta ou cascalho leve, suga o material e forma em volta de si uma nuvem de detritos de 3 m de raio, que dura até o início do seu próximo turno e deixa a área totalmente obscurecida.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma pitada de poeira"
 },
 "Gentle Repose": {
  "r": "Você toca um cadáver ou outros restos mortais. Pela duração, o alvo fica protegido contra decomposição e não pode se tornar Morto-vivo.\n\nA magia também estende efetivamente o limite de tempo para ressuscitar o alvo dos mortos, já que os dias passados sob a influência desta magia não contam para o limite de tempo de magias como Reviver os Mortos.",
  "c": "VS",
  "m": "2 peças de cobre, que a magia consome",
  "rit": 1
 },
 "Lesser Restoration": {
  "r": "Você toca uma criatura e encerra uma condição que a afeta: Cego, Surdo, Paralisado ou Envenenado.",
  "c": "VS"
 },
 "Roar of Ursoc": {
  "r": "Você muda de forma como se tivesse usado a Forma Selvagem, mas sem gastar um uso dela. Até o início do seu próximo turno, toda criatura que começar o turno a até 1,5 m de você tem desvantagem nas jogadas de ataque contra qualquer criatura que não seja você.",
  "c": "V"
 },
 "Beast Sense": {
  "r": "Você toca uma Fera voluntária. Pela duração, você percebe o mundo pelos sentidos dela além dos seus. Ao perceber pelos sentidos da Fera, você aproveita os sentidos especiais que ela tiver.",
  "c": "S",
  "rit": 1
 },
 "Warp Sense": {
  "r": "Pela duração, você sente a presença de portais, mesmo inativos, a até 9 m de você.\n\nSe detectar um portal assim, você pode usar a ação para estudá-lo, com um teste de atributo CD 15 usando o seu atributo de conjuração. Se passar, descobre o plano de destino do portal e a chave que ele exige, e a magia acaba. Se falhar, não descobre nada e não pode estudar aquele portal de novo com esta magia até conjurá-la outra vez.\n\nA magia atravessa a maioria das barreiras, mas é bloqueada por 30 cm de pedra, 2,5 cm de metal comum, uma folha fina de chumbo ou 90 cm de madeira ou terra.",
  "c": "VS",
  "m": "uma folha de trepadeira-navalha"
 },
 "Homunculus Servant": {
  "r": "Você convoca um homúnculo especial em um espaço desocupado no alcance. Ele usa o bloco de estatísticas de Servo Homúnculo do livro. Se você já tiver um homúnculo desta magia, o novo o substitui. Você decide a aparência dele, como um pássaro mecânico, um frasco com asas ou um caldeirão animado em miniatura.\n\nCombate: o homúnculo é aliado seu e dos seus companheiros. Em combate, ele usa a sua contagem de iniciativa, mas age logo depois do seu turno. Ele obedece aos seus comandos, sem gastar ação sua. Sem comando, usa a ação Esquivar e se move para fugir do perigo.",
  "s": "Com espaço de círculo superior: use o círculo do espaço como o círculo da magia no bloco de estatísticas.",
  "c": "VS",
  "m": "uma gema que valha 100 PO ou mais",
  "rit": 1
 },
 "Silence": {
  "r": "Pela duração, nenhum som pode ser criado ou passar por uma esfera de 6 m de raio centrada em um ponto que você escolher dentro do alcance. Toda criatura ou objeto inteiramente dentro da esfera é imune a dano trovejante, e as criaturas ficam com a condição Surdo enquanto estiverem inteiramente dentro dela. Conjurar uma magia que inclua um componente verbal é impossível lá.",
  "c": "VS",
  "rit": 1
 },
 "Dream Breath": {
  "r": "Você sopra uma magia verde de cura. Cada criatura à sua escolha em um cone de 4,5 m recupera 2d6 pontos de vida.",
  "s": "Com espaço de círculo superior: a cura aumenta em 2d6 para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Dragon's Breath": {
  "r": "Você toca uma criatura voluntária e escolhe Ácido, Frio, Fogo, Elétrico ou Veneno. Até a magia terminar, o alvo pode realizar uma ação Magia para exalar um cone de 4,5 m. Cada criatura naquela área faz um teste de resistência de Destreza, sofrendo 3d6 de dano do tipo escolhido se falhar ou metade se passar.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma pimenta"
 },
 "Suggestion": {
  "r": "Você sugere um curso de atividade – descrito em no máximo 25 palavras – para uma criatura que você possa ver e que possa ouvir e compreender você. A sugestão deve parecer viável e não envolver nada que possa obviamente causar dano ao alvo ou a seus aliados. Por exemplo, você poderia dizer: “Busque a chave do cofre do tesouro do culto e dê-me a chave”. Ou você poderia dizer: “Pare de lutar, saia desta biblioteca em paz e não volte”.\n\nO alvo precisa passar em um teste de resistência de Sabedoria ou fica com a condição Enfeitiçado pela duração ou até que você ou seus aliados causem dano ao alvo. O alvo Enfeitiçado segue a sugestão da melhor maneira possível. A atividade sugerida pode continuar pela duração, mas se a atividade sugerida puder ser concluída em um tempo mais curto, a magia termina para o alvo ao completá-la.",
  "c": "V",
  "m": "uma gota de mel"
 },
 "Web": {
  "r": "Você conjura uma massa de teia pegajosa em um ponto dentro do alcance. As teias preenchem um cubo de 6 m pela duração. As teias são terreno difícil e a área dentro delas é levemente obscurecida.\n\nSe as teias não estiverem ancoradas entre duas massas sólidas (como paredes ou árvores) ou espalhadas pelo chão, parede ou teto, a teia desmorona sobre si mesma e a magia termina no início do seu próximo turno. As teias dispostas em camadas sobre uma superfície plana têm profundidade de 1,5 m.\n\nA primeira vez que uma criatura entra nas teias em um turno ou começa seu turno lá, ela precisa passar em um teste de resistência de Destreza ou fica com a condição Contido enquanto estiver nas teias ou até se libertar.\n\nUma criatura Contida pelas teias pode realizar uma ação para fazer um teste de Força (Atletismo) contra a CD da sua magia. Se passar, deixa de estar Contida.\n\nAs teias são inflamáveis. Qualquer cubo de teia de 1,5 m exposto ao fogo queima em 1 rodada, causando 2d4 de dano de fogo a qualquer criatura que comece seu turno no fogo.",
  "c": "VS",
  "m": "um pouco de teia de aranha"
 },
 "Arcane Lock": {
  "r": "Você toca uma porta, janela, portão, contêiner ou escotilha fechada e a tranca magicamente pela duração. Este bloqueio não pode ser desbloqueado por nenhum meio não mágico. Você e quaisquer criaturas que você designar ao conjurar a magia podem abrir e fechar o objeto apesar da fechadura. Você também pode definir uma senha que, quando falada a 1,5 m do objeto, o desbloqueia por 1 minuto.",
  "c": "VS",
  "m": "pó de ouro no valor de 25 PO ou mais, que a magia consome"
 },
 "Nathair's Mischief": {
  "r": "Você enche de magia feérica e dracônica um cubo de 6 m que veja no alcance. Role 1d4 para saber o efeito, e role de novo no início de cada turno seu até a magia acabar. Antes de rolar, você pode mover o cubo até 3 m.\n\n1: um cheiro de torta de maçã toma o ar, e cada criatura no cubo faz um teste de resistência de Sabedoria ou fica enfeitiçada por você até o início do seu próximo turno.\n\n2: buquês de flores aparecem por toda parte e espirram água no rosto de todos. Cada criatura no cubo faz um teste de resistência de Destreza ou fica cega até o início do seu próximo turno.\n\n3: cada criatura no cubo faz um teste de resistência de Sabedoria ou cai na risada até o início do seu próximo turno. Quem está rindo fica incapacitado e usa todo o movimento para andar em uma direção aleatória.\n\n4: gotas de melado flutuam no cubo, que vira terreno difícil até o início do seu próximo turno.",
  "c": "S",
  "m": "um pedaço de casca de torta de maçã"
 },
 "Rope Trick": {
  "r": "Você toca uma corda. Uma extremidade dela paira para cima até que a corda fique pendurada perpendicularmente ao chão ou atinja o teto. Na extremidade superior da corda, um portal invisível de 0,9 m por 1,5 m se abre para um espaço extradimensional que dura até o fim da magia. Esse espaço pode ser alcançado subindo na corda, que pode ser puxada ou retirada dela.\n\nO espaço pode conter até oito criaturas Médias ou menores. Ataques, magias e outros efeitos não podem entrar ou sair do espaço, mas as criaturas dentro dele podem ver através do portal. Qualquer coisa dentro do espaço cai quando a magia termina.",
  "c": "VS",
  "m": "um segmento de corda"
 },
 "Warding Wind": {
  "r": "Um vento forte, de 30 km por hora, sopra em volta de você em um raio de 3 m e acompanha você, sempre centrado em você, pela duração da magia. O vento:\n\n• Deixa você e as outras criaturas na área com a condição Surdo.\n• Apaga chamas desprotegidas na área, do tamanho de uma tocha ou menores.\n• Afasta vapor, gás e névoa que um vento forte consiga dispersar.\n• Torna a área terreno difícil para as outras criaturas.\n• Dá desvantagem às jogadas de ataque com armas à distância que entrem ou saiam do vento.",
  "c": "V"
 },
 "See Invisibility": {
  "r": "Pela duração, você vê criaturas e objetos que possuem a condição Invisível como se fossem visíveis, e você pode ver o Plano Etéreo. Criaturas e objetos parecem fantasmagóricos.",
  "c": "VS",
  "m": "uma pitada de talco"
 },
 "Arcane Vigor": {
  "r": "Você usa a própria força vital para se curar. Role um ou dois dos dados de vida que ainda não gastou e recupere pontos de vida iguais ao total + o seu modificador de atributo de conjuração. Esses dados ficam gastos.",
  "s": "Com espaço de círculo superior: a quantidade de dados de vida que você pode rolar aumenta em um para cada círculo do espaço acima do 2º.",
  "c": "VS"
 },
 "Darkvision": {
  "r": "Pela duração, uma criatura voluntária que você tocar terá visão no escuro com alcance de 45 m.",
  "c": "VS",
  "m": "uma cenoura seca"
 },
 "Warding Bond": {
  "r": "Você toca outra criatura voluntária e cria uma conexão mística entre você e o alvo até que a magia termine. Enquanto o alvo estiver a 18 m de você, ele ganha +1 de bônus na CA e nos testes de resistência, e tem resistência a todos os danos. Além disso, cada vez que sofre dano, você sofre a mesma quantidade de dano.\n\nA magia termina se você chegar a 0 pontos de vida ou se você e o alvo ficarem separados por mais de 18 m. Também termina se a magia for conjurada novamente em qualquer uma das criaturas conectadas.",
  "c": "VS",
  "m": "um par de anéis de platina no valor de 50 PO ou mais cada, que você e o alvo precisam usar pela duração"
 },
 "Zone of Truth": {
  "r": "Você cria uma zona mágica que protege contra engano em uma esfera de 4,5 m de raio centrada em um ponto dentro do alcance. Até a magia terminar, uma criatura que entre na área da magia pela primeira vez em um turno ou comece seu turno lá, realiza um teste de resistência de Carisma. Se falhar, uma criatura não pode falar uma mentira deliberada enquanto estiver no raio. Você sabe se uma criatura teve sucesso ou falhou neste teste.\n\nUma criatura afetada está ciente da magia e pode evitar responder perguntas às quais normalmente responderia com uma mentira. Tal criatura pode ser evasiva, mas deve ser verdadeira.",
  "c": "VS"
 }
};
