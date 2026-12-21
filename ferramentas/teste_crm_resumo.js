// node ferramentas/teste_crm_resumo.js — contas da aba Resumo do CRM
const assert = require('assert'); globalThis.STEquipe = require('../st-equipe.js'); const R = require('../st-crm-resumo.js');
assert.deepStrictEqual(R.periodo('mes', '2026-12-21'), { a: ['2026-12-01', '2026-12-21'], b: ['2026-11-01', '2026-11-21'] });
assert.deepStrictEqual(R.periodo('mes', '2027-03-31').b, ['2027-02-01', '2027-02-28']);      // mês anterior mais curto
assert.deepStrictEqual(R.periodo('sem', '2026-12-20'), { a: ['2026-12-14', '2026-12-20'], b: ['2026-12-07', '2026-12-13'] });  // domingo fecha a semana
const reg = (em, por, x) => Object.assign({ id: em + por, em, por, loja: '002', tipo: 'orc', doc: '1', canal: 'Ligação', res: 'Falei com o cliente', status: 'neg', valor: 100 }, x);
const r = R.calc({ per: 'mes', hoje: '2026-12-21', dia: e => e.slice(0, 10), lojas: ['002', '004'],
  pessoas: [{ nome: 'Ana Souza', cargo: 'vend', ativo: true, lojas: ['002'], apelidos: ['Aninha Souza'] }, { nome: 'Zé Zero', cargo: 'vend', ativo: true, lojas: ['002'] }, { nome: 'Fora Já', cargo: 'vend', ativo: false, lojas: ['002'] }, { nome: 'Gil Gerente', cargo: 'ger', ativo: true, lojas: ['002'] }],
  regs: [reg('2026-12-02', 'ANA SOUZA'), reg('2026-12-03', 'Aninha Souza', { status: 'fechado' }), reg('2026-12-04', 'Ana Souza', { status: 'fechado' }), reg('2026-12-05', 'Gil Gerente', { status: 'validado' }),
    reg('2026-12-05', 'Gil Gerente', { tipo: 'cart', canal: 'WhatsApp' }), reg('2026-11-20', 'Ana Souza'), reg('2026-11-25', 'Ana Souza'), reg('2026-12-05', 'X', { loja: '999' })],
  pintores: [{ nome: 'P1', loja: '002', por: 'Ana Souza', criado: '2026-12-10', tel: '21', obras: [{}] }, { nome: 'P2', loja: '002', por: 'Ana Souza', criado: '2026-11-30' }, { nome: 'P3', loja: '002', por: 'Ana Souza' }, { nome: 'P4', loja: '002', por: 'Ana Souza', criado: '2026-12-10', arq: 1 }] });
const l = r.lojas[0], v = n => l.v.find(x => x.nome === n);
assert.strictEqual(l.cod, '002'); assert.strictEqual(r.lojas[1].a.n, 0);
assert.strictEqual(v('Ana Souza').a.n, 4); assert.strictEqual(v('Ana Souza').b.n, 1);        // validação, fora do trecho e loja de fora não contam
assert.strictEqual(v('Ana Souza').a.fech, 100);                                              // mesmo orçamento fechado 2x soma uma vez
assert.strictEqual(v('Ana Souza').pint, 3); assert.strictEqual(l.a.obra, 1); assert.strictEqual(v('Zé Zero').a.n, 0); assert.ok(!v('Fora Já')); assert.strictEqual(v('Gil Gerente').cargo, 'Gerente');
assert.strictEqual(r.rede.a.n, l.v.reduce((s, x) => s + x.a.n, 0)); assert.strictEqual(r.rede.a.n, Object.values(r.rede.a.t).reduce((s, x) => s + x, 0));
// filtro supervisor → gerente → vendedor
const o = { per: 'mes', hoje: '2026-12-21', dia: e => e.slice(0, 10), lojas: ['002', '004', '006'], mapa: { '002': { sup: 'Bruno', ger: 'Wanderson' }, '004': { sup: 'Ramon', ger: 'François' }, '006': { sup: 'Ramon', ger: 'François' } }, pessoas: [],
  regs: [reg('2026-12-02', 'Ana'), reg('2026-12-02', 'Bia', { loja: '004' }), reg('2026-12-03', 'Bia', { loja: '006' }), reg('2026-12-03', 'Caio', { loja: '006' })], pintores: [{ nome: 'P', loja: '006', por: 'Caio', criado: '2026-12-10' }] };
const f = (sup, ger, vend) => R.filtrar(o, { sup, ger, vend });
assert.strictEqual(f('', '', '').rede.a.n, 5); assert.strictEqual(f('RAMON', '', '').rede.a.n, 4);
assert.deepStrictEqual(f('RAMON', '', '').op.ger, [['FRANCOIS', 'François']]); assert.strictEqual(f('', 'FRANCOIS', '').lojas.length, 2);
const b = f('RAMON', '', 'BIA'); assert.strictEqual(b.rede.a.n, 2); assert.strictEqual(b.rede.pint, 0); assert.strictEqual(b.op.vend.length, 2); assert.ok(b.lojas.every(l => l.v.length === 1));
const c = f('', '', 'CAIO'); assert.strictEqual(c.lojas.length, 1); assert.strictEqual(c.rede.a.n, 2); assert.strictEqual(c.rede.pint, 1);
console.log('ok');
