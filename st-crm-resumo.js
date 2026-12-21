/* CRM · aba Resumo: ações do time em cascata (rede → loja → vendedor), com pizza do período anterior × atual e filtro supervisor → gerente → vendedor.
   Ação = contato registrado no CRM (menos a validação de venda) + pintor cadastrado, sempre por QUEM registrou.
   O período anterior tem o mesmo tamanho do atual (mês até hoje × mesmo trecho do mês passado). 21/12/2026. */
(function (g) {
  var TIPOS = [['orc', 'Orçamentos'], ['cart', 'Carteira'], ['pos', 'Pós-venda'], ['pin', 'Contatos com pintores'], ['cad', 'Pintores cadastrados']];
  var PERIODOS = [['dia', 'Hoje'], ['sem', 'Semana'], ['mes', 'Mês'], ['d30', '30 dias']];
  var INICIO = '2026-11-11';                              /* o CRM entrou no ar neste dia */
  var CARGO = { ger: 'Gerente', asc: 'Assistente', aux: 'Auxiliar', sup: 'Supervisor', coord: 'Coordenação' };
  var CURTO = { '002': 'Mais Tintas', '004': 'Petrópolis 2', '006': 'Itaipava', '007': 'Matriz', '008': 'Friburgo', '009': 'Magé', '010': 'Petrópolis 1', '012': 'Piabetá', '013': 'Saracuruna', '015': 'Três Rios', '016': 'Maricá', '017': 'Santa Cruz', '018': 'Nova Iguaçu', '019': 'Nilópolis', '021': 'Queimados', '022': 'Dep. Alto', '023': 'Dep. Várzea', '024': 'Nova Iguaçu 2', '025': 'Belford Roxo', '026': 'São Cristóvão', '027': 'Araruama', '028': 'Angra dos Reis', '029': 'Itaipu', '030': 'Barão', '032': 'Paraíso', '033': 'Macaé 2', '034': 'Cabo Frio', '035': 'Taquara', '036': 'São João de Meriti', '038': 'Itaguaí' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var brl = function (n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); };
  var br = function (s) { return s.slice(8, 10) + '/' + s.slice(5, 7); };
  var loja3 = function (c) { var m = /\d+/.exec(String(c == null ? '' : c)); return m ? ('00' + Number(m[0])).slice(-3) : ''; };
  var limpo = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); };
  function soma(s, n) { var d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  /* {a:[de,até], b:[de,até]}: a = atual, b = anterior */
  function periodo(p, hoje) {
    if (p === 'dia') return { a: [hoje, hoje], b: [soma(hoje, -7), soma(hoje, -7)] };
    if (p === 'sem') { var s = soma(hoje, -((new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7)); return { a: [s, hoje], b: [soma(s, -7), soma(hoje, -7)] }; }
    if (p === 'd30') return { a: [soma(hoje, -29), hoje], b: [soma(hoje, -59), soma(hoje, -30)] };
    var ini = hoje.slice(0, 8) + '01', fimAnt = soma(ini, -1), dia = hoje.slice(8), ate = fimAnt.slice(0, 8) + dia;
    return { a: [ini, hoje], b: [fimAnt.slice(0, 8) + '01', ate > fimAnt ? fimAnt : ate] };
  }
  function conta() { return { n: 0, lig: 0, zap: 0, falou: 0, obra: 0, fech: 0, t: { orc: 0, cart: 0, pos: 0, pin: 0, cad: 0 }, docs: {} }; }
  function no(nome) { return { nome: nome, a: conta(), b: conta(), pint: 0, ult: [] }; }

  /* o: {regs, pintores, pessoas, lojas, per, hoje, dia(em) → 'AAAA-MM-DD', vend (opcional): só esta pessoa} */
  function calc(o) {
    var P = periodo(o.per, o.hoje), rede = no('Rede'), L = {}, mesmo = g.STEquipe ? g.STEquipe.mesmo : function (a, b) { return limpo(a) === limpo(b); };
    o.lojas.forEach(function (c) { L[c] = no(CURTO[c] || 'Loja ' + c); L[c].cod = c; L[c].v = []; });
    (o.pessoas || []).forEach(function (p) {
      if (!p || !p.ativo || p.cargo !== 'vend') return;
      (p.lojas || []).map(loja3).forEach(function (c) { if (!L[c]) return; var v = no(p.nome); v.ap = p.apelidos || []; L[c].v.push(v); });
    });
    function quem(l, nome) {
      var k = limpo(nome), v = l.v.filter(function (x) { return limpo(x.nome) === k; })[0] ||
        l.v.filter(function (x) { return [x.nome].concat(x.ap || []).some(function (n) { return mesmo(n, nome); }); })[0];
      if (!v) {
        v = no(nome || 'Sem nome'); l.v.push(v);
        var p = (o.pessoas || []).filter(function (q) { return q && limpo(q.nome) === k; })[0]; v.cargo = p ? CARGO[p.cargo] || '' : '';
      }
      return v;
    }
    function lanca(loja, nome, dia, f, reg) {
      var l = L[loja3(loja)]; if (!l) return;
      var lado = dia >= P.a[0] && dia <= P.a[1] ? 'a' : dia >= P.b[0] && dia <= P.b[1] ? 'b' : ''; if (!lado) return;
      var v = quem(l, nome); if (o.vend && limpo(v.nome) !== o.vend) return; [rede, l, v].forEach(function (x) { f(x[lado]); });
      if (lado === 'a') v.ult.push(reg);
    }
    (o.regs || []).slice().sort(function (x, y) { return String(x.em).localeCompare(String(y.em)); }).forEach(function (r) {
      if (r.status === 'validado') return;
      var t = r.tipo || 'orc';
      lanca(r.loja, r.por, o.dia(r.em), function (c) {
        c.n++; c.t[t]++; if (r.canal === 'Ligação') c.lig++; if (r.canal === 'WhatsApp') c.zap++; if (r.res === 'Falei com o cliente') c.falou++;
        if (t === 'orc' && r.status === 'fechado' && !c.docs[r.loja + r.doc]) { c.docs[r.loja + r.doc] = 1; c.fech += Number(r.valor) || 0; }
      }, { em: r.em, t: t, cli: r.cli, txt: [r.canal, r.res].filter(Boolean).join(' · ') });
    });
    (o.pintores || []).forEach(function (p) {
      var l = L[loja3(p.loja)]; if (!l || p.arq) return;
      var dono = quem(l, p.por); if (o.vend && limpo(dono.nome) !== o.vend) return;
      [rede, l, dono].forEach(function (x) { x.pint++; });
      if (!p.criado) return;                              /* ficha sem data de criação entra só no total */
      lanca(p.loja, p.por, o.dia(p.criado), function (c) { c.n++; c.t.cad++; if (p.tel && (p.obras || []).length) c.obra++; },
        { em: p.criado, t: 'cad', cli: p.nome, txt: 'Pintor cadastrado' });
    });
    var ord = function (x, y) { return y.a.n - x.a.n || y.b.n - x.b.n || x.nome.localeCompare(y.nome, 'pt-BR'); };
    var lojas = Object.keys(L).map(function (c) { if (o.vend) L[c].v = L[c].v.filter(function (v) { return limpo(v.nome) === o.vend; }); L[c].v.sort(ord); return L[c]; }).filter(function (l) { return !o.vend || l.v.length; }).sort(ord);
    return { per: P, rede: rede, lojas: lojas };
  }

  /* filtro em cascata. o.mapa: {'002': {sup, ger}} (Servidor do App, "equipe"); F: {sup, ger, vend}, guardados em limpo().
     Quem tem mais de uma loja (François) entra com todas; escolher acima zera o que está abaixo. */
  function filtrar(o, F) {
    var M = o.mapa || {}, de = function (c, k) { return (M[c] && M[c][k]) || ''; }, bate = function (k) { return function (c) { return !F[k] || limpo(de(c, k)) === F[k]; }; };
    var lista = function (ns) { var u = {}; ns.forEach(function (n) { if (n && !u[limpo(n)]) u[limpo(n)] = n; }); return Object.keys(u).sort().map(function (k) { return [k, u[k]]; }); };
    var doSup = o.lojas.filter(bate('sup')), lojas = doSup.filter(bate('ger')), R = calc(Object.assign({}, o, { lojas: lojas }));
    var op = { sup: lista(o.lojas.map(function (c) { return de(c, 'sup'); })), ger: lista(doSup.map(function (c) { return de(c, 'ger'); })),
      vend: lista([].concat.apply([], R.lojas.map(function (l) { return l.v.map(function (v) { return v.nome; }); }))) };
    if (F.vend) R = calc(Object.assign({}, o, { lojas: lojas, vend: F.vend }));
    R.op = op; R.F = F; return R;
  }

  /* variação em texto + seta (nunca só a cor) */
  function evol(a, b) {
    if (!a && !b) return '<span class="ev">—</span>';
    if (!b) return '<span class="ev up">▲ novo</span>';
    var p = Math.round((a - b) / b * 100);
    return '<span class="ev ' + (p > 0 ? 'up' : p < 0 ? 'dn' : '') + '">' + (p > 0 ? '▲ +' : p < 0 ? '▼ ' : '= ') + p + '%</span>';
  }
  function pizza(c, rot, datas) {
    return '<figure>' + g.STPizza.svg(TIPOS.map(function (T, i) { return { n: T[1], v: c.t[T[0]], c: 'var(--p' + i + ')' }; }), rot + ': ' + c.n + ' ações') +
      '<figcaption><b>' + c.n + ' ' + (c.n === 1 ? 'ação' : 'ações') + '</b><span>' + rot + '<br>' + datas + '</span></figcaption></figure>';
  }
  function detalhe(x, P) {
    var k = function (r, v, s) { return '<div class="kpi"><span>' + r + '</span><b>' + v + '</b><small>' + s + '</small></div>'; }, a = x.a, b = x.b;
    var qp = function (c, t) { return c.t[t] + (c.n ? ' <small>' + Math.round(c.t[t] / c.n * 100) + '%</small>' : ''); };
    var d = function (q) { return q[0] === q[1] ? br(q[0]) : br(q[0]) + ' a ' + br(q[1]); };
    return '<div class="kpis rsk">' + k('Ligações', a.lig, evol(a.lig, b.lig)) + k('WhatsApp', a.zap, evol(a.zap, b.zap)) + k('Falou com o cliente', a.falou, evol(a.falou, b.falou)) +
      k('Pintores novos', a.t.cad, a.obra + ' com WhatsApp e obra') + k('Pintores no total', x.pint, 'na base do CRM') + k('Orçam. fechados', brl(a.fech), evol(a.fech, b.fech)) + '</div>' +
      '<div class="pzs">' + pizza(b, 'Período anterior', d(P.b)) + '<span class="pzseta" aria-hidden="true">→</span>' + pizza(a, 'Período atual', d(P.a)) +
      '<table class="plc"><thead><tr><th scope="col">Tipo de ação</th><th scope="col">Antes</th><th scope="col">Agora</th><th scope="col">Evolução</th></tr></thead><tbody>' +
      TIPOS.map(function (T, i) { return '<tr><th scope="row"><i class="pzl pzb' + i + '"></i>' + T[1] + '</th><td>' + qp(b, T[0]) + '</td><td>' + qp(a, T[0]) + '</td><td>' + evol(a.t[T[0]], b.t[T[0]]) + '</td></tr>'; }).join('') +
      '<tr><th scope="row">Total</th><td>' + b.n + '</td><td><b>' + a.n + '</b></td><td>' + evol(a.n, b.n) + '</td></tr></tbody></table></div>';
  }
  function linha(x, chave, aberto, nome) {
    return '<button type="button" class="rsl" data-rs="' + esc(chave) + '" aria-expanded="' + !!aberto + '"><span class="rsn"><i aria-hidden="true">' + (aberto ? '▾' : '▸') + '</i>' + nome + '</span>' +
      '<span' + (x.a.n ? '' : ' class="alerta"') + '>' + x.a.n + '</span><span>' + x.a.lig + '</span><span>' + x.a.t.cad + '</span><span>' + evol(x.a.n, x.b.n) + '</span></button>';
  }
  function html(R, per, AB) {
    var cab = function (n) { return '<div class="rsl rsc"><span>' + n + '</span><span>Ações</span><span>Ligaç.</span><span>Pintores</span><span>Evolução</span></div>'; };
    var uma = R.lojas.length === 1, semL = R.lojas.filter(function (l) { return !l.a.n; }).length, semV = 0;
    R.lojas.forEach(function (l) { semV += l.v.filter(function (v) { return v.ap && !v.a.n; }).length; });
    var h = '<div class="filtros" role="group" aria-label="Período">' + PERIODOS.map(function (p) { return '<button type="button" data-per="' + p[0] + '" aria-pressed="' + (per === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>';
    var nomeDe = function (k) { return (R.op[k].filter(function (x) { return x[0] === R.F[k]; })[0] || [])[1] || ''; };
    var sel = function (k, rot, todos) { return R.op[k].length < (R.F.sup || R.F.ger || R.F.vend ? 1 : 2) ? '' : '<label class="campo">' + rot + '<select id="rf_' + k + '" data-rf="' + k + '"><option value="">' + todos + '</option>' +
      R.op[k].map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === R.F[k] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; };
    var tit = nomeDe('vend') || nomeDe('ger') || nomeDe('sup') || (uma ? R.lojas[0].cod + ' · ' + R.lojas[0].nome : 'Todas as lojas');
    h += '<section class="card"><h2 style="margin:0">' + esc(tit) + (R.F.sup || R.F.ger || R.F.vend ? ' <small class="sub">' + (uma ? esc(R.lojas[0].cod + ' · ' + R.lojas[0].nome) : R.lojas.length + ' lojas') + '</small>' : '') + '</h2>' +
      (R.so ? '' : '<div class="rsf">' + sel('sup', 'Supervisor', 'Todos os supervisores') + sel('ger', 'Gerente', 'Todos os gerentes') + sel('vend', 'Vendedor', 'Todos os vendedores') +
      (R.F.sup || R.F.ger || R.F.vend ? '<button type="button" class="btn" data-rflimpa="1">Limpar filtro</button>' : '') + '</div>') + detalhe(R.rede, R.per) + '</section>';
    if (R.per.b[0] < INICIO) h += '<p class="aviso" style="margin:0">O CRM entrou no ar em 11/11/2026: o período anterior só tem registros a partir desse dia. No mesmo número de dias, a alta seria menor e a queda seria maior do que aparece aqui.</p>';
    h += '<section class="card"><h2 style="margin:0">' + (R.so ? 'Meus registros' : 'Por loja e vendedor') + '</h2><div class="sub">' + (R.so ? 'Aqui aparece só o que foi registrado com o seu login.' : 'Toque na loja para ver os vendedores e no vendedor para ver o que ele registrou.') +
      (semL && !uma && !R.so ? ' <b class="alerta">' + semL + ' loja' + (semL === 1 ? '' : 's') + '</b> sem registro no período.' : '') + (semV && !R.so ? ' <b class="alerta">' + semV + ' vendedor' + (semV === 1 ? '' : 'es') + '</b> sem registro no período.' : '') + '</div><div>' + cab('Loja');
    R.lojas.forEach(function (l) {
      var kl = 'L' + l.cod, ab = kl in AB ? AB[kl] : uma;
      h += linha(l, kl, ab, '<span>' + esc(l.cod + ' · ' + l.nome) + '</span>'); if (!ab) return;
      h += '<div class="rsd">' + (uma ? '' : detalhe(l, R.per)) + (l.v.length ? cab('Vendedor') : '<p class="sub">Nenhum vendedor nesta loja.</p>');
      l.v.forEach(function (v) {
        var kv = kl + '|' + limpo(v.nome), abv = kv in AB ? AB[kv] : uma && !!R.F.vend;
        h += linha(v, kv, abv, '<span>' + esc(v.nome) + (v.cargo ? ' <small>' + v.cargo + '</small>' : '') + '</span>'); if (!abv) return;
        var u = v.ult.slice().sort(function (x, y) { return String(y.em).localeCompare(String(x.em)); });
        h += '<div class="rsd">' + (uma && R.F.vend ? '' : detalhe(v, R.per)) + (u.length ? '<div class="rot">Últimos registros' + (u.length > 10 ? ' (10 de ' + u.length + ')' : '') + '</div><ul class="motl">' + u.slice(0, 10).map(function (r) {
          return '<li><div><b>' + esc(r.cli) + '</b><span>' + esc(TIPOS.filter(function (T) { return T[0] === r.t; })[0][1] + ' · ' + r.txt) + '</span></div><strong>' + br(R.dia(r.em)) + '</strong></li>'; }).join('') + '</ul>' : '<p class="sub">Nenhum registro no período.</p>') + '</div>';
      });
      h += '</div>';
    });
    return h + '</div></section><p class="sub">Ação = contato registrado no CRM ou pintor cadastrado, contado para quem registrou. O período anterior tem o mesmo tamanho do atual ("Hoje" compara com o mesmo dia da semana passada). Orçamento fechado é o que o vendedor marcou, antes da conferência do faturamento.</p>';
  }
  g.STCrmResumo = { calc: calc, filtrar: filtrar, limpo: limpo, html: html, periodo: periodo };
  if (typeof module !== 'undefined') module.exports = g.STCrmResumo;
})(typeof window !== 'undefined' ? window : globalThis);
