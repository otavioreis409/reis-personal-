const fs = require('fs');
let content = fs.readFileSync('app.js', 'utf8');
const lines = content.split('\r\n');
let found = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === 'function viewA() {' && lines[i+1]?.trim() === 'view();') {
    lines.splice(i+1, 0, '  document.body.classList.remove("is-coach");');
    fs.writeFileSync('app.js', lines.join('\r\n'), 'utf8');
    fs.writeFileSync('result.txt', 'Fixed by line insertion!');
    process.exit(0);
  }
}
fs.writeFileSync('result.txt', 'Pattern not found');