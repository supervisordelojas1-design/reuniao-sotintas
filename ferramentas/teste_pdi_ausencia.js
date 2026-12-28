/* node ferramentas/teste_pdi_ausencia.js — folga/férias no dia do PDI (os dois servidores têm de responder igual) */
const fs = require('fs'), vm = require('vm'), assert = require('assert'), R = __dirname + '/../', ler = f => fs.readFileSync(R + f, 'utf8');
const cfg = { ferias: [{ n: 'Ana Souza', i: '2026-12-21', f: '2027-01-07' }], banco: [{ n: 'Beto Lima', d: '2026-12-28' }], rem: [] };
const abas = { ESCALA: [['x'], ['013', '2026-12-28', JSON.stringify({ folga: { 'Caio Dias': 'seg', 'Ana Souza': 'qua', 'Davi Reis': 'ter', 'Beto Lima': 'qui' } })]], ESCALA_CFG: [['x'], ['013', JSON.stringify(cfg)]] };
const ss = { getSheetByName: n => abas[n] && { getLastRow: () => abas[n].length, getRange: () => ({ getValues: () => abas[n].slice(1) }) } };
const novo = (...fs_) => { const c = vm.createContext({ SpreadsheetApp: { getActive: () => ss, openById: () => ss }, Utilities: {}, RS_PDI_ID: 'x', Date, JSON }); fs_.forEach(f => vm.runInContext(f, c)); return c; };
const L = ler('escala-leitura.gs.txt'), nomes = L.slice(L.indexOf('function semAc_'), L.indexOf('/* linha do PDI semanal'));
const banco = novo(L, ler('pdi-ausencia.gs.txt')), pdi = novo(ler('escala.gs.txt'), nomes, ler('pdi-ausencia.gs.txt'));
for (const s of [banco, pdi]) {
  const a = (n, pz) => { const r = s.ausPdi_('013', n, '2026-12-28', pz); return r && r.txt; };
  assert.equal(a('ANA SOUZA', '2026-12-28 18:00'), 'Férias até 07/01');
  assert.equal(a('Beto Lima', '2026-12-28 18:00'), 'Banco de horas em 28/12');
  assert.equal(a('Caio Dias', '2026-12-28 18:00'), 'Folga em 28/12');
  assert.equal(a('Davi Reis', '2026-12-28 18:00'), null);          // folga na terça não justifica a segunda
  assert.equal(a('Caio Dias', '2026-12-29 18:00'), null);          // prazo estendido para dia trabalhado: volta a cobrar
  assert.equal(a('Ana Souza', '2027-01-05 18:00'), 'Férias até 07/01');
  assert.equal(a('Ana Souza', ''), 'Férias até 07/01');
  assert.equal(a('Zé Ninguém', '2026-12-28 18:00'), null);
  const p = s.ausProxChave_('013', '013-ana-souza', '2026-12-30');
  assert.deepEqual([p.p, p.d, p.txt], ['2026-12-30', '2027-01-08', 'Férias até 07/01']);
  assert.equal(s.ausProxChave_('013', '013-ana-souza', '2027-01-08'), null);
  assert.equal(s.ausProxChave_('013', '013-davi-reis', '2026-12-28'), null);
}
banco.rsSituacao_ = o => o.sit; banco.rsSitLider_ = o => o.sit;
const lin = (n, sit) => ({ loja: '013', vendedor: n, semana: '2026-12-28', dados: { prazo: '2026-12-28 18:00' }, sit });
assert.ok(banco.rsFora_(lin('Ana Souza', 'nao_feito'))); assert.equal(banco.rsFora_(lin('Ana Souza', 'respondido')), null); assert.equal(banco.rsFora_(lin('Davi Reis', 'nao_feito')), null);
assert.ok(banco.rsFora_({ loja: '013', gerente: 'Ana Souza', semana: '2026-12-28', dados: { prazoFeito: '2026-12-28 18:00' }, sit: 'aguardando' }));
banco.rsGerLinhas_ = () => [{ loja: '013', semana: '2026-12-28', gerente: 'Ana Souza' }, { loja: '014', semana: '2026-12-28', gerente: 'Davi Reis' }];
assert.equal(banco.ausGer_(lin('Davi Reis', 'aguardando')).txt, 'Férias até 07/01');
assert.equal(banco.ausGer_({ ...lin('Davi Reis', 'aguardando'), loja: '014' }), null);
assert.equal(banco.ausGer_({ ...lin('Davi Reis', 'aguardando'), semana: '2026-12-21' }), null);
console.log('ok');
