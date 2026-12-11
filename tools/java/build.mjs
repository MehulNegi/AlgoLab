import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const buildRoot = join(root, '.build');
const mavenVersion = '3.9.12';
const distribution = `apache-maven-${mavenVersion}`;
const archive = `${distribution}-bin.tar.gz`;
const expectedHash =
  '0a1be79f02466533fc1a80abbef8796e4f737c46c6574ede5658b110899942a94db634477dfd3745501c80aef9aac0d4f841d38574373f7e2d24cce89d694f70';
const executable = process.platform === 'win32' ? 'mvn.cmd' : 'mvn';
const maven = join(buildRoot, distribution, 'bin', executable);
const generated = join(buildRoot, 'teavm', 'javascript');
const filename = 'algolab-java.mjs';

async function installMaven() {
  if (existsSync(maven)) return;
  const temporary = mkdtempSync(join(buildRoot, 'maven-download-'));
  try {
    const url = `https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/${mavenVersion}/${archive}`;
    console.log(`Downloading Maven ${mavenVersion} to the project build directory.`);
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`Maven download failed (HTTP ${response.status}).`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (createHash('sha512').update(bytes).digest('hex') !== expectedHash) {
      throw new Error('Maven distribution failed SHA-512 verification.');
    }
    const file = join(temporary, archive);
    writeFileSync(file, bytes);
    const unpack = spawnSync('tar', ['-xzf', file, '-C', temporary], { stdio: 'inherit' });
    if (unpack.status !== 0) throw new Error('Could not extract Maven. Install or expose tar.');
    renameSync(join(temporary, distribution), join(buildRoot, distribution));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

let stage;
try {
  mkdirSync(buildRoot, { recursive: true });
  mkdirSync(generated, { recursive: true });
  rmSync(join(generated, filename), { force: true });
  const java = spawnSync('javac', ['-version'], { encoding: 'utf8' });
  const version = Number(/javac (\d+)/.exec(java.stdout || java.stderr || '')?.[1]);
  if (!(version >= 17)) throw new Error('A JDK 17 or newer with javac on PATH is required.');
  await installMaven();
  const temporary = join(buildRoot, 'java-tmp');
  mkdirSync(temporary, { recursive: true });
  stage = mkdtempSync(join(buildRoot, 'java-compile-'));
  mkdirSync(join(stage, 'javascript'));
  const build = spawnSync(
    maven,
    [
      '-B',
      '-ntp',
      '-C',
      `-Djava.io.tmpdir=${temporary}`,
      '-Dorg.slf4j.simpleLogger.showDateTime=true',
      `-Dalgolab.build.directory=${stage}`,
      `-Dmaven.repo.local=${join(buildRoot, 'maven-repository')}`,
      '-f',
      join(root, 'tools', 'java', 'pom.xml'),
      'process-classes',
    ],
    { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' },
  );
  const compiled = join(stage, 'javascript', filename);
  if (build.status !== 0 || !existsSync(compiled)) {
    throw new Error('Maven or TeaVM failed to produce the Java browser module.', {
      cause: build.error,
    });
  }
  renameSync(compiled, join(generated, filename));
} catch (error) {
  console.error('AlgoLab Java build failed:', error);
  process.exitCode = 1;
} finally {
  if (stage) rmSync(stage, { recursive: true, force: true });
}
