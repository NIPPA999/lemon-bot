'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function collectJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'auth_info') continue;
      collectJsFiles(full, out);
    } else if (entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

const root = process.cwd();
const files = collectJsFiles(path.join(root, 'src'));
let failed = 0;

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    console.log(`OK  ${path.relative(root, file)}`);
  } catch (err) {
    failed += 1;
    console.error(`ERR ${path.relative(root, file)}\n${err.stderr?.toString() || err.message}`);
  }
}

if (failed > 0) {
  console.error(`\nSyntax check failed for ${failed} file(s).`);
  process.exit(1);
}
console.log(`\nAll ${files.length} JS files passed syntax check.`);
