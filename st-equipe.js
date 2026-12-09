/* Equipe da loja: o Cadastro da Equipe (Servidor de Dados, ação "pessoas") é a fonte única de quem está
   em cada loja. Painéis que guardam uma cópia da equipe (ex.: a base mensal da Escala) passam a cruzar a
   cópia com o Cadastro ao abrir: quem foi arquivado sai, quem entrou aparece, e os números da cópia
   (% da meta, admissão, rodízio) ficam com quem continua. 09/12/2026. */
(function (g) {
  var CARGO = { ger: 'Gerente', vend: 'Vendedor', asc: 'Assistente', aux: 'Auxiliar' };
  var ID1 = { Gerente: 'g', Assistente: 'a', Auxiliar: 'x', Vendedor: 'v' };
  function chave(n) { return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* mesmo nome: igual, ou mesmo 1º e último nome; cadastro só com o 1º nome (comum em gerente) casa pelo 1º nome */
  function mesmo(a, b) {
    a = chave(a); b = chave(b); if (!a || !b) return false; if (a === b) return true;
    var x = a.split(' '), y = b.split(' ');
    if (x.length > 1 && y.length > 1) return x[0] === y[0] && x[x.length - 1] === y[y.length - 1];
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
  /* base: { "002": [{id,nome,cargo,pct,sem,adm,obs}], ... }   pessoas: resposta de STDados.chamar('pessoas').pessoas
     devolve { equipes, mudou: ["002: saiu Fulano", ...], lojas: n } — sem pessoas válidas, devolve a base intacta */
  function mesclar(base, pessoas) {
    var out = {}, mudou = [], porLoja = {};
    (pessoas || []).forEach(function (p) {
      if (!p || !p.ativo || !CARGO[p.cargo]) return;
      var ls = (p.lojas || []).map(loja3).filter(Boolean);
      /* quem responde por várias filiais só segura o lugar onde a base já o tem; não é incluído nas outras (não dá para estar em duas lojas no mesmo dia) */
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
      /* trava: se metade da equipe "sumiu", é nome que não casou, não gente que saiu — mantém a base da loja */
      if (lista.length && fica.length < lista.length / 2) { out[cod] = lista; return; }
      lista.forEach(function (p) { if (fica.indexOf(p) < 0) mudou.push(cod + ': saiu ' + p.nome + ' (' + p.cargo + ')'); });
      var nova = fica.slice();
      cad.forEach(function (q) {
        if (usados.indexOf(q) >= 0 || q.multi) return;
        nova.push({ id: novoId(nova, q.cargo), nome: q.nome, cargo: q.cargo, pct: null, sem: 0, obs: 'entrou no Cadastro' });
        mudou.push(cod + ': entrou ' + q.nome + ' (' + q.cargo + ')');
      });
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
      out[cod] = nova;
    });
    return { equipes: out, mudou: mudou };
  }
  g.STEquipe = { mesclar: mesclar, mesmo: mesmo };
  if (typeof module !== 'undefined') module.exports = g.STEquipe;
})(typeof window !== 'undefined' ? window : this);
