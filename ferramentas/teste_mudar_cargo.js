/* node ferramentas/teste_mudar_cargo.js */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const cab = ['Nome', 'PIN', 'Papel', 'Escopo', 'Ativo', 'E-mail', 'Telefone', 'Agenda pública', 'Loja', 'Trocar PIN', 'Login AUTCOM'];
const D = [cab, ['Ana', '1', 'Coordenador'], ['Vitor Lahr', '2', 'Auxiliar de Loja', '', 'Sim', '', '', '', ''], ['Gil', '3', 'Gerente']], grav = [];
const c = vm.createContext({ json: o => o, codigoLojaGs: l => (String(l).match(/^\s*(\d+)/) || [])[1] || '', linhaUsuarioExata: (d, n) => d.findIndex(r => r[0].toLowerCase() === String(n).toLowerCase()),
  adminQuemPede_: d => d.pin === '1' ? { quem: 'Ana', dados: D, aba: { getRange: (l, col) => ({ setValue: v => grav.push([l, col, v]) }) } } : { erro: 'Login ou senha não conferem.' } });
vm.runInContext(fs.readFileSync(__dirname + '/../mudar-cargo.gs.txt', 'utf8'), c);
const f = o => c.mudarCargo({ eu: 'Ana', pinEu: '1', nome: 'Vitor Lahr', loja: '10 - Petrópolis 1', cargo: 'Vendedor', ...o });
for (const o of [{ pinEu: '9' }, { cargo: 'Coordenador' }, { cargo: 'Gerente' }, { loja: '' }, { nome: 'Gil' }, { nome: 'Ana' }, { nome: 'Nome' }, { nome: 'Fulano' }]) assert.equal(f(o).ok, false, JSON.stringify(o));
assert.deepEqual(grav, []);
assert.equal(f({}).ok, true); assert.deepEqual(grav, [[3, 3, 'Vendedor'], [3, 9, '10 - Petrópolis 1']]);
console.log('ok');
