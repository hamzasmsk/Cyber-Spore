// Store screenshot frames: puts a raw in-game capture (1080x1920) into a 1080x1920 marketing frame — big two-line
// headline on a lacquer band, a painted region behind, the gameplay in a gold frame and the game's own sprites in
// front of it. Used by tools/store_shots.js; every sprite is drawn at a whole-number scale with hard pixels.
const path = require('path'), { pathToFileURL } = require('url');
const G = path.resolve(__dirname, '..');
const fs = require('fs');
const url = f => pathToFileURL(f).href;
const pngW = f => fs.readFileSync(f).readUInt32BE(16);   // width from the PNG header

const TXT = {
  tr: [
    ['NİNJA TAKIMINI KUR,', 'DEV SÜRÜLERİ BİÇ!', 'Takım kendi savaşır, sen güçlendir'],
    ['ZAYIF NOKTAYA DOKUN,', 'BOSSU DEVİR!', '20 boss, her birinin kendi saldırıları'],
    ['ON DİYARI GEZ,', 'ŞAFAK FENERİNİ YAK!', 'Her diyarın canavarları ve müziği ayrı'],
    ['HER BOSSTAN SONRA', 'YENİ BİR YETENEK', '24 kart: yak, dondur, sektir, yıldırım çağır'],
    ['50 KOMBOYA ULAŞ,', 'GÖLGE KESİĞİ!', 'Kaptan kalabalığı beş darbeyle biçer'],
    ['21 SİLAH VE', 'EFSANE SERİSİ', 'Her silah evrimleşir ve uyanır'],
    ['25 KOSTÜM,', '10 YOLDAŞ!', 'Yol kenarındaki 20 hayvanla da dost ol'],
    ['KÖYÜNDE KULE,', 'ARENA VE MADEN', 'Sen yokken de takımın kazanır'],
  ],
  en: [
    ['BUILD YOUR SQUAD,', 'MOW DOWN HORDES!', 'They fight on their own, you make them stronger'],
    ['TAP THE WEAK SPOT,', 'TOPPLE THE BOSS!', '20 bosses, each with its own attacks'],
    ['EXPLORE TEN LANDS,', 'LIGHT THE LANTERN!', 'Every land has its own monsters and music'],
    ['A NEW SKILL', 'AFTER EVERY BOSS', '24 cards: burn, freeze, bounce, call lightning'],
    ['HIT A 50 STREAK:', 'SHADOW CUT!', 'The Captain clears the crowd in five cuts'],
    ['21 WEAPONS AND', 'THE LEGEND SERIES', 'Every weapon evolves and awakens'],
    ['25 OUTFITS,', '10 COMPANIONS!', 'Make friends with 20 roadside animals too'],
    ['YOUR VILLAGE: TOWER,', 'ARENA AND MINE', "Your squad earns even while you're away"],
  ],
  es: [
    ['FORMA TU EQUIPO,', '¡ARRASA HORDAS!', 'Tus ninjas luchan solos, tú los fortaleces'],
    ['TOCA EL PUNTO DÉBIL,', '¡DERRIBA AL JEFE!', '20 jefes, cada uno con sus ataques'],
    ['RECORRE DIEZ TIERRAS,', '¡ENCIENDE EL FAROL!', 'Cada tierra tiene sus monstruos y su música'],
    ['UNA HABILIDAD NUEVA', 'TRAS CADA JEFE', '24 cartas: quema, congela, rebota, llama al rayo'],
    ['LLEGA A 50 SEGUIDOS:', '¡CORTE SOMBRA!', 'El Capitán limpia la multitud en cinco tajos'],
    ['21 ARMAS Y', 'LA SERIE LEYENDA', 'Cada arma evoluciona y despierta'],
    ['25 ATUENDOS,', '¡10 COMPAÑEROS!', 'Y 20 animales del camino como amigos'],
    ['TU ALDEA: TORRE,', 'ARENA Y MINA', 'Tu equipo gana aunque no estés'],
  ],
  pt: [
    ['MONTE SUA EQUIPE,', 'DERRUBE HORDAS!', 'Seus ninjas lutam sozinhos, você os fortalece'],
    ['TOQUE NO PONTO FRACO,', 'DERRUBE O CHEFE!', '20 chefes, cada um com seus ataques'],
    ['EXPLORE DEZ TERRAS,', 'ACENDA A LANTERNA!', 'Cada terra tem seus monstros e sua música'],
    ['UMA HABILIDADE NOVA', 'APÓS CADA CHEFE', '24 cartas: queime, congele, ricocheteie, chame raios'],
    ['FAÇA 50 SEGUIDOS:', 'CORTE SOMBRIO!', 'O Capitão limpa a multidão em cinco golpes'],
    ['21 ARMAS E', 'A SÉRIE LENDA', 'Cada arma evolui e desperta'],
    ['25 VISUAIS,', '10 COMPANHEIROS!', 'E 20 animais do caminho como amigos'],
    ['SUA VILA: TORRE,', 'ARENA E MINA', 'Sua equipe ganha mesmo sem você'],
  ],
  de: [
    ['STELL DEIN TEAM AUF,', 'MÄH HORDEN NIEDER!', 'Es kämpft von selbst, du machst es stärker'],
    ['TRIFF DIE SCHWACHSTELLE,', 'STÜRZ DEN BOSS!', '20 Bosse, jeder mit eigenen Angriffen'],
    ['ERKUNDE ZEHN LÄNDER,', 'ZÜNDE DIE LATERNE AN!', 'Jedes Land hat eigene Monster und Musik'],
    ['EINE NEUE FÄHIGKEIT', 'NACH JEDEM BOSS', '24 Karten: Feuer, Eis, Abpraller, Blitz'],
    ['50 IN FOLGE:', 'SCHATTENSCHNITT!', 'Der Kapitän räumt die Menge mit fünf Hieben ab'],
    ['21 WAFFEN UND', 'DIE LEGENDEN-SERIE', 'Jede Waffe entwickelt sich und erwacht'],
    ['25 OUTFITS,', '10 BEGLEITER!', 'Und 20 Tiere am Wegrand als Freunde'],
    ['DEIN DORF: TURM,', 'ARENA UND MINE', 'Dein Team verdient auch ohne dich'],
  ],
  fr: [
    ['FORME TON ÉQUIPE,', 'FAUCHE LES HORDES !', 'Elle combat seule, tu la rends plus forte'],
    ['TOUCHE LE POINT FAIBLE,', 'TERRASSE LE BOSS !', '20 boss, chacun avec ses attaques'],
    ['EXPLORE DIX CONTRÉES,', 'ALLUME LA LANTERNE !', 'Chaque contrée a ses monstres et sa musique'],
    ['UNE COMPÉTENCE', 'APRÈS CHAQUE BOSS', '24 cartes : feu, glace, ricochet, foudre'],
    ["50 COUPS D'AFFILÉE :", "COUPE DE L'OMBRE !", 'Le Capitaine fauche la foule en cinq coups'],
    ['21 ARMES ET', 'LA SÉRIE LÉGENDE', "Chaque arme évolue et s'éveille"],
    ['25 TENUES,', '10 COMPAGNONS !', 'Et 20 animaux du chemin pour amis'],
    ['TON VILLAGE : TOUR,', 'ARÈNE ET MINE', 'Ton équipe gagne même sans toi'],
  ],
  id: [
    ['BENTUK TIM NINJA,', 'BABAT GEROMBOLAN!', 'Mereka bertarung sendiri, kamu memperkuatnya'],
    ['KETUK TITIK LEMAH,', 'KALAHKAN BOS!', '20 bos, masing-masing dengan serangannya'],
    ['JELAJAHI 10 NEGERI,', 'NYALAKAN LENTERA!', 'Tiap negeri punya monster dan musik sendiri'],
    ['SKILL BARU', 'SETELAH SETIAP BOS', '24 kartu: api, es, pantulan, petir'],
    ['RAIH 50 BERUNTUN:', 'TEBASAN BAYANGAN!', 'Kapten menyapu gerombolan dengan lima tebasan'],
    ['21 SENJATA DAN', 'SERI LEGENDA', 'Setiap senjata berevolusi dan bangkit'],
    ['25 KOSTUM,', '10 TEMAN SETIA!', 'Dan 20 hewan di tepi jalan jadi sahabat'],
    ['DESAMU: MENARA,', 'ARENA DAN TAMBANG', 'Timmu tetap dapat emas saat kamu pergi'],
  ],
  ru: [
    ['СОБЕРИ ОТРЯД,', 'КРУШИ ОРДЫ!', 'Ниндзя бьются сами, ты делаешь их сильнее'],
    ['БЕЙ В СЛАБОЕ МЕСТО,', 'ПОБЕДИ БОССА!', '20 боссов, у каждого свои атаки'],
    ['ПРОЙДИ ДЕСЯТЬ КРАЁВ,', 'ЗАЖГИ ФОНАРЬ!', 'В каждом краю свои монстры и музыка'],
    ['НОВОЕ УМЕНИЕ', 'ПОСЛЕ КАЖДОГО БОССА', '24 карты: огонь, лёд, рикошет, молния'],
    ['СЕРИЯ ИЗ 50:', 'УДАР ТЕНИ!', 'Капитан косит толпу пятью ударами'],
    ['21 ОРУЖИЕ И', 'ЛЕГЕНДАРНАЯ СЕРИЯ', 'Каждое оружие эволюционирует'],
    ['25 ОБЛИКОВ,', '10 СПУТНИКОВ!', 'И 20 зверей у дороги станут друзьями'],
    ['ТВОЯ ДЕРЕВНЯ: БАШНЯ,', 'АРЕНА И ШАХТА', 'Отряд зарабатывает, даже пока тебя нет'],
  ],
};

// r: the region whose painted ground lies behind the phone, t: the red, blue ... of the band with the headline (light, face, foot)
// s: a sprite from tools/store_sprites.py; ui: an icon from assets/ui drawn k times bigger
const RED = ['#c23a44', '#8c1c2c', '#5c1220'], BLUE = ['#62b4ea', '#23689c', '#16466c'], VIOLET = ['#a98af0', '#6340b0', '#422a7a'], GREEN = ['#8ed06a', '#3f8230', '#27561d'], AMBER = ['#ffd062', '#b36d12', '#75460a'];
// the figures stand in the margin beside the phone: at most 150 px wide, so that no word of the game's own bar is covered
const THEME = [
  { r: 'blossom', t: RED, pops: [{ s: 'captain', x: 6, y: 1744 }, { s: 'red', x: 930, y: 1744 }] },
  { r: 'sky', t: BLUE, pops: [{ s: 'raiden', x: 750, y: 1010 }] },
  { r: 'forest', t: GREEN, pops: [{ s: 'captain', x: 6, y: 1744 }, { ui: 'kit/fener_on', k: 3, x: 892, y: 1650 }] },
  { r: 'town', t: VIOLET, pops: [{ ui: 'ic_maneki', k: 1.5, x: 6, y: 1744 }, { ui: 'ic_storm', k: 1.5, x: 930, y: 1744 }] },
  { r: 'coast', t: AMBER, pops: [{ s: 'captain', x: 930, y: 1744 }] },
  { r: 'ash', t: RED, pops: [{ ui: 'wi_Raijin', k: 1.5, x: 6, y: 1744 }, { ui: 'wi_Chakram', k: 1.5, x: 930, y: 1744 }] },
  { r: 'snow', t: BLUE, pops: [{ s: 'fox', x: 6, y: 1744 }, { s: 'panda', x: 930, y: 1744 }] },
  { r: 'grass', t: GREEN, pops: [{ ui: 'ic_mine', k: 1.5, x: 930, y: 1744 }, { s: 'coin', x: 10, y: 1780 }, { s: 'coin', x: 70, y: 1716 }, { s: 'coin', x: 2, y: 1660 }] },
];

function html(lang, i, raw, sprDir) {
  const [l1, l2, sub] = TXT[lang][i], t = THEME[i], font = n => url(path.join(G, 'assets/fonts', n));
  const pops = t.pops.map(p => p.s
    ? `<img class="pop" src="${url(path.join(sprDir, p.s + '.png'))}" style="left:${p.x}px;top:${p.y}px">`
    : `<img class="pop" src="${url(path.join(G, 'assets/ui', p.ui + '.png'))}" style="left:${p.x}px;top:${p.y}px;width:${pngW(path.join(G, 'assets/ui', p.ui + '.png')) * p.k}px">`).join('');
  // the frame of the menus (ui/hud.css), one art pixel = 6: a gold ring and the line, both with a corner less
  const U = 6, INK = '#10111c', ring = [`0 -${U}px 0 #ffe58c`, `0 ${U}px 0 #96580f`, `${U}px 0 0 #e8a12c`, `-${U}px 0 0 #e8a12c`, ...[[1, 1], [-1, 1], [1, -1], [-1, -1], [0, -2], [0, 2], [2, 0], [-2, 0]].map(([x, y]) => `${x * U}px ${y * U}px 0 ${INK}`)].join(',');
  const [hi, face, foot] = t.t, stops = [[INK, 1], ['#ffd769', 2], ['#b8741f', 3], [INK, 4], [hi, 5]].map(([c, n]) => `${c} 0 ${n * U}px`).join(','), ends = [[face, 6], [foot, 4], [INK, 3], ['#ffd769', 2], ['#b8741f', 1]].map(([c, n]) => `${c} 0 calc(100% - ${n * U}px)`).join(',');
  // the letters' ink edge: one of their own pixels (.1em), also after fit() has made a long title smaller
  const edge = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]].map(([x, y]) => `${x / 10}em ${y / 10}em 0 ${INK}`).join(',');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;font-weight:400;src:url(${font('shinobi-regular.woff2')})}@font-face{font-family:S;font-weight:700;src:url(${font('shinobi-bold.woff2')})}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${INK};font-family:S;-webkit-font-smoothing:none}
*{image-rendering:pixelated}
#bg{position:absolute;inset:0;background:url(${url(path.join(G, 'assets/world', t.r + '_ground.png'))}) 50% 0/1536px auto}
#sh{position:absolute;inset:0;background:linear-gradient(rgba(16,17,28,.25),rgba(16,17,28,.5))}
/* the band across the top: the headline between two gold lines */
#band{position:absolute;left:0;right:0;top:24px;height:270px;text-align:center;color:#fff;background:linear-gradient(${stops},${ends},${INK} 0)}
#band b{display:block;width:max-content;margin:0 auto;white-space:nowrap;font-size:80px;line-height:88px;text-shadow:${edge}}#band b:first-child{padding-top:34px;color:#ffd769}#band b+b{margin-top:10px;font-size:90px;line-height:92px}
#sub{position:absolute;left:0;right:0;top:308px;text-align:center;font-weight:700;font-size:40px;line-height:50px;color:#fff;text-shadow:${edge};white-space:nowrap}#sub span{display:inline-block}
/* the phone in a gold frame */
#pan{position:absolute;left:126px;top:388px;width:828px;height:1514px;box-shadow:${ring}}
#pan img{position:absolute;left:0;top:0;width:828px;height:1514px;object-fit:cover;object-position:50% 0}
.pop{position:absolute;filter:drop-shadow(0 10px 0 rgba(16,17,28,.45))}
</style></head><body><div id="bg"></div><div id="sh"></div>
<div id="pan"><img src="${url(raw)}"></div>
${pops}
<div id="band"><b>${l1}</b><b>${l2}</b></div><div id="sub"><span>${sub}</span></div>
<script>
// whole font pixels: 10 px of type size per step of one pixel
window.fit = () => { for (const [el, max] of [...[...document.querySelectorAll('#band b')].map(e => [e, 1000]), [document.querySelector('#sub span'), 1000]]) { let fs = parseFloat(getComputedStyle(el).fontSize); while (el.getBoundingClientRect().width > max && fs > 30) { fs -= 10; el.style.fontSize = fs + 'px'; } } };
</script></body></html>`;
}

// renders shot i of lang from raw (an in-game 1080x1920 capture) into out
async function compose(browser, { lang, i, raw, out, sprDir }) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  // a file page, so the file:// images and fonts may load
  const page = path.join(path.dirname(raw), `frame_${i + 1}.html`);
  fs.writeFileSync(page, html(lang, i, raw, sprDir));
  await p.goto(url(page), { waitUntil: 'load' });
  await p.evaluate(async () => { await document.fonts.ready; window.fit(); await Promise.all([...document.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = r; im.onerror = r; }))); });
  await p.waitForTimeout(150);
  await p.screenshot({ path: out });
  await ctx.close(); fs.rmSync(page);
}

module.exports = { compose, TXT };
