/* ═══════════════════════════════════════════════════════════════
   Escala fixa do mês (regras do Bruno de 10/12/2026)
   Rodar na aba https://supervisordelojas1-design.github.io/reuniao-sotintas/escala.html, já carregada e com
   a coordenação logada, pela ferramenta de JavaScript do Claude in Chrome (colar o arquivo inteiro).
     1. responde 'disparado' e trabalha em segundo plano
     2. conferir:  JSON.stringify(window.__ESC.estado())   até fase = 'pronto' (ou 'erro')
     3. window.__ESC.manifesto = um item por loja: { cod, loja, para, cc, assunto, html, texto }
   O que faz: (a) recalcula a performance média de 90 dias (3 meses fechados antes do mês corrente, histórico
   do Painel; para se o mês anterior ainda não estiver fechado) e grava na base da Escala; (b) grava a escala de todas as semanas do mês-alvo (gravarMes: semana
   já gravada não é refeita); (c) monta o e-mail de cada loja para o gerente, com cópia ao supervisor.
   Antes de colar, opcional:  window.__ESC_SO_MANIFESTO = true  (não mexe na base nem grava: só monta os e-mails)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  var J = { fase: 'inicio', manifesto: [], avisos: [] };
  J.estado = function () { return { fase: J.fase, lojas: J.manifesto.length, semEmail: J.manifesto.filter(function (m) { return !m.para; }).length, gravar: J.gravar || null, avisos: J.avisos, erro: J.erro || '' }; };
  window.__ESC = J;
  var PAINEL = 'https://script.google.com/macros/s/AKfycbzVe8joykFt0rWX9CjFgpeOaABckMFttVwV8u4e-yJh8qXPr6JTmlAzfgNjiAPAHGEwLg/exec';
  var APP = 'https://script.google.com/macros/s/AKfycbxC916U8rNw_-HFTW7vtFZz4AC_B1bHcTLE3bvMDWji6E5lAqkXgC0EIgQFtjHYTp8I/exec';
  var MESN = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var c3 = function (c) { var m = String(c == null ? '' : c).match(/\d+/); return m ? ('00' + Number(m[0])).slice(-3) : ''; };
  var limpa = function (n) { return String(n || '').replace(/^\s*[A-Z0-9]{2,4}\s*-\s*/, '').replace(/\s+N\d\s*$/i, '').replace(/\s*-\s*\d\s*$/, '').trim(); };
  var norm = function (n) { return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var media = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  (async function () {
    try {
      if (typeof gravarMes !== 'function' || typeof resumoMes !== 'function') throw new Error('a página da Escala não está na versão com a escala do mês (ast-v341 ou mais nova)');
      if (!window.__ESC_SO_MANIFESTO) {
        /* (a) performance de 90 dias */
        J.fase = 'performance';
        var hoje = new Date(), tk = await STDados.cracha(), PK = {}, MES = [];
        for (var i = 1; i <= 3; i++) { var d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1); MES.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
        for (var m = 0; m < MES.length; m++) {
          var r = await fetch(PAINEL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ tipo: 'dados', u: 'cracha', p: tk, mes: MES[m] }) }).then(function (x) { return x.json(); });
          PK[MES[m]] = (r && r.ok && r.dados && r.dados.L) || [];
          /* Bruno, 10/12/2026: a escala do mês sai DEPOIS do fechamento do mês anterior (o mesmo das premiações) */
          if (m === 0 && !(r && r.ok && r.dados && r.dados.f && PK[MES[0]].length)) throw new Error('FECHAMENTO_PENDENTE: o mês ' + MES[0] + ' ainda não está fechado no histórico do Painel');
          if (!PK[MES[m]].length) J.avisos.push('mês ' + MES[m] + ' sem dados no histórico do Painel');
        }
        if (MES.every(function (k) { return !PK[k].length; })) throw new Error('nenhum dos 3 meses fechados veio do histórico do Painel');
        var raw = await STDados.chamar('escalaListar', {}, true);
        if (!raw || !raw.ok || raw.semBase) throw new Error('a base da Escala não veio do servidor');
        var nova = { lojas: raw.lojas, equipes: raw.equipes, reg: raw.reg, base: raw.base }, marc = 0, semDado = 0;
        Object.keys(nova.equipes).forEach(function (cod) {
          nova.equipes[cod].forEach(function (p) {
            if (p.cargo !== 'Gerente' && p.cargo !== 'Vendedor') return;
            var ps = [], fs = [];
            MES.forEach(function (k) {
              var a = PK[k].filter(function (x) { return c3(x[0]) === cod; })[0]; if (!a) return;
              if (p.cargo === 'Gerente') { if (+a[3] > 0) { ps.push(a[5] / a[3] * 100); fs.push(+a[5]); } return; }
              var v = (a[9] || []).filter(function (x) { return STEquipe.mesmo(limpa(x[0]), p.nome); })[0];
              if (v && +v[1] >= 1000) { ps.push(v[2] / v[1] * 100); fs.push(+v[2]); }   // meta simbólica (< R$ 1.000) não conta
            });
            if (ps.length) { p.pct90 = Math.round(media(ps)); p.fat90 = Math.round(media(fs)); marc++; } else { delete p.pct90; delete p.fat90; semDado++; }
          });
        });
        nova.base = String(nova.base || '').replace(/\s*Performance de 90 dias:.*$/, '') + ' Performance de 90 dias: média de ' + MES.slice().reverse().join(', ') + ' (histórico do Painel).';
        var rb = await STDados.chamar('escalaBase', { base: nova }, true);
        if (!rb || !rb.ok) throw new Error('a base com a performance não foi gravada: ' + ((rb && rb.erro) || 'sem confirmação'));
        var l2 = await STDados.chamar('escalaListar', {}, true); if (!l2 || !l2.ok) throw new Error('a base não voltou do servidor');
        boot(l2);
        J.performance = { meses: MES, comMedia: marc, semDado: semDado };
        /* (b) grava o mês */
        J.fase = 'gravando';
        J.gravar = await gravarMes(false);
      }
      /* (c) e-mails */
      J.fase = 'emails';
      var eq = await fetch(APP + '?acao=equipe&t=' + Date.now()).then(function (x) { return x.json(); });
      if (!eq || !eq.ok || !eq.equipe) throw new Error('a lista de gerentes e supervisores não veio do Servidor do App');
      var pessoa = function (nome) { var alvo = norm(nome), ks = Object.keys(eq.equipe); if (!alvo) return null; for (var i = 0; i < ks.length; i++) if (norm(ks[i]) === alvo) return eq.equipe[ks[i]]; return null; };
      var supDe = {}, gerDe = {};
      Object.keys(eq.equipe).forEach(function (n) { var p = eq.equipe[n]; if (!/supervis|coorden/i.test(p.papel || '')) return; (p.lojas || []).forEach(function (l) { var c = c3(l); if (c && (!supDe[c] || /supervis/i.test(p.papel))) supDe[c] = { nome: n.trim(), email: String(p.email || '').trim() }; }); });
      Object.keys(eq.gerentes || {}).forEach(function (k) { var x = eq.gerentes[k] || {}, c = c3(x.loja || k); if (!c) return; var p = pessoa(x.gerente); gerDe[c] = { nome: String(x.gerente || '').trim(), email: p ? String(p.email || '').trim() : '' }; });
      var alvo = mesAlvo(), rot = MESN[alvo % 12] + '/' + Math.floor(alvo / 12);
      resumoMes().forEach(function (L) {
        var g = gerDe[L.c] || {}, s = supDe[L.c] || {};
        var th = 'padding:7px 9px;border:1px solid #d5dbe7;font:700 12px Arial,sans-serif;background:#1C3F8F;color:#fff;text-align:left', td = 'padding:7px 9px;border:1px solid #d5dbe7;font:13px Arial,sans-serif;color:#16233d';
        var html = '<div style="font-family:Arial,Helvetica,sans-serif;color:#16233d;max-width:760px">' +
          '<p style="font-size:15px;margin:0 0 6px"><b>Escala de folgas de ' + esc(rot) + ' · ' + esc(L.c + ' ' + L.n) + '</b></p>' +
          '<p style="font-size:13px;margin:0 0 10px">Escala fixa do mês, jornada 5x2. Cada pessoa tem um dia fixo de folga; na semana em que folga no sábado, trabalha o dia fixo.</p>' +
          '<table style="border-collapse:collapse;width:100%"><tr><th style="' + th + '">Pessoa</th><th style="' + th + '">Cargo</th>' + L.semanas.map(function (w) { return '<th style="' + th + '">' + esc(w) + '</th>'; }).join('') + '</tr>' +
          L.pessoas.map(function (p) { return '<tr><td style="' + td + '"><b>' + esc(p.nome) + '</b></td><td style="' + td + '">' + esc(p.cargo) + '</td>' + p.folgas.map(function (f) { return '<td style="' + td + (/s[áa]bado/.test(f) ? ';background:#fdf3d7;font-weight:700' : '') + '">' + esc(f) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' +
          '<p style="font-size:12px;color:#5a677f;margin:10px 0 0">Regras: ninguém folga na segunda · gerente não folga com vendedor, assistente nem auxiliar · vendedores não folgam juntos · sábado em rodízio entre gerente e vendedores, pela performance média dos últimos 90 dias · assistente e auxiliar folgam durante a semana. A escala completa, com horários e almoço, está no Só Tintas App, em Escala &amp; Folgas.</p></div>';
        var texto = 'Escala de folgas de ' + rot + ' - ' + L.c + ' ' + L.n + '\n\n' + L.pessoas.map(function (p) { return p.nome + ' (' + p.cargo + '): ' + p.folgas.join(' | '); }).join('\n');
        J.manifesto.push({ cod: L.c, loja: L.n, gerente: g.nome || '', para: g.email || '', supervisor: s.nome || '', cc: s.email || '', assunto: 'Escala de folgas de ' + rot + ' · ' + L.c + ' ' + L.n, html: html, texto: texto });
      });
      J.fase = 'pronto';
    } catch (e) { J.erro = String(e && e.message || e); J.fase = 'erro'; }
  })();
  return 'disparado';
})();
