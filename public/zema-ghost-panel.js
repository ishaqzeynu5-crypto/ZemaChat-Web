(function () {
  if (window.__zemaGhostPanelInit) return;
  window.__zemaGhostPanelInit = true;

  const CFG_KEY = 'zema_ghost_config_v2';
  const PIN_KEY = 'zema_chat_lock_pin';
  const LEGACY_PIN_KEY = 'zema_pin';
  const LOCKED_KEY = 'zema_locked_chats';

  let activeUnlockedId = null;
  let lastSeenChatId = '';

  const defaultCfg = {
    hideOnline: false,
    hideRead: false,
    hideTyping: false,
    hideStoryView: false,
    saveDeleted: false,
  };

  function getCfg() {
    try {
      return Object.assign({}, defaultCfg, JSON.parse(localStorage.getItem(CFG_KEY) || '{}'));
    } catch (_) {
      return Object.assign({}, defaultCfg);
    }
  }

  function saveCfg(cfg) {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    broadcastCfg(cfg);
  }

  let ghostCh = null;
  try {
    ghostCh = new BroadcastChannel('zema_ghost');
    ghostCh.onmessage = function (ev) {
      if (ev.data && ev.data.type === 'REQUEST_SYNC') {
        broadcastCfg(getCfg());
      }
    };
  } catch (_) {}

  function broadcastCfg(cfg) {
    if (!ghostCh) return;
    try {
      ghostCh.postMessage(Object.assign({ type: 'SYNC_CONFIG' }, cfg));
    } catch (_) {}
  }

  function getPin() {
    return localStorage.getItem(PIN_KEY) || localStorage.getItem(LEGACY_PIN_KEY) || '';
  }

  function setPin(val) {
    localStorage.setItem(PIN_KEY, val);
    localStorage.setItem(LEGACY_PIN_KEY, val);
  }

  function getLockedChats() {
    try {
      return JSON.parse(localStorage.getItem(LOCKED_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function saveLockedChats(map) {
    localStorage.setItem(LOCKED_KEY, JSON.stringify(map));
  }

  function getCurrentChatId() {
    const h = (window.location.hash || '').replace(/^#/, '').trim();
    if (!h || h === '0') return '';
    return h.split('_')[0].split('?')[0].split('/')[0];
  }

  function getCurrentChatTitle() {
    const selectors = [
      '#MiddleColumn .MiddleHeader .fullName',
      '#MiddleColumn .MiddleHeader h3',
      '.MiddleHeader .title h3',
      '.ChatInfo .fullName',
      '.MiddleHeader .info .title',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.textContent && el.textContent.trim()) return el.textContent.trim();
    }
    const cid = getCurrentChatId();
    return cid ? (cid.startsWith('-100') ? 'Channel / Group' : 'Chat') : '';
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function injectStyles() {
    if (document.getElementById('zema-ghost-panel-style')) return;
    const st = document.createElement('style');
    st.id = 'zema-ghost-panel-style';
    st.textContent = `
      #zema-lock-fab { display: none !important; }
      #zema-ghost-fab {
        position: fixed;
        right: 16px;
        bottom: 146px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: #141418;
        border: 1.5px solid #D4AF37;
        color: #D4AF37;
        font-size: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
        cursor: pointer;
        z-index: 99990;
        transition: transform 0.15s ease;
      }
      #zema-ghost-fab:active { transform: scale(0.92); }
      #zema-ghost-fab.active {
        background: linear-gradient(135deg, #D4AF37, #B58E22);
        color: #0E0E11;
      }
      #zema-ghost-overlay, #zema-chat-lock-screen {
        position: fixed;
        inset: 0;
        background: #0E0E11;
        display: none;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #F5F5F7;
      }
      #zema-ghost-overlay { z-index: 2147483630; overflow-y: auto; }
      #zema-ghost-overlay.open { display: flex; }
      #zema-chat-lock-screen {
        z-index: 2147483645;
        background: rgba(10, 10, 13, 0.98);
        backdrop-filter: blur(22px);
        -webkit-backdrop-filter: blur(22px);
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      #zema-chat-lock-screen.open { display: flex; }
      .zg-header {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 16px 18px;
        background: #0E0E11;
        position: sticky;
        top: 0;
        z-index: 2;
      }
      .zg-back {
        background: none;
        border: none;
        color: #D4AF37;
        font-size: 24px;
        cursor: pointer;
        padding: 4px 8px;
      }
      .zg-heading {
        font-size: 20px;
        font-weight: 600;
        color: #D4AF37;
        margin: 0;
      }
      .zg-body {
        padding: 8px 16px 32px;
        max-width: 520px;
        width: 100%;
        margin: 0 auto;
        box-sizing: border-box;
      }
      .zg-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        background: #17171B;
        border-radius: 14px;
        padding: 16px;
        margin-bottom: 12px;
        border: 1px solid rgba(255, 255, 255, 0.04);
      }
      .zg-card.clickable { cursor: pointer; }
      .zg-card-title {
        font-size: 16px;
        font-weight: 600;
        color: #D4AF37;
        margin: 0 0 4px;
      }
      .zg-card-sub {
        font-size: 13px;
        color: #9E9EA8;
        margin: 0;
        line-height: 1.35;
      }
      .zg-switch {
        position: relative;
        width: 46px;
        height: 26px;
        flex-shrink: 0;
      }
      .zg-switch input { opacity: 0; width: 0; height: 0; }
      .zg-slider {
        position: absolute;
        inset: 0;
        background: #3A3A44;
        border-radius: 26px;
        transition: 0.2s;
        cursor: pointer;
      }
      .zg-slider:before {
        content: "";
        position: absolute;
        width: 20px;
        height: 20px;
        left: 3px;
        top: 3px;
        background: #D4D4DC;
        border-radius: 50%;
        transition: 0.2s;
      }
      .zg-switch input:checked + .zg-slider {
        background: #D4AF37;
      }
      .zg-switch input:checked + .zg-slider:before {
        transform: translateX(20px);
        background: #0E0E11;
      }
      .zg-arrow {
        color: #D4AF37;
        font-size: 20px;
        font-weight: 700;
      }
      .zcl-box {
        width: 100%;
        max-width: 340px;
        background: #16161B;
        border: 1px solid rgba(212, 175, 55, 0.45);
        border-radius: 22px;
        padding: 24px 20px;
        text-align: center;
      }
      .zcl-input {
        width: 100%;
        box-sizing: border-box;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid rgba(212, 175, 55, 0.4);
        background: #0E0E11;
        color: #FFF;
        font-size: 16px;
        text-align: center;
        letter-spacing: 2px;
        outline: none;
        margin-bottom: 10px;
      }
      .zcl-err { min-height: 18px; font-size: 12px; color: #FF6B6B; margin-bottom: 10px; }
      .zcl-row { display: flex; gap: 10px; }
      .zcl-btn {
        flex: 1;
        padding: 12px 14px;
        border-radius: 12px;
        border: none;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
      }
      .zcl-btn-gold { background: linear-gradient(135deg, #E5C158, #C99D28); color: #0E0E11; }
      .zcl-btn-dark { background: #23232B; color: #E4E4E7; border: 1px solid rgba(255,255,255,0.1); }
      .zcl-btn-danger { background: rgba(255,90,90,0.16); color: #FF8080; border: 1px solid rgba(255,90,90,0.35); }
    `;
    document.head.appendChild(st);
  }

  function ensureUI() {
    injectStyles();

    if (!document.getElementById('zema-ghost-fab')) {
      const fab = document.createElement('button');
      fab.id = 'zema-ghost-fab';
      fab.type = 'button';
      fab.title = 'Zema Ghost Mode & Chat Lock';
      fab.textContent = '👻';
      fab.onclick = renderGhostMain;
      document.body.appendChild(fab);
    }

    if (!document.getElementById('zema-ghost-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'zema-ghost-overlay';
      document.body.appendChild(ov);
    }

    if (!document.getElementById('zema-chat-lock-screen')) {
      const scr = document.createElement('div');
      scr.id = 'zema-chat-lock-screen';
      scr.innerHTML = `
        <div class="zcl-box">
          <div style="font-size:32px;margin-bottom:8px;">🔒</div>
          <h3 id="zcl-lock-name" style="color:#D4AF37;margin:0 0 6px;font-size:18px;">Locked Chat</h3>
          <p style="color:#9E9EA8;font-size:13px;margin:0 0 16px;">ይህን ቻት / ቻናል ለመክፈት ፓስወርድ ያስገቡ</p>
          <input id="zcl-unlock-input" class="zcl-input" type="password" placeholder="Password / PIN" autocomplete="off" />
          <div id="zcl-unlock-err" class="zcl-err"></div>
          <div class="zcl-row">
            <button id="zcl-back-btn" type="button" class="zcl-btn zcl-btn-dark">← Back</button>
            <button id="zcl-unlock-btn" type="button" class="zcl-btn zcl-btn-gold">Unlock</button>
          </div>
        </div>
      `;
      document.body.appendChild(scr);

      const inp = document.getElementById('zcl-unlock-input');
      const err = document.getElementById('zcl-unlock-err');

      function tryUnlock() {
        const cid = getCurrentChatId();
        if (inp.value === getPin()) {
          activeUnlockedId = cid;
          inp.value = '';
          err.textContent = '';
          scr.classList.remove('open');
        } else {
          err.textContent = 'የተሳሳተ ፓስወርድ ነው (Wrong password)';
          inp.value = '';
          inp.focus();
        }
      }

      document.getElementById('zcl-unlock-btn').onclick = tryUnlock;
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryUnlock(); });
      document.getElementById('zcl-back-btn').onclick = function () {
        inp.value = '';
        err.textContent = '';
        scr.classList.remove('open');
        window.location.hash = '';
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
      };
    }
  }

  function renderGhostMain() {
    ensureUI();
    const ov = document.getElementById('zema-ghost-overlay');
    const cfg = getCfg();
    const lockedCount = Object.keys(getLockedChats()).length;

    const items = [
      ['hideOnline', 'Hide Online Status', 'Stay offline even while using Zema Chat'],
      ['hideRead', "Don't Send Read Receipts", 'Read messages without sending blue double-check'],
      ['hideTyping', 'Hide Typing Status', "Hide 'typing...' and 'recording...' indicators"],
      ['hideStoryView', 'Hide Story Views', 'View stories anonymously without showing your name'],
      ['saveDeleted', 'Save Deleted Messages & Photos', 'Keep text and photos even if deleted by others'],
    ];

    ov.innerHTML = `
      <div class="zg-header">
        <button id="zg-close" type="button" class="zg-back">‹</button>
        <h2 class="zg-heading">Zema Ghost Mode</h2>
      </div>
      <div class="zg-body">
        ${items.map(function ([key, title, sub]) {
          return `
            <div class="zg-card">
              <div>
                <div class="zg-card-title">${title}</div>
                <p class="zg-card-sub">${sub}</p>
              </div>
              <label class="zg-switch">
                <input type="checkbox" data-zg-key="${key}" ${cfg[key] ? 'checked' : ''} />
                <span class="zg-slider"></span>
              </label>
            </div>
          `;
        }).join('')}
        <div id="zg-open-lock" class="zg-card clickable">
          <div>
            <div class="zg-card-title">Chat Lock</div>
            <p class="zg-card-sub">Lock selected chats & channels with PIN / Password (${lockedCount} locked)</p>
          </div>
          <span class="zg-arrow">›</span>
        </div>
      </div>
    `;
    ov.classList.add('open');

    document.getElementById('zg-close').onclick = function () { ov.classList.remove('open'); };
    ov.querySelectorAll('[data-zg-key]').forEach(function (inp) {
      inp.onchange = function () {
        const next = getCfg();
        next[inp.getAttribute('data-zg-key')] = inp.checked;
        saveCfg(next);
        updateFab();
      };
    });
    document.getElementById('zg-open-lock').onclick = renderChatLockView;
  }

  function promptVerify(onOk) {
    const ov = document.getElementById('zema-ghost-overlay');
    ov.innerHTML = `
      <div class="zg-header">
        <button id="zg-v-back" type="button" class="zg-back">‹</button>
        <h2 class="zg-heading">Verify Password</h2>
      </div>
      <div class="zg-body" style="padding-top:24px;">
        <div class="zcl-box" style="margin:0 auto;">
          <p style="color:#9E9EA8;font-size:13px;margin:0 0 14px;">ለውጥ ለማድረግ የአሁኑን ፓስወርድ ያስገቡ</p>
          <input id="zg-v-in" class="zcl-input" type="password" placeholder="Current Password" autocomplete="off" />
          <div id="zg-v-err" class="zcl-err"></div>
          <div class="zcl-row">
            <button id="zg-v-cancel" type="button" class="zcl-btn zcl-btn-dark">Cancel</button>
            <button id="zg-v-go" type="button" class="zcl-btn zcl-btn-gold">Continue</button>
          </div>
        </div>
      </div>
    `;
    const inp = document.getElementById('zg-v-in');
    const err = document.getElementById('zg-v-err');
    setTimeout(function () { inp.focus(); }, 50);
    function go() {
      if (inp.value === getPin()) onOk();
      else { err.textContent = 'የተሳሳተ ፓስወርድ ነው'; inp.value = ''; inp.focus(); }
    }
    document.getElementById('zg-v-go').onclick = go;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    document.getElementById('zg-v-cancel').onclick = renderChatLockView;
    document.getElementById('zg-v-back').onclick = renderChatLockView;
  }

  function renderSetPinView(afterSave) {
    const ov = document.getElementById('zema-ghost-overlay');
    ov.innerHTML = `
      <div class="zg-header">
        <button id="zg-sp-back" type="button" class="zg-back">‹</button>
        <h2 class="zg-heading">Set Chat Lock Password</h2>
      </div>
      <div class="zg-body" style="padding-top:24px;">
        <div class="zcl-box" style="margin:0 auto;">
          <p style="color:#9E9EA8;font-size:13px;margin:0 0 14px;">ለቻቶች እና ቻናሎች የሚሆን ፓስወርድ/PIN ያስገቡ (ቢያንስ 4)</p>
          <input id="zg-p1" class="zcl-input" type="password" placeholder="New Password / PIN" autocomplete="off" />
          <input id="zg-p2" class="zcl-input" type="password" placeholder="Confirm Password" autocomplete="off" />
          <div id="zg-sp-err" class="zcl-err"></div>
          <button id="zg-sp-save" type="button" class="zcl-btn zcl-btn-gold" style="width:100%;">Save Password</button>
        </div>
      </div>
    `;
    document.getElementById('zg-sp-back').onclick = renderGhostMain;
    document.getElementById('zg-sp-save').onclick = function () {
      const v1 = document.getElementById('zg-p1').value.trim();
      const v2 = document.getElementById('zg-p2').value.trim();
      const err = document.getElementById('zg-sp-err');
      if (v1.length < 4) { err.textContent = 'ቢያንስ 4 ቁጥር ወይም ፊደል ያስገቡ'; return; }
      if (v1 !== v2) { err.textContent = 'ሁለቱ ፓስወርዶች አይመሳሰሉም'; return; }
      setPin(v1);
      afterSave();
    };
  }

  function renderChatLockView() {
    if (!getPin()) {
      renderSetPinView(renderChatLockView);
      return;
    }
    const ov = document.getElementById('zema-ghost-overlay');
    const cid = getCurrentChatId();
    const title = getCurrentChatTitle();
    const locked = getLockedChats();
    const isCur = !!(cid && locked[cid]);
    const entries = Object.entries(locked);

    ov.innerHTML = `
      <div class="zg-header">
        <button id="zg-cl-back" type="button" class="zg-back">‹</button>
        <h2 class="zg-heading">Chat Lock</h2>
      </div>
      <div class="zg-body">
        ${cid ? `
          <div class="zg-card" style="flex-direction:column;align-items:stretch;">
            <div class="zg-card-title">${esc(title)}</div>
            <p class="zg-card-sub" style="margin-bottom:12px;">${isCur ? 'ይህ ቻት/ቻናል ተቆልፏል' : 'ይህን ቻት/ቻናል አሁን መቆለፍ ይችላሉ'}</p>
            <div class="zcl-row">
              ${isCur
                ? `<button id="zg-lock-now" type="button" class="zcl-btn zcl-btn-gold">🔒 Lock Now</button>
                   <button id="zg-toggle-cur" type="button" class="zcl-btn zcl-btn-danger">🔓 Unlock</button>`
                : `<button id="zg-toggle-cur" type="button" class="zcl-btn zcl-btn-gold">🔒 Lock "${esc(title)}"</button>`}
            </div>
          </div>
        ` : `<div class="zg-card"><p class="zg-card-sub">ቻት ወይም ቻናል ከፍተው እዚህ ሲገቡ ያንን ቻት/ቻናል ብቻ መቆለፍ ይችላሉ።</p></div>`}

        <div style="color:#D4AF37;font-size:13px;font-weight:600;margin:14px 4px 8px;">Locked Chats & Channels (${entries.length})</div>
        ${entries.length ? entries.map(function ([id, info]) {
          return `
            <div class="zg-card" style="padding:12px 14px;">
              <span style="font-size:14px;color:#F5F5F7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🔒 ${esc((info && info.name) || id)}</span>
              <button type="button" class="zcl-btn zcl-btn-danger" data-rm-id="${esc(id)}" style="flex:0 0 auto;padding:7px 12px;font-size:12px;">Remove</button>
            </div>
          `;
        }).join('') : `<p class="zg-card-sub" style="margin:8px 4px 16px;">ምንም የተቆለፈ ቻት / ቻናል የለም</p>`}

        <button id="zg-chg-pin" type="button" class="zcl-btn zcl-btn-dark" style="width:100%;margin-top:10px;">🔑 Change Password</button>
      </div>
    `;

    document.getElementById('zg-cl-back').onclick = renderGhostMain;

    const lockNow = document.getElementById('zg-lock-now');
    if (lockNow) {
      lockNow.onclick = function () {
        activeUnlockedId = null;
        ov.classList.remove('open');
        checkLockState();
      };
    }

    const tog = document.getElementById('zg-toggle-cur');
    if (tog) {
      tog.onclick = function () {
        if (isCur) {
          promptVerify(function () {
            const m = getLockedChats();
            delete m[cid];
            saveLockedChats(m);
            activeUnlockedId = null;
            updateFab();
            renderChatLockView();
          });
        } else {
          const m = getLockedChats();
          m[cid] = { name: title || cid, lockedAt: Date.now() };
          saveLockedChats(m);
          activeUnlockedId = null;
          ov.classList.remove('open');
          updateFab();
          checkLockState();
        }
      };
    }

    ov.querySelectorAll('[data-rm-id]').forEach(function (btn) {
      btn.onclick = function () {
        const tid = btn.getAttribute('data-rm-id');
        promptVerify(function () {
          const m = getLockedChats();
          delete m[tid];
          saveLockedChats(m);
          if (activeUnlockedId === tid) activeUnlockedId = null;
          updateFab();
          renderChatLockView();
        });
      };
    });

    document.getElementById('zg-chg-pin').onclick = function () {
      promptVerify(function () { renderSetPinView(renderChatLockView); });
    };
  }

  function updateFab() {
    const fab = document.getElementById('zema-ghost-fab');
    if (!fab) return;
    const cfg = getCfg();
    const anyOn = Object.values(cfg).some(Boolean) || Object.keys(getLockedChats()).length > 0;
    fab.classList.toggle('active', anyOn);
  }

  function checkLockState() {
    ensureUI();
    const cid = getCurrentChatId();
    if (cid !== lastSeenChatId) {
      if (lastSeenChatId && lastSeenChatId === activeUnlockedId) activeUnlockedId = null;
      lastSeenChatId = cid;
    }
    updateFab();
    const scr = document.getElementById('zema-chat-lock-screen');
    const locked = getLockedChats();
    if (cid && locked[cid] && getPin() && activeUnlockedId !== cid) {
      const nameEl = document.getElementById('zcl-lock-name');
      if (nameEl) nameEl.textContent = (locked[cid] && locked[cid].name) || getCurrentChatTitle() || 'Locked Chat';
      if (!scr.classList.contains('open')) {
        scr.classList.add('open');
        const inp = document.getElementById('zcl-unlock-input');
        if (inp) setTimeout(function () { inp.focus(); }, 60);
      }
    } else {
      scr.classList.remove('open');
    }
  }

  broadcastCfg(getCfg());
  window.addEventListener('hashchange', checkLockState);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') activeUnlockedId = null;
    else checkLockState();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', checkLockState);
  else checkLockState();
  setInterval(checkLockState, 250);
})();
