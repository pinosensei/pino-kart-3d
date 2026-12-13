import './env.mjs';
import fs from 'fs';
if (process.env.LS_IN) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(process.env.LS_IN, 'utf8')))) localStorage.setItem(k, v);
