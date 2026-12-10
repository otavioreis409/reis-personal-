const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');

const old = `function htmlListaAlunos(){
  const busca = norm(filtroAlunosBusca), hojeStr = hoje();
  const lista = Object.keys(D.perfis || {}).filter(u => norm(D.perfis[u].n).includes(busca))
    .map(u => ({u, pendencia:pendenciasAluno(u, hojeStr)[0]}))
    .filter(({u, pendencia}) => filtroAlunosStatus === 'atencao' ? Boolean(pendencia) :
      filtroAlunosStatus === 'semFicha' ? !rts(u).length : true)
    .sort((a,b) => Number(Boolean(b.pendencia)) - Number(Boolean(a.pendencia)) ||
      D.perfis[a.u].n.localeCompare(D.perfis[b.u].n,'pt-BR'));
  return lista.map(({u,pendencia}) => {
    const nome = D.perfis[u].n, ultima = hist(u)[0]?.d;
    const iniciais = nome.trim().split(/\\s+/).slice(0,2).map(p => p[0]).join('').toUpperCase();
    return \`<article class="coach-student-row coach-student-compact">
      <button class="coach-student-profile" data-c="open" data-id="${esc(u)}">
        <span class="coach-student-avatar" aria-hidden="true">${esc(iniciais)}</span>
        <span class="coach-student-info"><b>${esc(nome)}</b><small>${ultima ? 'Última sessão: '+esc(dt(ultima)) : 'Sem sessão registrada'}</small></span>
      </button>
      \${pendencia && pendencia.tipo !== 'semFicha' ? \`<button class="btn s g" data-c="open" data-id="${esc(u)}" data-profile-tab="${pendencia.aba}">${esc(pendencia.texto)}</button>\` : ''}
      \${!rts(u).length ? montarFichaHTML(u) : ''}
    </article>\`;
  }).join('') || '<p class="mu">Nenhum aluno encontrado com esses critérios.</p>';
}
function atualizarListaAlunos(){ $('listaAlunos').innerHTML = htmlListaAlunos(); }

// === 3.1 & 3.2: Helpers para Dashboard "Meus Alunos" ===`;

const newStr = `// === 3.1 & 3.2: Helpers para Dashboard "Meus Alunos" ===`;

const result = c.replace(old, newStr);
fs.writeFileSync(path, result);
console.log('Done:', result === c ? 'NO CHANGE' : 'CHANGED');