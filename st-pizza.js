/* Pizza 3D de vidro (Termômetro e CRM · Resumo): tampa semitransparente com brilho, parede frontal mais escura e sombra no chão.
   STPizza.svg(itens, rotulo)   itens: [{n: nome já escapado, v: quantidade, c: cor}]   sem nenhum valor: disco cinza */
(function (g) {
  function svg(itens, rot) {
    var tot = itens.reduce(function (s, x) { return s + x.v; }, 0), cx = 160, cy = 88, rx = 138, ry = 72, dp = 26, a = -Math.PI / 2, tampa = '', lado = '';
    var pt = function (t, dy) { return (cx + rx * Math.cos(t)).toFixed(1) + ' ' + (cy + ry * Math.sin(t) + (dy || 0)).toFixed(1); };
    var borda = '" fill-opacity=".62" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" stroke-linejoin="round">';
    (tot ? itens : [{ v: 1, c: '#8a94a8' }]).forEach(function (x) {
      if (!x.v) return;
      var fr = tot ? x.v / tot : 1, b = a + fr * 2 * Math.PI, tt = tot ? '<title>' + x.n + ': ' + x.v + ' (' + Math.round(fr * 100) + '%)</title>' : '';
      tampa += fr > 0.9999 ? '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" style="fill:' + x.c + borda + tt + '</ellipse>'
        : '<path d="M' + cx + ' ' + cy + ' L' + pt(a) + ' A' + rx + ' ' + ry + ' 0 ' + (fr > 0.5 ? 1 : 0) + ' 1 ' + pt(b) + ' Z" style="fill:' + x.c + borda + tt + '</path>';
      var s0 = Math.max(a, 0), s1 = Math.min(b, Math.PI);   /* só o arco da frente (0 a 180°) tem parede à vista */
      if (s1 > s0) lado += '<path d="M' + pt(s0) + ' A' + rx + ' ' + ry + ' 0 0 1 ' + pt(s1) + ' L' + pt(s1, dp) + ' A' + rx + ' ' + ry + ' 0 0 0 ' + pt(s0, dp) + ' Z" style="fill:' + x.c + '" fill-opacity=".85" stroke="#fff" stroke-opacity=".35"/>';
      a = b;
    });
    return '<svg viewBox="0 0 320 200" role="img" aria-label="' + rot + '"><defs><linearGradient id="pzB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="pzS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><filter id="pzF" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + dp + 16) + '" rx="' + (rx - 8) + '" ry="' + (ry - 22) + '" fill="#000" opacity=".28" filter="url(#pzF)"/>' + lado +
      '<path d="M' + pt(0) + ' A' + rx + ' ' + ry + ' 0 0 1 ' + pt(Math.PI) + ' L' + pt(Math.PI, dp) + ' A' + rx + ' ' + ry + ' 0 0 0 ' + pt(0, dp) + ' Z" fill="url(#pzS)" pointer-events="none"/>' + tampa +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#pzB)" pointer-events="none"/></svg>';
  }
  g.STPizza = { svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
