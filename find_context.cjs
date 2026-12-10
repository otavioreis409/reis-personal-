const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');
const idx = c.indexOf("else if(['open','startFicha','modelForStudent'].includes(c))");
console.log('Index:', idx);
if (idx >= 0) console.log('Context:', JSON.stringify(c.substring(idx, idx + 500)));