// Prepares the generated iOS project (game/ios, made by `npx cap add ios`) for the App Store: run after `cap add ios`
// and before building. Idempotent. Used by .github/workflows/ios-release.yml (no Mac of your own needed).
//   - App icon (1024x1024, no alpha) and the launch image from store/
//   - Info.plist: portrait on iPhone (any orientation on iPad, the game keeps a portrait column there), full-screen
//     game (no status bar), arm64, Turkish + English listed, standard encryption exemption (HTTPS only)
//   - AppDelegate: the screen stays on while the game is open (like FLAG_KEEP_SCREEN_ON on Android)
const fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '..'), APP = path.join(G, 'ios/App/App');
if (!fs.existsSync(APP)) { console.error('ios/App/App missing: run `npx cap add ios` first'); process.exit(1); }

// icon + launch image
const icons = path.join(APP, 'Assets.xcassets/AppIcon.appiconset');
fs.copyFileSync(path.join(G, 'store/icon-1024.png'), path.join(icons, 'AppIcon-512@2x.png'));
const splash = path.join(APP, 'Assets.xcassets/Splash.imageset');
for (const f of fs.readdirSync(splash)) if (f.endsWith('.png')) fs.copyFileSync(path.join(G, 'store/ios-splash-2732.png'), path.join(splash, f));

// Info.plist
const pl = path.join(APP, 'Info.plist');
let s = fs.readFileSync(pl, 'utf8');
const setKey = (key, xml) => {
  const re = new RegExp(`\\s*<key>${key}</key>\\s*(<array>[\\s\\S]*?</array>|<dict>[\\s\\S]*?</dict>|<[^>]+/>|<(string|integer)>[^<]*</\\2>)`);
  s = re.test(s) ? s.replace(re, `\n\t<key>${key}</key>\n\t${xml}`) : s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${key}</key>\n\t${xml}\n</dict>\n</plist>\n`);
};
setKey('UISupportedInterfaceOrientations', '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>');
setKey('UIRequiredDeviceCapabilities', '<array>\n\t\t<string>arm64</string>\n\t</array>');
setKey('UIStatusBarHidden', '<true/>');
setKey('UIViewControllerBasedStatusBarAppearance', '<false/>');
setKey('ITSAppUsesNonExemptEncryption', '<false/>');
setKey('CFBundleLocalizations', '<array>\n\t\t<string>en</string>\n\t\t<string>tr</string>\n\t</array>');
setKey('CFBundleDisplayName', '<string>Shuriken Squad</string>');
fs.writeFileSync(pl, s);

// keep the screen on
const ad = path.join(APP, 'AppDelegate.swift');
let a = fs.readFileSync(ad, 'utf8');
if (!a.includes('isIdleTimerDisabled')) {
  a = a.replace('// Override point for customization after application launch.', '// Override point for customization after application launch.\n        application.isIdleTimerDisabled = true   // an idle game: the screen stays on while it is open');
  fs.writeFileSync(ad, a);
}
console.log('iOS project prepared:', ['icon', 'splash', 'Info.plist', 'AppDelegate'].join(', '));
