// node ferramentas/teste_st_equipe.js — regra "vendedor ativo = meta lançada no mês" (10/12/2026)
const assert = require('assert'), E = require('../st-equipe.js');
const base = { '004': [
  { id: 'g', nome: 'François', cargo: 'Gerente' }, { id: 'a', nome: 'Mariana Santiago', cargo: 'Assistente' },
  { id: 'v1', nome: 'Victor Gabriel', cargo: 'Vendedor', pct: 1 }, { id: 'v2', nome: 'Vinícius Moreira', cargo: 'Vendedor', pct: .5 },
  { id: 'v3', nome: 'Arthur Alexandre', cargo: 'Vendedor' }],
  '013': [{ id: 'v1', nome: 'Marcus Paulo', cargo: 'Vendedor' }, { id: 'v2', nome: 'Luiz Mateus', cargo: 'Vendedor' }] };
const pes = [
  { nome: 'François', cargo: 'ger', lojas: ['004', '006'], ativo: true }, { nome: 'Mariana Santiago', cargo: 'asc', lojas: ['004'], ativo: true },
  { nome: 'Victor Gabriel', cargo: 'vend', lojas: ['004'], ativo: true }, { nome: 'Vinícius Moreira', cargo: 'vend', lojas: ['004'], ativo: true },
  { nome: 'Arthur Alexandre', cargo: 'vend', lojas: ['004'], ativo: true }, { nome: 'Fulano Arquivado', cargo: 'vend', lojas: ['004'], ativo: false },
  { nome: 'Marcus Paulo', cargo: 'vend', lojas: ['013'], ativo: true, apelidos: ['Marcos Paulo'] },
  { nome: 'Luiz Mateus', cargo: 'vend', lojas: ['013'], ativo: true, apelidos: ['Luiz Matheus'] }];
const r = E.mesclar(base, pes, { '004': ['Victor Gabriel', 'Arthur Alexandre', 'Thaisa Assusena', 'Fulano Arquivado'], '013': ['Marcos Paulo', 'Luiz Matheus'] });
const n = c => r.equipes[c].map(p => p.nome);
assert.deepStrictEqual(n('004'), ['François', 'Mariana Santiago', 'Victor Gabriel', 'Arthur Alexandre', 'Thaisa Assusena']);   // Vinícius sai, gerente e assistente ficam, arquivado não volta
assert.deepStrictEqual(n('013'), ['Marcus Paulo', 'Luiz Mateus']);                       // apelido do Cadastro casa
assert.ok(r.mudou.includes('004: saiu Vinícius Moreira (sem meta no mês)'));
assert.strictEqual(r.equipes['004'].find(p => p.nome === 'Thaisa Assusena').id !== 'v1', true);
// trava: metas com nomes que não casam não esvaziam a loja; sem metas, nada muda
assert.deepStrictEqual(E.mesclar(base, pes, { '004': ['X Y', 'Z W'] }).equipes['004'].length, 5);
assert.deepStrictEqual(E.mesclar(base, pes).equipes['004'].map(p => p.nome), ['François', 'Mariana Santiago', 'Victor Gabriel', 'Vinícius Moreira', 'Arthur Alexandre']);
// gerente com meta de vendedor (Carlos Alexandre, 023, dez/2026): continua gerente pelo Cadastro e não entra também como vendedor
const g = E.mesclar({ '023': [{ id: 'g', nome: 'Carlos Alexandre', cargo: 'Gerente' }, { id: 'v1', nome: 'Franklin Willian', cargo: 'Vendedor' }] },
  [{ nome: 'Carlos Alexandre', cargo: 'ger', lojas: ['023'], ativo: true }, { nome: 'Franklin Willian', cargo: 'vend', lojas: ['023'], ativo: true }],
  { '023': ['Franklin Willian', 'Carlos Alexandre'] }).equipes['023'];
assert.deepStrictEqual(g.map(p => p.nome + '/' + p.cargo), ['Carlos Alexandre/Gerente', 'Franklin Willian/Vendedor']);
console.log('ok');
// 15/12/2026: gerente de várias filiais entra na escala de todas, mesmo onde a base não o tinha
assert.deepStrictEqual(E.mesclar({ '006': [{ id: 'v1', nome: 'Beltrano Um', cargo: 'Vendedor' }] }, pes.concat([{ nome: 'Beltrano Um', cargo: 'vend', lojas: ['006'], ativo: true }])).equipes['006'].map(p => p.id + ' ' + p.nome), ['v1 Beltrano Um', 'g François']);
// 15/12/2026: grafia antiga × grafia do Autcom
[['Marcus Paulo', 'Marcos Paulo'], ['Luiz Mateus', 'Luiz Matheus'], ['Franklin Wiliam', 'Franklin Willian'], ['Gabriel William', 'Gabriel Willian'], ['Lucas Brayan', 'Luccas Brayan'], ['Mateus De Souza', 'Matheus de Souza'], ['Vitor Lar', 'Vitor Lahr'], ['Joana', 'Joana Carla'], ['João', 'Joao Rodrigues']].forEach(p => assert.ok(E.mesmo(p[0], p[1]), p.join(' × ')));
[['Pedro Ramos', 'Paulo Ramos'], ['Fernando Daniel', 'Fernanda Souza'], ['Thiago Leal', 'Thiago Gomes'], ['Ana Botelho', 'Ana Lemos'], ['Luciano Vale', 'Luciano Farias']].forEach(p => assert.ok(!E.mesmo(p[0], p[1]), p.join(' = ')));

/* 18/12/2026: loja 023 — 2 de 3 da base foram arquivados no Cadastro e entrou um vendedor novo: a trava não pode segurar a base */
{ const base = { '023': [{ id: 'g', nome: 'Carlos Alexandre', cargo: 'Gerente' }, { id: 'a', nome: 'Letícia Dias', cargo: 'Assistente' }, { id: 'v1', nome: 'Wellington Carvalho', cargo: 'Vendedor' }] };
  const pes = [{ nome: 'Carlos Alexandre', cargo: 'ger', ativo: true, lojas: ['023'] }, { nome: 'Franklin Willian', cargo: 'vend', ativo: true, lojas: ['023'] },
    { nome: 'Letícia Dias', cargo: 'asc', ativo: false, lojas: ['023'] }, { nome: 'Wellington Carvalho', cargo: 'vend', ativo: false, lojas: ['023'] }];
  assert.deepStrictEqual(E.mesclar(base, pes).equipes['023'].map(p => p.id + ':' + p.nome), ['g:Carlos Alexandre', 'v1:Franklin Willian']);
  /* sem os arquivados no Cadastro (nome que não casou), a trava continua valendo */
  assert.strictEqual(E.mesclar(base, pes.slice(0, 2)).equipes['023'].length, 3); }
console.log('trava x arquivados ok');
