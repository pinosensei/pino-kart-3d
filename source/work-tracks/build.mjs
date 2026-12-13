import fs from 'fs';
const src = fs.readFileSync(process.argv[2], 'utf8');
const m = src.match(/<script type="module">([\s\S]*?)<\/script>/);
let js = m[1].replace("from 'three';", "from './shim.mjs';").replace(/from 'three\/addons\/([^']+)'/g, "from 'three/examples/jsm/$1'");
fs.writeFileSync(process.argv[3], "import './env.mjs';\n" + js);
console.log('built', process.argv[3], js.length);
