// Tradução só para exibição: o nome original (em inglês, como vem do DiceCloud) continua sendo usado
// por baixo para casar efeitos do Embers, smite, Bênção, status e Canalizar Divindade.
// Nomes oficiais das edições brasileiras do D&D 5e quando existem.

const NOMES = {
  // Cavaleiro do Eco e Lâmina da Alma
  "manifest echo": "Manifestar Eco", "swap places with echo": "Trocar de Lugar com o Eco", "unleash incarnation": "Desencadear Encarnação",
  "psychic blade": "Lâmina Psíquica", "psychic blades": "Lâminas Psíquicas", "psychic blade (second blade)": "Lâmina Psíquica (2ª lâmina)",
  "psionic energy dice": "Dados Psiônicos", "psionic power": "Poder Psiônico", "psi-bolstered knack": "Reforço Psiônico",
  "psychic whispers": "Sussurros Psíquicos", "psychic whispers (free)": "Sussurros Psíquicos (1º uso grátis)",
  "echo knight": "Cavaleiro do Eco", "soulknife": "Lâmina da Alma",
  "recover spell slot": "Poder Divino: recuperar espaço", "mortal bulwark": "Baluarte Mortal", "vigilant rebuke": "Repreensão Vigilante", "divine smite (against fiends)": "Destruição Divina (contra corruptores)", "divine smite (critical)": "Destruição Divina (crítico)", "divine smite (against fiends, critical)": "Destruição Divina (contra corruptores, crítico)",
  "cloak of elvenkind": "Manto Élfico", "hood up": "levantar o capuz", "hood down": "abaixar o capuz", "throwing": "arremesso", "two weapon fighting": "duas armas", "throwing, two weapon fighting": "arremesso, duas armas",
  // Bruxo Hexblade, meio-orc, ladino Fantasma
  "booming blade": "Lâmina Trovejante", "green-flame blade": "Lâmina de Chamas Verdes", "booming blade (movement damage)": "Lâmina Trovejante (dano ao se mover)",
  "hexblade's curse": "Maldição do Hexblade", "hexblade's curse: healing": "Maldição do Hexblade: cura", "hex warrior": "Guerreiro Hex",
  "hex damage": "Dano da Bruxaria", "the hexblade": "O Hexblade", "pact of the blade": "Pacto da Lâmina", "pact weapon": "Arma do Pacto",
  "summon pact weapon": "Invocar Arma do Pacto", "dismiss pact weapon": "Dispensar Arma do Pacto", "pact spell slots": "Espaços de Magia de Pacto",
  "pact magic": "Magia de Pacto", "eldritch invocations": "Invocações Místicas", "otherworldly patron": "Patrono Transcendental",
  "armor of agathys damage": "Armadura de Agathys (dano)", "relentless endurance": "Resistência Implacável", "relentless endurance uses": "Usos de Resistência Implacável",
  "savage attacks": "Ataques Selvagens", "menacing": "Ameaçador", "accursed specter": "Espectro Amaldiçoado", "raise specter": "Erguer Espectro",
  "whispers of the dead": "Sussurros dos Mortos", "wails from the grave": "Lamentos da Tumba", "tokens of the departed": "Lembranças dos Falecidos",
  "steady aim": "Mira Firme", "uncanny dodge": "Esquiva Sobrenatural", "expertise": "Especialização", "thieves' cant": "Gíria de Ladrão",
  "fey ancestry": "Ancestralidade Feérica", "mask of the wild": "Máscara da Natureza", "trance": "Transe", "two-weapon fighting": "Combate com Duas Armas",
  "weapons equipped": "Armas empunhadas",
  // Bárbaro (2024), Berserker, Briguento de Taverna
  "rages": "Fúrias", "reckless attack": "Ataque Descuidado", "frenzy": "Frenesi", "danger sense": "Sentido de Perigo",
  "primal knowledge": "Conhecimento Primitivo", "weapon mastery": "Maestria em Armas",
  "savage attacker": "Atacante Selvagem", "tavern brawler": "Briguento de Taverna", "enhanced unarmed strike": "Soco (Briguento)",
  "push": "Empurrão (Briguento)", "resourceful": "Engenhoso",
  // --- Truques ---
  "acid splash": "Respingo Ácido", "blade ward": "Proteção contra Lâminas", "chill touch": "Toque Arrepiante",
  "dancing lights": "Globos de Luz", "druidcraft": "Arte Druídica", "eldritch blast": "Rajada Mística",
  "fire bolt": "Raio de Fogo", "friends": "Amizade", "guidance": "Orientação", "light": "Luz", "mage hand": "Mãos Mágicas",
  "mending": "Consertar", "message": "Mensagem", "minor illusion": "Ilusão Menor", "poison spray": "Rajada de Veneno",
  "prestidigitation": "Prestidigitação", "produce flame": "Produzir Chamas", "ray of frost": "Raio de Gelo",
  "resistance": "Resistência", "sacred flame": "Chama Sagrada", "shillelagh": "Bordão Místico", "shocking grasp": "Toque Chocante",
  "spare the dying": "Poupar os Moribundos", "thaumaturgy": "Taumaturgia", "thorn whip": "Chicote de Espinhos",
  "true strike": "Golpe Certeiro", "vicious mockery": "Zombaria Viciosa", "toll the dead": "Dobre Fúnebre", "word of radiance": "Palavra Radiante",
  // --- 1º círculo ---
  "alarm": "Alarme", "animal friendship": "Amizade Animal", "armor of agathys": "Armadura de Agathys", "arms of hadar": "Braços de Hadar",
  "bane": "Perdição", "bless": "Bênção", "burning hands": "Mãos Flamejantes", "ceremony": "Cerimônia", "charm person": "Enfeitiçar Pessoa",
  "chromatic orb": "Orbe Cromático", "color spray": "Leque Cromático", "command": "Comando", "compelled duel": "Duelo Compelido",
  "comprehend languages": "Compreender Idiomas", "create or destroy water": "Criar ou Destruir Água", "cure wounds": "Curar Ferimentos",
  "detect evil and good": "Detectar o Bem e o Mal", "detect magic": "Detectar Magia", "detect poison and disease": "Detectar Venenos e Doenças",
  "disguise self": "Disfarçar-se", "dissonant whispers": "Sussurros Dissonantes", "divine favor": "Favor Divino", "divine favour": "Favor Divino",
  "ensnaring strike": "Golpe Constritor", "entangle": "Constrição", "expeditious retreat": "Recuo Acelerado", "faerie fire": "Fogo das Fadas",
  "false life": "Vitalidade Falsa", "feather fall": "Queda Suave", "find familiar": "Convocar Familiar", "fog cloud": "Névoa Obscurecente",
  "starry wisp": "Fagulha Estelar", "elementalism": "Elementalismo", "call lightning": "Convocar Relâmpagos", "conjure animals": "Conjurar Animais", "blindness/deafness": "Cegueira/Surdez", "gust of wind": "Lufada de Vento", "ice knife": "Faca de Gelo", "sleet storm": "Tempestade de Granizo", "fount of moonlight": "Fonte de Luar", "wild shape": "Forma Selvagem", "wild companion": "Companheiro Selvagem",
  "goodberry": "Bom Fruto", "grease": "Área Escorregadia", "guiding bolt": "Raio Guia", "hail of thorns": "Chuva de Espinhos",
  "healing word": "Palavra Curativa", "hellish rebuke": "Repreensão Infernal", "heroism": "Heroísmo", "hex": "Bruxaria",
  "hunter's mark": "Marca do Caçador", "identify": "Identificação", "illusory script": "Escrita Ilusória", "inflict wounds": "Infligir Ferimentos",
  "jump": "Salto", "longstrider": "Passos Largos", "mage armor": "Armadura Arcana", "magic missile": "Mísseis Mágicos",
  "protection from evil and good": "Proteção contra o Bem e o Mal", "purify food and drink": "Purificar Alimentos e Bebidas",
  "sanctuary": "Santuário", "searing smite": "Destruição Lancinante", "shield": "Escudo Arcano", "shield of faith": "Escudo da Fé",
  "silent image": "Imagem Silenciosa", "sleep": "Sono", "speak with animals": "Falar com Animais",
  "tasha's hideous laughter": "Riso Histérico de Tasha", "thunderous smite": "Destruição Trovejante", "thunderwave": "Onda Trovejante",
  "unseen servant": "Servo Invisível", "witch bolt": "Raio de Bruxa", "wrathful smite": "Destruição Colérica", "divine smite": "Destruição Divina",
  // --- 2º círculo ---
  "aid": "Auxílio", "augury": "Augúrio", "barkskin": "Pele de Árvore", "blur": "Nublar", "branding smite": "Destruição Marcante",
  "calm emotions": "Acalmar Emoções", "continual flame": "Chama Contínua", "darkness": "Escuridão", "darkvision": "Visão no Escuro",
  "enhance ability": "Aprimorar Habilidade", "find steed": "Convocar Montaria", "flaming sphere": "Esfera Flamejante",
  "gentle repose": "Repouso Tranquilo", "heat metal": "Esquentar Metal", "hold person": "Imobilizar Pessoa", "invisibility": "Invisibilidade",
  "knock": "Arrombar", "lesser restoration": "Restauração Menor", "levitate": "Levitação", "locate object": "Localizar Objeto",
  "magic weapon": "Arma Mágica", "mirror image": "Imagem Espelhada", "misty step": "Passo Nebuloso", "moonbeam": "Raio Lunar",
  "pass without trace": "Passos sem Pegadas", "prayer of healing": "Oração Curativa", "protection from poison": "Proteção contra Veneno",
  "scorching ray": "Raio Ardente", "see invisibility": "Ver o Invisível", "shatter": "Despedaçar", "silence": "Silêncio",
  "spike growth": "Crescer Espinhos", "spiritual weapon": "Arma Espiritual", "suggestion": "Sugestão", "warding bond": "Vínculo Protetor",
  "web": "Teia", "zone of truth": "Zona da Verdade",
  // --- 3º círculo em diante ---
  "aura of vitality": "Aura de Vitalidade", "beacon of hope": "Sinal de Esperança", "blinding smite": "Destruição Cegante",
  "counterspell": "Contramágica", "create food and water": "Criar Alimentos e Água", "crusader's mantle": "Manto do Cruzado",
  "daylight": "Luz do Dia", "dispel magic": "Dissipar Magia", "elemental weapon": "Arma Elemental", "fireball": "Bola de Fogo",
  "fly": "Voo", "haste": "Velocidade", "lightning bolt": "Relâmpago", "magic circle": "Círculo Mágico",
  "mass healing word": "Palavra Curativa em Massa", "nondetection": "Dificultar Detecção", "remove curse": "Remover Maldição",
  "revivify": "Revivificar", "spirit guardians": "Guardiões Espirituais", "aura of life": "Aura de Vida", "aura of purity": "Aura de Pureza",
  "banishment": "Banimento", "death ward": "Proteção contra a Morte", "locate creature": "Localizar Criatura",
  "staggering smite": "Destruição Atordoante", "banishing smite": "Destruição Banidora", "circle of power": "Círculo de Poder",
  "destructive wave": "Onda Destrutiva", "dispel evil and good": "Dissipar o Bem e o Mal", "geas": "Missão", "hold monster": "Imobilizar Monstro",
  "raise dead": "Reviver os Mortos", "scrying": "Vidência",
  // --- Classes, listas e características ---
  "paladin": "Paladino", "fighter": "Guerreiro", "bard": "Bardo", "cleric": "Clérigo", "rogue": "Ladino", "wizard": "Mago",
  "sorcerer": "Feiticeiro", "warlock": "Bruxo", "druid": "Druida", "ranger": "Patrulheiro", "monk": "Monge", "barbarian": "Bárbaro",
  "paladin spells": "Magias de Paladino", "cleric spells": "Magias de Clérigo", "bard spells": "Magias de Bardo", "wizard spells": "Magias de Mago",
  "druid spells": "Magias de Druida", "ranger spells": "Magias de Patrulheiro", "sorcerer spells": "Magias de Feiticeiro", "warlock spells": "Magias de Bruxo",
  "oath of the watchers": "Juramento dos Vigilantes", "oath of devotion": "Juramento de Devoção", "oath of the ancients": "Juramento dos Anciões",
  "oath of vengeance": "Juramento de Vingança", "oath of glory": "Juramento da Glória", "oath of conquest": "Juramento de Conquista",
  "oath of redemption": "Juramento de Redenção", "oathbreaker": "Quebrador de Juramento", "sacred oath": "Juramento Sagrado",
  "divine sense": "Sentido Divino", "lay on hands": "Cura pelas Mãos", "lay on hands pool": "Reserva de Cura pelas Mãos",
  "fighting style": "Estilo de Luta", "blind fighting": "Combate às Cegas", "defense": "Defesa", "dueling": "Duelismo",
  "great weapon fighting": "Combate com Armas Grandes", "protection": "Proteção", "two-weapon fighting": "Combate com Duas Armas",
  "interception": "Interceptação", "blessed warrior": "Guerreiro Abençoado", "spellcasting": "Conjuração", "divine health": "Saúde Divina",
  "channel divinity": "Canalizar Divindade", "extra attack": "Ataque Extra", "aura of protection": "Aura de Proteção",
  "aura of courage": "Aura de Coragem", "improved divine smite": "Destruição Divina Aprimorada", "cleansing touch": "Toque Purificador",
  "harness divine power": "Poder Divino", "martial versatility": "Versatilidade Marcial", "watcher's will": "Vontade do Vigilante",
  "abjure the extraplanar": "Abjurar os Extraplanares", "aura of the sentinel": "Aura da Sentinela", "vigilant rebuke": "Repreensão Vigilante",
  "mortal bulwark": "Baluarte Mortal", "sacred weapon": "Arma Sagrada", "turn the unholy": "Expulsar o Profano",
  "nature's wrath": "Ira da Natureza", "turn the faithless": "Expulsar os Infiéis", "abjure enemy": "Abjurar Inimigo",
  "vow of enmity": "Voto de Inimizade", "alert": "Alerta", "second wind": "Retomar o Fôlego", "arcane shot": "Tiro Arcano", "arrow": "Flecha", "arrows": "Flechas", "arrow +1": "Flecha +1", "+1 arrow": "Flecha +1", "arrows +1": "Flechas +1",
  "+1 arrows": "Flechas +1", "crossbow bolt": "Virote", "crossbow bolts": "Virotes", "bolt": "Virote", "bolts": "Virotes",
  "sling bullet": "Bala de Funda", "sling bullets": "Balas de Funda", "blowgun needle": "Agulha de Zarabatana", "blowgun needles": "Agulhas de Zarabatana", "arcane shot options": "Opções de Tiro Arcano", "bursting arrow": "Flecha Explosiva",
  "grasping arrow": "Flecha Agarradora", "grasping arrow slashing damage": "Flecha Agarradora (dano cortante)", "banishing arrow": "Flecha Banidora",
  "beguiling arrow": "Flecha Sedutora", "enfeebling arrow": "Flecha Debilitante", "piercing arrow": "Flecha Perfurante",
  "seeking arrow": "Flecha Buscadora", "shadow arrow": "Flecha Sombria", "arcane archer lore": "Saber do Arqueiro Arcano",
  "arcane archer": "Arqueiro Arcano", "talons": "Garras", "flight": "Voo", "archery": "Arquearia", "fighting style: archery": "Estilo de Luta: Arquearia",
  "bracers of archery": "Braçadeiras de Arquearia", "wanderer": "Andarilho", "action surge": "Surto de Ação",
  "bardic inspiration": "Inspiração de Bardo", "sneak attack": "Ataque Furtivo", "unarmored defense": "Defesa sem Armadura",
  "rage": "Fúria", "cunning action": "Ação Ardilosa", "fighting spirit": "Espírito de Luta", "darkvision (trait)": "Visão no Escuro",
  "feat": "Talento", "languages": "Idiomas", "background": "Antecedente", "sage": "Sábio", "researcher": "Pesquisador",
  "human": "Humano", "variant human": "Humano Variante", "human (variant)": "Humano (Variante)",
  // --- Perícias, atributos, contadores ---
  "acrobatics": "Acrobacia", "animal handling": "Adestrar Animais", "arcana": "Arcanismo", "athletics": "Atletismo",
  "deception": "Enganação", "history": "História", "insight": "Intuição", "intimidation": "Intimidação", "investigation": "Investigação",
  "medicine": "Medicina", "nature": "Natureza", "perception": "Percepção", "performance": "Atuação", "persuasion": "Persuasão",
  "religion": "Religião", "sleight of hand": "Prestidigitação", "stealth": "Furtividade", "survival": "Sobrevivência",
  "strength": "Força", "dexterity": "Destreza", "constitution": "Constituição", "intelligence": "Inteligência", "wisdom": "Sabedoria", "charisma": "Carisma",
  "initiative": "Iniciativa", "hit points": "Pontos de Vida", "hit dice": "Dados de Vida", "temporary hit points": "Vida temporária",
  "armor class": "Classe de Armadura", "speed": "Deslocamento", "proficiency bonus": "Bônus de Proficiência",
  "passive perception": "Percepção Passiva", "inspiration": "Inspiração", "death saves": "Testes contra a Morte",
  // --- Equipamento ---
  "scimitar": "Cimitarra", "double-bladed scimitar": "Cimitarra de Lâmina Dupla", "longsword": "Espada Longa", "shortsword": "Espada Curta",
  "greatsword": "Espada Grande", "dagger": "Adaga", "javelin": "Azagaia", "handaxe": "Machadinha", "mace": "Maça", "warhammer": "Martelo de Guerra",
  "maul": "Malho", "longbow": "Arco Longo", "shortbow": "Arco Curto", "light crossbow": "Besta Leve", "heavy crossbow": "Besta Pesada",
  "hand crossbow": "Besta de Mão", "spear": "Lança", "quarterstaff": "Bordão", "greataxe": "Machado Grande", "battleaxe": "Machado de Batalha",
  "rapier": "Rapieira", "flail": "Mangual", "glaive": "Glaive", "halberd": "Alabarda", "lance": "Lança de Montaria", "morningstar": "Maça Estrela",
  "pike": "Pique", "trident": "Tridente", "war pick": "Picareta de Guerra", "whip": "Chicote", "club": "Clava", "greatclub": "Clava Grande",
  "light hammer": "Martelo Leve", "sickle": "Foice Curta", "sling": "Funda", "dart": "Dardo", "unarmed strike": "Ataque Desarmado",
  "chain mail": "Cota de Malha", "chain shirt": "Camisão de Malha", "leather armor": "Armadura de Couro", "studded leather": "Couro Batido",
  "scale mail": "Brunea", "breastplate": "Peitoral", "half plate": "Meia-Armadura", "plate": "Armadura de Placas", "splint": "Armadura de Talas",
  "ring mail": "Cota de Anéis", "hide": "Gibão de Peles", "padded": "Acolchoada",
  "thieves' tools": "Ferramentas de Ladrão", "smith's tools": "Ferramentas de Ferreiro", "brewer's supplies": "Suprimentos de Cervejeiro",
  "cook's utensils": "Utensílios de Cozinheiro", "alchemist's supplies": "Suprimentos de Alquimista", "calligrapher's supplies": "Suprimentos de Calígrafo",
  "carpenter's tools": "Ferramentas de Carpinteiro", "cartographer's tools": "Ferramentas de Cartógrafo", "cobbler's tools": "Ferramentas de Sapateiro",
  "glassblower's tools": "Ferramentas de Vidreiro", "jeweler's tools": "Ferramentas de Joalheiro", "leatherworker's tools": "Ferramentas de Coureiro",
  "mason's tools": "Ferramentas de Pedreiro", "painter's supplies": "Suprimentos de Pintor", "potter's tools": "Ferramentas de Oleiro",
  "tinker's tools": "Ferramentas de Funileiro", "weaver's tools": "Ferramentas de Tecelão", "woodcarver's tools": "Ferramentas de Entalhador",
  "disguise kit": "Kit de Disfarce", "forgery kit": "Kit de Falsificação", "herbalism kit": "Kit de Herbalismo", "poisoner's kit": "Kit de Envenenador",
  "navigator's tools": "Ferramentas de Navegador", "gaming set": "Jogo", "dice set": "Jogo de Dados", "playing card set": "Baralho",
  "musical instrument": "Instrumento Musical", "land vehicles": "Veículos Terrestres", "water vehicles": "Veículos Aquáticos",
  "phantasmal force": "Força Fantasmagórica", "detect thoughts": "Detectar Pensamentos", "magical cunning": "Astúcia Mágica", "agonizing blast": "Rajada Agonizante", "repelling blast": "Rajada Repulsiva", "pact of the tome": "Pacto do Tomo", "uncanny metabolism": "Metabolismo Sobrenatural", "focus points": "Pontos de Foco", "pearl of power": "Pérola do Poder",
  "holy symbol": "Símbolo Sagrado", "amulet": "Amuleto", "emblem": "Emblema", "reliquary": "Relicário",
  "explorer's pack": "Pacote de Aventureiro", "priest's pack": "Pacote de Sacerdote", "scholar's pack": "Pacote de Estudioso",
  "dungeoneer's pack": "Pacote de Explorador", "burglar's pack": "Pacote de Assaltante", "diplomat's pack": "Pacote de Diplomata",
  "entertainer's pack": "Pacote de Artista", "backpack": "Mochila", "bedroll": "Saco de Dormir", "rations": "Rações",
  "rations (1 day)": "Rações (1 dia)", "waterskin": "Odre", "torch": "Tocha", "hempen rope": "Corda de Cânhamo",
  "hempen rope (50 feet)": "Corda de Cânhamo (15 m)", "tinderbox": "Estojo de Pederneira", "mess kit": "Kit de Refeição",
  "blanket": "Cobertor", "candle": "Vela", "alms box": "Caixa de Esmolas", "block of incense": "Bloco de Incenso", "censer": "Incensário",
  "vestments": "Vestimentas", "bottle of black ink": "Frasco de Tinta Preta", "ink pen": "Caneta Tinteiro", "small knife": "Faca Pequena",
  "letter from a dead colleague": "Carta de um colega falecido", "common clothes": "Roupas Comuns", "pouch": "Algibeira",
  "book": "Livro", "parchment": "Pergaminho", "bag of sand": "Saco de Areia", "crowbar": "Pé de Cabra", "hammer": "Martelo",
  "piton": "Pitão", "piton (10)": "Pitões (10)", "lantern": "Lanterna", "oil": "Óleo", "flask of oil": "Frasco de Óleo",
  "helm of comprehending languages": "Elmo de Compreender Idiomas", "cloak of protection": "Capa de Proteção",
  "talisman of closing wounds": "Talismã de Fechar Feridas", "bonus attack": "ataque bônus", "bonus action": "ação bônus",
  "off-hand": "mão inábil", "offhand": "mão inábil", "off hand": "mão inábil", "two-handed": "duas mãos", "versatile": "versátil",
  "thrown": "arremessada", "melee": "corpo a corpo", "ranged": "à distância", "potion of healing": "Poção de Cura", "gold": "Ouro",
};

const norm = (s) => String(s || "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const ATR = { strength: "Força", dexterity: "Destreza", constitution: "Constituição", intelligence: "Inteligência", wisdom: "Sabedoria", charisma: "Carisma" };
const ORD = ["", "1º", "2º", "3º", "4º", "5º", "6º", "7º", "8º", "9º"];

/** Nome traduzido para exibição; sem tradução conhecida, devolve o original. */
export function tr(nome) {
  const orig = String(nome ?? "");
  const n = norm(orig);
  if (!n) return orig;
  if (NOMES[n]) return NOMES[n];
  // "Channel Divinity: Sacred Weapon" → "Canalizar Divindade: Arma Sagrada"
  const traco = orig.match(/^(.+?)\s+-\s+(.+)$/); // "Pact Weapon - Warhammer (Two-Handed)"
  if (traco) {
    const a = tr(traco[1]), b = tr(traco[2]);
    if (a !== traco[1] || b !== traco[2]) return `${a} - ${b}`;
  }
  const dois = orig.match(/^(.+?):\s*(.+)$/);
  if (dois) {
    const a = tr(dois[1]), b = tr(dois[2]);
    if (a !== dois[1] || b !== dois[2]) return `${a}: ${b}`;
  }
  // "Wisdom Save", "Strength Saving Throw"
  let m = n.match(/^(strength|dexterity|constitution|intelligence|wisdom|charisma) sav(e|ing throw)s?$/);
  if (m) return `Resistência de ${ATR[m[1]]}`;
  // "1st Level Spell Slots"
  m = n.match(/^(\d)(st|nd|rd|th)[- ]level spell slots?$/);
  if (m) return `Espaços de ${ORD[+m[1]]} círculo`;
  // "d10 Hit Dice"
  m = n.match(/^(d\d+) hit dice$/);
  if (m) return `Dados de Vida (${m[1]})`;
  // "Longsword +1", "Scimitar (Revenant Blade)": traduz a parte conhecida
  m = orig.match(/^(.+?)(\s*(?:\+\d+|\(.*\)))$/);
  if (m && NOMES[norm(m[1])]) {
    const dentro = m[2].match(/^(\s*)\((.*)\)$/);
    return NOMES[norm(m[1])] + (dentro ? `${dentro[1]}(${NOMES[norm(dentro[2])] || dentro[2]})` : m[2]);
  }
  return orig;
}

const metros = (pes) => {
  const v = Math.round(Number(pes) * 0.3 * 10) / 10;
  return `${String(v).replace(".", ",")} m`;
};

/** Alcance, duração e tempo de conjuração ("30 feet", "Concentration, up to 1 minute", "1 hour"). */
export function trTexto(t) {
  if (!t) return t;
  let s = String(t);
  s = s.replace(/(\d+(?:\.\d+)?)[- ](?:feet|foot|ft\.?)/gi, (_, n) => metros(n));
  s = s.replace(/(\d+)[- ]miles?/gi, (_, n) => `${String(Math.round(n * 1.5 * 10) / 10).replace(".", ",")} km`);
  const troca = [
    [/^self\b/i, "Pessoal"], [/\btouch\b/i, "Toque"], [/\bsight\b/i, "Visão"], [/\bunlimited\b/i, "Ilimitado"], [/\bspecial\b/i, "Especial"],
    [/\binstantaneous\b/i, "Instantânea"], [/concentration,? up to/i, "Concentração, até"], [/\buntil dispelled or triggered\b/i, "Até ser dissipada ou ativada"],
    [/\buntil dispelled\b/i, "Até ser dissipada"], [/\bcone\b/gi, "cone"], [/\bradius\b/gi, "raio"], [/\bsphere\b/gi, "esfera"], [/\bcube\b/gi, "cubo"],
    [/\bline\b/gi, "linha"], [/\bcylinder\b/gi, "cilindro"], [/\bemanation\b/gi, "emanação"],
    [/\b(\d+) rounds?\b/gi, (_, n) => `${n} rodada${n === "1" ? "" : "s"}`], [/\b(\d+) minutes?\b/gi, (_, n) => `${n} minuto${n === "1" ? "" : "s"}`],
    [/\b(\d+) hours?\b/gi, (_, n) => `${n} hora${n === "1" ? "" : "s"}`], [/\b(\d+) days?\b/gi, (_, n) => `${n} dia${n === "1" ? "" : "s"}`],
    [/\b1 action\b/i, "1 ação"], [/\b1 bonus action\b/i, "1 ação bônus"], [/\b1 reaction\b/i, "1 reação"], [/\bbonus action\b/i, "ação bônus"], [/^reaction\b/i, "reação"], [/\bor\b/gi, "ou"], [/\band\b/gi, "e"],
  ];
  for (const [re, por] of troca) s = s.replace(re, por);
  s = s.replace(/(\d+(?:,\d+)? m) (cone|raio|esfera|cubo|linha|cilindro|emanação)/g, "$2 de $1");
  return s;
}

// ---------- Textos longos (descrições, componentes): tradução automática com cache ----------
// Feita no navegador de quem abre o texto, guardada neste navegador. Desligável nas Opções.
const K_CACHE = "pt-br/traducoes";
const K_LIGADO = "pt-br/traduzir";
let cache = null;
const lerCache = () => (cache ??= (() => { try { return JSON.parse(localStorage.getItem(K_CACHE)) || {}; } catch { return {}; } })());
let gravar = null;
const salvarCache = () => { clearTimeout(gravar); gravar = setTimeout(() => { try { localStorage.setItem(K_CACHE, JSON.stringify(cache)); } catch { cache = {}; } }, 500); };
export const traducaoLigada = () => localStorage.getItem(K_LIGADO) !== "0";
export const setTraducao = (on) => localStorage.setItem(K_LIGADO, on ? "1" : "0");

const chave = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return `${t.length}:${h}`; };
const emVoo = new Map();
let fila = Promise.resolve();
let pausaAte = 0;

/** Pés e milhas que a tradução deixa ("30 pés") viram metros; ajusta termos de regra. */
function ajustar(t) {
  return t
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:pés|pé)\b/gi, (_, n) => `${String(Math.round(Number(n.replace(",", ".")) * 0.3 * 10) / 10).replace(".", ",")} m`)
    .replace(/(\d+)\s*milhas?\b/gi, (_, n) => `${String(Math.round(n * 1.5 * 10) / 10).replace(".", ",")} km`)
    .replace(/\bteste de resistência\b/gi, "teste de resistência")
    .replace(/\bjogada de salvamento\b/gi, "teste de resistência")
    .replace(/\bslots? de feiti[cç]o\b/gi, "espaço de magia")
    .replace(/\bfeiti[cç]o\b/gi, "magia").replace(/\bfeiti[cç]os\b/gi, "magias")
    .replace(/\bpontos de vida\b/gi, "pontos de vida")
    .replace(/\bjogada de ataque\b/gi, "jogada de ataque")
    .replace(/\bdano radiante\b/gi, "dano radiante")
    .replace(/\bnível superior\b/gi, "círculo superior");
}

async function pedir(texto) {
  const partes = [];
  let atual = "";
  for (const p of texto.split(/(\n+)/)) {
    if ((atual + p).length > 1800 && atual) { partes.push(atual); atual = ""; }
    atual += p;
  }
  if (atual) partes.push(atual);
  let out = "";
  for (const parte of partes) {
    if (!parte.trim()) { out += parte; continue; }
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=${encodeURIComponent(parte)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`tradução ${r.status}`);
    const j = await r.json();
    out += (j?.[0] || []).map((x) => x?.[0] || "").join("");
  }
  return ajustar(out);
}

/** Traduz um texto longo do inglês. Devolve do cache na hora, ou null e busca em segundo plano. */
export function traduzirLongo(texto) {
  const t = String(texto || "").trim();
  if (!t || !traducaoLigada()) return Promise.resolve(null);
  const k = chave(t);
  const c = lerCache();
  if (c[k]) return Promise.resolve(c[k]);
  if (emVoo.has(k)) return emVoo.get(k);
  const p = (fila = fila.then(async () => {
    if (Date.now() < pausaAte) return null;
    try {
      const pt = await pedir(t);
      if (pt) { c[k] = pt; salvarCache(); }
      return pt;
    } catch {
      pausaAte = Date.now() + 60000; // serviço recusou: tenta de novo daqui a um minuto
      return null;
    } finally {
      emVoo.delete(k);
      await new Promise((r) => setTimeout(r, 150));
    }
  }));
  emVoo.set(k, p);
  return p;
}
export const traducaoEmCache = (texto) => (traducaoLigada() ? lerCache()[chave(String(texto || "").trim())] || null : null);

/**
 * Parágrafo que mostra o texto traduzido (ou o original enquanto traduz). Só busca a tradução
 * quando o parágrafo aparece na tela. Clicar alterna entre tradução e original.
 */
export function paragrafoPt(texto, { tag = "p", classe = "desc" } = {}) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  const original = String(texto || "");
  let mostrandoOriginal = false;
  let pt = traducaoEmCache(original);
  const pintar = () => {
    n.textContent = pt && !mostrandoOriginal ? pt : original;
    n.title = pt ? (mostrandoOriginal ? "Original em inglês · clique para ver a tradução" : "Tradução automática · clique para ver o original") : "";
    n.classList.toggle("traduzido", !!pt && !mostrandoOriginal);
  };
  pintar();
  n.addEventListener("click", () => { if (pt) { mostrandoOriginal = !mostrandoOriginal; pintar(); } });
  const pareceIngles = /\b(the|and|of|you|your|creature|with|must|can|each|target|its|on a)\b/i.test(original);
  if (pt || !pareceIngles || !traducaoLigada() || !original.trim() || typeof IntersectionObserver === "undefined") return n;
  n.classList.add("traduzindo");
  const obs = new IntersectionObserver((entradas) => {
    if (!entradas.some((e) => e.isIntersecting)) return;
    obs.disconnect();
    traduzirLongo(original).then((r) => { n.classList.remove("traduzindo"); if (r) { pt = r; pintar(); } });
  });
  obs.observe(n);
  return n;
}
