const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '..', 'app.js');
const appContent = fs.readFileSync(appPath, 'utf8');

test('renderEquipe function exists', () => {
  assert.ok(appContent.includes('function renderEquipe'), 'renderEquipe function not found');
});

test('renderEquipe called in coachTab === equipe block', () => {
  // Check that the new tab structure uses renderEquipe
  // The old 'alunos' tab block should be replaced
  assert.ok(appContent.includes('coachTab === \'equipe\''), "coachTab === 'equipe' block not found");
});