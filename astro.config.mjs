import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('./site.config.json', import.meta.url), 'utf8'));
const site = process.env.SITE_URL || config.siteUrl;
const base = process.env.BASE_PATH || config.basePath || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' }
});
