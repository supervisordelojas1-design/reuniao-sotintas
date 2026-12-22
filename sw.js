/* Assistente ST — service worker
 *
 * Guarda a casca do app no aparelho. Depósito Alto, estrada de Macaé: sem
 * isto, abrir o app sem sinal dá tela branca. Com isto, ele abre, você lança
 * a despesa com a foto, e o lançamento fica na fila até a rede voltar.
 *
 * Troque o número da versão sempre que subir um index.html novo — é o que
 * faz o aparelho baixar a versão nova em vez de servir a antiga.
 */
var VERSAO = 'ast-v424';
var CASCA  = ['./', './index.html', './niveis.html', './bonus.html', './bonus-gerente.html', './simulador.html', './ranking.html', './proposta.html', './pdi.html', './atualizar.html', './escala.html', './orientacao.html', './logo-orientacao.png', './desafios.html', './desafios-novo.html', './meta-sugestao.html', './contatos.html', './st-central.js?v=1', './pdi-gestores.js?v=2', './pdi-logo.jpg', './st-hora.js?v=1', './st-dados.js?v=93', './st-equipe.js?v=5', './st-novidades.js?v=1', './st-indicadores.js?v=1', './versao.json', './st-anima.js?v=3', './st-mascote.js?v=2', './mascote-soldado.webp?v=1', './st-mascote3d.js?v=1', './mascote-3d.glb?v=1', './agenda.html', './tv.html', './semana.html', './crm.html', './st-crm-resumo.js?v=4', './st-pizza.js?v=1', './uso.html', './provas.html', './avulsas.html', './humor.html', './cadastro.html', './pontos.html', './conteudo.html', './rally.html', './rally-mapa.js?v=1', './st-vidro.css?v=2', './st-vidro.js?v=1', './manifest.json'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSAO).then(function (c) {
    return c.addAll(CASCA).catch(function () { /* offline na instalação: segue */ });
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { return k === VERSAO ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  /* PAGINAS SEMPRE DA REDE: o app nunca mais serve tela velha.
     O cache fica so como socorro quando nao ha sinal. */
  if (e.request.mode === "navigate") {
    e.respondWith(
      /* no-cache: confere com o site (o GitHub guarda cópia por 10 min); só baixa de novo se mudou */
      fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(function () {
        return caches.match(e.request).then(function (r) {
          if (r) return r;
          return caches.match("index.html").then(function (r2) {
            return r2 || caches.match("./");
          });
        });
      })
    );
    return;
  }

  var req = e.request;
  if (req.method !== 'GET') return;                       // POST nunca é cacheado
  var url = new URL(req.url);
  if (url.hostname.indexOf('script.google.com') >= 0) return;  // dados sempre da rede

  /* Rede primeiro, cache como rede de segurança: assim uma versão nova do
     app chega no primeiro acesso com sinal, e o app abre mesmo sem sinal. */
  e.respondWith(
    fetch(url.origin === self.location.origin ? new Request(req, { cache: 'no-cache' }) : req).then(function (resp) {
      if (resp && resp.status === 200 && resp.type === 'basic') {
        var copia = resp.clone();
        caches.open(VERSAO).then(function (c) { c.put(req, copia); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req).then(function (r) {
        if (r) return r;
        /* offline numa navegação: devolve a casca certa. Sem isto, abrir o
           link de agendamento sem sinal servia o app inteiro no lugar dele. */
        var ehAgenda = url.pathname.indexOf('agenda') >= 0;
        return caches.match(ehAgenda ? './agenda.html' : './index.html');
      });
    })
  );
});
