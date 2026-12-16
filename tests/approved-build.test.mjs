import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build } from '../scripts/build-approved.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'bebrand-approved-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'site'), { recursive: true });
  await mkdir(path.join(root, 'release'), { recursive: true });
  const body = Buffer.from([0, 1, 2, 10, 13, 255]);
  await mkdir(path.join(root, 'site', 'nested'), { recursive: true });
  await writeFile(path.join(root, 'site', 'nested', 'asset.bin'), body);
  const manifest = { files: { 'nested/asset.bin': createHash('sha256').update(body).digest('hex') } };
  await writeFile(path.join(root, 'release', 'approved-main.json'), JSON.stringify(manifest));
  return { root, manifest, body };
}

test('build writes exact verified bytes', async (t) => {
  const { root, body } = await fixture(t);
  const result = await build(root);
  assert.equal(result.files, 1);
  assert.deepEqual(await readFile(path.join(root, 'dist', 'nested', 'asset.bin')), body);
  assert.deepEqual(await readdir(path.join(root, 'dist')), ['nested']);
});

test('corrupt source fails without changing existing dist', async (t) => {
  const { root } = await fixture(t);
  const dist = path.join(root, 'dist');
  await mkdir(dist);
  await writeFile(path.join(dist, 'keep.txt'), 'prior output');
  await writeFile(path.join(root, 'site', 'nested', 'asset.bin'), 'corrupt');
  await assert.rejects(build(root), /SHA-256 mismatch/);
  assert.equal(await readFile(path.join(dist, 'keep.txt'), 'utf8'), 'prior output');
});

test('unlisted source files are rejected without changing existing dist', async (t) => {
  const { root } = await fixture(t);
  const dist = path.join(root, 'dist');
  await mkdir(dist);
  await writeFile(path.join(dist, 'keep.txt'), 'prior output');
  await writeFile(path.join(root, 'site', 'extra.txt'), 'extra');
  await assert.rejects(build(root), /extra: extra.txt/);
  assert.equal(await readFile(path.join(dist, 'keep.txt'), 'utf8'), 'prior output');
});

test('unsafe manifest paths are rejected without changing existing dist', async (t) => {
  const { root } = await fixture(t);
  const dist = path.join(root, 'dist');
  await mkdir(dist);
  await writeFile(path.join(dist, 'keep.txt'), 'prior output');
  const manifestPath = path.join(root, 'release', 'approved-main.json');
  await writeFile(manifestPath, JSON.stringify({ files: { '../escape.txt': '0'.repeat(64) } }));
  await assert.rejects(build(root), /Unsafe manifest path/);
  assert.equal(await readFile(path.join(dist, 'keep.txt'), 'utf8'), 'prior output');
});
