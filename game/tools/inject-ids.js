// Store builds with ads and purchases ("monetization: full"): writes the real AdMob and RevenueCat ids, taken from
// GitHub secrets, into the app just before it is built. Nothing secret lives in the repository, and a store build
// can never ship Google's test ad ids by mistake: a missing or test id stops the build with a clear message.
//
//   from game/:  node tools/inject-ids.js
//   env:  ADMOB_APP_ID_ANDROID        ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY   (AdMob > Apps > App settings)
//         ADMOB_REWARDED_ANDROID      ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ   (a "Rewarded" ad unit)
//         ADMOB_INTERSTITIAL_ANDROID  ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ   (an "Interstitial" ad unit)
//         REVENUECAT_ANDROID          goog_...   (optional: without it the build ships ads only, the shop sells nothing)
const fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '..');
const env = k => (process.env[k] || '').trim();
const TEST = /^ca-app-pub-3940256099942544[~/]/;
const fail = m => { console.error('::error::' + m); process.exit(1); };

const appId = env('ADMOB_APP_ID_ANDROID'), rewarded = env('ADMOB_REWARDED_ANDROID'), inter = env('ADMOB_INTERSTITIAL_ANDROID'), rc = env('REVENUECAT_ANDROID');
if (!/^ca-app-pub-\d{16}~\d{10}$/.test(appId) || TEST.test(appId)) fail('ADMOB_APP_ID_ANDROID secret is missing or wrong (ca-app-pub-…~…, not the test id)');
if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(rewarded) || TEST.test(rewarded)) fail('ADMOB_REWARDED_ANDROID secret is missing or wrong (ca-app-pub-…/…, a Rewarded unit)');
if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(inter) || TEST.test(inter)) fail('ADMOB_INTERSTITIAL_ANDROID secret is missing or wrong (ca-app-pub-…/…, an Interstitial unit)');
if (appId.split('~')[0] !== rewarded.split('/')[0] || appId.split('~')[0] !== inter.split('/')[0]) fail('the AdMob app id and ad units belong to different AdMob accounts');
if (rc && !/^goog_[A-Za-z0-9]+$/.test(rc)) fail('REVENUECAT_ANDROID must be the Google Play public API key from RevenueCat (goog_…)');

// monetize.config.js: the android ad units and the RevenueCat key
const cfgPath = path.join(G, 'monetize.config.js');
let cfg = fs.readFileSync(cfgPath, 'utf8');
const swap = (re, val, what) => { if (!re.test(cfg)) fail('monetize.config.js: ' + what + ' not found'); cfg = cfg.replace(re, (m, a, b) => a + val + b); };
swap(/(rewarded: \{[^}]*android: ')[^']*(')/, rewarded, 'admob.rewarded.android');
swap(/(interstitial: \{[^}]*android: ')[^']*(')/, inter, 'admob.interstitial.android');
if (rc) swap(/(revenuecat: \{[^}]*android: ')[^']*(')/, rc, 'revenuecat.android');
fs.writeFileSync(cfgPath, cfg);

// Android: the AdMob app id the SDK reads at start-up (a missing or wrong one closes the app at once)
const strPath = path.join(G, 'android/app/src/main/res/values/strings.xml');
let xml = fs.readFileSync(strPath, 'utf8');
if (!/<string name="admob_app_id">[^<]*<\/string>/.test(xml)) fail('strings.xml: admob_app_id not found');
xml = xml.replace(/<string name="admob_app_id">[^<]*<\/string>/, `<string name="admob_app_id">${appId}</string>`);
fs.writeFileSync(strPath, xml);

console.log('ids injected: AdMob app + rewarded + interstitial' + (rc ? ' + RevenueCat' : ' (no RevenueCat key: ads only, the shop sells nothing)'));
