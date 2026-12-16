import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function assertSafeRelativePath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0 || relativePath.includes('\\') || relativePath.includes('\0')) throw new Error(`Unsafe manifest path: ${JSON.stringify(relativePath)}`);
  if (relativePath.startsWith('/') || /^[a-zA-Z]:/.test(relativePath)) throw new Error(`Unsafe manifest path: ${relativePath}`);
  if (relativePath.split('/').some((part) => part === '' || part === '.' || part === '..')) throw new Error(`Unsafe manifest path: ${relativePath}`);
}

async function listSourceFiles(sourceRoot) {
  const files = [];
  async function visit(directory, prefix = '') {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error(`Symlinks are not allowed in approved source: ${relative}`);
      if (entry.isDirectory()) await visit(path.join(directory, entry.name), relative);
      else if (entry.isFile()) files.push(relative);
      else throw new Error(`Unsupported filesystem entry in approved source: ${relative}`);
    }
  }
  await visit(sourceRoot);
  return files;
}

export async function build(root = DEFAULT_ROOT) {
  root = path.resolve(root);
  const sourceRoot = path.join(root, 'site');
  const manifestPath = path.join(root, 'release', 'approved-main.json');
  const outputPath = path.join(root, 'dist');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  if (!manifest || typeof manifest.files !== 'object' || Array.isArray(manifest.files) || Object.keys(manifest.files).length === 0) throw new Error('Approved manifest must contain a non-empty files object');
  const declared = Object.keys(manifest.files);
  for (const relativePath of declared) assertSafeRelativePath(relativePath);
  const actual = await listSourceFiles(sourceRoot);
  const declaredSorted = [...declared].sort();
  const actualSorted = [...actual].sort();
  const missing = declaredSorted.filter((file) => !actualSorted.includes(file));
  const extra = actualSorted.filter((file) => !declaredSorted.includes(file));
  if (missing.length || extra.length) throw new Error(`Approved source file set mismatch; missing: ${missing.join(', ') || '(none)'}; extra: ${extra.join(', ') || '(none)'}`);
  const verified = [];
  for (const relativePath of declaredSorted) {
    const content = await fs.readFile(path.join(sourceRoot, ...relativePath.split('/')));
    const hash = createHash('sha256').update(content).digest('hex');
    if (hash !== manifest.files[relativePath]) throw new Error(`SHA-256 mismatch for ${relativePath}`);
    verified.push([relativePath, content]);
  }
  const stagingPath = `${outputPath}.approved-${process.pid}-${Date.now()}`;
  await fs.rm(stagingPath, { recursive: true, force: true });
  try {
    await fs.mkdir(stagingPath, { recursive: true });
    for (const [relativePath, content] of verified) {
      const destination = path.join(stagingPath, ...relativePath.split('/'));
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, content);
    }
    await fs.rm(outputPath, { recursive: true, force: true });
    await fs.rename(stagingPath, outputPath);
  } catch (error) {
    await fs.rm(stagingPath, { recursive: true, force: true });
    throw error;
  }
  return { outputPath, files: verified.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().then(({ outputPath, files }) => console.log(`Built ${files} approved files into ${outputPath}`))
    .catch((error) => { console.error(`Approved build failed: ${error.message}`); process.exitCode = 1; });
}
