const fs = require('fs');
let content = fs.readFileSync('app.js', 'utf8');
const oldPattern = /function viewA\(\) \{\r\n  view\(\);\r\n  inicializarNotificacoes\(\);\r\n renderChatAluno\(\);\r\nrenderRankingAluno\(\);/;
const newFunc = 'function viewA() {\r\n  document.body.classList.remove("is-coach");\r\n  inicializarNotificacoes();\r\n renderChatAluno();\r\nrenderRankingAluno();';

const match = content.match(/function viewA\(\) \{\r\n  view\(\);\r\n  inicializarNotificacoes\(\);\r\n renderChatAluno\(\);\r\nrenderRankingAluno\(\);/);

fs.writeFileSync('debug_match.txt', 'Match: ' + (match ? 'YES' : 'NO') + '\nMatch: ' + JSON.stringify(match?.[0] || 'null'));

if (match) {
  content = content.replace(/function viewA\(\) \{\r\n  view\(\);\r\n  inicializarNotificacoes\(\);\r\n renderChatAluno\(\);\r\nrenderRankingAluno\(\);/, 'function viewA() {\r\n  document.body.classList.remove("is-coach");\r\n  inicializarNotificacoes();\r\n renderChatAluno();\r\nrenderRankingAluno();');
  fs.writeFileSync('app.js', content, 'utf8');
  fs.writeFileSync('result.txt', 'Fixed with regex!');
} else {
  fs.writeFileSync('result.txt', 'Not found with regex');
}