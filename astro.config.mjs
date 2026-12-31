import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('./site.config.json', import.meta.url), 'utf8'));
// Production domain is fixed in site.config.json (airwaysrecord.com).
// Ignore Pages workflow origin/base so canonicals stay https on the custom domain.
const site = config.siteUrl;
const base = config.basePath || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' }
});
