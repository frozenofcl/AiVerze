import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeOrgName } from '../src/lib/catalogCleanupCore.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const SITE_URL = 'https://aiverse.frozenn.in';

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readCatalogEntries() {
  const dataPath = path.join(rootDir, 'src', 'data.ts');
  const source = fs.readFileSync(dataPath, 'utf-8');
  const jsContent =
    source
      .replace(/import type .*?;/g, '')
      .replace(/export const entries: Entry\[\] =/g, 'const entries =')
      .replace(/export const /g, 'const ') + '\nreturn entries;';
  return new Function(jsContent)();
}

function getLastModDate() {
  const statsPath = path.join(rootDir, 'public', 'data', 'catalog_stats.json');
  if (fs.existsSync(statsPath)) {
    try {
      const stats = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
      if (stats.timestamp && !Number.isNaN(Date.parse(stats.timestamp))) {
        return new Date(stats.timestamp).toISOString().slice(0, 10);
      }
    } catch {
      // Fallback below
    }
  }
  return new Date().toISOString().slice(0, 10);
}

function buildSitemapXml(entries, lastmod) {
  const urls = [];
  const seen = new Set();

  const addUrl = (locPath, changefreq, priority) => {
    const loc = `${SITE_URL}${locPath}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${changefreq}</changefreq>`,
        `    <priority>${priority}</priority>`,
        '  </url>',
      ].join('\n')
    );
  };

  // Core public routes (root / is canonical for dashboard)
  addUrl('/', 'daily', '1.0');
  addUrl('/entries', 'daily', '0.95');
  addUrl('/labs', 'daily', '0.9');
  addUrl('/leaderboard', 'daily', '0.9');
  addUrl('/features', 'weekly', '0.8');
  addUrl('/features/compare', 'weekly', '0.85');
  addUrl('/features/wizard', 'weekly', '0.85');
  addUrl('/features/playground', 'weekly', '0.8');
  addUrl('/learn', 'weekly', '0.85');
  addUrl('/academy', 'weekly', '0.85');
  addUrl('/chat', 'weekly', '0.8');
  addUrl('/privacy', 'monthly', '0.3');
  addUrl('/terms', 'monthly', '0.3');

  // Lab / ecosystem pages matching src/lib/ecosystems.ts slug logic
  const labIds = new Set();
  for (const e of entries) {
    if (!e?.org) continue;
    const org = normalizeOrgName(e.org);
    const id = org.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (id) labIds.add(id);
  }
  for (const id of [...labIds].sort()) {
    addUrl(`/labs/${encodeURIComponent(id)}`, 'weekly', '0.7');
  }

  // Catalog entry detail pages
  const sortedEntries = [...entries].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  for (const e of sortedEntries) {
    if (!e?.name) continue;
    addUrl(`/entries?entry=${encodeURIComponent(e.name)}`, 'weekly', e.popular ? '0.8' : '0.6');
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function main() {
  const entries = readCatalogEntries();
  const lastmod = getLastModDate();
  const total = entries.length;
  const formattedTotal = total.toLocaleString('en-US');

  // 1. Write public/sitemap.xml
  const sitemapXml = buildSitemapXml(entries, lastmod);
  const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');
  fs.writeFileSync(sitemapPath, sitemapXml, 'utf-8');
  const urlCount = (sitemapXml.match(/<url>/g) || []).length;
  console.log(`[SEO] Generated public/sitemap.xml with ${urlCount} URLs (lastmod=${lastmod}).`);

  // 2. Keep public/llms.txt accurate and link to valid /data.json
  const llmsPath = path.join(rootDir, 'public', 'llms.txt');
  const llmsContent = [
    '# AiVerze',
    '',
    `> The citation-backed AI Knowledge Encyclopedia. An authoritative directory of ${formattedTotal} verified foundation models, machine learning frameworks, open datasets, and AI platforms.`,
    '',
    '## Core Resources',
    '',
    `- [Dashboard](${SITE_URL}/): Live ecosystem telemetry, trending foundation models, and tool of the day.`,
    `- [AI Asset Catalog](${SITE_URL}/entries): Comprehensive database of ${formattedTotal} verified artificial intelligence models, benchmarks, and licenses.`,
    `- [AI Ecosystems & Labs](${SITE_URL}/labs): Curated family trees and provenances across leading labs (OpenAI, Anthropic, Google DeepMind, Meta AI, Mistral AI, Alibaba Qwen, and more).`,
    `- [Leaderboard](${SITE_URL}/leaderboard): Independent evaluations and benchmark matrices including Intelligence Index, pricing, throughput, and latency.`,
    `- [Compare Arena](${SITE_URL}/features/compare): Side-by-side technical comparison of reasoning models and coding architectures.`,
    `- [AI Discovery Wizard](${SITE_URL}/features/wizard): Interactive finder recommending models, frameworks, and datasets for your stack.`,
    `- [Model Playground](${SITE_URL}/features/playground): Interactive testing and token streaming sandbox.`,
    `- [Learn AI](${SITE_URL}/learn): Interactive lessons explaining how LLMs work and how to train a small model.`,
    `- [AiVerze Academy](${SITE_URL}/academy): Guided AI paths, short lessons, and hands-on experiments.`,
    `- [Vox AI Assistant](${SITE_URL}/chat): Technical research assistant covering ${formattedTotal} verified AI entries.`,
    '',
    '## Data Feeds & Discovery',
    '',
    `- [Catalog JSON Feed](${SITE_URL}/data.json): Complete machine-readable JSON catalog of verified AI models, tools, frameworks, platforms, and datasets.`,
    `- [ARD Manifest](${SITE_URL}/.well-known/ard.json): Machine-readable Agentic Resource Discovery manifest.`,
    `- [Sitemap](${SITE_URL}/sitemap.xml): XML sitemap indexing core pages, lab ecosystems, and catalog entries.`,
    '',
    '## Project & Community',
    '',
    '- [GitHub Repository](https://github.com/frozenofcl/AiVerze): Open-source codebase, issue tracker, and contribution guide.',
    `- [Privacy Policy](${SITE_URL}/privacy): Data handling and privacy commitments.`,
    `- [Terms of Service](${SITE_URL}/terms): Terms governing usage and catalog contributions.`,
    '',
  ].join('\n');
  fs.writeFileSync(llmsPath, llmsContent, 'utf-8');
  console.log(`[SEO] Updated public/llms.txt (${formattedTotal} entries).`);

  // 3. Keep public/.well-known/ard.json accurate and link to valid /data.json
  const ardPath = path.join(rootDir, 'public', '.well-known', 'ard.json');
  const ardData = {
    $schema: 'https://raw.githubusercontent.com/ards-project/ard-spec/main/spec/schemas/ai-catalog.schema.json',
    specVersion: '1.0',
    host: {
      displayName: 'AiVerze',
      identifier: 'urn:air:aiverse.frozenn.in:host:root',
      documentationUrl: SITE_URL,
      logoUrl: `${SITE_URL}/icon.png`,
    },
    entries: [
      {
        identifier: 'urn:air:aiverse.frozenn.in:catalog:ai-assets',
        displayName: 'AI Asset Directory',
        type: 'text/html',
        url: `${SITE_URL}/entries`,
        description: `Index of ${formattedTotal} verified foundation models, AI tools, datasets, frameworks, and platforms.`,
        tags: ['ai', 'models', 'benchmarks', 'catalog'],
        representativeQueries: [
          'Find reasoning models and benchmark comparisons',
          'Explore open source machine learning frameworks',
        ],
      },
      {
        identifier: 'urn:air:aiverse.frozenn.in:catalog:labs',
        displayName: 'AI Ecosystems & Labs',
        type: 'text/html',
        url: `${SITE_URL}/labs`,
        description: 'Organization-level AI ecosystems grouping models, frameworks, platforms, and datasets by lab.',
        tags: ['labs', 'ecosystems', 'organizations'],
        representativeQueries: [
          'Compare all models released by Anthropic, OpenAI, or Google DeepMind',
        ],
      },
      {
        identifier: 'urn:air:aiverse.frozenn.in:catalog:leaderboard',
        displayName: 'Frontier Benchmark Leaderboard',
        type: 'text/html',
        url: `${SITE_URL}/leaderboard`,
        description: 'Live benchmark evaluations, intelligence index, API pricing, throughput, and latency rankings.',
        tags: ['leaderboard', 'benchmarks', 'pricing', 'latency'],
        representativeQueries: [
          'Which frontier model has the highest Intelligence Index?',
        ],
      },
      {
        identifier: 'urn:air:aiverse.frozenn.in:api:catalog-feed',
        displayName: 'Catalog JSON Feed',
        type: 'application/json',
        url: `${SITE_URL}/data.json`,
        description: `Structured JSON database of ${formattedTotal} verified AI entries with benchmark metrics and citations.`,
        tags: ['api', 'json', 'data-feed'],
        representativeQueries: [
          'Download verified AI models dataset in JSON format',
        ],
      },
      {
        identifier: 'urn:air:aiverse.frozenn.in:doc:llms-navigation',
        displayName: 'LLMs Navigation Guide',
        type: 'text/markdown',
        url: `${SITE_URL}/llms.txt`,
        description: 'Agent-oriented navigation index adhering to the llmstxt.org specification.',
        tags: ['documentation', 'llms-txt', 'agentic'],
        representativeQueries: [
          'Read agent navigation instructions and sitemap',
        ],
      },
    ],
  };
  fs.writeFileSync(ardPath, JSON.stringify(ardData, null, 2) + '\n', 'utf-8');
  console.log(`[SEO] Updated public/.well-known/ard.json (${formattedTotal} entries).`);
}

main();
