const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');

const startIdx = c.indexOf('function htmlListaAlunos(){');
const endIdx = c.indexOf('// === 3.1 & 3.2: Helpers para Dashboard "Meus Alunos" ===', startIdx);

if (startIdx >= 0 && endIdx >= 0) {
  const before = c.substring(0, startIdx);
  const after = c.substring(endIdx);
  const result = before + after;
  fs.writeFileSync(path, result);
  console.log('Done: CHANGED');
} else {
  console.log('Done: NO CHANGE - markers not found');
  console.log('startIdx:', startIdx);
  console.log('endIdx:', endIdx);
}