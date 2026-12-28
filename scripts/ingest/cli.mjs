import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sourcesData from '../../src/data/sources.json' with { type: 'json' };
import { assertDraftDirectory, collectDrafts, draftFilename, renderDraft } from './lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const sourceArg = process.argv.find((arg) => arg.startsWith('--source='))?.split('=')[1];
const maxTotalArg = Number(process.argv.find((arg) => arg.startsWith('--max-total='))?.split('=')[1]);
const config = sourcesData.ingestion;
const maxTotal = Number.isFinite(maxTotalArg) && maxTotalArg > 0
  ? Math.min(maxTotalArg, config.maxTotalDraftsPerRun)
  : config.maxTotalDraftsPerRun;

let sources = sourcesData.sources;
if (sourceArg) sources = sources.filter((source) => source.id === sourceArg);
if (sourceArg && sources.length === 0) {
  console.error(`Unknown source id: ${sourceArg}`);
  process.exit(1);
}

const enabled = sources.filter((source) => source.enabled && source.rssUrl);
if (!config.enabled) {
  console.log('Ingestion is disabled. No network requests were made.');
  console.log('After approval, set ingestion.enabled to true and enable a verified source in src/data/sources.json only after checking its feed, robots rules and terms.');
  process.exit(0);
}
if (enabled.length === 0) {
  console.log('No enabled source has a verified RSS URL. No network requests were made.');
  process.exit(0);
}

const { drafts, report } = await collectDrafts({
  sources,
  maxTotal,
  userAgent: config.userAgent
});

for (const row of report) console.log(`${row.source}: ${row.status}, kept ${row.kept}`);
console.log(`Draft leads after deduplication and caps: ${drafts.length}`);

if (dryRun) {
  for (const draft of drafts) console.log(`- ${draft.title} (${draft.sources.map((s) => s.sourceName).join(', ')})`);
  console.log('Dry run complete. No draft files were written.');
  process.exit(0);
}

assertDraftDirectory(config.draftDirectory);
const draftDir = path.join(root, config.draftDirectory);
await mkdir(draftDir, { recursive: true });
for (const draft of drafts) {
  const filename = draftFilename(draft);
  await writeFile(path.join(draftDir, filename), renderDraft(draft), { encoding: 'utf8', flag: 'wx' })
    .catch((error) => {
      if (error.code !== 'EEXIST') throw error;
      console.log(`Skipped existing draft: ${filename}`);
    });
}
console.log(`Drafts written to ${config.draftDirectory}/ for human review. Nothing was published.`);
