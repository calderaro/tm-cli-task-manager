const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src', 'db', 'migrations');
const outDir = path.join(__dirname, '..', 'dist', 'db', 'migrations');
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(srcDir)) {
  if (!f.endsWith('.sql')) continue;
  fs.copyFileSync(path.join(srcDir, f), path.join(outDir, f));
}
