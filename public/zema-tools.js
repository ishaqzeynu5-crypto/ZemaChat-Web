(function () {
  if (window.__zemaToolsInit) return;
  window.__zemaToolsInit = true;

  const GHOST_KEY = 'zema_ghost_state';
  const PIN_KEY = 'zema_pin_code';

  function getGhost() {
    try {
      return Object.assign({ hideRead: false, hideTyping: false, hideStories: false }, JSON.parse(localStorage.getItem(GHOST_KEY) || '{}'));
    } catch {
      return { hideRead: false, hideTyping: false, hideStories: false };
    }
  }

  let ghostCh = null;
  function broadcastGhost() {
    if (!ghostCh) return;
    const g = getGhost();
    ghostCh.postMessage({ type: 'SET_STATE', hideRead: g.hideRead, hideTyping: g.hideTyping, hideStories: g.hideStories });
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ghostCh = new BroadcastChannel('zema_ghost');
      ghostCh.onmessage = function (ev) {
        if (ev.data && ev.data.type === 'REQUEST_STATE') broadcastGhost();
      };
      setTimeout(broadcastGhost, 800);
      setTimeout(broadcastGhost, 3000);
    }
  } catch {}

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
      '<button class="zema-pill zema-pill-dark" id="zema-btn-tools">⚡</button>' +
      '<button class="zema-pill zema-pill-dark" id="zema-btn-ghost">👻</button>' +
      '<button class="zema-pill zema-pill-dark" id="zema-btn-lock">🔒</button>';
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

    // --- PIN LOCK SCREEN ---
    const lockScreen = document.createElement('div');
    lockScreen.id = 'zema-lock-screen';
    lockScreen.style.cssText = 'position:fixed;inset:0;z-index:200000;background:#0e0e10;display:none;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:-apple-system,BlinkMacSystemFont,sans-serif;';
    document.body.appendChild(lockScreen);

    function showLockScreen() {
      const savedPin = localStorage.getItem(PIN_KEY);
      if (!savedPin) return;
      let entered = '';
      lockScreen.style.display = 'flex';
      function renderLock(errMsg) {
        const dots = [0,1,2,3].map(function (i) {
          return '<span style="width:14px;height:14px;border-radius:50%;display:inline-block;margin:0 8px;border:2px solid #d4af37;background:' + (i < entered.length ? '#d4af37' : 'transparent') + ';"></span>';
        }).join('');
        const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'].map(function (k) {
          if (!k) return '<div></div>';
          return '<button class="zema-pin-key" data-k="' + k + '" style="width:68px;height:68px;border-radius:50%;border:1px solid rgba(212,175,55,0.4);background:rgba(255,255,255,0.06);color:#fff;font-size:22px;font-weight:600;cursor:pointer;">' + k + '</button>';
        }).join('');
        lockScreen.innerHTML =
          '<div style="color:#d4af37;font-size:22px;font-weight:700;margin-bottom:6px;">Zema Chat</div>' +
          '<div style="opacity:0.75;font-size:13px;margin-bottom:18px;">' + (errMsg || 'Enter 4-digit PIN') + '</div>' +
          '<div style="margin-bottom:28px;">' + dots + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,68px);gap:14px;">' + keys + '</div>';
        lockScreen.querySelectorAll('.zema-pin-key').forEach(function (btn) {
          btn.onclick = function () {
            const k = btn.dataset.k;
            if (k === '⌫') { entered = entered.slice(0, -1); renderLock(); return; }
            if (entered.length < 4) entered += k;
            if (entered.length === 4) {
              if (entered === savedPin) {
                lockScreen.style.display = 'none';
              } else {
                entered = '';
                renderLock('Wrong PIN — try again');
              }
            } else {
              renderLock();
            }
          };
        });
      }
      renderLock();
    }
    if (localStorage.getItem(PIN_KEY)) showLockScreen();

    // --- SOCIAL ---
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

    // --- WAAS ---
    document.getElementById('zema-btn-waas').onclick = function () {
      openModal(
        'Waas Escrow',
        '<iframe class="zema-iframe" src="https://waas-server.onrender.com"></iframe>' +
        '<div style="margin-top:10px;text-align:center;">' +
        '<a class="zema-link-btn" href="https://waas-server.onrender.com" target="_blank" rel="noopener">Open Waas in Full Tab ↗</a>' +
        '</div>'
      );
    };

    // --- GHOST MODE ---
    document.getElementById('zema-btn-ghost').onclick = function () {
      const g = getGhost();
      function row(id, label, desc, checked) {
        return '<label style="display:flex;align-items:center;justify-content:space-between;padding:12px;margin-bottom:8px;border-radius:14px;background:rgba(255,255,255,0.06);border:1px solid rgba(212,175,55,0.22);cursor:pointer;">' +
          '<div><div style="font-weight:700;font-size:14px;">' + label + '</div><div style="font-size:12px;opacity:0.7;">' + desc + '</div></div>' +
          '<input type="checkbox" id="' + id + '" ' + (checked ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#d4af37;"/>' +
          '</label>';
      }
      openModal(
        '👻 Zema Ghost Mode',
        row('zg-stories', 'Hide Story Views', 'View stories without appearing in viewer list', g.hideStories) +
        row('zg-read', 'Hide Read Receipts', 'Read chats without sending blue ticks', g.hideRead) +
        row('zg-typing', 'Hide Typing Status', 'Hide "typing..." indicator from others', g.hideTyping) +
        '<div style="font-size:11.5px;opacity:0.65;text-align:center;margin-top:8px;">Changes apply immediately ✓</div>'
      );
      ['zg-stories', 'zg-read', 'zg-typing'].forEach(function (id) {
        document.getElementById(id).onchange = function () {
          const next = {
            hideStories: document.getElementById('zg-stories').checked,
            hideRead: document.getElementById('zg-read').checked,
            hideTyping: document.getElementById('zg-typing').checked
          };
          localStorage.setItem(GHOST_KEY, JSON.stringify(next));
          broadcastGhost();
        };
      });
    };

    // --- LOCK SETTINGS ---
    document.getElementById('zema-btn-lock').onclick = function () {
      const hasPin = Boolean(localStorage.getItem(PIN_KEY));
      openModal(
        '🔒 Zema PIN Lock',
        (hasPin
          ? '<button id="zema-lock-now" class="zema-pill zema-pill-gold" style="width:100%;margin-bottom:10px;">Lock App Now 🔒</button>' +
            '<button id="zema-pin-remove" class="zema-pill zema-pill-dark" style="width:100%;margin-bottom:12px;">Remove PIN</button>'
          : '') +
        '<input id="zema-pin-input" class="zema-input" type="password" inputmode="numeric" maxlength="4" placeholder="Set 4-digit PIN (e.g. 1234)"/>' +
        '<button id="zema-pin-save" class="zema-pill zema-pill-gold" style="width:100%;">Save PIN ✓</button>'
      );
      if (hasPin) {
        document.getElementById('zema-lock-now').onclick = function () {
          overlay.classList.remove('open');
          showLockScreen();
        };
        document.getElementById('zema-pin-remove').onclick = function () {
          localStorage.removeItem(PIN_KEY);
          overlay.classList.remove('open');
        };
      }
      document.getElementById('zema-pin-save').onclick = function () {
        const v = document.getElementById('zema-pin-input').value.trim();
        if (!/^\d{4}$/.test(v)) { alert('Please enter exactly 4 digits'); return; }
        localStorage.setItem(PIN_KEY, v);
        overlay.classList.remove('open');
        showLockScreen();
      };
    };

    // --- TOOLS: QUICK REPLIES + PRICE CARD + PHOTO WATERMARK ---
    document.getElementById('zema-btn-tools').onclick = function () {
      const saved = JSON.parse(localStorage.getItem('zema_quick_replies') || '["ሰላም! እንዴት ልረዳህ?","ዋጋው እና አድራሻው ይኸውልህ:"]');
      const listHtml = saved.map(function (txt, idx) {
        return '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
          '<button class="zema-link-btn zema-copy-btn" data-idx="' + idx + '" style="flex:1;justify-content:flex-start;">' + txt.replace(/</g, '&lt;') + '</button>' +
          '<button class="zema-close zema-del-btn" data-idx="' + idx + '">🗑</button></div>';
      }).join('');

      openModal(
        '⚡ Zema Tools',
        '<div style="display:flex;gap:6px;margin-bottom:12px;">' +
          '<button class="zema-pill zema-pill-gold" id="zt-tab-wm" style="flex:1;padding:6px;">Watermark</button>' +
          '<button class="zema-pill zema-pill-dark" id="zt-tab-qr" style="flex:1;padding:6px;">Replies</button>' +
          '<button class="zema-pill zema-pill-dark" id="zt-tab-pc" style="flex:1;padding:6px;">Price Card</button>' +
        '</div>' +
        '<div id="zt-pane-wm">' +
          '<input type="file" id="zw-photo" accept="image/*" class="zema-input"/>' +
          '<input id="zw-text" class="zema-input" placeholder="Watermark text (e.g. @ethiomenbrand)" value="' + (localStorage.getItem('zema_wm_text') || 'Zema Chat') + '"/>' +
          '<select id="zw-pos" class="zema-input"><option value="br">Bottom Right</option><option value="bl">Bottom Left</option><option value="tr">Top Right</option><option value="tl">Top Left</option><option value="c">Center</option></select>' +
          '<canvas id="zw-canvas" style="width:100%;border-radius:12px;display:none;margin-bottom:8px;border:1px solid rgba(212,175,55,0.35);"></canvas>' +
          '<button id="zw-dl" class="zema-pill zema-pill-gold" style="width:100%;display:none;">Download Watermarked Photo ⬇</button>' +
        '</div>' +
        '<div id="zt-pane-qr" style="display:none;">' +
          listHtml +
          '<input id="zema-new-qr" class="zema-input" placeholder="Add new quick reply..."/>' +
          '<button id="zema-add-qr" class="zema-pill zema-pill-gold" style="width:100%;">+ Save Reply</button>' +
        '</div>' +
        '<div id="zt-pane-pc" style="display:none;">' +
          '<input id="zema-pc-item" class="zema-input" placeholder="Item name"/>' +
          '<input id="zema-pc-price" class="zema-input" placeholder="Price (e.g. 8,500 ETB)"/>' +
          '<input id="zema-pc-del" class="zema-input" placeholder="Delivery info"/>' +
          '<button id="zema-pc-copy" class="zema-pill zema-pill-gold" style="width:100%;">Copy Price Card 📋</button>' +
        '</div>'
      );

      function switchTab(active) {
        ['wm', 'qr', 'pc'].forEach(function (t) {
          document.getElementById('zt-pane-' + t).style.display = (t === active) ? 'block' : 'none';
          document.getElementById('zt-tab-' + t).className = 'zema-pill ' + (t === active ? 'zema-pill-gold' : 'zema-pill-dark');
        });
      }
      document.getElementById('zt-tab-wm').onclick = function () { switchTab('wm'); };
      document.getElementById('zt-tab-qr').onclick = function () { switchTab('qr'); };
      document.getElementById('zt-tab-pc').onclick = function () { switchTab('pc'); };

      // Watermark canvas renderer
      let loadedImg = null;
      function drawWatermark() {
        if (!loadedImg) return;
        const c = document.getElementById('zw-canvas');
        c.width = loadedImg.width;
        c.height = loadedImg.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(loadedImg, 0, 0);
        const text = document.getElementById('zw-text').value.trim();
        localStorage.setItem('zema_wm_text', text);
        if (text) {
          const fs = Math.max(22, Math.round(c.width * 0.045));
          ctx.font = 'bold ' + fs + 'px sans-serif';
          ctx.fillStyle = 'rgba(212, 175, 55, 0.88)';
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 8;
          const tw = ctx.measureText(text).width;
          const pad = Math.round(c.width * 0.04);
          const pos = document.getElementById('zw-pos').value;
          let x = c.width - tw - pad, y = c.height - pad;
          if (pos === 'bl') { x = pad; y = c.height - pad; }
          else if (pos === 'tr') { x = c.width - tw - pad; y = pad + fs; }
          else if (pos === 'tl') { x = pad; y = pad + fs; }
          else if (pos === 'c') { x = (c.width - tw) / 2; y = c.height / 2; }
          ctx.fillText(text, x, y);
        }
        c.style.display = 'block';
        document.getElementById('zw-dl').style.display = 'block';
      }
      document.getElementById('zw-photo').onchange = function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const img = new Image();
        img.onload = function () { loadedImg = img; drawWatermark(); };
        img.src = URL.createObjectURL(f);
      };
      document.getElementById('zw-text').oninput = drawWatermark;
      document.getElementById('zw-pos').onchange = drawWatermark;
      document.getElementById('zw-dl').onclick = function () {
        const a = document.createElement('a');
        a.download = 'zema-watermarked.jpg';
        a.href = document.getElementById('zw-canvas').toDataURL('image/jpeg', 0.92);
        a.click();
      };

      // Quick replies & price card handlers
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
          switchTab('qr');
        };
      });
      document.getElementById('zema-add-qr').onclick = function () {
        const val = document.getElementById('zema-new-qr').value.trim();
        if (!val) return;
        saved.push(val);
        localStorage.setItem('zema_quick_replies', JSON.stringify(saved));
        document.getElementById('zema-btn-tools').click();
        switchTab('qr');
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
