/* App instalável (igual nos dois repositórios: velaligeira e velacruzeiro). Carregado pelo index.html antes do app.js.
   Nome da app: window.APP_NOME; versão da página: window.APP_VERSAO (postos pelo index.html). */
(function () {
  var UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), android = /Android/.test(UA);
  var naApp = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var embutida = false; try { embutida = window.top !== window; } catch (e) { embutida = true; }   // dentro de outra página (iframe) não se instala
  var nome = window.APP_NOME || 'Campeonato', pedido = null, instalada = false, FECHO = 'ca_app_nao';
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  var css = document.createElement('style');
  css.textContent = '.appinst{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.appinst img{width:52px;height:52px;flex:none}.appinst p{margin:0;flex:1 1 200px}.appinst .row{margin:0}' +
    '.appjan{position:fixed;inset:0;z-index:10000;background:rgba(0,20,40,.6);display:grid;place-items:center;padding:16px}.appjan .card{max-width:420px;width:100%;color:var(--ink);max-height:90vh;overflow:auto}.appjan ol{padding-left:22px;margin:10px 0}.appjan li{margin:8px 0}' +
    '.appbar{position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;margin:auto;max-width:520px;background:#0a2c48;color:#fff;border-radius:12px;padding:10px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between;box-shadow:0 2px 12px rgba(0,0,0,.4);font:500 15px Barlow,sans-serif}.appbar button{flex:none}';
  document.head.appendChild(css);

  if ('serviceWorker' in navigator && !embutida && window.isSecureContext)
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });

  function redesenha() { if (window.APP_LIGA) APP_LIGA.desenha(); }
  window.addEventListener('beforeinstallprompt', function (ev) { if (embutida) return; ev.preventDefault(); pedido = ev; redesenha(); });
  window.addEventListener('appinstalled', function () { instalada = true; pedido = null; redesenha(); });

  function janela(html) {
    var j = el('<div class="appjan" role="dialog" aria-modal="true"><div class="card">' + html + '</div></div>'), antes = document.activeElement;
    function fecha() { j.remove(); document.removeEventListener('keydown', tecla); if (antes && antes.focus) antes.focus(); }
    function tecla(e) { if (e.key === 'Escape') fecha(); }
    j.addEventListener('click', function (e) { if (e.target === j || e.target.closest('[data-fecha]')) fecha(); });
    document.addEventListener('keydown', tecla); document.body.appendChild(j); var b = j.querySelector('button'); if (b) b.focus();
    return { j: j, fecha: fecha };
  }
  function passos() {
    if (ios) {
      if (/FBAN|FBAV|Instagram|WhatsApp/.test(UA)) return ['Abra esta página no Safari (no menu, «Abrir no Safari» ou «Abrir no navegador»).', 'Depois toque outra vez em «Instalar a app».'];
      return ['Toque no botão Partilhar (o quadrado com a seta para cima). Se não o vir, está dentro do menu «···».', 'Escolha «Adicionar ao ecrã principal». Se não aparecer logo, desça na lista ou toque em «Ver mais».', 'Se aparecer a opção «Abrir como app web», deixe-a ligada e toque em «Adicionar».'];
    }
    if (android) return ['Abra o menu do navegador (⋮ ou ≡).', 'Escolha «Instalar app» ou «Adicionar ao ecrã principal».', 'Confirme em «Instalar».'];
    if (/Macintosh/.test(UA) && /Safari/.test(UA) && !/Chrome|Chromium|Edg|Firefox/.test(UA)) return ['No Safari, abra o menu «Ficheiro».', 'Escolha «Adicionar à Dock».'];
    return ['Abra esta página no Chrome ou no Edge.', 'Na barra do endereço, à direita, carregue no símbolo de instalar (ou no menu, «Instalar»).'];
  }
  function instalar() {
    if (pedido) { var p = pedido; pedido = null; p.prompt(); p.userChoice.then(redesenha, redesenha); return; }
    janela('<h2>Instalar a app «' + nome + '»</h2><ol>' + passos().map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>' +
      (ios ? '<p class="note">Na app é preciso entrar outra vez com o seu utilizador.</p>' : '') + '<div class="row" style="margin-top:14px"><button type="button" class="pri" data-fecha>Percebi</button></div>');
  }
  function recusou() { try { return !!localStorage.getItem(FECHO); } catch (e) { return false; } }
  var pode = function () { return !naApp && !instalada && !embutida; };

  window.APPM = {
    naApp: naApp,
    cartao: function () {   // página inicial: só em telemóvel ou tablet, até a pessoa dizer «Agora não»
      if (!pode() || recusou() || !(ios || android)) return '';
      return '<section class="band" style="padding-bottom:0"><div class="wrap"><div class="card appinst"><img src="app-192.png" alt=""><p><b>Instale a app «' + nome + '»</b><br><span class="note">Fica com o ícone no telemóvel e abre mesmo com pouca rede.</span></p><div class="row"><button type="button" class="pri" data-app="instalar">Instalar</button><button type="button" class="ghost" data-app="nao">Agora não</button></div></div></div></section>';
    },
    rodape: function () {
      if (naApp) return ' · <button type="button" class="linkbtn" data-app="atualizar">Atualizar</button>';
      return pode() ? ' · <button type="button" class="linkbtn" data-app="instalar">Instalar a app</button>' : '';
    }
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-app]'); if (!b) return; var a = b.getAttribute('data-app');
    if (a === 'instalar') instalar();
    if (a === 'nao') { try { localStorage.setItem(FECHO, '1'); } catch (e) {} redesenha(); if (!recusou()) b.closest('section').remove(); }
    if (a === 'atualizar') location.reload();
  });

  /* A app fica aberta dias seguidos: ao voltar a ela, vê se há versão nova da página e, sem sessão iniciada, vai buscar os dados. */
  var saiu = 0;
  function versaoNova() {
    if (document.getElementById('appNova')) return;
    fetch('index.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var v = (t.match(/VERSAO = '([\w.-]+)'/) || [])[1]; if (!v || !window.APP_VERSAO || v === APP_VERSAO || document.getElementById('appNova')) return;
      document.body.appendChild(el('<div class="appbar" id="appNova" role="status"><span>Há uma versão nova da app.</span><button type="button" class="sm" data-app="atualizar">Atualizar</button></div>'));
    }).catch(function () {});
  }
  if (naApp) document.addEventListener('visibilitychange', function () {
    if (document.hidden) { saiu = Date.now(); return; }
    if (!saiu || Date.now() - saiu < 5 * 60000) return; saiu = 0;
    if (window.SEM_REDE) { location.reload(); return; }
    versaoNova(); if (window.APP_LIGA) APP_LIGA.volta();
  });

  /* iPhone, dentro da app: não há separadores nem descargas como no Safari, e um PDF aberto por cima da app deixa a pessoa sem
     botão para voltar. Por isso os ficheiros criados na página abrem a folha de partilha do iPhone (ver, imprimir, guardar, enviar).
     A partilha exige um toque da pessoa; como o ficheiro demora a criar, mostra-se primeiro uma janela com o botão. */
  if (ios && naApp && window.File && navigator.canShare) {
    var abre = window.open.bind(window);
    window.open = function (u) { return u ? abre.apply(null, arguments) : null; };   // sem separador vazio, a página segue pela descarga
    var entrega = function (a) {
      if (!a.hasAttribute('download') || !/^blob:/.test(a.href)) return false;
      var n = a.getAttribute('download') || 'documento.pdf';
      fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
        var f = new File([b], n, { type: b.type && b.type !== 'application/octet-stream' ? b.type : /\.pdf$/i.test(n) ? 'application/pdf' : 'application/octet-stream' });
        var J = janela('<h2>Ficheiro pronto</h2><p id="appFich" style="overflow-wrap:anywhere"></p><div class="row" style="margin-top:14px"><button type="button" class="pri" id="appPart">Ver ou guardar</button><button type="button" class="ghost" data-fecha>Fechar</button></div>');
        J.j.querySelector('#appFich').textContent = n;
        J.j.querySelector('#appPart').addEventListener('click', function () {
          if (!navigator.canShare({ files: [f] })) { J.j.querySelector('#appFich').textContent = 'Este tipo de ficheiro não se pode guardar a partir da app. Abra a página no Safari.'; return; }
          navigator.share({ files: [f] }).then(J.fecha, function (e) { if (!e || e.name !== 'AbortError') J.j.querySelector('#appFich').textContent = 'Não foi possível abrir o ficheiro. Tente outra vez.'; });
        });
      }).catch(function () { janela('<h2>Não foi possível abrir o ficheiro</h2><div class="row"><button type="button" class="pri" data-fecha>Fechar</button></div>'); });
      return true;
    };
    var P = HTMLAnchorElement.prototype, click = P.click, disp = P.dispatchEvent;
    P.click = function () { if (!entrega(this)) click.call(this); };
    P.dispatchEvent = function (ev) { return ev && ev.type === 'click' && entrega(this) ? true : disp.call(this, ev); };   // o jsPDF usa este
  }
})();
