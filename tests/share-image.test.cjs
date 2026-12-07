const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const source = fs.readFileSync('app.js', 'utf8');
const start = source.indexOf('function destaquesImagemTreino(');
const end = source.indexOf('async function gerarImagemTreino(', start);
assert.ok(start >= 0 && end > start, 'share highlights helper must exist');
const context = vm.createContext({ String });
vm.runInContext(source.slice(start, end), context);

test('share image uses only recorded running results and caps them at three', () => {
  const picked = vm.runInContext(`destaquesImagemTreino([
    {n:'Aquecimento',real:'  '},{n:'Corrida leve',real:'5 km em 28 min'},
    {n:'Intervalos',real:'6 x 400 m'},{n:'Volta à calma',real:'12 min'},
    {n:'Extra',real:'2 km'}
  ], true).map(e=>e.n)`, context);
  assert.deepEqual(Array.from(picked), ['Corrida leve', 'Intervalos', 'Volta à calma']);
});

test('share image ranks completed lifts by recorded load and caps them at three', () => {
  const picked = vm.runInContext(`destaquesImagemTreino([
    {n:'Agachamento',nSer:3,max:100},{n:'Supino',nSer:4,max:80},
    {n:'Remada',nSer:0,max:120},{n:'Terra',nSer:2,max:140},
    {n:'Desenvolvimento',nSer:2,max:40}
  ], false).map(e=>e.n)`, context);
  assert.deepEqual(Array.from(picked), ['Terra', 'Agachamento', 'Supino']);
});
