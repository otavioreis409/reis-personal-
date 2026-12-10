const fs = require('fs');
let content = fs.readFileSync('app.js', 'utf8');
const oldFunc = 'function viewA() {' + '\r\n' + '  view();' + '\r\n' + '  inicializarNotificacoes();' + '\r\n' + ' renderChatAluno();' + '\r\n' + '  renderRankingAluno();';
const newFunc = 'function viewA() {' + '\r\n' + '  document.body.classList.remove("is-coach");' + '\r\n' + '  inicializarNotificacoes();' + '\r\n' + ' renderChatAluno();' + '\r\n' + '  renderRankingAluno();';

if (content.includes(oldFunc)) {
  content = content.replace(oldFunc, newFunc);
  fs.writeFileSync('app.js', content, 'utf8');
  console.log('Fixed!');
} else {
  console.log('Not found - debugging...');
  const idx = content.indexOf('function viewA() {');
  const slice = content.slice(idx, idx + 105);
  console.log('Slice:', JSON.stringify(slice));
  console.log('Expected:', JSON.stringify('function viewA() {' + '\r\n' + '  view();' + '\r\n' + '  inicializarNotificacoes();' + '\r\n' + ' renderChatAluno();' + '\r\n' + '  renderRankingAluno();'));
}