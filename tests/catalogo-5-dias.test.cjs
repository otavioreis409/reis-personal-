const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const catalogPath = path.resolve(__dirname, '..', 'catalogo-treinos.js');
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(catalogPath, 'utf8'), context);
const catalog = context.window.CATALOGO_TREINOS_PRONTOS;

test('catálogo oferece duas divisões de referência para cinco dias', () => {
  const models = catalog.filter(model => model.dias === 5);
  assert.deepEqual(Array.from(models, model => model.id), [
    'ppl-superior-inferior-5x',
    'grupamentos-5x'
  ]);

  for (const model of models) {
    assert.equal(model.rotinas.length, 5, `${model.id} deve conter cinco sessões`);
    assert.ok(model.rotinas.every(session => session.exercicios.length > 0));
  }
});
