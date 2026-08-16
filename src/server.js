import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createApp } from './app.js';
import { CallStore } from './store.js';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;
const dataFile = process.env.DATA_FILE || join(rootDir, 'data', 'calls.json');

const store = new CallStore(dataFile);
const app = createApp(store);

app.listen(port, () => {
  console.log(`pidkup-call listening on http://localhost:${port}`);
  console.log(`queue persisted to ${dataFile}`);
});
