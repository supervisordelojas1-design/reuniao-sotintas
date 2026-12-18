/* Equipe da loja: o Cadastro da Equipe (Servidor de Dados, ação "pessoas") é a fonte única de quem está
   em cada loja. Painéis que guardam uma cópia da equipe (ex.: a base mensal da Escala) passam a cruzar a
   cópia com o Cadastro ao abrir: quem foi arquivado sai, quem entrou aparece, e os números da cópia
   (% da meta, admissão, rodízio) ficam com quem continua. 09/12/2026. */
(function (g) {
  var CARGO = { ger: 'Gerente', vend: 'Vendedor', asc: 'Assistente', aux: 'Auxiliar' };
  var ID1 = { Gerente: 'g', Assistente: 'a', Auxiliar: 'x', Vendedor: 'v' };
  function chave(n) { return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* 15/12/2026: os nomes do Cadastro passaram a seguir o Autcom (planilha INDICADORES) sem guardar a grafia antiga;
     a base e as escalas gravadas ainda têm a antiga ("Marcus"/"Marcos", "Wiliam"/"Willian"), então uma ou duas letras de diferença contam como o mesmo nome */
  function perto(a, b) {
    if (a === b) return true;
    var m = Math.min(a.length, b.length); if (m < 3 || Math.abs(a.length - b.length) > 2) return false;
    var ant = [], i, j; for (j = 0; j <= b.length; j++) ant[j] = j;
    for (i = 1; i <= a.length; i++) { var cur = [i]; for (j = 1; j <= b.length; j++) cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = cur; }
    return ant[b.length] <= (m < 5 ? 1 : 2);
  }
  /* mesmo nome: igual, ou mesmo 1º e último nome; cadastro só com o 1º nome (comum em gerente) casa pelo 1º nome */
  function mesmo(a, b) {
    a = chave(a); b = chave(b); if (!a || !b) return false; if (a === b) return true;
    var x = a.split(' '), y = b.split(' ');
    if (x.length > 1 && y.length > 1) return perto(x[0], y[0]) && perto(x[x.length - 1], y[y.length - 1]);
    return x[0].length > 2 && y[0].length > 2 && (x[0].indexOf(y[0]) === 0 || y[0].indexOf(x[0]) === 0);   // "Wel Pinheiro" × "Welderson"
  }
  function loja3(c) { var m = String(c == null ? '' : c).match(/\d+/); return m ? ('00' + Number(m[0])).slice(-3) : ''; }
  function novoId(lista, cargo) {
    var b = ID1[cargo] || 'p', n = 1, usado = function (id) { return lista.some(function (p) { return p.id === id; }); };
    if (b !== 'v' && !usado(b)) return b;
    if (b === 'v') n = 2;                                                   // v1 é o TOP: vendedor novo nunca nasce TOP
    while (usado(b + n)) n++;
    return b + n;
  }
  /* 10/12/2026 (Bruno): vendedor ativo no mês = quem tem meta lançada no INDICADORES (R$ 1.000 ou mais).
     metas: { "004": ["Victor Gabriel", ...] } do Painel de Metas do mês em andamento. Gerente, assistente e auxiliar
     seguem o Cadastro. Quem foi arquivado no Cadastro não volta, mesmo com meta. Loja sem meta lançada fica como está. */
  function porMeta(cod, nova, nomes, pessoas, mudou) {
    if (!nomes || !nomes.length) return nova;
    var ap = function (n) { var p = (pessoas || []).filter(function (q) { return q && q.cargo === 'vend' && mesmo(q.nome, n); })[0]; return [n].concat(p && p.apelidos || []); };
    var bate = function (n, m) { return ap(n).some(function (x) { return mesmo(x, m); }); };
    var vs = nova.filter(function (p) { return p.cargo === 'Vendedor'; });
    var fica = vs.filter(function (p) { return nomes.some(function (m) { return bate(p.nome, m); }); });
    if (vs.length && fica.length < vs.length / 2) return nova;            // trava: nome que não casou, não gente que saiu
    var arq = (pessoas || []).filter(function (q) { return q && !q.ativo && (q.lojas || []).map(loja3).indexOf(cod) >= 0; });
    var out = nova.filter(function (p) {
      if (p.cargo !== 'Vendedor' || fica.indexOf(p) >= 0) return true;
      mudou.push(cod + ': saiu ' + p.nome + ' (sem meta no mês)'); return false;
    });
    nomes.forEach(function (m) {
      if (out.some(function (p) { return bate(p.nome, m) || mesmo(p.nome, m); })) return;
      if (arq.some(function (q) { return [q.nome].concat(q.apelidos || []).some(function (x) { return mesmo(x, m); }); })) return;
      out.push({ id: novoId(out, 'Vendedor'), nome: m, cargo: 'Vendedor', pct: null, sem: 0, obs: 'meta lançada no mês' });
      mudou.push(cod + ': entrou ' + m + ' (meta lançada no mês)');
    });
    return out;
  }
  /* base: { "002": [{id,nome,cargo,pct,sem,adm,obs}], ... }   pessoas: resposta de STDados.chamar('pessoas').pessoas
     metas (opcional): vendedores com meta no mês, por loja (ver porMeta)
     devolve { equipes, mudou: ["002: saiu Fulano", ...], lojas: n } — sem pessoas válidas, devolve a base intacta */
  function mesclar(base, pessoas, metas) {
    var out = {}, mudou = [], porLoja = {};
    (pessoas || []).forEach(function (p) {
      if (!p || !p.ativo || !CARGO[p.cargo]) return;
      var ls = (p.lojas || []).map(loja3).filter(Boolean);
      /* até 15/12/2026 quem respondia por várias filiais só ficava onde a base já o tinha; agora entra em todas (Bruno) */
      ls.forEach(function (l) { (porLoja[l] = porLoja[l] || []).push({ nome: p.nome, apelidos: p.apelidos || [], cargo: CARGO[p.cargo], multi: ls.length > 1 }); });
    });
    Object.keys(base || {}).forEach(function (cod) {
      var cad = porLoja[cod], lista = base[cod] || [];
      if (!cad || !cad.length) { out[cod] = lista; return; }             // loja sem ninguém no Cadastro: fica a base
      var usados = [], fica = lista.filter(function (p) {
        var c = cad.filter(function (q) { return usados.indexOf(q) < 0 && q.cargo === p.cargo && [q.nome].concat(q.apelidos).some(function (n) { return mesmo(n, p.nome); }); })[0];
        if (c) { usados.push(c); return true; }
        return false;
      });
      /* trava: se mais da metade da equipe "sumiu", é nome que não casou, não gente que saiu — mantém a base da loja.
         18/12/2026: quem está arquivado nesta loja no Cadastro saiu de verdade e não conta para a trava (loja 023: 2 de 3 saíram juntos). */
      var arq = (pessoas || []).filter(function (q) { return q && !q.ativo && (q.lojas || []).map(loja3).indexOf(cod) >= 0; });
      var semExplicar = lista.filter(function (p) { return fica.indexOf(p) < 0 && !arq.some(function (q) { return [q.nome].concat(q.apelidos || []).some(function (n) { return mesmo(n, p.nome); }); }); });
      if (semExplicar.length > lista.length / 2) { out[cod] = lista; return; }
      lista.forEach(function (p) { if (fica.indexOf(p) < 0) mudou.push(cod + ': saiu ' + p.nome + ' (' + p.cargo + ')'); });
      var nova = fica.slice();
      cad.forEach(function (q) {
        if (usados.indexOf(q) >= 0) return;                                 // 15/12/2026 (Bruno): quem responde por várias filiais entra na escala de todas elas
        nova.push({ id: novoId(nova, q.cargo), nome: q.nome, cargo: q.cargo, pct: null, sem: 0, obs: 'entrou no Cadastro' });
        mudou.push(cod + ': entrou ' + q.nome + ' (' + q.cargo + ')');
      });
      out[cod] = nova;
    });
    Object.keys(out).forEach(function (cod) {
      var nova = out[cod] = porMeta(cod, out[cod], metas && metas[cod], pessoas, mudou);
      /* a tela chama o gerente de "g", o assistente de "a" e o vendedor TOP de "v1": quem chega ocupa a vaga de quem saiu */
      ['g', 'a'].forEach(function (id) {
        if (nova.some(function (p) { return p.id === id; })) return;
        var c = nova.filter(function (p) { return p.cargo === (id === 'g' ? 'Gerente' : 'Assistente'); })[0];
        if (c) c.id = id;
      });
      if (!nova.some(function (p) { return p.id === 'v1'; })) {
        var v = nova.filter(function (p) { return p.cargo === 'Vendedor'; }).sort(function (a, b) { return (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct); })[0];
        if (v) v.id = 'v1';
      }
    });
    return { equipes: out, mudou: mudou };
  }
  g.STEquipe = { mesclar: mesclar, mesmo: mesmo };
  if (typeof module !== 'undefined') module.exports = g.STEquipe;
})(typeof window !== 'undefined' ? window : this);
