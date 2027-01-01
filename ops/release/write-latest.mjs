// ops/release/write-latest.mjs
// Writes latest.json, the small file by which the app learns of a new version: node write-latest.mjs app.apk owner/repository latest.json
// Version and fingerprint are read from the finished app file, so they cannot differ from it. The words and minVersionCode come from release.json.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { judge, readLatest } from '../../src/features/update/latest.ts';

const [apk, repository, target] = process.argv.slice(2);
const aapt2 = execFileSync('bash', ['-c', 'source "$0" && android_tool aapt2', join(import.meta.dirname, 'common.sh')], { encoding: 'utf8' }).trim();
const [, code, versionName] = /versionCode='(\d+)' versionName='([^']+)'/.exec(execFileSync(aapt2, ['dump', 'badging', apk], { encoding: 'utf8' }));
const { notes, minVersionCode } = JSON.parse(readFileSync(join(import.meta.dirname, 'release.json'), 'utf8'));
const versionCode = Number(code);

const latest = {
  versionCode,
  versionName,
  notes,
  apkUrl: `https://github.com/${repository}/releases/download/v${versionName}/sadhana-${versionName}.apk`,
  sha256: createHash('sha256').update(readFileSync(apk)).digest('hex'),
  minVersionCode,
};

if (!notes?.trim()) throw new Error('release.json has no notes. People read them in the app.');
if (!(minVersionCode <= versionCode)) throw new Error(`minVersionCode in release.json is ${minVersionCode}, but this version is only ${versionCode}.`);

// The app itself has the last word on whether the file is right.
writeFileSync(target, `${JSON.stringify(latest, null, 2)}\n`);
const read = readLatest(JSON.parse(readFileSync(target, 'utf8')));
const isRight = read !== null && Object.entries(read).every(([name, value]) => latest[name] === value) && judge(read, versionCode - 1) !== 'none' && judge(read, versionCode) === 'none';
if (!isRight) throw new Error('The app would not accept this latest.json.');
console.log(readFileSync(target, 'utf8'));
