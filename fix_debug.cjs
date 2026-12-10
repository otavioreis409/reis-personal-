const fs = require('fs');
let content = fs.readFileSync('app.js', 'utf8');
const oldFunc = 'function viewA() {' + '\r\n' + '  view();' + '\r\n' + '  inicializarNotificacoes();' + '\r\n' + ' renderChatAluno();' + '\r\n' + '  renderRankingAluno();';
const newFunc = 'function viewA() {' + '\r\n' + '  document.body.classList.remove("is-coach");' + '\r\n' + '  inicializarNotificacoes();' + '\r\n' + ' renderChatAluno();' + '\r\n' + '  renderRankingAluno();';

fs.writeFileSync('debug.txt', 'OldFunc: ' + JSON.stringify(oldFunc) + '\n\n');

if (content.includes(oldFunc)) {
  content = content.replace(oldFunc, newFunc);
  fs.writeFileSync('app.js', content, 'utf8');
  fs.writeFileSync('result.txt', 'Fixed!');
} else {
  fs.writeFileSync('result.txt', 'Not found');
}