const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');

const old1 = "  else if(['open','startFicha','modelForStudent'].includes(c)){\r\n   if(planState){planSaveDraft();planState=null;}\r\n   if(!D.perfis[id]) return;\r\n   if(!open && coachTab === 'alunos') alunosScroll = window.scrollY;\r\n   open = c === 'modelForStudent' ? null : id;\r\n   ed = edTpl = null;\r\n   alunoParaModelo = c === 'modelForStudent' ? id : null;\r\n   coachTab = alunoParaModelo ? 'treinos' : 'alunos';\r\n   profTab = b.dataset.profileTab || (c === 'startFicha' ? 'treinos' : 'resumo');\r\n   profHistLim = 5;\r\n   perfilMesOffset = 0;\r\n   if(c === 'startFicha') ed = {rid:null, tipo:'musculacao', n:'', diaSemana:'Segunda-feira', ex:[novoEx()]};";

const new1 = "  else if(['open','startFicha','modelForStudent'].includes(c)){\r\n   if(planState){planSaveDraft();planState=null;}\r\n   if(!D.perfis[id]) return;\r\n   if(!open && coachTab === 'equipe') alunosScroll = window.scrollY;\r\n   open = c === 'modelForStudent' ? null : id;\r\n   ed = edTpl = null;\r\n   alunoParaModelo = c === 'modelForStudent' ? id : null;\r\n   coachTab = alunoParaModelo ? 'prescricao' : 'equipe';\r\n   profTab = b.dataset.profileTab || (c === 'startFicha' ? 'treinos' : 'resumo');\r\n   profHistLim = 5;\r\n   perfilMesOffset = 0;\r\n   if(c === 'startFicha') ed = {rid:null, tipo:'musculacao', n:'', diaSemana:'Segunda-feira', ex:[novoEx()]};";

const old2 = "  else if(c==='back'){\r\n   setCoachTab('alunos');\r\n   $('buscaAlunosInput')?.focus({preventScroll:true});\r\n   return;\r\n  }";

const new2 = "  else if(c==='back'){\r\n   setCoachTab('equipe');\r\n   $('buscaAlunosInput')?.focus({preventScroll:true});\r\n   return;\r\n  }";

let result = c.replace(old1, new1);
result = result.replace(old2, new2);

fs.writeFileSync(path, result);
console.log('Done:', result === c ? 'NO CHANGE' : 'CHANGED');