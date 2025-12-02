const { spawn } = require('child_process');

const vitest = spawn('npx', ['vitest', 'run', 'agent/hooks/onTransactionAdded.property.test.ts'], {
  stdio: 'inherit',
  shell: true
});

vitest.on('close', (code) => {
  process.exit(code);
});
