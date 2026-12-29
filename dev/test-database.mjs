// dev/test-database.mjs
// Runs the pgTAP files in supabase/tests on this computer, without Docker: npm run test:db. They share one database and run in the order of their names.
// GitHub runs the same files on the real Supabase (.github/workflows/check.yml).
import { openDatabase, sqlFiles } from './database.mjs';
import './write-streak-test.mjs';

const db = await openDatabase();
let failed = false;
for (const { file, sql } of sqlFiles('supabase/tests')) {
  try {
    const lines = (await db.exec(sql)).flatMap(({ rows }) => rows.flatMap((row) => Object.values(row).map(String))).flatMap((text) => text.split('\n'));
    const passed = lines.filter((line) => /^ok \d+/.test(line)).length;
    const wrong = lines.filter((line) => /^(not ok|# )/.test(line));
    const planned = Number(lines.find((line) => /^1\.\.\d+$/.test(line))?.slice(3));
    const fine = wrong.length === 0 && passed === planned;
    failed ||= !fine;
    console.log(`${fine ? 'ok    ' : 'FAILED'} ${file}: ${passed} of ${planned}`);
    if (!fine) console.log(wrong.join('\n'));
  } catch (error) {
    failed = true;
    console.log(`FAILED ${file}: ${error.message}`);
    // A file that breaks off leaves its changes open. They must not reach the next one.
    await db.exec('rollback');
  }
  // On GitHub every file has its own connection. Here pgTAP's notes about the last file have to be thrown away.
  await db.exec('discard temp');
}
process.exit(failed ? 1 : 0);
