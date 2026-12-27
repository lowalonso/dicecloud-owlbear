// Ponte para o Embers (extensão de efeitos visuais de magias do Owlbear Rodeo).
// O Embers escuta o canal "eu.armindo.embers/effects" e desenha os efeitos para todos na sala.
// Usado pela ficha do DiceCloud e pela Mesa do Mestre. Se o Embers não estiver ativo, nada acontece.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";

export const EMBERS_CHANNEL = "eu.armindo.embers/effects";
const PREFS_KEY = "mesa-embers/ativo";

export const embersAtivo = () => localStorage.getItem(PREFS_KEY) !== "0";
export const setEmbersAtivo = (on) => localStorage.setItem(PREFS_KEY, on ? "1" : "0");

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const cells = (feet) => feet / 5; // 1 quadrado = 5 pés

// ---------- Receitas por nome (magias e ataques conhecidos, PT e EN) ----------
// kind: proj = projétil do conjurador até cada alvo; area = círculo no alvo (ou no ponto);
// cone = cone saindo do conjurador na direção do alvo; self = círculo no próprio conjurador;
// golpe = golpe corpo a corpo saindo do atacante na direção do alvo.
// radius em pés (área); length em pés (cone); size "alvo" = do tamanho do token alvo.
const RECEITAS = [
  [/fire breath|sopro de fogo/, { kind: "cone", id: "burning_hands", lengthFromText: true, length: 30 }],
  [/cold breath|sopro de frio|sopro congelante/, { kind: "cone", id: "cone_of_cold", lengthFromText: true, length: 30 }],
  [/lightning breath|sopro eletrico|sopro de relampago/, { kind: "cone", id: "lightning_bolt", lengthFromText: true, length: 60 }],
  [/mass cure|mass healing|cura em massa|curar ferimentos em massa/, { kind: "area", id: "generic.healing.green", size: "alvo", selfIfAlone: true }],
  [/fire ?bolt|raio de fogo|dardo de fogo/, { kind: "proj", id: "fire_bolt" }],
  [/eldritch blast|rajada mistica/, { kind: "proj", id: "eldritch_blast" }],
  [/ray of frost|raio de gelo|raio congelante/, { kind: "proj", id: "ray_of_frost" }],
  [/guiding bolt|raio guia|dardo guia|raio guiador/, { kind: "proj", id: "guiding_bolt" }],
  [/magic missile|misseis? magicos?/, { kind: "proj", id: "magic_missile", copies: 3 }],
  [/scorching ray|raio ardente/, { kind: "proj", id: "scorching_ray", copies: 3 }],
  [/witch bolt|raio de bruxa|raio da bruxa|raio enfeiti/, { kind: "proj", id: "witch_bolt" }],
  [/chain lightning|corrente de relampago|relampago em cadeia/, { kind: "proj", id: "chain_lightning.primary" }],
  [/disintegrat|desintegra/, { kind: "proj", id: "disintegrate" }],
  [/chill touch|toque arrepiante|toque gelido|toque frio/, { kind: "proj", id: "generic.ranged_spell.overcharged_sphere.green" }],
  [/produce flame|produzir chama/, { kind: "proj", id: "generic.fire.jet" }],
  [/ice knife|faca de gelo|adaga de gelo/, { kind: "proj", id: "generic.ranged_spell.ice_shard", then: { id: "generic.ice.ice_spikes.radial.burst", radius: 5 } }],
  [/sacred flame|chama sagrada/, { kind: "area", id: "sacred_flame.target", size: "alvo" }],
  [/toll the dead|dobre dos mortos|badalar|sino dos mortos/, { kind: "area", id: "toll_the_dead.skull_smoke", size: "alvo" }],
  [/frostbite|ulceracao|queimadura de frio/, { kind: "area", id: "generic.ice.snowflake_burst.complete", size: "alvo" }],
  [/mind sliver|lasca mental|estilhaco mental|farpa mental/, { kind: "area", id: "generic.healing.purple", size: "alvo" }],
  [/shocking grasp|toque chocante|agarrao chocante/, { kind: "area", id: "generic.lightning.static_electricity.1", size: "alvo" }],
  [/poison spray|borrifo venenoso|spray venenoso|rajada de veneno/, { kind: "area", id: "generic.marker.poison.1", size: "alvo" }],
  [/acid splash|respingo acido|borrifo acido|salpico acido/, { kind: "area", id: "generic.impact.water", size: "alvo" }],
  [/vicious mockery|zombaria viciosa|escarnio/, { kind: "area", id: "generic.marker.music_note.1", size: "alvo" }],
  [/inflict wounds|infligir ferimentos|causar ferimentos/, { kind: "area", id: "generic.marker.skull.1", size: "alvo" }],
  [/fireball|bola de fogo/, { kind: "area", id: "fireball.explosion", radius: 20, beam: "fireball.beam" }],
  [/shatter|despedacar|estilhacar/, { kind: "area", id: "shatter", radius: 10 }],
  [/sleep\b|^sono$|\bsono\b/, { kind: "area", id: "sleep.cloud.1", radius: 20 }],
  [/entangle|constricao|enredar|enredamento/, { kind: "area", id: "entangle.transparent.complete", radius: 10 }],
  [/fog cloud|nuvem de nevoa|nevoa obscurecente/, { kind: "area", id: "fog_cloud.transparent", radius: 20 }],
  [/grease|graxa|area escorregadia/, { kind: "area", id: "grease", radius: 5 }],
  [/darkness|escuridao/, { kind: "area", id: "darkness.black.transparent", radius: 15 }],
  [/moonbeam|raio lunar|raio de luar/, { kind: "area", id: "moonbeam.complete", radius: 5 }],
  [/\bweb\b|\bteia\b/, { kind: "area", id: "web.transparent.simple", radius: 10 }],
  [/call lightning|convocar relampago|invocar relampago|chamar relampago/, { kind: "area", id: "call_lightning.transparent.blue", radius: 5 }],
  [/sleet storm|tempestade de granizo|chuva de granizo/, { kind: "area", id: "sleet_storm.transparent.1", radius: 40 }],
  [/ice storm|tempestade de gelo/, { kind: "area", id: "sleet_storm.transparent.2", radius: 20 }],
  [/black tentacles|tentaculos negros/, { kind: "area", id: "black_tentacles", radius: 10 }],
  [/cloudkill|nevoa mortal|nuvem mortal/, { kind: "area", id: "darkness.green.transparent", radius: 20 }],
  [/hold (person|monster)|imobilizar|paralisar pessoa|paralisar monstro/, { kind: "area", id: "generic.marker.stun.1", size: "alvo" }],
  [/hunter'?s mark|marca do cacador/, { kind: "area", id: "hunters_mark.pulse", size: "alvo" }],
  [/\bhex\b|bruxaria|^maldicao$|rogar praga/, { kind: "area", id: "generic.marker.horror.2", size: "alvo" }],
  [/watcher'?s will|vontade do vigilante/, { kind: "area", id: "generic.marker.simple.blue.complete", size: "alvo", selfIfAlone: true }],
  [/abjure the extraplanar|abjurar (os )?extraplanares/, { kind: "area", id: "divine_smite.caster", radius: 30, soEmMim: true }],
  [/divine favou?r|favor divino/, { kind: "area", id: "divine_smite.caster", size: "alvo", soEmMim: true }],
  [/sacred weapon|arma sagrada|arma consagrada/, { kind: "area", id: "divine_smite.caster", size: "alvo", soEmMim: true }],
  [/vow of enmity|voto de inimizade|juramento de inimizade/, { kind: "area", id: "generic.marker.simple.red.complete", size: "alvo" }],
  [/bless|abencoar|bencao/, { kind: "area", id: "bless.intro", size: "alvo", selfIfAlone: true }],
  [/bane|perdicao/, { kind: "area", id: "generic.conditions.curses.1", size: "alvo" }],
  [/shield of faith|escudo da fe|escudo arcano da fe/, { kind: "area", id: "generic.marker.shield_rampart.complete", size: "alvo" }],
  [/bardic inspiration|inspiracao de bardo|inspiracao bardica/, { kind: "area", id: "bardic_inspiration", size: "alvo" }],
  [/divine smite|destruicao divina|golpe divino|punicao divina/, { kind: "area", id: "divine_smite.target", size: "alvo" }],
  [/sneak attack|ataque furtivo/, { kind: "area", id: "sneak_attack", size: "alvo" }],
  [/banish|banimento|banir/, { kind: "area", id: "generic.portals.horizontal", size: "alvo" }],
  [/silence|silencio/, { kind: "area", id: "generic.energy.soundwave.smooth", radius: 20 }],
  [/spiritual weapon|arma espiritual/, { kind: "area", id: "spiritual_weapon.spectral_blue_mace", size: 1 }],
  [/flaming sphere|esfera flamejante/, { kind: "area", id: "flaming_sphere.transparent.orange", size: 1 }],
  [/wall of fire|muralha de fogo|parede de fogo/, { kind: "area", id: "wall_of_fire.transparent.ring.yellow", radius: 10 }],
  [/cure wounds|curar ferimentos|curar feridas/, { kind: "area", id: "cure_wounds", size: "alvo", selfIfAlone: true }],
  [/^aid$|^auxilio$|^ajuda$/, { kind: "area", id: "bless.intro", size: "alvo", selfIfAlone: true }],
  [/^resistance$|^resistencia$/, { kind: "area", id: "generic.healing.yellow", size: "alvo", selfIfAlone: true }],
  [/lesser restoration|restauracao menor|goodberry|bom fruto/, { kind: "area", id: "generic.healing.green", size: "alvo", selfIfAlone: true }],
  [/healing word|palavra curativa|palavra de cura/, { kind: "area", id: "generic.healing.yellow", size: "alvo", selfIfAlone: true }],
  [/burning hands|maos flamejantes|maos ardentes/, { kind: "cone", id: "burning_hands", length: 15 }],
  [/cone of cold|cone de frio/, { kind: "cone", id: "cone_of_cold", length: 60 }],
  [/lightning bolt|relampago|raio relampago/, { kind: "cone", id: "lightning_bolt", length: 100 }],
  [/gust of wind|lufada de vento|rajada de vento/, { kind: "cone", id: "gust_of_wind", length: 60 }],
  [/thunderwave|onda trovejante|onda de trovao/, { kind: "self", id: "thunderwave", radius: 7.5 }],
  [/spirit guardians|guardioes espirituais/, { kind: "self", id: "spirit_guardians", radius: 15 }],
  [/arms of hadar|bracos de hadar/, { kind: "self", id: "arms_of_hadar.transparent", radius: 10 }],
  [/^shield$|^escudo$|escudo arcano/, { kind: "self", id: "shield.complete" }],
  [/misty step|passo nebuloso|passo enevoado/, { kind: "self", id: "misty_step.out" }],
  [/thunder step|passo trovejante/, { kind: "self", id: "generic.explosion.blue1", radius: 10 }],
  [/dimension door|porta dimensional/, { kind: "self", id: "generic.portals.horizontal" }],
  [/detect magic|detectar magia/, { kind: "self", id: "detect_magic.circle", radius: 30 }],
  [/whirlwind|redemoinho/, { kind: "self", id: "whirlwind", radius: 7.5 }],
  // Bárbaro: entrar em Fúria (explosão laranja em volta), Ataque Descuidado (marcador vermelho), Rede (teia no alvo)
  [/^(rage|furia)$/, { kind: "self", id: "generic.explosion.orange1", radius: 5 }],
  [/^(reckless attack|ataque descuidado)$/, { kind: "self", id: "generic.marker.simple.red.complete" }],
  [/^net$|^rede\b|rede de lacar/, { kind: "area", id: "web.transparent.simple", size: "alvo" }],
  // Guerreiro e ladino
  [/^(second wind|segundo folego|retomar o folego)$/, { kind: "area", id: "generic.healing.green", size: "alvo", soEmMim: true }],
  [/^(action surge|surto de acao)$/, { kind: "self", id: "generic.marker.simple.yellow.complete" }],
  [/^(steady aim|mira firme)$/, { kind: "self", id: "generic.marker.simple.blue.complete" }],
  // Bruxo do Grande Antigo e linhagem drow
  [/dissonant whispers|sussurros dissonantes/, { kind: "area", id: "generic.energy.soundwave.smooth", size: "alvo" }],
  [/hideous laughter|riso histerico/, { kind: "area", id: "generic.marker.music_note.1", size: "alvo" }],
  [/phantasmal force|forca fantasmagorica/, { kind: "area", id: "generic.marker.fear.1", size: "alvo" }],
  [/faerie fire|fogo das fadas/, { kind: "area", id: "generic.marker.simple.blue.complete", size: "alvo" }],
  [/^(invisibility|invisibilidade)$/, { kind: "area", id: "generic.impact.side_impact_smoke.1", size: "alvo", selfIfAlone: true }],
  [/detect thoughts|detectar pensamentos/, { kind: "self", id: "generic.healing.purple" }],
  [/armor of agathys|armadura de agathys/, { kind: "self", id: "generic.ice.snowflake_burst.complete" }],
  [/^(guidance|orientacao)$/, { kind: "area", id: "bless.intro", size: "alvo", selfIfAlone: true }],
  [/frightful presence|presenca aterradora/, { kind: "self", id: "generic.marker.fear.1", radius: 10 }],
  [/flurry of blows|rajada de golpes/, { kind: "area", id: "generic.unarmed_attacks.flurry_of_blows.physical", size: "alvo" }],
  [/unarmed|desarmad|punch|soco/, { kind: "area", id: "generic.unarmed_attacks.unarmed_strikes.physical.1", size: "alvo" }],
];

// Armas corpo a corpo -> golpe do Embers
const MELEE = [
  [/greatsword|espada grande|montante|espada de duas maos/, "great_sword"], [/greataxe|machado grande/, "great_axe"],
  [/greatclub|clava grande|clava pesada/, "great_club"], [/battleaxe|machado de batalha|handaxe|machadinha|machete|axe|machado/, "hand_axe"],
  [/warhammer|martelo de guerra/, "warhammer"], [/maul|malho/, "maul"], [/hammer|martelo/, "hammer"], [/glaive/, "glaive"],
  [/halberd|alabarda/, "halberd"], [/rapier|rapieira|florete/, "rapier"], [/scimitar|cimitarra/, "scimitar"],
  [/shortsword|espada curta/, "shortsword"], [/falchion|falcione/, "falchion"], [/quarterstaff|bordao|cajado/, "quarterstaff"],
  [/mace|maca|morningstar|maca estrela/, "mace"], [/club|clava|porrete/, "club"], [/dagger|adaga|punhal|faca/, "dagger"],
  [/spear|lanca|tridente|trident|pike|pique/, "spear"], [/longsword|espada longa|sword|espada/, "sword"],
];
const RANGED = [
  [/crossbow|besta/, "generic.weapon_attacks.ranged.bolt"], [/sling|funda/, "generic.weapon_attacks.ranged.bullet.orange"],
  [/bow|arco/, "generic.weapon_attacks.ranged.arrow.white"], [/dagger|adaga|faca/, "generic.weapon_attacks.ranged.dagger.throw"],
  [/javelin|azagaia|dardo|spear|lanca/, "generic.weapon_attacks.ranged.arrow.white"],
  [/rock|pedra|boulder|rocha/, "generic.weapon_attacks.ranged.boulder_toss"], [/flask|frasco|bomb|bomba/, "generic.weapon_attacks.ranged.throw.flask"],
  [/net|rede/, "generic.weapon_attacks.ranged.throw.bomb"], [/blowgun|zarabatana|dart/, "generic.weapon_attacks.ranged.snipe"],
];
// Ataques naturais de criaturas
const NATURAL = [
  [/bite|mordida|mandibula|presas?\b|fangs/, "generic.creature.bite"], [/claw|garra|talon/, "generic.creature.claws"],
  [/slam|pancada|fist|punho|soco/, "generic.creature.fist.red"], [/pincer|pinca/, "generic.creature.pincer.red"],
  [/sting|ferrao/, "generic.impact.yellow.1"], [/tentacle|tentaculo|tendril|gavinha|vine|vinha|cipo/, "generic.creature.pincer.blue"],
  [/gore|chifr|horn|tusk|ram\b|aries|cauda|tail/, "generic.impact.orange.1"], [/touch|toque/, "generic.impact.blue.1"],
];
// Sem receita por nome: escolhe pelo tipo de dano
const PROJ_POR_TIPO = {
  fire: "generic.ranged_spell.instant.dark_orange", fogo: "generic.ranged_spell.instant.dark_orange",
  cold: "generic.ranged_spell.ice_shard", frio: "generic.ranged_spell.ice_shard",
  lightning: "generic.lightning.electric_arc", "elétrico": "generic.lightning.electric_arc", eletrico: "generic.lightning.electric_arc",
  necrotic: "generic.ranged_spell.overcharged_sphere.green", "necrótico": "generic.ranged_spell.overcharged_sphere.green",
  radiant: "generic.ranged_spell.instant.yellow", radiante: "generic.ranged_spell.instant.yellow",
  force: "generic.ranged_spell.instant.blue", energia: "generic.ranged_spell.instant.blue",
  acid: "generic.ranged_spell.instant.green", "ácido": "generic.ranged_spell.instant.green", poison: "generic.ranged_spell.instant.green", veneno: "generic.ranged_spell.instant.green",
  psychic: "generic.ranged_spell.overcharged_sphere.purple", "psíquico": "generic.ranged_spell.overcharged_sphere.purple",
  thunder: "generic.ranged_spell.beam", trovejante: "generic.ranged_spell.beam",
};
const AREA_POR_TIPO = {
  fire: "generic.impact.fire", fogo: "generic.impact.fire", cold: "generic.impact.frost_impact", frio: "generic.impact.frost_impact",
  lightning: "generic.lightning.lightning_strike", "elétrico": "generic.lightning.lightning_strike", eletrico: "generic.lightning.lightning_strike",
  thunder: "generic.explosion.blue1", trovejante: "generic.explosion.blue1", necrotic: "generic.marker.skull.1", "necrótico": "generic.marker.skull.1",
  radiant: "generic.cast.generic.yellow", radiante: "generic.cast.generic.yellow", psychic: "generic.healing.purple", "psíquico": "generic.healing.purple",
  poison: "generic.marker.poison.1", veneno: "generic.marker.poison.1", acid: "generic.impact.water", "ácido": "generic.impact.water",
  force: "generic.impact.blue.1", energia: "generic.impact.blue.1", healing: "generic.healing.green", cura: "generic.healing.green",
  bludgeoning: "generic.impact.orange.1", contundente: "generic.impact.orange.1", piercing: "generic.impact.orange.2", perfurante: "generic.impact.orange.2",
  slashing: "generic.impact.orange.3", cortante: "generic.impact.orange.3",
};

/**
 * Escolhe o efeito para uma ação.
 * info: { nome, tipoDano, ataque (bool), distancia (bool), magia (bool), area: {tipo, pes}, texto }
 */
export function receitaPara(info) {
  const nome = norm(info.nome);
  for (const [re, r] of RECEITAS) {
    if (re.test(nome)) {
      if (r.lengthFromText && info.area?.pes) return { ...r, length: info.area.pes };
      return r;
    }
  }
  const tipo = norm(info.tipoDano);
  const area = info.area;
  if (area?.pes) {
    const t = norm(area.tipo);
    const id = AREA_POR_TIPO[tipo] || AREA_POR_TIPO[info.tipoDano] || "generic.explosion.orange1";
    if (t === "cone" || t === "line" || t === "linha") return { kind: "cone", id: t === "line" || t === "linha" ? "lightning_bolt" : coneDoTipo(tipo), length: area.pes };
    return { kind: "area", id, radius: t === "cube" || t === "cubo" ? area.pes / 2 : area.pes };
  }
  if (!info.magia) {
    if (info.distancia) {
      for (const [re, id] of RANGED) if (re.test(nome)) return { kind: "proj", id };
      return { kind: "proj", id: "generic.weapon_attacks.ranged.arrow.white" };
    }
    for (const [re, w] of MELEE) if (re.test(nome)) return { kind: "golpe", id: `generic.weapon_attacks.melee.single.${w}` };
    for (const [re, id] of NATURAL) if (re.test(nome)) return { kind: "area", id, size: "alvo" };
    if (info.ataque) return { kind: "golpe", id: "generic.weapon_attacks.melee.single.generic_slash" };
  }
  if (info.ataque && (info.distancia || info.magia)) {
    return { kind: "proj", id: PROJ_POR_TIPO[tipo] || PROJ_POR_TIPO[info.tipoDano] || "generic.ranged_spell.instant.blue" };
  }
  if (tipo || info.tipoDano) {
    return { kind: "area", id: AREA_POR_TIPO[tipo] || AREA_POR_TIPO[info.tipoDano] || "generic.impact.blue.1", size: "alvo", selfIfAlone: tipo === "healing" || tipo === "cura" };
  }
  if (info.magia) return { kind: "self", id: "generic.cast.generic.blue" };
  return null;
}

function coneDoTipo(tipo) {
  if (tipo === "cold" || tipo === "frio") return "cone_of_cold";
  if (tipo === "lightning" || tipo === "eletrico") return "lightning_bolt";
  if (tipo === "thunder" || tipo === "trovejante") return "generic.impact.side_impact_shockwave";
  if (tipo === "poison" || tipo === "veneno" || tipo === "acid" || tipo === "acido") return "generic.impact.side_impact_smoke.1";
  return "burning_hands";
}

// ---------- Tokens ----------

/** Tamanho do token em quadrados (mesma conta do Embers). */
export function tamanhoToken(item) {
  const grid = item.image && item.grid ? Math.max(item.image.width, item.image.height) / item.grid.dpi : 1;
  return Math.max(item.scale?.x ?? 1, item.scale?.y ?? 1) * grid;
}

const angulo = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

/** Monta as instruções do Embers para um conjurador e seus alvos (itens do Owlbear). */
export function instrucoes(r, caster, alvos = []) {
  if (!r) return [];
  const out = [];
  const alvosValidos = alvos.filter((a) => a && (!caster || a.id !== caster.id));
  if (r.kind === "proj") {
    if (!caster || !alvosValidos.length) return out;
    for (const alvo of alvosValidos) {
      out.push({ type: "effect", id: r.id, effectProperties: { copies: r.copies || 1, source: caster.position, destination: alvo.position } });
      if (r.then) out.push({ type: "effect", id: r.then.id, delay: 900, effectProperties: { source: alvo.position, size: cells(r.then.radius) * 2 } });
    }
  } else if (r.kind === "area") {
    let lista = alvosValidos;
    if (r.soEmMim) lista = caster ? [caster] : [];
    if (!lista.length && (r.selfIfAlone || r.radius) && caster) lista = [caster];
    if (r.radius && lista.length > 1) lista = [lista[0]]; // área: um único centro
    for (const alvo of lista) {
      const size = r.size === "alvo" ? tamanhoToken(alvo) : typeof r.size === "number" ? r.size : cells(r.radius || 5) * 2;
      if (r.beam && caster && alvo !== caster) {
        out.push({ type: "effect", id: r.beam, effectProperties: { copies: 1, source: caster.position, destination: alvo.position } });
        out.push({ type: "effect", id: r.id, delay: 1600, effectProperties: { source: alvo.position, size } });
      } else {
        out.push({ type: "effect", id: r.id, effectProperties: { source: alvo.position, size } });
      }
    }
  } else if (r.kind === "cone") {
    if (!caster) return out;
    const alvo = alvosValidos[0];
    const rot = alvo ? angulo(caster.position, alvo.position) : 0;
    out.push({ type: "effect", id: r.id, attachedTo: undefined, effectProperties: { source: caster.position, rotation: rot, size: cells(r.length || 15) } });
  } else if (r.kind === "self") {
    if (!caster) return out;
    const size = r.radius ? cells(r.radius) * 2 + tamanhoToken(caster) : tamanhoToken(caster) * 1.5;
    out.push({ type: "effect", id: r.id, effectProperties: { source: caster.position, size } });
  } else if (r.kind === "golpe") {
    if (!caster) return out;
    const alvo = alvosValidos[0];
    const rot = alvo ? angulo(caster.position, alvo.position) : 0;
    out.push({ type: "effect", id: r.id, forceVariant: Math.floor(Math.random() * 6), effectProperties: { source: caster.position, rotation: rot, size: tamanhoToken(caster) * 2.5 } });
    // O corte é branco e some em mapas claros: um impacto colorido no alvo deixa o golpe visível.
    if (alvo) out.push({ type: "effect", id: r.impacto || `generic.impact.orange.${1 + Math.floor(Math.random() * 5)}`, delay: 350, effectProperties: { source: alvo.position, size: Math.max(1, tamanhoToken(alvo)) * 1.6 } });
  }
  return out;
}

/** Marcador de resultado: crítico, falha crítica ou erro. */
export function instrucoesResultado(resultado, caster, alvo) {
  const ponto = alvo || caster;
  if (!ponto) return [];
  const size = Math.max(1, tamanhoToken(ponto));
  if (resultado === "critico") return [{ type: "effect", id: "generic.ui.critical.hit.1", delay: 600, effectProperties: { source: ponto.position, size } }];
  if (resultado === "falha") return [{ type: "effect", id: "generic.ui.critical.miss.1", delay: 600, effectProperties: { source: (caster || ponto).position, size } }];
  if (resultado === "erro") return [{ type: "effect", id: "generic.ui.miss", delay: 600, effectProperties: { source: ponto.position, size } }];
  return [];
}

export async function enviar(instr, nome = "efeito") {
  if (!instr.length || !embersAtivo() || !OBR.isAvailable) return false;
  const playerId = await OBR.player.getId();
  await OBR.broadcast.sendMessage(EMBERS_CHANNEL, { instructions: instr, spellData: { name: nome, caster: playerId } }, { destination: "ALL" });
  return true;
}

/** Atalho: escolhe a receita e dispara. Retorna true se mandou algo. */
export async function animar(info, caster, alvos) {
  const r = receitaPara(info);
  return enviar(instrucoes(r, caster, alvos), info.nome);
}

/** Seleção atual do jogador: itens da camada de personagens. */
export async function itensSelecionados() {
  const sel = (await OBR.player.getSelection()) || [];
  if (!sel.length) return [];
  return OBR.scene.items.getItems(sel);
}

/** Lê a área de efeito de um texto de magia (EN ou PT): { tipo, pes } ou null. */
export function areaDoTexto(texto) {
  const t = norm(texto);
  let m = t.match(/(\d+)[- ]?(?:foot|feet|ft\.?|pes)[- ](radius|cone|line|cube|sphere|cylinder|emanation)/);
  if (m) return { tipo: m[2], pes: Number(m[1]) };
  m = t.match(/(cone|linha|cubo|esfera|cilindro|raio|emanacao) de (\d+(?:,\d+)?) ?(m\b|metros|pes)/);
  if (m) {
    const n = Number(m[2].replace(",", "."));
    const pes = m[3] === "pes" ? n : Math.round(n / 0.3);
    const tipo = { cone: "cone", linha: "line", cubo: "cube", esfera: "sphere", cilindro: "cylinder", raio: "radius", emanacao: "radius" }[m[1]];
    return { tipo, pes };
  }
  return null;
}

const RE_DISTANCIA = /bow|arco|besta|crossbow|sling|funda|dart|dardo|zarabatana|blowgun|javelin|azagaia|arremess|thrown|ranged|distancia/;
/** Monta o "info" a partir de uma ação/magia genérica. */
export function infoDe({ nome, danos = [], ataque = false, magia = false, alcance = "", texto = "" }) {
  const alc = norm(alcance);
  const distancia = magia
    ? !!alc && !/self|touch|pessoal|toque|^0|si mesmo/.test(alc)
    : RE_DISTANCIA.test(norm(nome)) || /(\d+)\s*\/\s*(\d+)/.test(alc);
  const tipoDano = (danos.find((d) => d.damageType && d.damageType !== "temporary") || danos[0] || {}).damageType || "";
  return { nome, tipoDano, ataque, distancia, magia, area: areaDoTexto(texto) };
}

/** Efeitos que acompanham um ataque: no acerto (Favor Divino, Marca do Caçador) ou no próprio atacante (Bênção). */
const FX_ACERTO = {
  "Favor Divino": { id: () => `generic.impact.yellow.${1 + Math.floor(Math.random() * 2)}`, em: "alvo", escala: 1.4 },
  "Marca do Caçador": { id: () => "hunters_mark.pulse", em: "alvo", escala: 1.2 },
  "Bênção": { id: () => "generic.marker.simple.yellow.complete", em: "eu", escala: 1.2 },
  "Ataque Surpresa": { id: () => "sneak_attack", em: "alvo", escala: 1.3 },
  "Ataque Furtivo": { id: () => "sneak_attack", em: "alvo", escala: 1 },
  "Bruxaria": { id: () => "generic.marker.skull.1", em: "alvo", escala: 1 },
  "Maldição do Hexblade": { id: () => "generic.marker.horror.2", em: "alvo", escala: 1 },
  "Frenesi": { id: () => "generic.impact.fire", em: "alvo", escala: 1.5 },
  "Atacante Selvagem": { id: () => "generic.impact.orange.1", em: "alvo", escala: 1.8 },
};
export function instrucoesBuff(nome, caster, alvo, delay = 500) {
  const fx = FX_ACERTO[nome];
  const ponto = fx?.em === "eu" ? caster : alvo;
  if (!fx || !ponto) return [];
  return [{ type: "effect", id: fx.id(), delay, effectProperties: { source: ponto.position, size: Math.max(1, tamanhoToken(ponto)) * fx.escala } }];
}
