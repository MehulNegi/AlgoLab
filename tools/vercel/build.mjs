import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const buildRoot = join(root, '.build');
const version = '17.0.21.1.2';
// SHA-256 values come from the pinned Corretto release. macOS entries let
// developers rehearse this build with the same JDK release before uploading.
const archives = {
  'linux-x64': ['linux-x64', 'd8a350b5988f58e6186ddc1db584af170e9d56862816d4a578e9570d85307e2c'],
  'linux-arm64': [
    'linux-aarch64',
    'f58bea1d8fca5788081a438e46997af0fe62491ef29b6ba4d9258cbfe8eeb5bb',
  ],
  'darwin-x64': ['macosx-x64', '015521f588ea39cb595a05b8b40ae7151ee6b68ea56813f3011924e2e21cfcb0'],
  'darwin-arm64': [
    'macosx-aarch64',
    '111f743800958e4b013f46a53c7f86dd43a0815a0ca8407a52ed699d2d855b60',
  ],
};

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} failed (${result.status ?? result.signal}).`);
}

async function provisionJdk() {
  const platform = `${process.platform}-${process.arch}`;
  const archive = archives[platform];
  if (!archive)
    throw new Error(
      `No pinned Corretto archive for ${platform}. Use npm run build with JDK 17+ locally.`,
    );
  const [target, expectedSha256] = archive;
  const installation = join(buildRoot, `corretto-${version}-${target}`);
  const javaHome =
    process.platform === 'darwin' ? join(installation, 'Contents', 'Home') : installation;
  if (existsSync(join(javaHome, 'bin', 'java')) && existsSync(join(javaHome, 'bin', 'javac'))) {
    return javaHome;
  }

  await mkdir(buildRoot, { recursive: true });
  const stage = await mkdtemp(join(buildRoot, 'corretto-download-'));
  try {
    const filename = `amazon-corretto-${version}-${target}.tar.gz`;
    const archivePath = join(stage, filename);
    const unpacked = join(stage, 'jdk');
    console.log(`Downloading Amazon Corretto ${version} (${target}).`);
    const response = await fetch(
      `https://corretto.aws/downloads/resources/${version}/${filename}`,
      { signal: AbortSignal.timeout(180_000) },
    );
    if (!response.ok || !response.body) {
      throw new Error(`Corretto download failed (HTTP ${response.status}).`);
    }
    await pipeline(response.body, createWriteStream(archivePath));

    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archivePath)) hash.update(chunk);
    if (hash.digest('hex') !== expectedSha256) {
      throw new Error(`Corretto archive failed SHA-256 verification: ${filename}.`);
    }

    await mkdir(unpacked);
    run('tar', ['-xzf', archivePath, '--strip-components=1', '-C', unpacked]);
    const stagedHome =
      process.platform === 'darwin' ? join(unpacked, 'Contents', 'Home') : unpacked;
    if (
      !existsSync(join(stagedHome, 'bin', 'java')) ||
      !existsSync(join(stagedHome, 'bin', 'javac'))
    ) {
      throw new Error(`Corretto archive did not contain the expected JDK layout: ${filename}.`);
    }
    await rename(unpacked, installation);
    return javaHome;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

try {
  const javaHome = await provisionJdk();
  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    PATH: [join(javaHome, 'bin'), process.env.PATH].filter(Boolean).join(delimiter),
  };
  console.log(`Building AlgoLab with Node ${process.version} and Amazon Corretto ${version}.`);
  run(join(javaHome, 'bin', 'java'), ['-version'], env);
  run(join(javaHome, 'bin', 'javac'), ['-version'], env);
  run('npm', ['run', 'build'], env);
} catch (error) {
  console.error('AlgoLab Vercel build failed:', error.message);
  process.exitCode = 1;
}
