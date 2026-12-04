(function () {
  if (window.__zemaToolsInit) return;
  window.__zemaToolsInit = true;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    document.title = 'Zema Chat';

    const bar = document.createElement('div');
    bar.id = 'zema-bar';
    bar.innerHTML =
      '<button class="zema-pill zema-pill-dark" id="zema-btn-social">Social</button>' +
      '<button class="zema-pill zema-pill-gold" id="zema-btn-waas">Waas</button>' +
      '<button class="zema-pill zema-pill-dark" id="zema-btn-tools">⚡</button>';
    document.body.appendChild(bar);

    const overlay = document.createElement('div');
    overlay.id = 'zema-overlay';
    overlay.innerHTML = '<div class="zema-modal" id="zema-modal-body"></div>';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) overlay.classList.remove('open');
    });

    function openModal(title, html) {
      const box = document.getElementById('zema-modal-body');
      box.innerHTML =
        '<div class="zema-modal-header">' +
        '<div class="zema-modal-title">' + title + '</div>' +
        '<button class="zema-close" id="zema-close-btn">✕</button>' +
        '</div>' + html;
      overlay.classList.add('open');
      document.getElementById('zema-close-btn').onclick = function () {
        overlay.classList.remove('open');
      };
    }

    document.getElementById('zema-btn-social').onclick = function () {
      const sites = [
        ['TikTok', 'https://www.tiktok.com'],
        ['YouTube', 'https://www.youtube.com'],
        ['Instagram', 'https://www.instagram.com'],
        ['Facebook', 'https://www.facebook.com'],
        ['Sofascore', 'https://www.sofascore.com'],
        ['X', 'https://x.com']
      ];
      const grid = sites.map(function (s) {
        return '<a class="zema-link-btn" href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + ' ↗</a>';
      }).join('');
      openModal('Zema Social', '<div class="zema-grid">' + grid + '</div>');
    };

    document.getElementById('zema-btn-waas').onclick = function () {
      openModal(
        'Waas Escrow',
        '<iframe class="zema-iframe" src="https://waas-server.onrender.com"></iframe>' +
        '<div style="margin-top:10px;text-align:center;">' +
        '<a class="zema-link-btn" href="https://waas-server.onrender.com" target="_blank" rel="noopener">Open Waas in Full Tab ↗</a>' +
        '</div>'
      );
    };

    document.getElementById('zema-btn-tools').onclick = function () {
      const saved = JSON.parse(localStorage.getItem('zema_quick_replies') || '["ሰላም! እንዴት ልረዳህ?","ዋጋው እና አድራሻው ይኸውልህ:"]');
      const listHtml = saved.map(function (txt, idx) {
        return '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
          '<button class="zema-link-btn zema-copy-btn" data-idx="' + idx + '" style="flex:1;justify-content:flex-start;">' + txt.replace(/</g, '&lt;') + '</button>' +
          '<button class="zema-close zema-del-btn" data-idx="' + idx + '">🗑</button></div>';
      }).join('');
      openModal(
        'Zema Quick Replies & Price Card',
        '<div style="margin-bottom:10px;font-size:12px;opacity:0.75;">Tap any reply to copy to clipboard:</div>' +
        listHtml +
        '<input id="zema-new-qr" class="zema-input" placeholder="Add new quick reply..."/>' +
        '<button id="zema-add-qr" class="zema-pill zema-pill-gold" style="width:100%;margin-bottom:14px;">+ Save Reply</button>' +
        '<div style="font-weight:700;color:#d4af37;margin-bottom:6px;">Quick Price Card</div>' +
        '<input id="zema-pc-item" class="zema-input" placeholder="Item name (e.g. Nike Air Max)"/>' +
        '<input id="zema-pc-price" class="zema-input" placeholder="Price (e.g. 8,500 ETB)"/>' +
        '<input id="zema-pc-del" class="zema-input" placeholder="Delivery info (e.g. Addis Ababa free)"/>' +
        '<button id="zema-pc-copy" class="zema-pill zema-pill-dark" style="width:100%;">Copy Price Card 📋</button>'
      );
      document.querySelectorAll('.zema-copy-btn').forEach(function (b) {
        b.onclick = function () {
          navigator.clipboard.writeText(saved[Number(b.dataset.idx)]);
          b.textContent = 'Copied ✓';
          setTimeout(function () { overlay.classList.remove('open'); }, 500);
        };
      });
      document.querySelectorAll('.zema-del-btn').forEach(function (b) {
        b.onclick = function () {
          saved.splice(Number(b.dataset.idx), 1);
          localStorage.setItem('zema_quick_replies', JSON.stringify(saved));
          document.getElementById('zema-btn-tools').click();
        };
      });
      document.getElementById('zema-add-qr').onclick = function () {
        const val = document.getElementById('zema-new-qr').value.trim();
        if (!val) return;
        saved.push(val);
        localStorage.setItem('zema_quick_replies', JSON.stringify(saved));
        document.getElementById('zema-btn-tools').click();
      };
      document.getElementById('zema-pc-copy').onclick = function () {
        const item = document.getElementById('zema-pc-item').value.trim();
        const price = document.getElementById('zema-pc-price').value.trim();
        const del = document.getElementById('zema-pc-del').value.trim();
        const card = '🛍 ' + (item || 'Product') + '\n💰 Price: ' + (price || '-') + '\n🚚 Delivery: ' + (del || 'Available') + '\n✨ Sent via Zema Chat';
        navigator.clipboard.writeText(card);
        document.getElementById('zema-pc-copy').textContent = 'Price Card Copied ✓';
        setTimeout(function () { overlay.classList.remove('open'); }, 600);
      };
    };
  });
})();
