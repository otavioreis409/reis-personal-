const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '..', 'app.js');
const appContent = fs.readFileSync(appPath, 'utf8');

test('navCoach array has 4 tabs with correct keys', () => {
  // Find the navCoach definition in renderCoachView
  const navCoachMatch = appContent.match(/const navCoach\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(navCoachMatch, 'navCoach array not found');
  
  const navCoachStr = navCoachMatch[1];
  // Check for the 4 expected tabs
  assert.ok(navCoachStr.includes("'equipe'"), "missing 'equipe' tab");
  assert.ok(navCoachStr.includes("'prescricao'"), "missing 'prescricao' tab");
  assert.ok(navCoachStr.includes("'acompanha'"), "missing 'acompanha' tab");
  assert.ok(navCoachStr.includes("'gestao'"), "missing 'gestao' tab");
  
  // Should NOT have old tabs
  assert.ok(!navCoachStr.includes("'inicio'"), "old 'inicio' tab still present");
  assert.ok(!navCoachStr.includes("'alunos'"), "old 'alunos' tab still present");
  assert.ok(!navCoachStr.includes("'treinos'"), "old 'treinos' tab still present");
  assert.ok(!navCoachStr.includes("'financeiro'"), "old 'financeiro' tab still present");
  assert.ok(!navCoachStr.includes("'ranking'"), "old 'ranking' tab still present");
  assert.ok(!navCoachStr.includes("'dados'"), "old 'dados' tab still present");
});

test('coachTab default is equipe', () => {
  // Find coachTab declaration
  const coachTabMatch = appContent.match(/let coachView\s*=\s*false,\s*coachTab\s*=\s*'([^']+)'/);
  assert.ok(coachTabMatch, 'coachTab declaration not found');
  assert.equal(coachTabMatch[1], 'equipe', `coachTab default is '${coachTabMatch[1]}', expected 'equipe'`);
});

test('setCoachTab function exists', () => {
  assert.ok(appContent.includes('function setCoachTab'), 'setCoachTab function not found');
});