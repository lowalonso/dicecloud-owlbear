// Texto das magias em português, pela regra de 2024. As do SRD 5.2.1 (CC BY 4.0) são tradução; as outras são resumo próprio.
// r: o que a magia faz. s: círculos superiores ou melhoria de truque. c: componentes. m: material. rit: ritual.
const MAGIA_TEXTO = {
 "Guidance": {
  "r": "Você toca uma criatura voluntária e escolhe uma perícia. Até a magia acabar, a criatura soma 1d4 em qualquer teste de atributo que use a perícia escolhida.",
  "c": "VS"
 },
 "Resistance": {
  "r": "Você toca uma criatura voluntária e escolhe um tipo de dano: ácido, concussão, frio, fogo, elétrico, necrótico, perfurante, veneno, radiante, cortante ou trovejante. Quando a criatura sofrer dano do tipo escolhido antes de a magia acabar, ela reduz o dano total sofrido em 1d4. Uma criatura só pode se beneficiar desta magia uma vez por turno.",
  "c": "VS"
 },
 "Healing Word": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance recupera pontos de vida iguais a 2d4 mais o seu modificador de atributo de conjuração.",
  "s": "Com espaço de círculo superior: a cura aumenta em 2d4 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Cure Wounds": {
  "r": "Uma criatura que você tocar recupera pontos de vida iguais a 2d8 mais o seu modificador de atributo de conjuração.",
  "s": "Com espaço de círculo superior: a cura aumenta em 2d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Faerie Fire": {
  "r": "Os objetos em um cubo de 6 m dentro do alcance ficam delineados por luz azul, verde ou violeta (você escolhe). Cada criatura no cubo também fica delineada se falhar em um teste de resistência de Destreza. Pela duração, os objetos e as criaturas afetadas emitem penumbra em um raio de 3 m e não podem se beneficiar da condição Invisível. As jogadas de ataque contra uma criatura ou objeto afetado têm vantagem se o atacante puder vê-lo.",
  "c": "V"
 },
 "Pass without Trace": {
  "r": "Você irradia uma aura de ocultação em uma emanação de 9 m pela duração. Enquanto estiverem na aura, você e cada criatura que você escolher recebem +10 de bônus em testes de Destreza (Furtividade) e não deixam rastros.",
  "c": "VS",
  "m": "cinzas de visco queimado"
 },
 "Lesser Restoration": {
  "r": "Você toca uma criatura e encerra uma condição que a afeta: Cego, Surdo, Paralisado ou Envenenado.",
  "c": "VS"
 },
 "Aid": {
  "r": "Escolha até três criaturas dentro do alcance. O máximo de pontos de vida e os pontos de vida atuais de cada alvo aumentam em 5 pela duração.",
  "s": "Com espaço de círculo superior: os pontos de vida de cada alvo aumentam em mais 5 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma tira de pano branco"
 },
 "Speak with Animals": {
  "r": "Pela duração, você compreende as Feras e se comunica verbalmente com elas, e pode usar com elas qualquer opção de perícia da ação Influenciar. A maioria das Feras tem pouco a dizer sobre assuntos que não envolvam sobrevivência ou companhia, mas, no mínimo, uma Fera pode dar informações sobre locais e monstros próximos, incluindo tudo o que ela percebeu no último dia.",
  "c": "VS",
  "rit": 1
 },
 "Fog Cloud": {
  "r": "Você cria uma esfera de névoa de 6 m de raio, centrada em um ponto dentro do alcance. A esfera é uma área totalmente obscurecida. Ela dura pela duração ou até que um vento forte (como o criado por Lufada de Vento) a disperse.",
  "s": "Com espaço de círculo superior: o raio da névoa aumenta em 6 m para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "Gust of Wind": {
  "r": "Uma linha de vento forte, com 18 m de comprimento e 3 m de largura, sopra de você na direção que escolher, pela duração. Cada criatura na linha precisa passar em um teste de resistência de Força ou é empurrada 4,5 m para longe de você, na direção da linha. Uma criatura que termine o turno na linha faz o mesmo teste.\n\nQualquer criatura na linha gasta 2 m de deslocamento para cada 1 m que se mover ao se aproximar de você.\n\nA lufada dispersa gás ou vapor e apaga velas e chamas desprotegidas parecidas na área. Chamas protegidas, como as de lanternas, dançam violentamente e têm 50% de chance de se apagar.\n\nCom uma ação bônus nos seus turnos seguintes, você pode mudar a direção em que a linha sopra.",
  "c": "VS",
  "m": "uma semente de leguminosa"
 },
 "Ray of Frost": {
  "r": "Um raio gélido de luz branco-azulada dispara contra uma criatura dentro do alcance. Faça um ataque de magia à distância contra o alvo. Se acertar, ele sofre 1d8 de dano de frio e o deslocamento dele é reduzido em 3 m até o início do seu próximo turno.",
  "s": "Melhoria de truque: o dano aumenta em 1d8 quando você alcança os níveis 5 (2d8), 11 (3d8) e 17 (4d8).",
  "c": "VS"
 },
 "Shatter": {
  "r": "Um ruído alto irrompe de um ponto à sua escolha dentro do alcance. Cada criatura em uma esfera de 3 m de raio centrada ali faz um teste de resistência de Constituição, sofrendo 3d8 de dano trovejante se falhar, ou metade se passar. Um Constructo tem desvantagem no teste.\n\nUm objeto não mágico que não esteja sendo vestido ou carregado também sofre o dano se estiver na área da magia.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "uma lasca de mica"
 },
 "Thunderwave": {
  "r": "Você libera uma onda de energia trovejante. Cada criatura em um cubo de 4,5 m que parte de você faz um teste de resistência de Constituição. Se falhar, a criatura sofre 2d8 de dano trovejante e é empurrada 3 m para longe de você. Se passar, sofre apenas metade do dano.\n\nAlém disso, objetos soltos que estejam inteiramente dentro do cubo são empurrados 3 m para longe de você, e um estrondo de trovão pode ser ouvido a até 90 m.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d8 para cada círculo do espaço acima do 1º.",
  "c": "VS"
 },
 "True Strike": {
  "r": "Guiado por um lampejo de intuição mágica, você faz um ataque com a arma usada na conjuração da magia. O ataque usa o seu atributo de conjuração nas jogadas de ataque e de dano, no lugar de Força ou Destreza. Se o ataque causar dano, ele pode ser radiante ou do tipo normal da arma (você escolhe).",
  "s": "Melhoria de truque: seja o dano radiante ou do tipo normal da arma, o ataque causa dano radiante extra quando você alcança os níveis 5 (1d6), 11 (2d6) e 17 (3d6).",
  "c": "S",
  "m": "uma arma com a qual você tenha proficiência e que valha 1 PC ou mais"
 },
 "Detect Magic": {
  "r": "Pela duração, você sente a presença de efeitos mágicos a até 9 m de você. Se sentir esses efeitos, você pode usar a ação Magia para ver uma aura tênue em volta de qualquer criatura ou objeto visível na área que carregue a magia e, se o efeito foi criado por uma magia, você descobre a escola de magia dela.\n\nA magia é bloqueada por 30 cm de pedra, terra ou madeira, 2,5 cm de metal ou uma folha fina de chumbo.",
  "c": "VS",
  "rit": 1
 },
 "Druidcraft": {
  "r": "Sussurrando aos espíritos da natureza, você cria um dos efeitos a seguir dentro do alcance.\n\nSensor do clima: você cria um efeito sensorial Miúdo e inofensivo que prevê como estará o tempo no local pelas próximas 24 horas. O efeito pode aparecer como um globo dourado para céu limpo, uma nuvem para chuva, flocos caindo para neve, e assim por diante. Ele dura 1 rodada.\n\nFlorescer: você faz uma flor desabrochar, uma vagem se abrir ou um broto de folha brotar na hora.\n\nEfeito sensorial: você cria um efeito sensorial inofensivo, como folhas caindo, fadas espectrais dançando, uma brisa suave, o som de um animal ou um leve cheiro de gambá. O efeito precisa caber em um cubo de 1,5 m.\n\nBrincar com fogo: você acende ou apaga uma vela, uma tocha ou uma fogueira.",
  "c": "VS"
 },
 "Message": {
  "r": "Você aponta para uma criatura dentro do alcance e sussurra uma mensagem. O alvo (e só ele) ouve a mensagem e pode responder em um sussurro que só você escuta.\n\nVocê pode conjurar esta magia através de objetos sólidos se conhecer o alvo e souber que ele está do outro lado da barreira. Silêncio mágico, 30 cm de pedra, metal ou madeira, ou uma folha fina de chumbo bloqueiam a magia.",
  "c": "S",
  "m": "um fio de cobre"
 },
 "Goodberry": {
  "r": "Dez frutos aparecem na sua mão e ficam imbuídos de magia pela duração. Uma criatura pode usar uma ação bônus para comer um fruto. Comer um fruto recupera 1 ponto de vida, e o fruto alimenta o bastante para sustentar uma criatura por um dia. Os frutos que não forem comidos desaparecem quando a magia acaba.",
  "c": "VS",
  "m": "um ramo de visco"
 },
 "Minor Illusion": {
  "r": "Você cria um som ou a imagem de um objeto dentro do alcance, que dura pela duração. A ilusão acaba se você conjurar esta magia de novo.\n\nSe uma criatura usar a ação Estudar para examinar o som ou a imagem, ela pode perceber que é uma ilusão com um teste bem-sucedido de Inteligência (Investigação) contra a CD da sua magia. Se uma criatura perceber a ilusão pelo que ela é, a ilusão fica tênue para ela.\n\nSom: o volume pode ir de um sussurro a um grito. Pode ser a sua voz, a voz de outra pessoa, o rugido de um leão, o rufar de tambores ou qualquer outro som que você escolher. O som continua sem parar pela duração, ou você pode fazer sons separados em momentos diferentes antes de a magia acabar.\n\nImagem: a imagem de um objeto, como uma cadeira, pegadas na lama ou um baú pequeno, não pode ser maior que um cubo de 1,5 m. Ela não cria som, luz, cheiro nem qualquer outro efeito sensorial. Interagir fisicamente com a imagem revela que é uma ilusão, porque as coisas a atravessam.",
  "c": "S",
  "m": "um pouco de lã"
 },
 "Eldritch Blast": {
  "r": "Você dispara um raio de energia crepitante. Faça um ataque de magia à distância contra uma criatura ou objeto dentro do alcance. Se acertar, o alvo sofre 1d10 de dano de força.",
  "s": "Melhoria de truque: a magia cria dois raios no nível 5, três no nível 11 e quatro no nível 17. Você pode apontar os raios para o mesmo alvo ou para alvos diferentes. Faça uma jogada de ataque separada para cada raio.",
  "c": "VS"
 },
 "Armor of Agathys": {
  "r": "Um gelo mágico protetor cobre o seu corpo e dá a você **{5*max(slotLevel, 1)}** pontos de vida temporários. Enquanto a magia durar, toda criatura que acertar você com um ataque corpo a corpo sofre **{5*max(slotLevel, 1)}** de dano de frio. Quando os pontos de vida temporários acabam, a magia termina.",
  "s": "Com espaço de círculo superior: os pontos de vida temporários e o dano de frio sobem 5 para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "um caco de vidro azul"
 },
 "Hex": {
  "r": "Você amaldiçoa uma criatura que possa ver dentro do alcance. Até a magia acabar, você causa 1d6 de dano necrótico extra ao alvo sempre que o acertar com uma jogada de ataque. Além disso, escolha um atributo ao conjurar a magia: o alvo tem desvantagem em testes de atributo feitos com o atributo escolhido.\n\nSe o alvo cair a 0 pontos de vida antes de a magia acabar, você pode usar uma ação bônus em um turno seguinte para amaldiçoar outra criatura.",
  "s": "Com espaço de círculo superior: a concentração pode durar mais com um espaço de 2º círculo (até 4 horas), de 3º ou 4º (até 8 horas) ou de 5º ou superior (24 horas).",
  "c": "VS",
  "m": "o olho petrificado de uma salamandra"
 },
 "Invisibility": {
  "r": "Uma criatura que você tocar fica com a condição Invisível até a magia acabar. A magia acaba logo depois que o alvo fizer uma jogada de ataque, causar dano ou conjurar uma magia.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 2º.",
  "c": "VS",
  "m": "um cílio envolto em goma arábica"
 },
 "Misty Step": {
  "r": "Envolto por um instante em névoa prateada, você se teleporta até 9 m para um espaço desocupado que possa ver.",
  "c": "V"
 },
 "Detect Thoughts": {
  "r": "Você ativa um dos efeitos abaixo. Até a magia acabar, você pode ativar qualquer um deles com a ação Magia nos seus turnos seguintes.\n\nSentir pensamentos: você sente a presença de pensamentos, a até 9 m de você, de criaturas que saibam idiomas ou sejam telepáticas. Você não lê os pensamentos, mas sabe que há uma criatura pensante ali. A magia é bloqueada por 30 cm de pedra, terra ou madeira, 2,5 cm de metal ou uma folha fina de chumbo.\n\nLer pensamentos: escolha uma criatura que você possa ver a até 9 m, ou uma que tenha detectado com Sentir pensamentos. Você descobre o que mais ocupa a mente do alvo naquele momento. Se o alvo não souber nenhum idioma e não for telepático, você não descobre nada.\n\nCom a ação Magia no seu próximo turno, você pode tentar sondar mais fundo a mente do alvo. Nesse caso, o alvo faz um teste de resistência de Sabedoria. Se falhar, você percebe o raciocínio, as emoções e algo que pesa muito na mente dele (como uma preocupação, um amor ou um ódio). Se passar, a magia acaba. Nos dois casos, o alvo sabe que você está sondando a mente dele e, até você desviar a atenção, ele pode usar uma ação no turno dele para fazer um teste de Inteligência (Arcanismo) contra a CD da sua magia, encerrando a magia se passar.",
  "c": "VS",
  "m": "1 peça de cobre"
 },
 "Dissonant Whispers": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance ouve uma melodia dissonante na mente. O alvo faz um teste de resistência de Sabedoria. Se falhar, sofre 3d6 de dano psíquico e precisa usar imediatamente a reação, se tiver, para se afastar de você o máximo que puder, pelo caminho mais seguro. Se passar, sofre apenas metade do dano.",
  "s": "Com espaço de círculo superior: o dano aumenta em 1d6 para cada círculo do espaço acima do 1º.",
  "c": "V"
 },
 "Phantasmal Force": {
  "r": "Você tenta criar uma ilusão na mente de uma criatura que possa ver dentro do alcance. O alvo faz um teste de resistência de Inteligência. Se falhar, você cria um objeto, criatura ou outro fenômeno ilusório, que não seja maior que um cubo de 3 m e que só o alvo percebe, pela duração. A ilusão inclui som, temperatura e outros estímulos.\n\nO alvo pode usar a ação Estudar para examinar a ilusão com um teste de Inteligência (Investigação) contra a CD da sua magia. Se passar, ele percebe que é uma ilusão e a magia acaba.\n\nEnquanto estiver afetado, o alvo trata a ilusão como real e encontra explicações para qualquer resultado sem lógica ao interagir com ela. Por exemplo, se atravessar uma ponte ilusória e sobreviver à queda, ele acredita que a ponte existe e que outra coisa o fez cair.\n\nO alvo pode até sofrer dano da ilusão, se ela representar uma criatura ou um perigo. Em cada um dos seus turnos, uma ilusão assim pode causar 2d8 de dano psíquico ao alvo, se ele estiver na área dela ou a até 1,5 m dela. O alvo percebe o dano como de um tipo adequado à ilusão.",
  "c": "VS",
  "m": "um pouco de lã"
 },
 "Tasha's Hideous Laughter": {
  "r": "Uma criatura à sua escolha que você possa ver dentro do alcance faz um teste de resistência de Sabedoria. Se falhar, fica com as condições Caído e Incapacitado pela duração. Nesse tempo, ela ri sem controle, se for capaz de rir, e não consegue encerrar a condição Caído em si mesma.\n\nNo fim de cada turno dela, e cada vez que sofrer dano, ela faz outro teste de resistência de Sabedoria. O alvo tem vantagem no teste se ele foi provocado por dano. Se passar, a magia acaba.",
  "s": "Com espaço de círculo superior: você pode escolher um alvo a mais para cada círculo do espaço acima do 1º.",
  "c": "VS",
  "m": "uma torta e uma pena"
 },
 "Dancing Lights": {
  "r": "Você cria até quatro luzes do tamanho de tochas dentro do alcance, com aparência de tochas, lanternas ou globos brilhantes que flutuam pela duração. Se preferir, você junta as quatro luzes em uma forma brilhante Média, vagamente humanoide. Qualquer que seja a forma, cada luz emite penumbra em um raio de 3 m.\n\nCom uma ação bônus, você pode mover as luzes até 18 m para um espaço dentro do alcance. Cada luz precisa estar a até 6 m de outra luz criada por esta magia, e uma luz some se sair do alcance da magia.",
  "c": "VS",
  "m": "um pouco de fósforo"
 },
 "Mage Hand": {
  "r": "Uma mão espectral flutuante aparece em um ponto que você escolher dentro do alcance. Ela dura pela duração, e some se ficar a mais de 9 m de você ou se você conjurar esta magia de novo.\n\nAo conjurar a magia, você pode usar a mão para manipular um objeto, abrir uma porta ou recipiente destrancado, guardar ou pegar um item de um recipiente aberto, ou derramar o conteúdo de um frasco.\n\nCom a ação Magia nos seus turnos seguintes, você pode controlar a mão assim de novo. Como parte dessa ação, pode mover a mão até 9 m.\n\nA mão não pode atacar, ativar itens mágicos nem carregar mais de 5 kg.",
  "c": "VS"
 },
 "Comprehend Languages": {
  "r": "Pela duração, você entende o sentido literal de qualquer idioma que ouvir ou vir em sinais. Você também entende qualquer idioma escrito que vir, mas precisa estar tocando a superfície em que as palavras estão escritas. Leva cerca de 1 minuto para ler uma página de texto. Esta magia não decifra símbolos nem mensagens secretas.",
  "c": "VS",
  "m": "uma pitada de fuligem e sal",
  "rit": 1
 }
};
