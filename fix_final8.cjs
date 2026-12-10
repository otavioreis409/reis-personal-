const fs = require('fs');
let content = fs.readFileSync('app.js', 'utf8');

// Use regex to find and replace the function
const oldPattern = /function viewA\(\) \{\r\n  view\(\);\r\n  inicializarNotificacoes\(\);\r\n renderChatAluno\(\);\r\nrenderRankingAluno\(\);/;
const newFunc = 'function viewA() {\r\n  document.body.classList.remove("is-coach");\r\n  inicializarNotificacoes();\r\n renderChatAluno();\r\nrenderRankingAluno();';

if (oldPattern.test(content)) {
  content = content.replace(oldPattern, newFunc);
  fs.writeFileSync('app.js', content, 'utf8');
  fs.writeFileSync('result.txt', 'Fixed with regex!');
} else {
  fs.writeFileSync('result.txt', 'Not found with regex');
}