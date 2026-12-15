/* ===== Montador de miçangas ===== */
(function () {
  var stringEl = document.getElementById('builderString');
  var emptyEl = document.getElementById('builderEmpty');
  var feedbackEl = document.getElementById('builderFeedback');
  var resetBtn = document.getElementById('builderReset');
  var orderBtn = document.getElementById('builderOrder');
  var swatches = document.querySelectorAll('.swatch');
  var charms = document.querySelectorAll('.charm');

  var MAX_BEADS = 14;
  var beads = []; // { color, name }
  var selectedCharm = null; // { name, svg }

  function render() {
    stringEl.innerHTML = '';
    beads.forEach(function (bead) {
      var span = document.createElement('span');
      span.className = 'bead';
      span.style.setProperty('--bead-c', bead.color);
      stringEl.appendChild(span);
    });
    if (selectedCharm) {
      var pendant = document.createElement('span');
      pendant.className = 'pendant';
      pendant.setAttribute('aria-hidden', 'true');
      pendant.innerHTML = selectedCharm.svg;
      stringEl.appendChild(pendant);
    }
    emptyEl.style.display = (beads.length || selectedCharm) ? 'none' : 'block';
    feedbackEl.textContent = '';
  }

  swatches.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (beads.length >= MAX_BEADS) {
        feedbackEl.textContent = 'Essa miçanga já está cheia. Toque em limpar pra recomeçar.';
        return;
      }
      beads.push({ color: btn.getAttribute('data-color'), name: btn.getAttribute('data-name') });
      render();
    });
  });

  charms.forEach(function (btn) {
    btn.addEventListener('click', function () {
      charms.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      var key = btn.getAttribute('data-charm');
      if (key === 'none') {
        selectedCharm = null;
      } else {
        selectedCharm = {
          name: btn.getAttribute('data-name'),
          svg: btn.querySelector('svg').outerHTML
        };
      }
      render();
    });
  });

  resetBtn.addEventListener('click', function () {
    beads = [];
    selectedCharm = null;
    charms.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-charm') === 'none' ? 'true' : 'false'); });
    render();
  });

  orderBtn.addEventListener('click', function () {
    if (!beads.length && !selectedCharm) {
      feedbackEl.textContent = 'Escolha pelo menos uma cor pra montar sua combinação.';
      return;
    }
    var parts = beads.map(function (b) { return b.name; });
    if (selectedCharm) {
      parts.push('pingente de ' + selectedCharm.name);
    }
    var text = parts.join(' + ');

    function showConfirmation() {
      feedbackEl.textContent = 'Combinação copiada: ' + text + '. É só colar essa mensagem no contato aqui embaixo.';
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('Quero uma miçanga: ' + text).then(showConfirmation, showConfirmation);
    } else {
      showConfirmation();
    }
  });

  render();
})();

/* ===== Portfólio Recontas: galeria e lightbox ===== */
(function () {
  var gallery = document.getElementById('pfGallery');
  var box = document.getElementById('pfLightbox');
  if (!gallery || !box) return;

  var buttons = Array.prototype.slice.call(gallery.querySelectorAll('.pf-open'));
  var media = document.getElementById('pfLbMedia');
  var titleEl = document.getElementById('pfLbTitle');
  var descEl = document.getElementById('pfLbDesc');
  var current = 0;
  var lastFocus = null;

  // Mostra o desenho de miçangas quando a foto ainda não existe
  buttons.forEach(function (btn) {
    var img = btn.querySelector('img');
    if (!img) return;
    function fail() { btn.classList.add('no-img'); }
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  function render(i) {
    current = (i + buttons.length) % buttons.length;
    var btn = buttons[current];
    var img = btn.querySelector('img');
    media.innerHTML = '';
    if (img && !btn.classList.contains('no-img')) {
      var big = document.createElement('img');
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      big.addEventListener('error', function () {
        media.innerHTML = '';
        media.appendChild(btn.querySelector('.pf-ph').cloneNode(true));
      });
      media.appendChild(big);
    } else {
      media.appendChild(btn.querySelector('.pf-ph').cloneNode(true));
    }
    titleEl.textContent = btn.dataset.title || '';
    descEl.textContent = btn.dataset.desc || '';
  }

  function open(i) {
    lastFocus = document.activeElement;
    render(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('pfLbClose').focus();
  }

  function close() {
    box.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  buttons.forEach(function (btn, i) {
    btn.addEventListener('click', function () { open(i); });
  });
  document.getElementById('pfLbClose').addEventListener('click', close);
  document.getElementById('pfLbPrev').addEventListener('click', function () { render(current - 1); });
  document.getElementById('pfLbNext').addEventListener('click', function () { render(current + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') render(current - 1);
    else if (e.key === 'ArrowRight') render(current + 1);
  });

  // Gesto de deslizar no celular
  var startX = null;
  box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) render(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

/* Menu ativo: o sublinhado segue o clique e a rolagem */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var items = links.map(function (a) {
    return { link: a, el: document.getElementById(a.getAttribute('href').slice(1)) };
  }).filter(function (i) { return i.el; });
  if (!items.length) return;

  var lockUntil = 0;
  var OFFSET = 84; // altura do topo (68px) + folga

  function setActive(link) {
    items.forEach(function (i) {
      var on = i.link === link;
      i.link.classList.toggle('is-active', on);
      if (on) i.link.setAttribute('aria-current', 'true');
      else i.link.removeAttribute('aria-current');
    });
  }

  function update() {
    if (Date.now() < lockUntil) return;
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    var current = null, best = -Infinity;
    items.forEach(function (i) {
      var top = i.el.getBoundingClientRect().top;
      if (top <= OFFSET && top > best) { best = top; current = i.link; }
    });
    if (atBottom) current = items[items.length - 1].link;
    setActive(current);
  }

  links.forEach(function (a) {
    a.addEventListener('click', function () {
      setActive(a);
      lockUntil = Date.now() + 900; // espera a rolagem suave terminar
      setTimeout(update, 950);
    });
  });

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
