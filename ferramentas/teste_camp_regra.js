/* node ferramentas/teste_camp_regra.js — confere o motor da campanha por regra */
var assert = require('assert'), fs = require('fs'), path = require('path'), CR = require('../st-camp-regra.js');
var html = fs.readFileSync(path.join(__dirname, '../campanhas.html'), 'utf8');
/* usa o motor E de verdade, recortado da tela */
var bloco = html.slice(html.indexOf('var PIX_PADRAO='), html.indexOf('window.__E=E;'));
var ctx = new Function('isNum', 'norm', 'brl', 'cod3', bloco + ';return {E:E,PIX:PIX_PADRAO};')(
  function (v) { return typeof v === 'number' && !isNaN(v); }, String, String, function (f) { var m = String(f || '').match(/^\s*(\d+)/); return m ? ('00' + m[1]).slice(-3) : ''; });
var cab = ['Filial', 'Vendedor', '$ Meta', '$ Faturado', '% Alc. Meta', 'x', 'y', '$ Med. 90 dias', '% Desconto', 'Clientes novos CNPJ'];
var rows = [cab, ['002 - A', 'Total', 200000, 180000, .9, 0, 0, 190000, .1, 5],
  [null, '10 - ANA - 3', 100000, 90000, .9, 0, 0, 90000, .05, 3], [null, '11 - BIA', 100000, 89999, .89, 0, 0, 90000, .2, 1],
  [null, '12 - AUXILIAR', 1, 500, 1, 0, 0, 100, 0, 0], ['Filtros aplicados: sk_data é igual a ou está antes de 19/12/2026']];
var base = { '10 - ANA - 3': { m: 100000 }, '11 - BIA': { m: 100000 } };
var ind = CR.ler(rows, ctx.E, ctx.PIX.regua, base), sup = function () { return 'S'; };
assert.equal(ind.vend.length, 2); assert.equal(ind.lojas.length, 1); assert.equal(ind.ate, '2026-12-19');
/* Pix Turbinado: 90% até 19/12 → 50% do Pix ganho */
var t = CR.normalizar({ modelo: 'regra', publico: 'vendedor', prazo: '2026-12-19', condicoes: [{ metrica: 'pct_meta', op: 'min', valor: 90 }], premios: [{ tipo: 'pct_pix', valor: 50 }] }, ctx.PIX);
assert(t.ok); var r = CR.calcular(t.param, ind, { '10': 235, '11': 400 }, sup);
assert.equal(r[0].valor, 117.5); assert.equal(r[1].valor, 0); assert.equal(r[1].ok, false);
assert.equal(CR.chave('10 - ANA - 4'), CR.chave('10 - ANA - 3'));
assert.deepEqual(CR.semanasAte(['01 a 05', '07 a 12', '14 a 19', '21 a 26', '28 a 31'], '2026-12', '2026-12-19'), [1, 2, 3]);
/* loja + desconto máximo + faixas + ranking */
var l = CR.normalizar({ publico: 'loja', condicoes: [{ metrica: 'pct_desconto', op: 'max', valor: 10 }], premios: [{ tipo: 'faixas', metrica: 'pct_meta', faixas: [{ min: 100, valor: 800 }, { min: 90, valor: 500 }] }, { tipo: 'fixo', valor: 50 }] }, ctx.PIX);
assert.equal(CR.calcular(l.param, ind, null, sup)[0].valor, 550);
var k = CR.normalizar({ condicoes: [], premios: [{ tipo: 'ranking', metrica: 'novos_cnpj', valores: [300] }] }, ctx.PIX);
assert.deepEqual(CR.calcular(k.param, ind, null, sup).map(function (x) { return x.valor; }), [300, 0]);
/* lixo da IA não vira regra */
var x = CR.normalizar({ condicoes: [{ metrica: 'constructor', valor: 1 }, { metrica: 'pct_meta', valor: null }], premios: [{ tipo: 'viagem' }, { tipo: 'fixo', valor: null }], prazo: '2026-02-31' }, ctx.PIX);
assert.equal(x.ok, false); assert.equal(x.fora.length, 4); assert.equal(x.param.prazo, '');
/* Pix: só muda o que o texto mudou */
var p = CR.normalizar({ modelo: 'pix', pix: { pct: [null, 35], bonus: { 1: [50, null, null, null, null] } } }, ctx.PIX);
assert.equal(p.param.semanas[1].pct, .35); assert.equal(p.param.semanas[0].pct, .25); assert.deepEqual(p.param.bonus[1], [50, 95, 140, 185, 220]);
assert.equal(p.ok, true);
var dob = CR.normalizar({ modelo: 'pix', pix: { pct: [], bonus: { 4: ['dobrado', 'dobrado', 1, 1, 1] } } }, ctx.PIX);
assert.equal(dob.ok, false); assert.equal(dob.duvidas.length, 1);
assert.equal(CR.normalizar({ modelo: 'pix' }, ctx.PIX).ok, false);
/* arquivo com filtro de período: meta reduzida volta ao valor cheio pela base do mês */
var corte = rows.map(function (r) { r = r.slice(); if (typeof r[2] === 'number') r[2] *= .6458; return r; });
corte[corte.length - 1] = ['Filtros aplicados: sk_data está antes de 20/12/2026'];
assert.throws(function () { CR.ler(corte, ctx.E, ctx.PIX.regua); }, /filtro de período/);
var c2 = CR.ler(corte, ctx.E, ctx.PIX.regua, base); assert.equal(c2.ate, '2026-12-19'); assert.equal(c2.prop, true);
assert.equal(Math.round(c2.vend[0].meta), 100000); assert.equal(Math.round(c2.lojas[0].meta), 200000);
assert.equal(CR.ler(rows, ctx.E, ctx.PIX.regua, base).prop, false);
assert.deepEqual(['852 - NELTON VELASCO - 28', 'A41 - FRANKLIN WILLIAN N1', '774 - LUCCAS BRAYAN N 1', '042 - CARLOS ALEXANDRE - N4 DOURADA', '784 - MURYLO\u00a0HENRIQUE N1', '278 - RODRIGO JOSÉ'].map(CR.nome), ['NELTON VELASCO', 'FRANKLIN WILLIAN', 'LUCCAS BRAYAN', 'CARLOS ALEXANDRE', 'MURYLO HENRIQUE', 'RODRIGO JOSÉ']);
var g = CR.porSupervisor([{ sup: 'A', at: .9, valor: 10 }, { sup: 'B', at: 1, valor: 30.5 }, { sup: 'A', at: 1.2, valor: 5 }, { sup: 'A', at: 2, valor: 0 }]);
assert.deepEqual(g.map(function (s) { return [s.sup, s.total, s.L.length, s.L[0].at]; }), [['B', 30.5, 1, 1], ['A', 15, 2, 1.2]]);
/* arquivo real, se informado:  node … linhas.json */
if (process.argv[2]) { var real = CR.ler(JSON.parse(fs.readFileSync(process.argv[2])), ctx.E, ctx.PIX.regua, process.argv[3] && ctx.E.baseMetas(ctx.E.parse(JSON.parse(fs.readFileSync(process.argv[3])))).vend); console.log('real', real.vend.length, 'vendedores', real.lojas.length, 'lojas', 'ate', real.ate, CR.calcular(t.param, real, {}, sup).filter(function (y) { return y.ok; }).length, 'com 90%'); }
console.log('motor ok');
