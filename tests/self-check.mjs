// ponytail v3.1.0: tek çalıştırılabilir kontrol — kırılırsa yerelleştirme veya paket bozulmuş demektir.
// Çalıştır: node tests/self-check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const I18n = require(join(root, 'libs/i18n.js'));
let failures = 0;

function check(name, cond, detail) {
  if (cond) { console.log('ok   ' + name); return; }
  failures++;
  console.log('FAIL ' + name + (detail ? ' — ' + detail : ''));
}

const overlayKeys = ['direct_btn', 'preparing', 'working', 'rendering', 'assembling', 'downloading', 'done', 'failed', 'disabled'];
const popupKeys = ['working', 'started', 'engine_rendering', 'engine_assembling', 'engine_saving', 'engine_failed', 'engine_done', 'disabled'];

for (const lang of I18n.supported) {
  const dict = I18n[lang];
  check('overlay keys ' + lang, dict && overlayKeys.every(k => typeof dict.overlay?.[k] === 'string' && dict.overlay[k].length > 0));
  check('popup keys ' + lang, dict && popupKeys.every(k => typeof dict.popup?.[k] === 'string' && dict.popup[k].length > 0));
  check('no key fallback ' + lang, I18n.t(lang, 'overlay', 'working') !== 'working' && I18n.t(lang, 'popup', 'engine_saving') !== 'engine_saving');
  check('short update label ' + lang, dict.update?.download?.length <= 15, dict.update?.download);
  check('fixed header subtitle ' + lang, dict.popup?.subtitle && !/Scribd Download for Web/.test(dict.popup.subtitle), dict.popup?.subtitle);
  check('localized status ' + lang, !!dict.popup?.status && (lang === 'en' || dict.popup.status !== 'Ready'));
}
for (const sec of ['popup', 'overlay', 'pipeline', 'update', 'toast']) {
  const base = JSON.stringify(Object.keys(I18n.en[sec]).sort());
  check('i18n key parity ' + sec, I18n.supported.every(l => JSON.stringify(Object.keys(I18n[l][sec]).sort()) === base));
}
const htmlSrc = readFileSync(join(root, 'popup.html'), 'utf8');
const jsSrc = readFileSync(join(root, 'popup.js'), 'utf8');
const htmlIds = new Set([...htmlSrc.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
check('no legacy engine name in header', !/<header[\s\S]*?<\/header>/.test(htmlSrc) || !/Scribd Download for Web/.test(htmlSrc.match(/<header[\s\S]*?<\/header>/)[0]));
check('popup.js element refs exist', [...jsSrc.matchAll(/\$\('([^']+)'\)/g)].every(m => htmlIds.has(m[1])));
check('popup.html version 3.1.3', /id="ver">v3\.1\.3</.test(htmlSrc));
const backgroundSrc = readFileSync(join(root, 'background.js'), 'utf8');
check('no desktop notifications', !/chrome\.notifications/.test(backgroundSrc));
check('silent badge', !/setBadgeText\(\{\s*text:\s*['"]↑['"]/.test(backgroundSrc));

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
check('manifest version 3.1.x', /^3\.1\.\d+$/.test(manifest.version), manifest.version);
const hostJson = JSON.parse(readFileSync(join(root, 'native-host/chrome-host.json'), 'utf8'));
const expectedOrigin = 'chrome-extension://jjmjilkceaeooealhkafcgkpdkgbjlcg/';
check('host origin matches manifest key', hostJson.allowed_origins.includes(expectedOrigin), hostJson.allowed_origins.join(','));
check('no notifications permission', !manifest.permissions.includes('notifications'), manifest.permissions.join(','));
for (const size of [16, 32, 48, 128]) {
  check('icon ' + size + 'px', existsSync(join(root, manifest.icons[size])));
}

for (const file of ['background.js', 'content.js', 'popup.js', 'pipeline.js', 'engines/backup/background.js', 'engines/backup/content.js']) {
  try {
    execFileSync(process.execPath, ['--check', join(root, file)], { stdio: 'pipe' });
    check('syntax ' + file, true);
  } catch (e) {
    check('syntax ' + file, false, String(e.stderr || e.message).split('\n')[0]);
  }
}

const contentSrc = readFileSync(join(root, 'content.js'), 'utf8');
check('content.js overlay label uses i18n', /I18n\.t\(lang,\s*'overlay'/.test(contentSrc));
check('content.js has no 120s cutoff', !/ticks > 240/.test(contentSrc));
check('content.js restores button on complete', /label\('done'\)/.test(contentSrc));

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
