const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Official release binary. The npm wrappers unzip it with a vulnerable adm-zip.
const version = '1.7.12';
const root = path.join(__dirname, '..');
const cache = path.join(root, '.cache');
const bin = path.join(cache, 'actionlint');

const arch = process.arch === 'x64' ? 'amd64' : process.arch;
const os = process.platform === 'darwin' ? 'darwin' : 'linux';
const asset = `actionlint_${version}_${os}_${arch}.tar.gz`;

// SHA-256 digests from the official v1.7.12 checksums file.
const checksums = {
  'actionlint_1.7.12_darwin_amd64.tar.gz':
    '5b44c3bc2255115c9b69e30efc0fecdf498fdb63c5d58e17084fd5f16324c644',
  'actionlint_1.7.12_darwin_arm64.tar.gz':
    'aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f',
  'actionlint_1.7.12_linux_386.tar.gz':
    '72a44b32c2d032700e6d0c23ca2f540b67519ec68db098ddfcfa96059e61f723',
  'actionlint_1.7.12_linux_amd64.tar.gz':
    '8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8',
  'actionlint_1.7.12_linux_arm64.tar.gz':
    '325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6',
  'actionlint_1.7.12_linux_armv6.tar.gz':
    'ae4a0a5227578e66f5d00ee02788d5c64fdae1fa6484ab88ceaeee9359c28fa4'
};

if (!fs.existsSync(bin)) {
  fs.mkdirSync(cache, { recursive: true });
  const expected = checksums[asset];
  if (!expected) {
    console.error(`No SHA-256 checksum is recorded for ${asset}.`);
    process.exit(1);
  }
  const url = `https://github.com/rhysd/actionlint/releases/download/v${version}/${asset}`;
  const tar = path.join(cache, asset);
  const download = spawnSync('curl', ['-fsSL', '-o', tar, url], { stdio: 'inherit' });
  if (download.status !== 0) process.exit(download.status || 1);
  const digest = crypto.createHash('sha256').update(fs.readFileSync(tar)).digest('hex');
  if (digest !== expected) {
    console.error(`actionlint checksum mismatch for ${asset}: got ${digest}`);
    process.exit(1);
  }
  const extracted = spawnSync('tar', ['-xzf', tar, '-C', cache, 'actionlint'], {
    stdio: 'inherit'
  });
  if (extracted.status !== 0) process.exit(extracted.status || 1);
  fs.chmodSync(bin, 0o755);
}

const result = spawnSync(bin, [], { cwd: root, stdio: 'inherit' });
process.exit(result.status || 0);
