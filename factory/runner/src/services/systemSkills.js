import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Hash entry types, names and contents, including empty directories. Never follow links.
export function treeDigest(path) {
  const stat = lstatSync(path);
  const hash = createHash('sha256');
  if (stat.isDirectory()) {
    hash.update('directory\0');
    for (const name of readdirSync(path).sort()) {
      hash.update(name).update('\0').update(treeDigest(join(path, name)));
    }
  } else if (stat.isFile() && stat.nlink === 1) {
    hash.update('file\0').update(readFileSync(path));
  } else {
    throw new Error('Unexpected skills entry');
  }
  return hash.digest('hex');
}
