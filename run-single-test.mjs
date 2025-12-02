import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function runTest() {
  try {
    console.log('Running property test for onTransactionAdded...\n');
    
    const { stdout, stderr } = await execAsync(
      'npx vitest run agent/hooks/onTransactionAdded.property.test.ts --reporter=verbose',
      { 
        timeout: 60000,
        env: { ...process.env, CI: 'true' }
      }
    );
    
    console.log(stdout);
    if (stderr) console.error(stderr);
    
    process.exit(0);
  } catch (error) {
    console.error('Test execution failed:');
    console.error(error.stdout || error.message);
    process.exit(1);
  }
}

runTest();
