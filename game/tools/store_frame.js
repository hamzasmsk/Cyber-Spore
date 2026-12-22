// Store screenshot frames: puts a raw in-game capture (1080x1920) into a 1080x1920 marketing frame — big two-line
// headline on a curtain, dyed cloth behind, the gameplay sewn on as a patch and the game's own sprites in front of
// it. Used by tools/store_shots.js; every sprite is drawn at a whole-number scale with hard pixels.
const path = require('path'), { pathToFileURL } = require('url');
const G = path.resolve(__dirname, '..');
const fs = require('fs');
const url = f => pathToFileURL(f).href;
const pngW = f => fs.readFileSync(f).readUInt32BE(16);   // width from the PNG header

const TXT = {
  tr: [
    ['NİNJA TAKIMINI KUR,', 'DEV SÜRÜLERİ BİÇ!', 'Takım kendi savaşır, sen güçlendir'],
    ['ZAYIF NOKTAYA DOKUN,', 'BOSSU DEVİR!', 'Her bossun kendi saldırıları var'],
    ['HER BOSSTAN SONRA', 'YENİ BİR YETENEK', 'Delen, seken, donduran, yakan atışlar'],
    ['21 SİLAH VE', 'EFSANE SERİSİ', 'Her silah evrimleşir ve uyanır'],
    ['50 KOMBOYA ULAŞ,', 'GÖLGE KESİĞİ!', 'Kaptan kalabalığı beş darbeyle biçer'],
    ['DOĞUŞ YAP,', 'RUH AĞACINI BÜYÜT', 'Her doğuşta daha güçlü dön'],
    ['KULEYE TIRMAN:', 'HER KATTA YENİ KURAL', 'Arena ve haftalık boss da seni bekliyor'],
    ['SEN YOKKEN DE', 'TAKIMIN KAZANIR', 'Çevrimdışı altın, madende elmas'],
  ],
  en: [
    ['BUILD YOUR SQUAD,', 'MOW DOWN HORDES!', 'Your ninjas fight on their own'],
    ['TAP THE WEAK SPOT,', 'TOPPLE THE BOSS!', 'Every boss has its own attacks'],
    ['A NEW SKILL', 'AFTER EVERY BOSS', 'Piercing, bouncing, freezing, burning throws'],
    ['21 WEAPONS AND', 'THE LEGEND SERIES', 'Every weapon evolves and awakens'],
    ['HIT A 50 STREAK:', 'SHADOW CUT!', 'Five cuts clear the whole crowd'],
    ['REBIRTH AND GROW', 'YOUR SOUL TREE', 'Come back stronger every time'],
    ['CLIMB THE TOWER:', 'A NEW RULE EACH FLOOR', 'Plus the Arena and a weekly boss'],
    ['YOUR SQUAD EARNS', "WHILE YOU'RE AWAY", 'Offline gold, gems from the mine'],
  ],
  es: [
    ['FORMA TU EQUIPO,', '¡ARRASA HORDAS!', 'Tus ninjas luchan solos'],
    ['TOCA EL PUNTO DÉBIL,', '¡DERRIBA AL JEFE!', 'Cada jefe tiene sus propios ataques'],
    ['UNA HABILIDAD NUEVA', 'TRAS CADA JEFE', 'Atraviesa, rebota, congela, quema'],
    ['21 ARMAS Y', 'LA SERIE LEYENDA', 'Cada arma evoluciona y despierta'],
    ['LLEGA A 50 SEGUIDOS:', '¡CORTE SOMBRA!', 'Cinco tajos limpian la multitud'],
    ['RENACE Y HAZ CRECER', 'TU ÁRBOL DE ALMAS', 'Vuelve más fuerte cada vez'],
    ['SUBE A LA TORRE:', 'UNA REGLA POR PISO', 'Además la Arena y un jefe semanal'],
    ['TU EQUIPO GANA', 'MIENTRAS NO ESTÁS', 'Oro sin conexión, gemas de la mina'],
  ],
  pt: [
    ['MONTE SUA EQUIPE,', 'DERRUBE HORDAS!', 'Seus ninjas lutam sozinhos'],
    ['TOQUE NO PONTO FRACO,', 'DERRUBE O CHEFE!', 'Cada chefe tem seus próprios ataques'],
    ['UMA HABILIDADE NOVA', 'APÓS CADA CHEFE', 'Atravessa, ricocheteia, congela, queima'],
    ['21 ARMAS E', 'A SÉRIE LENDA', 'Cada arma evolui e desperta'],
    ['FAÇA 50 SEGUIDOS:', 'CORTE SOMBRIO!', 'Cinco golpes limpam a multidão'],
    ['RENASÇA E CULTIVE', 'SUA ÁRVORE DAS ALMAS', 'Volte mais forte a cada vez'],
    ['SUBA A TORRE:', 'UMA REGRA POR ANDAR', 'E ainda a Arena e um chefe semanal'],
    ['SUA EQUIPE GANHA', 'MESMO SEM VOCÊ', 'Ouro offline, gemas da mina'],
  ],
  de: [
    ['STELL DEIN TEAM AUF,', 'MÄH HORDEN NIEDER!', 'Deine Ninjas kämpfen von selbst'],
    ['TRIFF DIE SCHWACHSTELLE,', 'STÜRZ DEN BOSS!', 'Jeder Boss hat eigene Angriffe'],
    ['EINE NEUE FÄHIGKEIT', 'NACH JEDEM BOSS', 'Durchbohren, abprallen, frieren, brennen'],
    ['21 WAFFEN UND', 'DIE LEGENDEN-SERIE', 'Jede Waffe entwickelt sich und erwacht'],
    ['50 IN FOLGE:', 'SCHATTENSCHNITT!', 'Fünf Hiebe räumen die Menge ab'],
    ['WIEDERGEBURT UND', 'DEIN SEELENBAUM', 'Komm jedes Mal stärker zurück'],
    ['ERKLIMM DEN TURM:', 'NEUE REGEL JE ETAGE', 'Dazu Arena und ein Wochenboss'],
    ['DEIN TEAM VERDIENT', 'AUCH OHNE DICH', 'Offline-Gold, Edelsteine aus der Mine'],
  ],
  fr: [
    ['FORME TON ÉQUIPE,', 'FAUCHE LES HORDES !', 'Tes ninjas combattent seuls'],
    ['TOUCHE LE POINT FAIBLE,', 'TERRASSE LE BOSS !', 'Chaque boss a ses propres attaques'],
    ['UNE COMPÉTENCE', 'APRÈS CHAQUE BOSS', 'Perce, rebondit, gèle, brûle'],
    ['21 ARMES ET', 'LA SÉRIE LÉGENDE', "Chaque arme évolue et s'éveille"],
    ["50 COUPS D'AFFILÉE :", "COUPE DE L'OMBRE !", 'Cinq coups fauchent la foule'],
    ['RENAIS ET FAIS GRANDIR', 'TON ARBRE DES ÂMES', 'Reviens plus fort à chaque fois'],
    ['GRIMPE LA TOUR :', 'UNE RÈGLE PAR ÉTAGE', "Plus l'Arène et un boss hebdo"],
    ['TON ÉQUIPE GAGNE', 'MÊME SANS TOI', 'Or hors ligne, gemmes de la mine'],
  ],
  id: [
    ['BENTUK TIM NINJA,', 'BABAT GEROMBOLAN!', 'Ninjamu bertarung sendiri'],
    ['KETUK TITIK LEMAH,', 'KALAHKAN BOS!', 'Setiap bos punya serangan sendiri'],
    ['SKILL BARU', 'SETELAH SETIAP BOS', 'Tembus, pantul, beku, bakar'],
    ['21 SENJATA DAN', 'SERI LEGENDA', 'Setiap senjata berevolusi dan bangkit'],
    ['RAIH 50 BERUNTUN:', 'TEBASAN BAYANGAN!', 'Lima tebasan menyapu gerombolan'],
    ['LAHIR ULANG DAN', 'BESARKAN POHON JIWA', 'Kembali lebih kuat setiap kali'],
    ['DAKI MENARA:', 'ATURAN BARU TIAP LANTAI', 'Plus Arena dan bos mingguan'],
    ['TIMMU TETAP DAPAT', 'SAAT KAMU PERGI', 'Emas offline, permata dari tambang'],
  ],
  ru: [
    ['СОБЕРИ ОТРЯД,', 'КРУШИ ОРДЫ!', 'Твои ниндзя сражаются сами'],
    ['БЕЙ В СЛАБОЕ МЕСТО,', 'ПОБЕДИ БОССА!', 'У каждого босса свои атаки'],
    ['НОВОЕ УМЕНИЕ', 'ПОСЛЕ КАЖДОГО БОССА', 'Пробивают, отскакивают, морозят, жгут'],
    ['21 ОРУЖИЕ И', 'ЛЕГЕНДАРНАЯ СЕРИЯ', 'Каждое оружие эволюционирует'],
    ['СЕРИЯ ИЗ 50:', 'УДАР ТЕНИ!', 'Пять ударов косят толпу'],
    ['ПЕРЕРОЖДАЙСЯ И', 'РАСТИ ДРЕВО ДУШ', 'Возвращайся сильнее'],
    ['ПОДНИМИСЬ НА БАШНЮ:', 'НОВОЕ ПРАВИЛО НА ЭТАЖЕ', 'А ещё Арена и босс недели'],
    ['ОТРЯД ЗАРАБАТЫВАЕТ,', 'ПОКА ТЕБЯ НЕТ', 'Золото офлайн, кристаллы из шахты'],
  ],
};

// c: the dye of the cloth behind the phone, p: its sashiko pattern, n: the curtain with the headline
// s: a sprite from tools/store_sprites.py; ui: an icon from assets/ui drawn k times bigger
const THEME = [
  { c: '#1d3155', p: 'wave', n: '#ee7a33', on: '#0b1322', pops: [{ s: 'captain', x: 4, y: 1716 }, { s: 'red', x: 912, y: 1732 }, { s: 'shuriken', x: 900, y: 352 }] },
  { c: '#571a2a', p: 'wave', n: '#d5434d', on: '#f7f0dd', pops: [{ s: 'tengu_red', x: 790, y: 1548 }] },
  { c: '#2a4874', p: 'leaf', n: '#8f74c9', on: '#f7f0dd', pops: [{ ui: 'ic_magic', k: 2, x: -6, y: 1668 }, { ui: 'ic_fire', k: 2, x: 894, y: 1668 }] },
  { c: '#4a1f1a', p: 'peak', n: '#f6bd3f', on: '#0b1322', pops: [{ ui: 'wi_Raijin', k: 2, x: -6, y: 1668 }, { ui: 'wi_Chakram', k: 2, x: 894, y: 1668 }] },
  { c: '#14213a', p: 'wave', n: '#f7f0dd', on: '#0b1322', pops: [{ s: 'captain', x: 896, y: 1716 }] },
  { c: '#2b2150', p: 'leaf', n: '#8f74c9', on: '#f7f0dd', pops: [{ s: 'master', x: 4, y: 1732 }, { s: 'spirit', x: 836, y: 1620 }] },
  { c: '#1f3a4f', p: 'peak', n: '#3f9fb2', on: '#0b1322', pops: [{ s: 'tengu_blue', x: 776, y: 1532 }] },
  { c: '#21402b', p: 'leaf', n: '#7fae3f', on: '#0b1322', pops: [{ ui: 'ic_mine', k: 2, x: 894, y: 1668 }, { s: 'coin', x: 10, y: 1780 }, { s: 'coin', x: 70, y: 1716 }, { s: 'coin', x: 2, y: 1660 }] },
];

function html(lang, i, raw, sprDir) {
  const [l1, l2, sub] = TXT[lang][i], t = THEME[i], kit = n => url(path.join(G, 'assets/ui/kit', n + '.png')), font = n => url(path.join(G, 'assets/fonts', n));
  const pops = t.pops.map(p => p.s
    ? `<img class="pop" src="${url(path.join(sprDir, p.s + '.png'))}" style="left:${p.x}px;top:${p.y}px">`
    : `<img class="pop" src="${url(path.join(G, 'assets/ui', p.ui + '.png'))}" style="left:${p.x}px;top:${p.y}px;width:${pngW(path.join(G, 'assets/ui', p.ui + '.png')) * p.k}px">`).join('');
  const PW = { wave: 24, leaf: 32, peak: 16 }[t.p] * 6, st = (y, c = '#f7f0dd') => `repeating-linear-gradient(90deg,${c} 0 24px,transparent 24px 36px) 0 ${y}/100% 6px no-repeat`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;font-weight:400;src:url(${font('shinobi-regular.woff2')})}@font-face{font-family:S;font-weight:700;src:url(${font('shinobi-bold.woff2')})}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${t.c};font-family:S;-webkit-font-smoothing:none}
*{image-rendering:pixelated}
#bg{position:absolute;inset:0;background:url(${kit('sashiko_' + t.p)}) 0 0/${PW}px auto;opacity:.17}
#sh{position:absolute;inset:0;background:radial-gradient(ellipse 70% 55% at 50% 60%,transparent 40%,rgba(11,19,34,.62))}
/* the pole and the curtain: the headline is printed on it */
#rod{position:absolute;left:-12px;right:-12px;top:26px;height:48px;border:solid transparent;border-width:0 30px;border-image:url(${kit('pole')}) 0 5 fill/0 30px stretch}
#cur{position:absolute;left:52px;right:52px;top:62px;height:248px;color:${t.on};text-align:center;background:${st('186px', t.on)},repeating-linear-gradient(90deg,transparent 0 114px,rgba(11,19,34,.12) 114px 120px),linear-gradient(${t.n},${t.n} calc(100% - 18px),rgba(11,19,34,.35) 0),${t.n};
  clip-path:polygon(0 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,calc(66.6% + 6px) 100%,66.6% calc(100% - 42px),calc(66.6% - 6px) 100%,calc(33.3% + 6px) 100%,33.3% calc(100% - 42px),calc(33.3% - 6px) 100%,6px 100%,0 calc(100% - 6px))}
#cur b{display:block;width:max-content;margin:0 auto;white-space:nowrap;font-size:80px;line-height:86px}#cur b:first-child{padding-top:10px}#cur b+b{font-size:90px;line-height:92px}
#sub{position:absolute;left:0;right:0;top:322px;text-align:center;font-weight:700;font-size:40px;line-height:48px;color:#f7f0dd;text-shadow:0 5px 0 #0b1322;white-space:nowrap}#sub span{display:inline-block}
/* the phone, sewn on */
#pan{position:absolute;left:108px;top:386px;width:864px;height:1500px;border-image:url(${kit('patch')}) 6 fill/48px round;border:24px solid transparent;box-sizing:border-box;filter:drop-shadow(0 16px 0 rgba(11,19,34,.5))}
#pan img{position:absolute;left:24px;top:24px;width:768px;height:1404px;object-fit:cover;object-position:50% 0;box-shadow:0 0 0 6px #0b1322}
.pop{position:absolute;filter:drop-shadow(0 10px 0 rgba(11,19,34,.45))}
</style></head><body><div id="bg"></div><div id="sh"></div>
<div id="pan"><img src="${url(raw)}"></div>
${pops}
<div id="cur"><b>${l1}</b><b>${l2}</b></div><div id="rod"></div><div id="sub"><span>${sub}</span></div>
<script>
// whole font pixels: 10 px of type size per step of one pixel
window.fit = () => { for (const [el, max] of [...[...document.querySelectorAll('#cur b')].map(e => [e, 930]), [document.querySelector('#sub span'), 1000]]) { let fs = parseFloat(getComputedStyle(el).fontSize); while (el.getBoundingClientRect().width > max && fs > 30) { fs -= 10; el.style.fontSize = fs + 'px'; } } };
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
