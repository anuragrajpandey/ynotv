// Collects the signed installer and writes the latest.json the app's updater reads.
// Usage: node scripts/make-latest-json.mjs v2.6.0
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const tag = process.argv[2];
const version = tag.replace(/^v/, '');
const repo = process.env.RELEASE_REPO;
const bundle = process.env.BUNDLE_DIR ?? 'packages/app/src-tauri/target/release/bundle/nsis';

const installer = readdirSync(bundle).find((f) => f.includes(version) && f.endsWith('-setup.exe'));
if (!installer) throw new Error(`No installer for ${version} in ${bundle}`);
const signature = readFileSync(join(bundle, `${installer}.sig`), 'utf8').trim();

// Release this version's section of the changelog as the notes.
const changelog = readFileSync('CHANGELOG.md', 'utf8').replace(/\r/g, '');
const section = changelog.split(/^## /m).find((s) => s.startsWith(`${tag}\n`));
const notes = section ? section.slice(tag.length).trim() : `EliteStocks TV ${tag}`;

// GitHub rewrites spaces in asset names, so publish under a name without them.
const name = `EliteStocksTV_${version}_x64-setup.exe`;
mkdirSync('out', { recursive: true });
copyFileSync(join(bundle, installer), join('out', name));
writeFileSync('notes.md', notes);
writeFileSync(
  'out/latest.json',
  JSON.stringify(
    {
      version,
      notes,
      pub_date: new Date().toISOString(),
      platforms: {
        'windows-x86_64': {
          signature,
          url: `https://github.com/${repo}/releases/download/${tag}/${name}`,
        },
      },
    },
    null,
    2,
  ),
);
