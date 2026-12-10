const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '..', 'app.js');
const appContent = fs.readFileSync(appPath, 'utf8');
const layoutPath = path.join(__dirname, '..', 'layout-v2.css');
const layoutContent = fs.readFileSync(layoutPath, 'utf8');
const plannerContent = fs.readFileSync(path.join(__dirname, '..', 'training-planner.js'), 'utf8');
const estiloContent = fs.readFileSync(path.join(__dirname, '..', 'estilo.css'), 'utf8');

test('montagem complexa sugere exercicio do banco ao digitar', () => {
  assert.ok(plannerContent.includes('plan-ex-name'), 'campo de exercício da montagem complexa sem container de sugestão');
  assert.ok(plannerContent.includes("closest('[data-exercise-suggestion]')"), 'clique na sugestão não resolve o campo da montagem complexa');
  assert.ok(estiloContent.includes('.plan-ex-name{position:relative}'), 'container da sugestão na montagem complexa sem posicionamento');
});

test('montagem complexa tem cartão e grade de séries estilizados', () => {
  assert.ok(layoutContent.includes('.plan-ex-summary'), 'estilo do cabeçalho do exercício (montagem complexa) não encontrado');
  assert.ok(layoutContent.includes('.plan-series-row'), 'grade de séries (montagem complexa) não encontrada');
});

test('montagem de treino esconde a navegacao lateral para ampliar a visao', () => {
  assert.ok(appContent.includes('coach-planning'), 'layout do coach sem classe de montagem ampliada');
  assert.ok(layoutContent.includes('.coach-planning'), 'CSS da montagem ampliada não encontrado');
});

test('renderPrescricao function exists', () => {
  assert.ok(appContent.includes('function renderPrescricao'), 'renderPrescricao function not found');
});

test('renderPrescricao includes rascunho badge logic', () => {
  assert.ok(appContent.includes('edTpl || ed') && appContent.includes('Rascunho ativo'), 'Rascunho badge logic not found in renderPrescricao');
});

test('renderPrescricao calls planLibraryHTML', () => {
  assert.ok(appContent.includes('planLibraryHTML()'), 'planLibraryHTML call not found in renderPrescricao');
});

test('coachTab prescricao block calls renderPrescricao', () => {
  assert.ok(appContent.includes('h += renderPrescricao()'), 'renderPrescricao call not found in coach view');
});

test('atualizarTemplatesBusca called for prescricao tab', () => {
  assert.ok(appContent.includes("coachTab === 'prescricao' && !edTpl && !open") && appContent.includes('atualizarTemplatesBusca()'), 'atualizarTemplatesBusca condition not updated for prescricao tab');
});