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
