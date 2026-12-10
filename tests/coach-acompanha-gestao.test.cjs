const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '..', 'app.js');
const appContent = fs.readFileSync(appPath, 'utf8');

test('renderAcompanha function exists', () => {
  assert.ok(appContent.includes('function renderAcompanha'), 'renderAcompanha function not found');
});

test('renderAcompanha has correct signature', () => {
  assert.ok(appContent.includes('function renderAcompanha(ids, mesAtual, hojeStr, prioridades, totalAlunos, mediaAderencia, treinouHoje)'), 'renderAcompanha signature mismatch');
});

test('renderAcompanha returns HTML with KPIs', () => {
  assert.ok(appContent.includes('dashboard-kpi-grid'), 'KPI grid not found in renderAcompanha');
  assert.ok(appContent.includes('Alunos ativos'), 'Alunos ativos KPI not found');
  assert.ok(appContent.includes('Treinou hoje'), 'Treinou hoje KPI not found');
  assert.ok(appContent.includes('Adesao media'), 'Adesao media KPI not found');
  assert.ok(appContent.includes('Para acompanhar'), 'Para acompanhar KPI not found');
});

test('renderEquipe has no pendency panel', () => {
  assert.ok(!appContent.includes('coach-priority-panel'), 'Pendency panel should be removed from the coach screen');
  assert.ok(!appContent.includes('coach-priority-filters'), 'Priority filters should be removed');
  assert.ok(!appContent.includes('data-c="filterPriority"'), 'filterPriority buttons should be removed');
  assert.ok(!appContent.includes('Nenhuma pendencia no momento'), 'Empty pendency message should be removed');
});

test('renderAcompanha includes progressao panel', () => {
  assert.ok(appContent.includes('renderCoachProgressionPanel()'), 'renderCoachProgressionPanel call not found in renderAcompanha');
});

test('renderAcompanha includes ranking', () => {
  assert.ok(appContent.includes('htmlRankingCoach()'), 'htmlRankingCoach call not found in renderAcompanha');
});

test('renderAcompanha includes comparativo panel', () => {
  assert.ok(appContent.includes('coach-comparativo-panel'), 'Comparativo panel not found');
  assert.ok(appContent.includes('Selecione um aluno no perfil'), 'Comparativo placeholder not found');
});

test('renderGestao function exists', () => {
  assert.ok(appContent.includes('function renderGestao'), 'renderGestao function not found');
});

test('renderGestao has correct signature', () => {
  assert.ok(appContent.includes('function renderGestao(ids, mesAtual, receitaRecebidaTotal, receitaEsperadaTotal, pendenciasCount, ultBkGlobal, hojeStr)'), 'renderGestao signature mismatch');
});

test('renderGestao includes financeiro section', () => {
  assert.ok(appContent.includes('<h3>Financeiro</h3>'), 'Financeiro section not found');
  assert.ok(appContent.includes('coach-finance-summary'), 'Finance summary not found');
  assert.ok(appContent.includes('coach-finance-table'), 'Finance table not found');
});

test('renderGestao includes dados section', () => {
  assert.ok(appContent.includes('<h3>Dados e seguranca</h3>'), 'Dados section not found');
  assert.ok(appContent.includes('baixarBackup'), 'Backup button not found');
  assert.ok(appContent.includes('exportarDadosCSV'), 'Export CSV button not found');
});

test('renderGestao includes config placeholder', () => {
  assert.ok(appContent.includes('<h3>Configuracoes</h3>'), 'Config section not found');
  assert.ok(appContent.includes('Em breve'), 'Config placeholder not found');
});

test('viewC uses renderAcompanha for coachTab === acompanha', () => {
  assert.ok(appContent.includes("coachTab === 'acompanha'"), "coachTab === 'acompanha' block not found");
  assert.ok(appContent.includes('renderAcompanha(ids, mesAtual, hojeStr, prioridades, totalAlunos, mediaAderencia, treinouHoje)'), 'renderAcompanha call not found in viewC');
});

test('viewC uses renderGestao for coachTab === gestao', () => {
  assert.ok(appContent.includes("coachTab === 'gestao'"), "coachTab === 'gestao' block not found");
  assert.ok(appContent.includes('renderGestao(ids, mesAtual, receitaRecebidaTotal, receitaEsperadaTotal, pendenciasCount, ultBkGlobal, hojeStr)'), 'renderGestao call not found in viewC');
});

test('old financeiro block removed from viewC', () => {
  // The old inline financeiro block should be gone
  const financeiroBlock = appContent.indexOf("coachTab === 'financeiro'");
  if (financeiroBlock >= 0) {
    // Check if it's the new one in renderGestao or old one in viewC
    const viewCStart = appContent.indexOf('function viewC(){');
    const viewCEnd = appContent.indexOf('function ', viewCStart + 1);
    const viewCContent = appContent.slice(viewCStart, viewCEnd);
    // The old inline block should not be in viewC
    assert.ok(!viewCContent.includes("coachTab === 'financeiro'") || viewCContent.indexOf("coachTab === 'financeiro'") > viewCContent.indexOf('renderGestao'), 'Old financeiro block still in viewC');
  }
});

test('old dados block removed from viewC', () => {
  const viewCStart = appContent.indexOf('function viewC(){');
  const viewCEnd = appContent.indexOf('function ', viewCStart + 1);
  const viewCContent = appContent.slice(viewCStart, viewCEnd);
  // The old inline dados block should not be in viewC
  const dadosInViewC = viewCContent.indexOf("coachTab === 'dados'");
  if (dadosInViewC >= 0) {
    // Should only be in renderGestao now
    assert.ok(viewCContent.indexOf("coachTab === 'dados'") > viewCContent.indexOf('renderGestao'), 'Old dados block still in viewC');
  }
});

test('old ranking block removed from viewC', () => {
  const viewCStart = appContent.indexOf('function viewC(){');
  const viewCEnd = appContent.indexOf('function ', viewCStart + 1);
  const viewCContent = appContent.slice(viewCStart, viewCEnd);
  // The old inline ranking block should not be in viewC
  assert.ok(!viewCContent.includes("coachTab === 'ranking'"), 'Old ranking block still in viewC');
});

test('renderPrescricao still called in viewC', () => {
  const viewCStart = appContent.indexOf('function viewC(){');
  const viewCEnd = appContent.indexOf('function ', viewCStart + 1);
  const viewCContent = appContent.slice(viewCStart, viewCEnd);
  assert.ok(viewCContent.includes('renderPrescricao()'), 'renderPrescricao call missing from viewC');
});

test('renderEquipe still called for coachTab === equipe', () => {
  const viewCStart = appContent.indexOf('function viewC(){');
  const viewCEnd = appContent.indexOf('function ', viewCStart + 1);
  const viewCContent = appContent.slice(viewCStart, viewCEnd);
  assert.ok(viewCContent.includes("coachTab === 'equipe'"), "coachTab === 'equipe' block missing");
  assert.ok(viewCContent.includes('renderEquipe'), 'renderEquipe call missing from viewC');
});