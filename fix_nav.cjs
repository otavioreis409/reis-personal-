const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');
const old = "const navAtiva = open ? 'alunos' : coachTab;";
const newStr = "const navAtiva = open ? 'equipe' : coachTab;";
const result = c.replace(old, newStr);
fs.writeFileSync(path, result);
console.log('Done:', result === c ? 'NO CHANGE' : 'CHANGED');