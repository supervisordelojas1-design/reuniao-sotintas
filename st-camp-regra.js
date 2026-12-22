/* Campanhas · motor da campanha por regra (dez/2026)
   A IA só TRADUZ o texto do Bruno para estes campos; quem calcula e quem escreve a regra na tela é este arquivo.
   param = { publico:'vendedor'|'loja', inicio, prazo, condicoes:[{metrica,op,valor}], premios:[{tipo,...}] }
   Percentuais ficam em fração (0.9 = 90%). */
(function (g) {
  'use strict';
  /* métrica → [coluna do INDICADORES, rótulo, é percentual, é dinheiro] */
  var M = {
    pct_meta: [null, '% da meta do mês', 1, 0],
    faturado: ['$ Faturado', 'faturamento', 0, 1],
    fat_cnpj: ['$ Fat. CNPJ', 'faturamento CNPJ', 0, 1],
    pct_meta_cnpj: ['% Alc. Meta CNPJ', '% da meta CNPJ', 1, 0],
    novos_cnpj: ['Clientes novos CNPJ', 'clientes novos CNPJ', 0, 0],
    positivados_cnpj: ['Clientes positivados CNPJ', 'clientes positivados CNPJ', 0, 0],
    pct_positivados_cnpj: ['% Positivados CNPJ', '% de positivados CNPJ', 1, 0],
    pct_identificadas: ['% Identificadas', '% de vendas identificadas', 1, 0],
    itens_cpf: ['Itens CPF', 'itens por venda CPF', 0, 0],
    ticket_cpf: ['$ Ticket CPF', 'ticket médio CPF', 0, 1],
    pct_desconto: ['% Desconto', '% de desconto', 1, 0],
    pct_desconto_cpf: ['% Desconto CPF', '% de desconto CPF', 1, 0],
    pct_desconto_cnpj: ['% Desconto CNPJ', '% de desconto CNPJ', 1, 0]
  };
  var num = function (v) { return typeof v === 'number' && isFinite(v); };
  var paraNum = function (v) { if (num(v)) return v; if (typeof v !== 'string' || !/^\s*-?\d+(\.\d+)?\s*$/.test(v)) return NaN; return Number(v); };
  var brl = function (v) { return 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var pct = function (v) { return (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'; };
  var dBr = function (d) { return d ? d.split('-').reverse().join('/') : ''; };
  function mostra(k, v) { var m = M[k]; return !num(v) ? '—' : m[2] ? pct(v) : m[3] ? brl(v) : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }
  function dataOk(s) { s = String(s || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ''; var d = new Date(s + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : ''; }
  /* mesmo vendedor em arquivos diferentes: o código do Autcom vale mais que o nome (o sufixo de nível muda no meio do mês) */
  function chave(n) { var m = String(n || '').match(/^\s*([A-Za-z]?\d+)\s*-/); return m ? m[1].toUpperCase() : String(n || '').toUpperCase().replace(/\s+/g, ' ').trim(); }

  /* resposta da IA (percentual de 0 a 100) → campanha válida; o que não der para calcular vai para "fora", nunca é ignorado calado */
  function normalizar(o, pixPadrao) {
    o = o || {}; var fora = (o.fora || []).map(String), duvidas = (o.duvidas || []).map(String), nome = String(o.nome || '').trim().slice(0, 60);
    var L = function (x) { return Array.isArray(x) ? x : []; };
    if (o.modelo === 'pix') {
      var P = JSON.parse(JSON.stringify(pixPadrao)), x = o.pix || {};
      var ruim = 0, mudou = 0, por = function (v, bom, grava) { if (v == null || v === '') return; v = paraNum(v); if (bom(v)) { grava(v); mudou++; } else ruim++; };
      L(x.pct).slice(0, 5).forEach(function (v, i) { por(v, function (y) { return y > 0 && y <= 200; }, function (y) { P.semanas[i].pct = y / 100; }); });
      Object.keys(x.bonus || {}).forEach(function (n) { if (!P.bonus[n]) { ruim++; return; } L(x.bonus[n]).slice(0, 5).forEach(function (v, i) { por(v, function (y) { return y >= 0; }, function (y) { P.bonus[n][i] = y; }); }); });
      if (ruim) duvidas.push('Há percentual ou bônus de semana que não entendi. Escreva os valores em número.');
      if (!ruim && !mudou) duvidas.push('Não achei no texto o que muda em relação ao Pix Semanal.');
      if (L(o.premios).length) fora.push('Prêmio extra dentro do modelo Pix Semanal: crie uma campanha separada para ele.');
      return { tipo: 'pix', nome: nome, param: P, duvidas: duvidas, fora: fora, ok: !ruim && mudou > 0 };
    }
    var pub = o.publico === 'loja' ? 'loja' : 'vendedor', cond = [], pr = [];
    L(o.condicoes).forEach(function (c) {
      var m = c && Object.prototype.hasOwnProperty.call(M, c.metrica) && M[c.metrica], v = paraNum(c && c.valor);
      if (!m || !(v >= 0)) { fora.push('Condição que não sei calcular: ' + JSON.stringify(c)); return; }
      cond.push({ metrica: c.metrica, op: c.op === 'max' ? 'max' : 'min', valor: m[2] ? v / 100 : v });
    });
    L(o.premios).forEach(function (p) {
      p = p || {}; var v = paraNum(p.valor), r = null, met = Object.prototype.hasOwnProperty.call(M, p.metrica) ? p.metrica : 'pct_meta';
      if (p.tipo === 'fixo' && v > 0) r = { tipo: 'fixo', valor: v };
      else if (p.tipo === 'pct_pix' && v > 0 && pub === 'vendedor') r = { tipo: 'pct_pix', valor: v / 100 };
      else if (p.tipo === 'pct_faturado' && v > 0 && v <= 100) r = { tipo: 'pct_faturado', valor: v / 100 };
      else if (p.tipo === 'nivel' && pub === 'vendedor' && L(p.valores).length === 5 && p.valores.every(function (y) { return paraNum(y) >= 0; })) r = { tipo: 'nivel', valores: p.valores.map(paraNum) };
      else if (p.tipo === 'ranking' && L(p.valores).length && p.valores.every(function (y) { return paraNum(y) > 0; })) r = { tipo: 'ranking', metrica: met, valores: p.valores.map(paraNum).slice(0, 20) };
      else if (p.tipo === 'faixas') {
        var f = L(p.faixas).map(function (y) { return { min: paraNum(y && y.min) / (M[met][2] ? 100 : 1), valor: paraNum(y && y.valor) }; });
        if (f.length && f.every(function (y) { return y.min >= 0 && y.valor > 0; })) r = { tipo: 'faixas', metrica: met, faixas: f.sort(function (a, b) { return a.min - b.min; }) };
      }
      if (r) pr.push(r); else fora.push('Prêmio que não sei calcular: ' + JSON.stringify(p));
    });
    var ini = dataOk(o.inicio), fim = dataOk(o.prazo);
    if (o.prazo && !fim) duvidas.push('Não entendi o prazo "' + o.prazo + '".');
    if (ini && fim && ini > fim) { duvidas.push('A data de início ficou depois do prazo.'); ini = ''; }
    if (!pr.length) duvidas.push('Não achei o valor do prêmio no texto.');
    if (!cond.length && !pr.some(function (p) { return p.tipo === 'ranking' || p.tipo === 'faixas'; })) duvidas.push('Não achei a condição para ganhar no texto.');
    var ok = pr.length > 0 && (cond.length > 0 || pr.some(function (p) { return p.tipo === 'ranking' || p.tipo === 'faixas'; }));
    return { tipo: 'regra', nome: nome, param: { publico: pub, inicio: ini, prazo: fim, condicoes: cond, premios: pr }, duvidas: duvidas, fora: fora, ok: ok };
  }

  function textoPremio(p) {
    if (p.tipo === 'fixo') return brl(p.valor);
    if (p.tipo === 'pct_pix') return pct(p.valor) + ' do total de Pix Semanal que o vendedor ganhou até o prazo';
    if (p.tipo === 'pct_faturado') return pct(p.valor) + ' do faturamento';
    if (p.tipo === 'nivel') return 'por nível: ' + p.valores.map(function (v, i) { return 'V' + (i + 1) + ' ' + brl(v); }).join(', ');
    if (p.tipo === 'ranking') return 'aos ' + p.valores.length + ' primeiros em ' + M[p.metrica][1] + ': ' + p.valores.map(function (v, i) { return (i + 1) + 'º ' + brl(v); }).join(', ');
    return 'por faixa de ' + M[p.metrica][1] + ': ' + p.faixas.map(function (f) { return 'a partir de ' + mostra(p.metrica, f.min) + ', ' + brl(f.valor); }).join('; ');
  }
  function texto(P) {
    return {
      quem: P.publico === 'loja' ? 'Loja (prêmio do gerente)' : 'Vendedor',
      quando: (P.inicio ? 'de ' + dBr(P.inicio) + ' ' : '') + (P.prazo ? 'até ' + dBr(P.prazo) : 'mês inteiro'),
      condicoes: P.condicoes.map(function (c) { return M[c.metrica][1] + (c.op === 'max' ? ' de no máximo ' : ' de no mínimo ') + mostra(c.metrica, c.valor); }),
      premios: P.premios.map(textoPremio)
    };
  }

  /* com filtro de período o Solcast reduz as metas aos dias do período; a base do mês (Pix Semanal) diz de quanto foi o corte */
  function fatorMeta(rows, iM, base) {
    var b = {}, q = []; Object.keys(base || {}).forEach(function (n) { if (base[n].m >= 1000) b[chave(n)] = base[n].m; });
    rows.forEach(function (r) { var m = r && r[1] && b[chave(r[1])]; if (m && num(r[iM]) && r[iM] >= 500) q.push(r[iM] / m); });
    q.sort(function (x, y) { return x - y; }); return q.length ? q[Math.floor(q.length / 2)] : 0;
  }
  /* INDICADORES → vendedores (mesmos cortes do Pix Semanal, feitos pelo motor E da tela) e lojas (linhas "Total") */
  function ler(rows, E, regua, base) {
    var cab = (rows[0] || []).map(function (x) { return String(x || '').trim(); }), idx = {};
    ['$ Meta', '$ Faturado'].forEach(function (n) { if (cab.indexOf(n) < 0) throw new Error('Falta a coluna "' + n + '". É o INDICADORES por vendedor?'); });
    Object.keys(M).forEach(function (k) { if (M[k][0]) idx[k] = cab.indexOf(M[k][0]); });
    var iM = cab.indexOf('$ Meta'), iF = cab.indexOf('$ Faturado'), iC = idx.pct_meta_cnpj;
    var filtrado = rows.some(function (r) { return r && /sk_data/i.test(String(r[0])); }), k = fatorMeta(rows, iM, base);
    if (filtrado && !k) throw new Error('Este arquivo tem filtro de período, e nele a meta vem reduzida. Envie antes a base de metas do mês no Pix Semanal.');
    var prop = k > 0 && Math.abs(k - 1) > 0.02;
    if (prop) rows = rows.map(function (r, i) { if (!i || !r || !r[1]) return r; r = r.slice(); if (num(r[iM])) r[iM] /= k; if (num(r[iC])) r[iC] *= k; return r; });
    var linha = function (r) { var o = {}; Object.keys(idx).forEach(function (k) { var v = idx[k] < 0 ? null : r[idx[k]]; o[k] = num(v) ? v : null; }); o.pct_meta = num(r[iM]) && r[iM] > 0 ? (r[iF] || 0) / r[iM] : null; return o; };
    var p = E.parse(rows), f = E.fechar(E.baseMetas(p), p, regua), casa = {}, lojas = [], cur = null, rodape = '';
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i] || [], a = r[0] == null ? '' : String(r[0]).trim();
      if (/^(Filtros|ano_|nome|sk_)/i.test(a)) { rodape += ' ' + r.join(' '); continue; }
      if (a) cur = a; if (!cur || !r[1]) continue;
      if (r[1] === 'Total') { if (num(r[iM]) && cur.indexOf('(CD)') < 0) lojas.push({ filial: cur, meta: r[iM], fat: r[iF] || 0, m: linha(r) }); }
      else { var n = String(r[1]).trim(); if (!casa[n] || (num(r[iM]) && !num(casa[n][iM]))) casa[n] = r; }
    }
    var vend = f.linhas.map(function (l) { var m = linha(casa[l[1]]); m.faturado = l[3]; m.pct_meta = l[3] / l[2]; return { filial: l[0], nome: l[1], meta: l[2], fat: l[3], nv: l[7], m: m }; });
    /* "igual a ou está antes de 19/12" inclui o dia 19; "está antes de 20/12" vai só até o 19 */
    var a = rodape.match(/(igual a ou est[áa] )?antes de\s+(\d{2})\/(\d{2})\/(\d{4})/), ate = '';
    if (a) ate = new Date(Date.UTC(+a[4], a[3] - 1, +a[2] - (a[1] ? 0 : 1))).toISOString().slice(0, 10);
    return { vend: vend, lojas: lojas, excl: f.excl, ate: ate, prop: prop };
  }

  /* pix = { chave do vendedor: R$ ganho até o prazo } */
  function calcular(P, ind, pix, supDe) {
    var L = (P.publico === 'loja' ? ind.lojas : ind.vend).map(function (x) {
      var falta = [];
      P.condicoes.forEach(function (c) { var v = x.m[c.metrica]; if (!num(v) || (c.op === 'max' ? v > c.valor + 1e-9 : v < c.valor - 1e-9)) falta.push(M[c.metrica][1] + ' ' + mostra(c.metrica, v)); });
      return { filial: x.filial, nome: x.nome || '', nv: x.nv || 0, meta: x.meta, fat: x.fat, at: x.m.pct_meta, m: x.m, sup: supDe(x.filial), ok: !falta.length, falta: falta, valor: 0 };
    });
    P.premios.forEach(function (p) {
      var el = L.filter(function (x) { return x.ok; });
      if (p.tipo === 'ranking') {
        el = el.filter(function (x) { return num(x.m[p.metrica]); }).sort(function (a, b) { return b.m[p.metrica] - a.m[p.metrica]; });
        el.forEach(function (x, i) { x.valor += p.valores[i] || 0; }); return;
      }
      el.forEach(function (x) {
        if (p.tipo === 'fixo') x.valor += p.valor;
        else if (p.tipo === 'pct_faturado') x.valor += p.valor * x.fat;
        else if (p.tipo === 'nivel') x.valor += p.valores[x.nv - 1] || 0;
        else if (p.tipo === 'pct_pix') { x.pix = (pix || {})[chave(x.nome)] || 0; x.valor += p.valor * x.pix; }
        else if (p.tipo === 'faixas') { var v = x.m[p.metrica], g = 0; p.faixas.forEach(function (f) { if (num(v) && v >= f.min - 1e-9) g = f.valor; }); x.valor += g; }
      });
    });
    L.forEach(function (x) { x.valor = Math.round(x.valor * 100) / 100; });
    return L.sort(function (a, b) { return (b.ok - a.ok) || (b.valor - a.valor) || ((b.at || 0) - (a.at || 0)); });
  }
  /* '852 - NELTON VELASCO - 28' → 'NELTON VELASCO' */
  function nome(n) { return String(n || '').replace(/^\s*[A-Za-z]?\d+\s*-\s*/, '').replace(/\s+-?\s*(N\s*)?\d.*$/i, '').replace(/\s+/g, ' ').trim(); }
  /* só quem recebe, por supervisor, do maior % para o menor, com o total de cada área */
  function porSupervisor(R) {
    var o = {}; R.forEach(function (x) { if (!(x.valor > 0)) return; var s = x.sup || 'SEM SUPERVISOR'; o[s] = o[s] || { sup: s, L: [], total: 0 }; o[s].L.push(x); o[s].total += x.valor; });
    return Object.keys(o).sort(function (a, b) { return (a === 'SEM SUPERVISOR') - (b === 'SEM SUPERVISOR') || o[b].total - o[a].total; }).map(function (s) { o[s].total = Math.round(o[s].total * 100) / 100; o[s].L.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); return o[s]; });
  }
  /* semanas do Pix que terminam até o prazo; datas = ['01 a 05', …] do mês 'AAAA-MM' */
  function semanasAte(datas, mes, prazo) {
    return [1, 2, 3, 4, 5].filter(function (n) { var d = String(datas[n - 1] || '').match(/(\d{2})$/); return d && (!prazo || mes + '-' + d[1] <= prazo); });
  }
  var API = { M: M, normalizar: normalizar, texto: texto, ler: ler, calcular: calcular, semanasAte: semanasAte, chave: chave, nome: nome, porSupervisor: porSupervisor, mostra: mostra, usaPix: function (P) { return P.premios.some(function (p) { return p.tipo === 'pct_pix'; }); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else g.CampRegra = API;
})(typeof window !== 'undefined' ? window : this);
