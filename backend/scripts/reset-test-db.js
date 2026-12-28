// Rolls the test database all the way back and forward again, proving every migration's `down`.
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const cli = path.resolve(__dirname, '../node_modules/sequelize-cli/lib/sequelize');
for (const command of ['db:migrate:undo:all', 'db:migrate', 'db:seed:all']) {
  execFileSync(process.execPath, [cli, command], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, NODE_ENV: 'test', DB_NAME: 'swasthik_test' },
    stdio: 'inherit',
  });
}
