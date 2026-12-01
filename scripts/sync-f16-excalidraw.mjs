#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import LZString from 'lz-string';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'f16-excalidraw');

const REPO_OWNER = 'grupadotnet';
const REPO_NAME = 'f16c-sim-docs';
const REPO_BRANCH = process.env.F16_DOCS_BRANCH || 'main';
const DOCS_DIR = process.env.F16_DOCS_DIR
  ? path.resolve(ROOT_DIR, process.env.F16_DOCS_DIR)
  : null;

const GITHUB_WEB_BASE = `https://github.com/${REPO_OWNER}/${REPO_NAME}/blob/${REPO_BRANCH}`;
const GITHUB_RAW_BASE = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_BRANCH}`;

function encodeRepoPath(repoPath) {
  return repoPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function toSlug(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stripExcalidrawSuffix(filename) {
  return filename
    .replace(/\.excalidraw\.md$/i, '')
    .replace(/\.excalidraw$/i, '')
    .replace(/\.md$/i, '');
}

function normalizeLookupKey(raw) {
  return raw.trim().replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
}

async function walkLocalFiles(dir, baseDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkLocalFiles(fullPath, baseDir)));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, fullPath).split(path.sep).join('/'));
    }
  }
  return results;
}

async function fetchJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'grupadotnet-f16-excalidraw-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
  }
  return res.json();
}

async function fetchText(url) {
  const headers = {
    'User-Agent': 'grupadotnet-f16-excalidraw-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
  }
  return res.text();
}

async function listRepoFiles() {
  if (DOCS_DIR) {
    const stat = await fs.stat(DOCS_DIR).catch(() => null);
    if (!stat?.isDirectory()) {
      throw new Error(`F16_DOCS_DIR does not exist: ${DOCS_DIR}`);
    }
    console.log(`[sync:f16] Reading diagrams from local checkout: ${DOCS_DIR}`);
    const files = await walkLocalFiles(DOCS_DIR);
    return {
      source: 'local',
      files,
      readFile: (repoPath) =>
        fs.readFile(path.join(DOCS_DIR, repoPath), 'utf8'),
    };
  }

  console.log(
    `[sync:f16] Fetching diagram tree from github.com/${REPO_OWNER}/${REPO_NAME}@${REPO_BRANCH}...`
  );
  const treeUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${encodeURIComponent(REPO_BRANCH)}?recursive=1`;
  const treeData = await fetchJson(treeUrl);
  const files = (treeData.tree || [])
    .filter((item) => item.type === 'blob' && typeof item.path === 'string')
    .map((item) => item.path);

  return {
    source: 'github',
    files,
    readFile: (repoPath) =>
      fetchText(`${GITHUB_RAW_BASE}/${encodeRepoPath(repoPath)}`),
  };
}

function parseObsidianExcalidraw(markdown, repoPath) {
  // Match ```compressed-json ... ``` block (Obsidian Excalidraw plugin format)
  const compressedMatch = markdown.match(
    /```compressed-json\s*\r?\n([\s\S]*?)```/i
  );
  if (compressedMatch) {
    const payload = compressedMatch[1].replace(/\s+/g, '');
    const decompressed = LZString.decompressFromBase64(payload);
    if (!decompressed) {
      throw new Error(`Failed to decompress compressed-json in ${repoPath}`);
    }
    return JSON.parse(decompressed);
  }

  // Fallback: uncompressed ```json ... ``` block
  const jsonMatch = markdown.match(/```json\s*\r?\n([\s\S]*?)```/i);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[1]);
  }

  throw new Error(
    `No compressed-json or json Excalidraw block found in ${repoPath}`
  );
}

function rewriteLink(rawLink, diagramLookup, fileLookup) {
  if (typeof rawLink !== 'string') return { link: rawLink, targetSlug: null };
  const trimmed = rawLink.trim();
  if (!trimmed) return { link: trimmed, targetSlug: null };

  // Already a standard web URL
  if (/^https?:\/\//i.test(trimmed)) {
    return { link: trimmed, targetSlug: null };
  }

  // Extract target from Obsidian wikilinks: [[Target]] or [[Target|Alias]] or [[Target#Heading]]
  let target = trimmed;
  const wikiMatch = trimmed.match(/^\[\[([\s\S]+?)\]\]$/);
  if (wikiMatch) {
    target = wikiMatch[1].split('|')[0].split('#')[0].trim();
  }

  const normalizedFull = normalizeLookupKey(target);
  const basename = normalizedFull.split('/').pop() || normalizedFull;
  const strippedFull = normalizeLookupKey(stripExcalidrawSuffix(target));
  const strippedBase = normalizeLookupKey(stripExcalidrawSuffix(basename));

  // 1. Check if it resolves to one of the synced Excalidraw diagrams
  const matchedSlug =
    diagramLookup.get(normalizedFull) ||
    diagramLookup.get(basename) ||
    diagramLookup.get(strippedFull) ||
    diagramLookup.get(strippedBase);

  if (matchedSlug) {
    return {
      link: `/projects/f16c-simulator?diagram=${encodeURIComponent(matchedSlug)}`,
      targetSlug: matchedSlug,
    };
  }

  // 2. Check if it resolves to another file in the repository (photos, notes, etc.)
  const matchedRepoPath =
    fileLookup.get(normalizedFull) ||
    fileLookup.get(basename) ||
    fileLookup.get(`${normalizedFull}.md`) ||
    fileLookup.get(`${basename}.md`);

  if (matchedRepoPath) {
    return {
      link: `${GITHUB_WEB_BASE}/${encodeRepoPath(matchedRepoPath)}`,
      targetSlug: null,
    };
  }

  return { link: trimmed, targetSlug: null };
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(runners);
  return results;
}

async function main() {
  const { files, readFile } = await listRepoFiles();

  // Build lookup of all files in repo (by full path & by basename) for photo/note link resolution
  const fileLookup = new Map();
  for (const repoPath of files) {
    const normFull = normalizeLookupKey(repoPath);
    const normBase = normFull.split('/').pop();
    fileLookup.set(normFull, repoPath);
    if (normBase && !fileLookup.has(normBase)) {
      fileLookup.set(normBase, repoPath);
    }
  }

  // Select all Excalidraw markdown diagrams under Excalidraw/
  const excalidrawPaths = files
    .filter((f) => f.startsWith('Excalidraw/') && /\.excalidraw\.md$/i.test(f))
    .sort((a, b) => a.localeCompare(b));

  if (excalidrawPaths.length === 0) {
    throw new Error('No Excalidraw/*.excalidraw.md files found in repository.');
  }

  // Prepare diagram metadata & lookup maps before rewriting links
  const diagramLookup = new Map();
  const usedSlugs = new Set();
  const entries = excalidrawPaths.map((repoPath) => {
    const filename = repoPath.split('/').pop() || repoPath;
    const title = stripExcalidrawSuffix(filename);
    const isOverview = !repoPath.startsWith('Excalidraw/Modules/');
    let slug = toSlug(title);
    if (usedSlugs.has(slug)) {
      slug = toSlug(stripExcalidrawSuffix(repoPath));
    }
    usedSlugs.add(slug);

    const candidates = [
      repoPath,
      filename,
      stripExcalidrawSuffix(repoPath),
      title,
      `${title}.excalidraw`,
      `${title}.excalidraw.md`,
      `Excalidraw/${title}.excalidraw`,
      `Excalidraw/Modules/${title}.excalidraw`,
    ];
    for (const candidate of candidates) {
      diagramLookup.set(normalizeLookupKey(candidate), slug);
    }

    return {
      slug,
      title,
      category: isOverview ? 'overview' : 'module',
      sourcePath: repoPath,
      githubUrl: `${GITHUB_WEB_BASE}/${encodeRepoPath(repoPath)}`,
      file: `${slug}.excalidraw.json`,
    };
  });

  // Clean output directory
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  let totalLinksRewritten = 0;
  let totalInternalLinks = 0;
  let totalExternalRepoLinks = 0;

  const manifestDiagrams = await runWithConcurrency(
    entries,
    6,
    async (entry) => {
      const markdown = await readFile(entry.sourcePath);
      const scene = parseObsidianExcalidraw(markdown, entry.sourcePath);

      const linkedSlugsSet = new Set();
      const elements = Array.isArray(scene.elements)
        ? scene.elements
            .filter((el) => el && !el.isDeleted)
            .map((el) => {
              if (!el.link) return el;
              const { link, targetSlug } = rewriteLink(
                el.link,
                diagramLookup,
                fileLookup
              );
              if (link !== el.link) {
                totalLinksRewritten++;
                if (targetSlug) {
                  totalInternalLinks++;
                  linkedSlugsSet.add(targetSlug);
                } else if (link.startsWith(GITHUB_WEB_BASE)) {
                  totalExternalRepoLinks++;
                }
              }
              return { ...el, link };
            })
        : [];

      // Remove collaborators from appState so Excalidraw initializes a fresh Map safely
      const appState =
        scene.appState && typeof scene.appState === 'object'
          ? { ...scene.appState }
          : {};
      delete appState.collaborators;

      const outputScene = {
        type: scene.type || 'excalidraw',
        version: scene.version || 2,
        source: entry.githubUrl,
        elements,
        appState,
        files: scene.files || {},
      };

      await fs.writeFile(
        path.join(OUT_DIR, entry.file),
        JSON.stringify(outputScene),
        'utf8'
      );

      return {
        ...entry,
        elementCount: elements.length,
        linkedSlugs: Array.from(linkedSlugsSet),
      };
    }
  );

  // Put overview diagram(s) first, then modules alphabetically
  manifestDiagrams.sort((a, b) => {
    if (a.category !== b.category) {
      return a.category === 'overview' ? -1 : 1;
    }
    return a.title.localeCompare(b.title);
  });

  const overviewEntry =
    manifestDiagrams.find((d) => d.category === 'overview') ||
    manifestDiagrams[0];

  const manifest = {
    generatedAt: new Date().toISOString(),
    repo: `${REPO_OWNER}/${REPO_NAME}`,
    branch: REPO_BRANCH,
    overviewSlug: overviewEntry.slug,
    diagrams: manifestDiagrams,
  };

  await fs.writeFile(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );

  console.log(
    `[sync:f16] Synced ${manifestDiagrams.length} diagrams to ${path.relative(ROOT_DIR, OUT_DIR)} (rewrote ${totalLinksRewritten} links: ${totalInternalLinks} internal diagrams, ${totalExternalRepoLinks} repo photos/docs).`
  );
}

main().catch((err) => {
  console.error('[sync:f16] Error:', err);
  process.exit(1);
});
