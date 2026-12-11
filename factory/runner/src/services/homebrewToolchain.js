import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const tools = JSON.parse(readFileSync(new URL('./homebrew-node.json', import.meta.url), 'utf8'));
export const toolchainFiles = [tools.node, tools.npm, tools.openssl, ...new Set(Object.values(tools.libraries))];

// dyld requests versioned aliases through Homebrew's opt symlinks. Supply only
// those aliases, in a runner-owned directory outside the writable workspace.
export function prepareToolchain(directory) {
  const bin = join(directory, 'bin');
  const lib = join(bin, 'lib');
  mkdirSync(lib, { recursive: true, mode: 0o700 });
  for (const [name, target] of Object.entries(tools.libraries)) symlinkSync(target, join(lib, name));
  writeFileSync(join(bin, 'node'), '#!/bin/sh\nexport DYLD_LIBRARY_PATH="${0%/*}/lib"\nexec ' + tools.node + ' "$@"\n', { mode: 0o500 });
  writeFileSync(join(bin, 'npm'), '#!/bin/sh\nexec "${0%/*}/node" ' + tools.npm + '/bin/npm-cli.js "$@"\n', { mode: 0o500 });
  return bin;
}
