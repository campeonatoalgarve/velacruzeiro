/* App instalável (igual nos dois repositórios: velaligeira e velacruzeiro). Carregado pelo index.html antes do app.js.
   Nome da app: window.APP_NOME; versão da página: window.APP_VERSAO (postos pelo index.html). */
(function () {
  var UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), android = /Android/.test(UA);
  var naApp = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var embutida = false; try { embutida = window.top !== window; } catch (e) { embutida = true; }   // dentro de outra página (iframe) não se instala
  var nome = window.APP_NOME || 'Campeonato', pedido = null, TEM = 'ca_app_sim:' + location.pathname;   // uma marca por app: as duas páginas partilham o localStorage
  function marca(k, v) { try { if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) {} }
  function tem(k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } }
  var instalada = tem(TEM);   // já instalada a partir deste navegador
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  var css = document.createElement('style');
  css.textContent = '.appjan{position:fixed;inset:0;z-index:10000;background:rgba(0,20,40,.6);display:grid;place-items:center;padding:16px}.appjan .card{max-width:420px;width:100%;color:var(--ink);max-height:90vh;overflow:auto}.appjan ol{padding-left:22px;margin:10px 0}.appjan li{margin:8px 0}' +
    '.troca{background:#071c2c;font:600 15px "Barlow Semi Condensed",Barlow,system-ui,sans-serif}.troca .wrap{display:flex;gap:4px;padding:5px max(5vw,16px) 0}.troca a,.troca span{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:4px 14px;border-radius:9px 9px 0 0;color:#d5e2ec;text-decoration:none;white-space:nowrap}.troca span{background:var(--sea);color:#fff}.troca a::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--cor);box-shadow:0 0 0 1.5px #fff}.troca a:hover{background:rgba(255,255,255,.12);color:#fff;text-decoration:underline}.troca a:focus-visible{outline:3px solid var(--flag,#f4c20d);outline-offset:-3px}@media print{.troca{display:none}}' +
    'nav .appbtn{display:inline-flex;align-items:center;gap:7px;background:var(--flag,#f4c20d);border:0;color:#10273a;font:700 16px "Barlow Semi Condensed",Barlow,system-ui,sans-serif;border-radius:20px;min-height:38px;padding:6px 14px;margin:2px 0 2px 6px;white-space:nowrap;cursor:pointer}@media(max-width:760px){nav .appbtn{font-size:15px;padding:5px 11px;gap:5px;margin-left:4px;min-height:36px;align-self:center}}nav .appbtn:hover{filter:brightness(1.08)}nav .appbtn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.appbar{position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;margin:auto;max-width:520px;background:#0a2c48;color:#fff;border-radius:12px;padding:10px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between;box-shadow:0 2px 12px rgba(0,0,0,.4);font:500 15px Barlow,sans-serif}.appbar button{flex:none}';
  document.head.appendChild(css);

  if ('serviceWorker' in navigator && !embutida && window.isSecureContext)
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });

  function redesenha() { if (window.APP_LIGA) APP_LIGA.desenha(); }
  window.addEventListener('beforeinstallprompt', function (ev) { if (embutida) return; ev.preventDefault(); pedido = ev; instalada = false; marca(TEM, false); redesenha(); });   // só acontece quando não está instalada
  window.addEventListener('appinstalled', function () { instalada = true; pedido = null; marca(TEM, true); document.querySelectorAll('.appbtn').forEach(function (x) { x.remove(); }); });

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
      if (/FBAN|FBAV|Instagram|WhatsApp/.test(UA)) return ['Abra esta página no Safari (no menu, «Abrir no Safari» ou «Abrir no navegador»).', 'Depois toque outra vez em «Instalar app».'];
      return ['Toque no botão Partilhar (o quadrado com a seta para cima). Se não o vir, está dentro do menu «···».', 'Escolha «Adicionar ao ecrã principal». Se não aparecer logo, desça na lista ou toque em «Ver mais».', 'Se aparecer a opção «Abrir como app web», deixe-a ligada e toque em «Adicionar».'];
    }
    if (android) return ['Abra o menu do navegador (⋮ ou ≡).', 'Escolha «Instalar app» ou «Adicionar ao ecrã principal».', 'Confirme em «Instalar».'];
    if (/Macintosh/.test(UA) && /Safari/.test(UA) && !/Chrome|Chromium|Edg|Firefox/.test(UA)) return ['No Safari, abra o menu «Ficheiro».', 'Escolha «Adicionar à Dock».'];
    return ['Abra esta página no Chrome ou no Edge.', 'Na barra do endereço, à direita, carregue no símbolo de instalar (ou no menu, «Instalar»).', 'Se já a instalou, abra-a pelo ícone «' + nome + '» no menu do computador.'];
  }
  function instalar() {
    if (pedido) { var p = pedido; pedido = null; p.prompt(); p.userChoice.then(redesenha, redesenha); return; }
    janela('<h2>Instalar a app «' + nome + '»</h2><ol>' + passos().map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>' +
      (ios ? '<p class="note">Na app é preciso entrar outra vez com o seu utilizador.</p>' : '') + '<div class="row" style="margin-top:14px"><button type="button" class="pri" data-fecha>Percebi</button></div>');
  }
  var pode = function () { return !naApp && !embutida; };

  var TROCA = false;   // barra «Vela Ligeira | Vela Cruzeiro» escondida a pedido do Rui (2026-12-25); pôr true para a mostrar
  window.APPM = {
    naApp: naApp,
    troca: function () {   // barra por cima do cabeçalho, para passar de uma página para a outra: só no navegador, nunca na app
      if (!TROCA || !pode()) return '';
      return '<div class="troca" role="navigation" aria-label="Vela Ligeira e Vela Cruzeiro"><div class="wrap">' + [['velaligeira', 'Vela Ligeira', '#1c7fc0'], ['velacruzeiro', 'Vela Cruzeiro', '#d3263c']].map(function (p) {
        return p[1] === nome ? '<span aria-current="true">' + p[1] + '</span>' : '<a href="../' + p[0] + '/" style="--cor:' + p[2] + '">' + p[1] + '</a>'; }).join('') + '</div></div>';
    },
    botao: function () {   // cabeçalho, em todos os separadores
      if (!pode() || instalada) return '';
      return '<button type="button" class="appbtn" data-app="instalar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Instalar app</button>';
    },
    cartao: function () { return ''; },   // o convite por baixo do mapa saiu (2026-12-24); fica para cópias antigas do app.js que ainda o chamem
    rodape: function () {
      return naApp ? ' · <button type="button" class="linkbtn" data-app="atualizar">Atualizar</button>' : '';   // instalar: só no cabeçalho
    }
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-app]'); if (!b) return; var a = b.getAttribute('data-app');
    if (a === 'instalar') instalar();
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
