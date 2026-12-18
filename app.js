(() => {
  'use strict';

  const STORAGE_KEYS = {
    THEME: 'qbank_theme_v1',
    FAVS: 'qbank_favorites_v1',
    SESSION: 'qbank_session_v1',
    CUSTOM_SUBJECTS: 'qbank_custom_subjects_v1',
    PREFS: 'qbank_preferences_v1',
    MISTAKES: 'qbank_mistakes_v1',
    APP_VERSION: 'qbank_app_version_v1',
    PENDING_UPDATE: 'qbank_pending_update_v1',
  };

  const APP_VERSION = '2.1.0';
  const DEFAULT_RELEASE_NOTES = {
    version: APP_VERSION,
    date: '2026-12-18',
    title: '刷题大王 v2.1 更新说明',
    notes: [
      '新增自动错题本：刷题错题自动收录，连续答对 2 次自动移出',
      '新增背题「遮挡自测」：支持先遮后显与多空填空逐空揭晓',
      '新增全库快搜（Ctrl+K / 顶部搜索）：跨学科秒查题干、答案与解析',
      '新增考前计时模拟：支持正计时与 30/45/60 分钟倒计时及用时统计',
      '新增移动端左右滑动切题、抽屉下拉关闭与单手底部操作栏',
      '顶部导航「收藏夹」整合升级为「题集」（含收藏夹与错题本）',
    ],
  };

  const HAD_LEGACY_STORAGE = [
    STORAGE_KEYS.THEME,
    STORAGE_KEYS.FAVS,
    STORAGE_KEYS.SESSION,
    STORAGE_KEYS.CUSTOM_SUBJECTS,
    STORAGE_KEYS.PREFS,
    STORAGE_KEYS.MISTAKES,
  ].some((k) => {
    try { return localStorage.getItem(k) !== null; } catch (_) { return false; }
  });

  const TYPE_ORDER = [
    'single',
    'multiple',
    'judge',
    'fill',
    'term',
    'short',
    'essay',
    'comprehensive',
  ];

  const SUBJ_FIRST_ORDER = [
    'fill',
    'term',
    'short',
    'essay',
    'comprehensive',
    'single',
    'multiple',
    'judge',
  ];

  const DISPLAY_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const MAX_TOASTS = 2;

  const TYPE_LABELS = {
    single: '单选题',
    multiple: '多选题',
    judge: '判断题',
    fill: '填空题',
    term: '名词解释',
    short: '简答题',
    essay: '论述题',
    comprehensive: '综合题',
  };

  const prefs = {
    retry: true,
    auto: true,
    autoDelay: 750,
    fontSize: 'md',
    sound: false,
    typeSortMode: 'obj-first',
    shuffleOptions: false,
    fxEnabled: true,
    showHints: true,
    studyMask: false,
  };

  const state = {
    subjects: [],
    questionMap: new Map(),
    selectedSubjectIds: new Set(),
    selectedChapters: new Map(),
    selectedTypes: new Set(),
    countMode: 'all',
    customCount: 20,
    practiceMode: 'quiz',
    orderMode: 'seq',
    timerMode: 'none',
    favorites: new Set(),
    mistakes: {},
    vaultTab: 'favorites',
    favSearch: '',
    session: null,
    autoAdvanceTimer: null,
    timerInterval: null,
    timerTickSaveCounter: 0,
    studyRevealedIds: new Set(),
    studyRevealedBlanks: new Map(),
    navDirection: null,
    view: 'setup',
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    brandBtn: $('brand-btn'),
    navSetupBtn: $('nav-setup-btn'),
    navFavBtn: $('nav-fav-btn'),
    favBadge: $('fav-badge'),
    settingsBtn: $('settings-btn'),
    globalSearchBtn: $('global-search-btn'),
    fishEggBtn: $('fish-egg-btn'),

    setupView: $('setup-view'),
    practiceView: $('practice-view'),
    favoritesView: $('favorites-view'),
    summaryView: $('summary-view'),

    resumeBanner: $('resume-banner'),
    resumeTitle: $('resume-title'),
    resumeMeta: $('resume-meta'),
    resumeBarFill: $('resume-bar-fill'),
    resumeContinueBtn: $('resume-continue-btn'),
    resumeDiscardBtn: $('resume-discard-btn'),

    mistakeBanner: $('mistake-banner'),
    mistakeTitle: $('mistake-title'),
    mistakeMeta: $('mistake-meta'),
    mistakePracticeBtn: $('mistake-practice-btn'),
    mistakeViewBtn: $('mistake-view-btn'),

    fileProtocolNotice: $('file-protocol-notice'),
    dirFallbackInput: $('dir-fallback-input'),
    jsonFallbackInput: $('json-fallback-input'),

    subjectGrid: $('subject-grid'),
    selectedSubjectCount: $('selected-subject-count'),
    selectAllSubjectsBtn: $('select-all-subjects-btn'),
    clearSubjectsBtn: $('clear-subjects-btn'),

    step2Panel: $('step2-panel'),
    step2Placeholder: $('step2-placeholder'),
    libraryOverview: $('library-overview'),
    step2Controls: $('step2-controls'),
    selectAllTypesBtn: $('select-all-types-btn'),
    typeChips: $('type-chips'),
    availableCountHint: $('available-count-hint'),
    countPresets: $('count-presets'),
    customCountInput: $('custom-count-input'),
    setupModeSegmented: $('setup-mode-segmented'),
    orderSegmented: $('order-segmented'),
    timerPresets: $('timer-presets'),
    startSummary: $('start-summary'),
    startQuizBtn: $('start-quiz-btn'),

    exitPracticeBtn: $('exit-practice-btn'),
    qCounter: $('q-counter'),
    practiceLiveStats: $('practice-live-stats'),
    practiceTimer: $('practice-timer'),
    progressFill: $('progress-fill'),
    practiceModeSwitch: $('practice-mode-switch'),
    studyMaskBtn: $('study-mask-btn'),
    saveProgressBtn: $('save-progress-btn'),
    sheetToggleBtn: $('sheet-toggle-btn'),
    sheetBtnCount: $('sheet-btn-count'),
    finishQuizBtn: $('finish-quiz-btn'),

    practiceLayout: $('practice-layout'),
    questionCard: $('question-card'),
    qSubjectTag: $('q-subject-tag'),
    qChapterTag: $('q-chapter-tag'),
    qTypeTag: $('q-type-tag'),
    qFavBtn: $('q-fav-btn'),
    qStem: $('q-stem'),
    qOptions: $('q-options'),
    qSubjective: $('q-subjective'),
    fillInputs: $('fill-inputs'),
    subjTextarea: $('subj-textarea'),
    qFeedback: $('q-feedback'),
    prevQBtn: $('prev-q-btn'),
    qActionsRight: $('q-actions-right'),
    kbdHintBar: $('kbd-hint-bar'),

    answerSheet: $('answer-sheet'),
    sheetDragHandle: $('sheet-drag-handle'),
    sheetNextPendingBtn: $('sheet-next-pending-btn'),
    sheetCloseBtn: $('sheet-close-btn'),
    sheetProgressFill: $('sheet-progress-fill'),
    sheetLegend: $('sheet-legend'),
    sheetGrid: $('sheet-grid'),
    sheetBackdrop: $('sheet-backdrop'),

    vaultTabSwitch: $('vault-tab-switch'),
    mistakeTabBadge: $('mistake-tab-badge'),
    favTotalLabel: $('fav-total-label'),
    favSearchInput: $('fav-search-input'),
    favSubjectFilter: $('fav-subject-filter'),
    studyFavsBtn: $('study-favs-btn'),
    practiceFavsBtn: $('practice-favs-btn'),
    favList: $('fav-list'),

    summaryRing: $('summary-ring'),
    summaryHeading: $('summary-heading'),
    summaryStats: $('summary-stats'),
    retryReviewBtn: $('retry-review-btn'),
    summarySheetBtn: $('summary-sheet-btn'),
    summaryHomeBtn: $('summary-home-btn'),

    updateBanner: $('update-banner'),
    updateBannerTitle: $('update-banner-title'),
    updateLaterBtn: $('update-later-btn'),
    updateNowBtn: $('update-now-btn'),

    toastContainer: $('toast-container'),
    modalOverlay: $('modal-overlay'),
    modalToastSlot: $('modal-toast-slot'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalFooter: $('modal-footer'),
    modalCloseBtn: $('modal-close-btn'),
  };

  // ---------- Version Update & Changelog ----------
  let pendingRemoteVersion = null;
  let dismissedUpdateVersion = null;
  let lastUpdateCheckAt = 0;
  let latestReleaseInfo = DEFAULT_RELEASE_NOTES;

  function cleanUpdateQueryParam() {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_u')) {
        url.searchParams.delete('_u');
        const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
        window.history.replaceState(null, '', clean);
      }
    } catch (_) {}
  }

  function openReleaseNotesModal(info = latestReleaseInfo) {
    const ver = info?.version || APP_VERSION;
    const notes = Array.isArray(info?.notes) && info.notes.length ? info.notes : DEFAULT_RELEASE_NOTES.notes;
    openModal({
      title: info?.title || `已更新至 v${ver}`,
      bodyHtml: `
        <div class="changelog-meta">v${escapeHtml(ver)}${info?.date ? ` · ${escapeHtml(info.date)}` : ''}</div>
        <ul class="changelog-list">
          ${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
        </ul>
      `,
      buttons: [{ text: '知道了', cls: 'btn-primary' }],
    });
  }

  function applyAppUpdate() {
    try {
      localStorage.setItem(STORAGE_KEYS.PENDING_UPDATE, pendingRemoteVersion || '1');
    } catch (_) {}
    const go = () => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('_u', pendingRemoteVersion || String(Date.now()));
        window.location.replace(url.toString());
      } catch (_) {
        window.location.reload();
      }
    };
    if ('caches' in window) {
      caches.keys()
        .then((ks) => Promise.all(ks.map((k) => caches.delete(k))))
        .then(go, go);
    } else {
      go();
    }
  }

  async function checkForAppUpdate(force = false) {
    const proto = window.location.protocol;
    if (proto !== 'http:' && proto !== 'https:') return null;
    if (!force && Date.now() - lastUpdateCheckAt < 5 * 60 * 1000) return null;
    lastUpdateCheckAt = Date.now();
    try {
      const res = await fetch(`version.json?_=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const remote = await res.json();
      if (!remote || !remote.version) return null;
      if (remote.version === APP_VERSION) {
        latestReleaseInfo = remote;
        pendingRemoteVersion = null;
        if (els.updateBanner) els.updateBanner.classList.add('hidden');
        return remote;
      }
      pendingRemoteVersion = remote.version;
      if (dismissedUpdateVersion !== remote.version && els.updateBanner) {
        if (els.updateBannerTitle) {
          els.updateBannerTitle.textContent = `发现新版本 v${remote.version}`;
        }
        els.updateBanner.classList.remove('hidden');
      }
      return remote;
    } catch (_) {
      return null;
    }
  }

  function initVersionFlow() {
    cleanUpdateQueryParam();
    let savedVer = null;
    let pendingFlag = null;
    try {
      savedVer = localStorage.getItem(STORAGE_KEYS.APP_VERSION);
      pendingFlag = localStorage.getItem(STORAGE_KEYS.PENDING_UPDATE);
    } catch (_) {}

    const shouldShowChangelog = Boolean(
      pendingFlag ||
      (savedVer && savedVer !== APP_VERSION) ||
      (!savedVer && HAD_LEGACY_STORAGE)
    );

    try {
      localStorage.setItem(STORAGE_KEYS.APP_VERSION, APP_VERSION);
      localStorage.removeItem(STORAGE_KEYS.PENDING_UPDATE);
    } catch (_) {}

    checkForAppUpdate(true).then((remote) => {
      if (shouldShowChangelog && !els.modalOverlay.open) {
        setTimeout(() => {
          if (!els.modalOverlay.open) {
            openReleaseNotesModal(remote && remote.version === APP_VERSION ? remote : DEFAULT_RELEASE_NOTES);
          }
        }, 320);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForAppUpdate(false);
      }
    });
  }

  // ---------- Synthesized Tactile Audio ----------
  let audioCtx = null;
  let lastFishToneAt = 0;
  function playTone(kind) {
    if (!prefs.sound) return;
    if (kind === 'fish') {
      const nowMs = performance.now();
      if (nowMs - lastFishToneAt < 90) return;
      lastFishToneAt = nowMs;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (kind === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === 'wrong') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(165, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (kind === 'fish') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
      }
    } catch (_) {}
  }

  // ---------- Physics Fish Burst Engine ----------
  const FishBurst = (() => {
    let canvas = null;
    let ctx = null;
    let fishSprite = null;
    let bubbleSprite = null;
    let particles = [];
    let rafId = 0;
    let lastTime = 0;
    let lastSpawnAt = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let needsResize = true;
    let resizeBound = false;
    const MAX_PARTICLES = 52;
    const GRAVITY = 1180;

    function ensureSprites() {
      if (!fishSprite) {
        fishSprite = document.createElement('canvas');
        fishSprite.width = 64;
        fishSprite.height = 64;
        const fctx = fishSprite.getContext('2d');
        fctx.font = '46px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        fctx.textAlign = 'center';
        fctx.textBaseline = 'middle';
        fctx.fillText('🐟', 32, 32);
      }
      if (!bubbleSprite) {
        bubbleSprite = document.createElement('canvas');
        bubbleSprite.width = 24;
        bubbleSprite.height = 24;
        const bctx = bubbleSprite.getContext('2d');
        bctx.strokeStyle = '#60a5fa';
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.arc(12, 12, 9, 0, Math.PI * 2);
        bctx.stroke();
      }
    }

    function ensureCanvas() {
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'fx-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;display:none;contain:strict;will-change:contents;';
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
      }
      if (!resizeBound) {
        resizeBound = true;
        window.addEventListener('resize', () => { needsResize = true; }, { passive: true });
      }
      ensureSprites();
      if (needsResize) {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        needsResize = false;
      }
      canvas.style.display = 'block';
    }

    function spawn(x, y, count = 16) {
      const nowMs = performance.now();
      const dtClick = nowMs - lastSpawnAt;
      if (dtClick < 55) return;
      lastSpawnAt = nowMs;

      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      ensureCanvas();

      if (reduced) {
        const n = Math.min(4, count);
        for (let i = 0; i < n; i++) {
          particles.push({
            kind: 0,
            x: x + (Math.random() - 0.5) * 40,
            y: y + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 60,
            vy: 30 + Math.random() * 40,
            size: 20 + Math.random() * 6,
            life: 0,
            maxLife: 1.1,
            gravityScale: 0.08,
            drag: 0.99,
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else {
        const fishCount = dtClick < 180 ? Math.min(7, count) : count;
        const bubbleCount = dtClick < 180 ? 2 : 5;
        const fromTop = y < height * 0.25;
        for (let i = 0; i < fishCount; i++) {
          const baseAngle = fromTop
            ? Math.PI * 0.5 + (Math.random() - 0.5) * 1.45
            : -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
          const speed = (fromTop ? 240 : 420) + Math.random() * 340;
          particles.push({
            kind: 0,
            x,
            y,
            vx: Math.cos(baseAngle) * speed,
            vy: Math.sin(baseAngle) * speed - (fromTop ? 160 : 120),
            size: 20 + Math.random() * 11,
            life: 0,
            maxLife: 2.4 + Math.random() * 0.9,
            gravityScale: 0.9 + Math.random() * 0.25,
            drag: 0.992,
            phase: Math.random() * Math.PI * 2,
          });
        }
        for (let i = 0; i < bubbleCount; i++) {
          particles.push({
            kind: 1,
            x: x + (Math.random() - 0.5) * 24,
            y: y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 150,
            vy: -90 - Math.random() * 140,
            size: 4 + Math.random() * 4,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.45,
            gravityScale: -0.18,
            drag: 0.97,
            phase: 0,
          });
        }
      }

      if (particles.length > MAX_PARTICLES) {
        particles.splice(0, particles.length - MAX_PARTICLES);
      }

      if (!rafId) {
        lastTime = nowMs;
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      if (needsResize) {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        needsResize = false;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      let write = 0;
      const len = particles.length;
      for (let i = 0; i < len; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        p.vy += GRAVITY * p.gravityScale * dt;
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const pad = p.size * 0.5;
        if (p.x < pad) {
          p.x = pad;
          p.vx = Math.abs(p.vx) * 0.65;
        } else if (p.x > width - pad) {
          p.x = width - pad;
          p.vx = -Math.abs(p.vx) * 0.65;
        }

        if (p.y > height + 48) continue;

        const fadeStart = p.maxLife * 0.72;
        const alpha = p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart)) : 1;

        if (p.kind === 1) {
          ctx.setTransform(dpr, 0, 0, dpr, dpr * p.x, dpr * p.y);
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(bubbleSprite, -p.size, -p.size, p.size * 2, p.size * 2);
        } else {
          const facingLeft = p.vx < -10;
          const velAngle = Math.atan2(p.vy, p.vx);
          const wiggle = Math.sin(p.life * 16 + p.phase) * 0.14;
          const ang = facingLeft ? velAngle + Math.PI + wiggle : velAngle + wiggle;
          const sx = facingLeft ? 1 : -1;
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          const half = p.size * 0.5;

          ctx.setTransform(dpr * cos * sx, dpr * sin * sx, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
          ctx.globalAlpha = alpha;
          ctx.drawImage(fishSprite, -half, -half, p.size, p.size);
        }
        particles[write++] = p;
      }
      particles.length = write;

      ctx.globalAlpha = 1;
      if (write > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        if (canvas) canvas.style.display = 'none';
      }
    }

    function burstFromElement(el, count = 16) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      spawn(r.left + r.width / 2, r.top + r.height / 2, count);
    }

    return { burstFromElement };
  })();

  // ---------- Utilities ----------
  function showToast(msg, type = 'default', duration = 1750) {
    const text = ({ success: '✓ ', error: '✕ ', warn: '⚠ ' }[type] || '') + msg;
    const host = els.modalOverlay.open && els.modalToastSlot ? els.modalToastSlot : els.toastContainer;
    Array.from(host.children).forEach((el) => {
      if (el.textContent === text) el.remove();
    });
    while (host.children.length >= MAX_TOASTS) {
      host.firstElementChild.remove();
    }
    const t = document.createElement('div');
    t.className = `toast ${type !== 'default' ? 'toast-' + type : ''}`;
    t.setAttribute('role', 'status');
    t.textContent = text;
    host.appendChild(t);
    setTimeout(() => {
      if (!t.isConnected) return;
      t.style.opacity = '0';
      t.style.transform = 'translateY(-6px)';
      t.style.transition = 'all 0.2s ease';
      setTimeout(() => t.remove(), 220);
    }, duration);
  }

  function openModal({ title, bodyHtml, bodyEl, buttons = [], wide = false }) {
    els.modalTitle.textContent = title;
    const box = els.modalOverlay.querySelector('.modal-box');
    if (box) box.classList.toggle('modal-box-wide', Boolean(wide));
    els.modalBody.innerHTML = '';
    if (bodyEl) {
      els.modalBody.appendChild(bodyEl);
    } else if (bodyHtml) {
      els.modalBody.innerHTML = bodyHtml;
    }
    els.modalFooter.innerHTML = '';
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${b.cls || 'btn-secondary'}`;
      btn.textContent = b.text;
      btn.addEventListener('click', () => {
        if (b.close !== false) closeModal();
        if (b.onClick) b.onClick();
      });
      els.modalFooter.appendChild(btn);
    });
    clearAutoAdvance();
    els.modalOverlay.classList.remove('hidden');
    if (!els.modalOverlay.open) {
      els.modalOverlay.showModal();
    }
    els.modalOverlay.scrollTop = 0;
    (els.modalFooter.querySelector('button') || els.modalCloseBtn).focus();
  }

  function closeModal() {
    if (els.modalOverlay.open) els.modalOverlay.close();
    els.modalOverlay.classList.add('hidden');
  }

  function clearAutoAdvance() {
    if (state.autoAdvanceTimer) {
      clearTimeout(state.autoAdvanceTimer);
      state.autoAdvanceTimer = null;
    }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getTypeOrder(sortMode = prefs.typeSortMode) {
    return sortMode === 'subj-first' ? SUBJ_FIRST_ORDER : TYPE_ORDER;
  }

  function sortQuestionsByTypeMode(list, sortMode = prefs.typeSortMode) {
    if (sortMode === 'mixed') return list.slice();
    const order = getTypeOrder(sortMode);
    const rank = new Map(order.map((t, i) => [t, i]));
    return list
      .map((q, idx) => ({ q, idx }))
      .sort((a, b) => ((rank.get(a.q.type) ?? 999) - (rank.get(b.q.type) ?? 999)) || (a.idx - b.idx))
      .map((x) => x.q);
  }

  function sortIdsByTypeMode(ids, sortMode = prefs.typeSortMode) {
    if (sortMode === 'mixed') return ids.slice();
    const order = getTypeOrder(sortMode);
    const rank = new Map(order.map((t, i) => [t, i]));
    return ids
      .map((id, idx) => ({ id, idx, q: state.questionMap.get(id) }))
      .sort((a, b) => {
        const ra = a.q ? (rank.get(a.q.type) ?? 999) : 999;
        const rb = b.q ? (rank.get(b.q.type) ?? 999) : 999;
        return (ra - rb) || (a.idx - b.idx);
      })
      .map((x) => x.id);
  }

  function isObjective(q) {
    return q.type === 'single' || q.type === 'multiple' || q.type === 'judge';
  }

  function formatTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // ---------- Theme (Light / System / Dark) ----------
  const themeMediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme(mode, persist = true) {
    const valid = mode === 'light' || mode === 'dark' || mode === 'system' ? mode : 'system';
    const resolved = valid === 'system'
      ? (themeMediaQuery && themeMediaQuery.matches ? 'dark' : 'light')
      : valid;
    document.documentElement.setAttribute('data-theme', resolved);
    const radio = document.querySelector(`input[name="theme-mode"][value="${valid}"]`);
    if (radio) radio.checked = true;
    if (persist) {
      try { localStorage.setItem(STORAGE_KEYS.THEME, valid); } catch (_) {}
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'system';
    applyTheme(saved, false);
    document.querySelectorAll('input[name="theme-mode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) applyTheme(radio.value, true);
      });
    });
    if (themeMediaQuery && themeMediaQuery.addEventListener) {
      themeMediaQuery.addEventListener('change', () => {
        const cur = localStorage.getItem(STORAGE_KEYS.THEME) || 'system';
        if (cur === 'system') applyTheme('system', false);
      });
    }
  }

  // ---------- Preferences ----------
  function applyPrefs() {
    const sz = prefs.fontSize === 'lg' || prefs.fontSize === 'xl' ? prefs.fontSize : 'md';
    document.documentElement.setAttribute('data-font-size', sz);
    if (els.fishEggBtn) {
      els.fishEggBtn.classList.toggle('hidden', !prefs.fxEnabled);
    }
    if (els.kbdHintBar) {
      els.kbdHintBar.classList.toggle('hidden', !prefs.showHints);
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------- Storage ----------
  function normalizeSession(sess) {
    if (sess.mode === 'study' && !sess.otherRecords) {
      sess.otherRecords = {};
      for (const [id, r] of Object.entries(sess.records || {})) {
        if (r?.wrongOnce || r?.selected || r?.textAnswer) {
          sess.otherRecords[id] = { ...r };
          if (r.status === 'wrong') delete sess.records[id];
        }
      }
    }
    for (const records of [sess.records, sess.otherRecords]) {
      for (const r of Object.values(records || {})) {
        if (r?.wrongOnce) r.status = 'wrong';
      }
    }
    return sess;
  }

  function loadStoredState() {
    try {
      const savedPrefs = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFS) || 'null');
      if (savedPrefs) {
        if (typeof savedPrefs.retry === 'boolean') prefs.retry = savedPrefs.retry;
        if (typeof savedPrefs.auto === 'boolean') prefs.auto = savedPrefs.auto;
        if ([500, 750, 1300].includes(savedPrefs.autoDelay)) prefs.autoDelay = savedPrefs.autoDelay;
        if (['md', 'lg', 'xl'].includes(savedPrefs.fontSize)) prefs.fontSize = savedPrefs.fontSize;
        if (typeof savedPrefs.sound === 'boolean') prefs.sound = savedPrefs.sound;
        if (['obj-first', 'subj-first', 'mixed'].includes(savedPrefs.typeSortMode)) prefs.typeSortMode = savedPrefs.typeSortMode;
        if (typeof savedPrefs.shuffleOptions === 'boolean') prefs.shuffleOptions = savedPrefs.shuffleOptions;
        if (typeof savedPrefs.fxEnabled === 'boolean') prefs.fxEnabled = savedPrefs.fxEnabled;
        if (typeof savedPrefs.showHints === 'boolean') prefs.showHints = savedPrefs.showHints;
        if (typeof savedPrefs.studyMask === 'boolean') prefs.studyMask = savedPrefs.studyMask;
      }
    } catch (_) {}
    applyPrefs();

    try {
      const favRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVS) || '[]');
      if (Array.isArray(favRaw)) {
        state.favorites = new Set(favRaw);
      }
    } catch (_) {}

    try {
      const misRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.MISTAKES) || '{}');
      if (misRaw && typeof misRaw === 'object' && !Array.isArray(misRaw)) {
        state.mistakes = misRaw;
      }
    } catch (_) {}

    try {
      const sessRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION) || 'null');
      if (sessRaw && Array.isArray(sessRaw.questionIds) && sessRaw.questionIds.length > 0) {
        state.session = normalizeSession(sessRaw);
      }
    } catch (_) {}
  }

  function saveFavorites() {
    localStorage.setItem(STORAGE_KEYS.FAVS, JSON.stringify(Array.from(state.favorites)));
    updateFavBadge();
  }

  function saveSession(silent = true) {
    if (!state.session) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      return;
    }
    state.session.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.session));
    if (!silent) {
      showToast('进度已保存', 'success');
    }
  }

  function updateFavBadge() {
    const validCount = Array.from(state.favorites).filter((id) => state.questionMap.has(id)).length;
    const count = state.questionMap.size > 0 ? validCount : state.favorites.size;
    els.favBadge.textContent = String(count);
    els.favBadge.classList.toggle('hidden', count === 0);
  }

  // ---------- Mistake Vault ----------
  function saveMistakes() {
    try {
      localStorage.setItem(STORAGE_KEYS.MISTAKES, JSON.stringify(state.mistakes));
    } catch (_) {}
    updateMistakeIndicators();
  }

  function getActiveMistakeIds() {
    return Object.entries(state.mistakes)
      .filter(([id, m]) => m && m.active && (state.questionMap.size === 0 || state.questionMap.has(id)))
      .sort((a, b) => (b[1].wrong - a[1].wrong) || ((b[1].lastWrongAt || 0) - (a[1].lastWrongAt || 0)))
      .map(([id]) => id);
  }

  function getMasteredMistakeCount() {
    return Object.values(state.mistakes).filter((m) => m && !m.active && (m.wrong || 0) > 0).length;
  }

  function updateMistakeIndicators() {
    const activeIds = getActiveMistakeIds();
    const masteredCount = getMasteredMistakeCount();
    if (els.mistakeTabBadge) {
      els.mistakeTabBadge.textContent = String(activeIds.length);
      els.mistakeTabBadge.classList.toggle('hidden', activeIds.length === 0);
    }
    if (els.mistakeBanner) {
      if (!activeIds.length) {
        els.mistakeBanner.classList.add('hidden');
      } else {
        if (els.mistakeMeta) {
          els.mistakeMeta.textContent = `待消灭 ${activeIds.length} 题${masteredCount > 0 ? ` · 已消灭 ${masteredCount} 题` : ''}`;
        }
        if (els.mistakeTitle) {
          els.mistakeTitle.textContent = '错题连续答对 2 次后自动移出';
        }
        els.mistakeBanner.classList.remove('hidden');
      }
    }
  }

  function recordMistakeOutcome(qid, outcome) {
    if (!qid || isStudyMode()) return;
    const prev = state.mistakes[qid];
    if (outcome === 'wrong' || outcome === 'fuzzy') {
      state.mistakes[qid] = {
        wrong: (prev?.wrong || 0) + 1,
        streak: 0,
        active: true,
        lastWrongAt: Date.now(),
      };
      saveMistakes();
    } else if (outcome === 'correct' && prev && prev.active) {
      prev.streak = (prev.streak || 0) + 1;
      if (prev.streak >= 2) {
        prev.active = false;
        showToast('已消灭 1 道错题', 'success', 1400);
      }
      saveMistakes();
    }
  }

  // ---------- Data Loading ----------
  function registerSubjects(subjectList) {
    const byId = new Map(state.subjects.map((s) => [s.id, s]));
    subjectList.forEach((subj) => {
      if (!subj || !subj.id || !Array.isArray(subj.questions)) return;
      const chapters = Array.isArray(subj.chapters) && subj.chapters.length > 0
        ? subj.chapters
        : Array.from(new Set(subj.questions.map((q) => q.chapter || '默认章节')));
      const normalized = {
        id: subj.id,
        name: subj.name || subj.id,
        subtitle: subj.subtitle || '',
        accent: subj.accent || '#2457d6',
        chapters,
        questions: subj.questions.map((q) => ({
          ...q,
          subjectId: subj.id,
          subjectName: subj.name || subj.id,
          subjectAccent: subj.accent || '#2457d6',
          typeLabel: q.typeLabel || TYPE_LABELS[q.type] || q.type,
        })),
      };
      byId.set(normalized.id, normalized);
    });

    state.subjects = Array.from(byId.values());
    state.questionMap.clear();
    state.subjects.forEach((s) => {
      s.questions.forEach((q) => state.questionMap.set(q.id, q));
    });
    updateFavBadge();
    updateMistakeIndicators();
  }

  async function loadAllBanks() {
    let customList = [];
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_SUBJECTS) || '[]');
      if (Array.isArray(raw)) customList = raw;
    } catch (_) {}

    try {
      const res = await fetch('data/manifest.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('manifest load failed');
      const manifest = await res.json();
      const loaded = await Promise.all(
        (manifest.subjects || []).map(async (entry) => {
          const r = await fetch(entry.file, { cache: 'no-cache' });
          if (!r.ok) throw new Error(`load failed: ${entry.file}`);
          const d = await r.json();
          return { ...d, accent: entry.accent || d.accent };
        })
      );
      registerSubjects([...loaded, ...customList]);
      els.fileProtocolNotice.classList.add('hidden');
    } catch (err) {
      if (customList.length > 0) {
        registerSubjects(customList);
      }
      const isFileProto = window.location.protocol === 'file:';
      const noticeBody = els.fileProtocolNotice.querySelector('.notice-body');
      if (noticeBody) {
        noticeBody.innerHTML = isFileProto
          ? '<strong>本地离线加载</strong><span>当前以本地文件方式打开，请选择项目内的 <code>data</code> 文件夹或上传题库 <code>.json</code> 文件加载题目。</span>'
          : '<strong>未检测到题库文件</strong><span>未能读取 <code>data/manifest.json</code>，可手动选择 <code>data</code> 文件夹或导入题库 <code>.json</code> 文件。</span>';
      }
      els.fileProtocolNotice.classList.remove('hidden');
    }

    renderSetup();
    renderResumeBanner();
  }

  async function handleLocalFiles(files) {
    const fileArr = Array.from(files).filter((f) => f.name.endsWith('.json') && f.name !== 'manifest.json');
    if (!fileArr.length) {
      showToast('未检测到题库 JSON 文件', 'warn');
      return;
    }
    const parsed = [];
    for (const f of fileArr) {
      try {
        const text = await f.text();
        const json = JSON.parse(text);
        if (json && json.id && Array.isArray(json.questions)) {
          parsed.push(json);
        }
      } catch (_) {}
    }
    if (!parsed.length) {
      showToast('JSON 格式不匹配题库结构', 'error');
      return;
    }
    registerSubjects(parsed);
    els.fileProtocolNotice.classList.add('hidden');
    renderSetup();
    renderResumeBanner();
    showToast(`已加载 ${parsed.length} 个学科题库`, 'success');
  }

  // ---------- Views ----------
  function switchView(viewName) {
    clearAutoAdvance();
    stopPracticeTimer();
    closeSheetDrawer();
    state.view = viewName;
    [els.setupView, els.practiceView, els.favoritesView, els.summaryView].forEach((v) =>
      v.classList.remove('active')
    );

    els.navSetupBtn.classList.toggle('active', viewName === 'setup' || viewName === 'practice' || viewName === 'summary');
    els.navFavBtn.classList.toggle('active', viewName === 'favorites');

    if (viewName === 'setup') {
      els.setupView.classList.add('active');
      renderResumeBanner();
      updateMistakeIndicators();
    } else if (viewName === 'practice') {
      els.practiceView.classList.add('active');
      startPracticeTimer();
    } else if (viewName === 'favorites') {
      els.favoritesView.classList.add('active');
      renderFavoritesView();
    } else if (viewName === 'summary') {
      els.summaryView.classList.add('active');
    }
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  // ---------- Setup View ----------
  function renderResumeBanner() {
    const sess = state.session;
    if (!sess || sess.finished || !Array.isArray(sess.questionIds)) {
      els.resumeBanner.classList.add('hidden');
      return;
    }
    const validIds = sess.questionIds.filter((id) => state.questionMap.has(id));
    if (!validIds.length) {
      els.resumeBanner.classList.add('hidden');
      return;
    }
    const answeredCount = validIds.filter((id) => {
      const r = sess.records && sess.records[id];
      return r && ['correct', 'wrong', 'fuzzy'].includes(r.status);
    }).length;
    const isStudy = sess.mode === 'study';
    const tagEl = els.resumeBanner.querySelector('.resume-tag');
    if (tagEl) tagEl.textContent = isStudy ? '未完成背题进度' : '未完成练习进度';
    els.resumeContinueBtn.textContent = isStudy ? '继续背题' : '继续作答';
    els.resumeTitle.textContent = sess.title || (isStudy ? '背题进度' : '练习进度');
    els.resumeMeta.textContent = `${isStudy ? '已标记' : '已作答'} ${answeredCount} / ${validIds.length} 题 · ${formatTime(sess.updatedAt)}`;
    if (els.resumeBarFill) {
      els.resumeBarFill.style.width = `${Math.round((answeredCount / validIds.length) * 100)}%`;
    }
    els.resumeBanner.classList.remove('hidden');
  }

  function getFilteredPool(ignoreTypeFilter = false) {
    const pool = [];
    state.subjects.forEach((subj) => {
      if (!state.selectedSubjectIds.has(subj.id)) return;
      const activeCh = state.selectedChapters.get(subj.id);
      subj.questions.forEach((q) => {
        if (activeCh && activeCh.size > 0 && !activeCh.has(q.chapter)) return;
        if (!ignoreTypeFilter && state.selectedTypes.size > 0 && !state.selectedTypes.has(q.type)) return;
        pool.push(q);
      });
    });
    return pool;
  }

  function renderSetup() {
    renderSubjectGrid();
    renderStep2();
  }

  function renderSubjectGrid() {
    els.subjectGrid.innerHTML = '';
    if (els.selectedSubjectCount) {
      const selCount = state.selectedSubjectIds.size;
      els.selectedSubjectCount.textContent = selCount > 0 ? `已选 ${selCount} 科` : '';
    }
    if (els.libraryOverview) {
      els.libraryOverview.textContent = `共 ${state.subjects.length} 科 · ${state.questionMap.size} 题`;
    }

    if (!state.subjects.length) {
      els.subjectGrid.innerHTML = '<div class="empty-hint">暂无题库数据</div>';
      return;
    }

    state.subjects.forEach((subj) => {
      const isSelected = state.selectedSubjectIds.has(subj.id);
      const hasMultiChapters = subj.chapters.length > 1;
      const activeCh = state.selectedChapters.get(subj.id);
      const isFiltered = Boolean(hasMultiChapters && activeCh && activeCh.size > 0 && activeCh.size < subj.chapters.length);

      const card = document.createElement('div');
      card.className = `subject-card ${isSelected ? 'selected' : ''}`;
      card.style.setProperty('--subj-accent', subj.accent || '#2457d6');

      const top = document.createElement('div');
      top.className = 'subject-card-top';
      top.innerHTML = `
        <div>
          <div class="subject-name">${escapeHtml(subj.name)}</div>
          ${subj.subtitle ? `<div class="subject-sub">${escapeHtml(subj.subtitle)}</div>` : ''}
        </div>
        <div class="subject-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      `;
      top.addEventListener('click', () => toggleSubject(subj.id));
      card.appendChild(top);

      const foot = document.createElement('div');
      foot.className = 'subject-foot';
      const selectedCount = isFiltered
        ? subj.questions.filter((q) => activeCh.has(q.chapter)).length
        : subj.questions.length;
      foot.innerHTML = isFiltered
        ? `<span>${selectedCount} / ${subj.questions.length} 题</span>`
        : `<span>${subj.questions.length} 题${hasMultiChapters ? ` · ${subj.chapters.length} 章` : ''}</span>`;

      if (hasMultiChapters) {
        const chBtn = document.createElement('button');
        chBtn.type = 'button';
        chBtn.className = `chapter-toggle-btn ${isFiltered ? 'has-filter' : ''}`;
        chBtn.textContent = isFiltered ? `已选 ${activeCh.size}/${subj.chapters.length} 章` : '筛选章节';
        chBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openChapterModal(subj.id);
        });
        foot.appendChild(chBtn);
      }
      card.appendChild(foot);

      els.subjectGrid.appendChild(card);
    });
  }

  function openChapterModal(subjId) {
    const subj = state.subjects.find((s) => s.id === subjId);
    if (!subj) return;

    const chCounts = new Map();
    subj.questions.forEach((q) => {
      chCounts.set(q.chapter, (chCounts.get(q.chapter) || 0) + 1);
    });

    const cur = state.selectedChapters.get(subjId);
    let draft = new Set(cur && cur.size > 0 ? cur : subj.chapters);

    const wrap = document.createElement('div');
    wrap.className = 'chapter-modal-wrap';

    const bar = document.createElement('div');
    bar.className = 'chapter-modal-bar';

    const summaryEl = document.createElement('span');
    summaryEl.className = 'chapter-modal-summary';

    const tools = document.createElement('div');
    tools.className = 'chapter-modal-tools';

    const selectAllBtn = document.createElement('button');
    selectAllBtn.type = 'button';
    selectAllBtn.className = 'text-btn';
    selectAllBtn.textContent = '全选';

    const invertBtn = document.createElement('button');
    invertBtn.type = 'button';
    invertBtn.className = 'text-btn';
    invertBtn.textContent = '反选';

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'text-btn';
    clearBtn.textContent = '清空';

    tools.append(selectAllBtn, invertBtn, clearBtn);
    bar.append(summaryEl, tools);
    wrap.appendChild(bar);

    const listEl = document.createElement('div');
    listEl.className = 'chapter-modal-list';

    const rowMap = new Map();
    subj.chapters.forEach((ch) => {
      const cnt = chCounts.get(ch) || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-row-btn';
      btn.innerHTML = `
        <span class="chapter-row-left">
          <span class="chapter-row-check" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </span>
          <span class="chapter-row-name">${escapeHtml(ch)}</span>
        </span>
        <span class="chapter-row-count">${cnt} 题</span>
      `;
      btn.addEventListener('click', () => {
        if (draft.has(ch)) draft.delete(ch);
        else draft.add(ch);
        updateModalUI();
      });
      rowMap.set(ch, btn);
      listEl.appendChild(btn);
    });
    wrap.appendChild(listEl);

    let confirmBtn = null;
    function updateModalUI() {
      let totalQ = 0;
      rowMap.forEach((btn, ch) => {
        const active = draft.has(ch);
        btn.classList.toggle('active', active);
        if (active) totalQ += chCounts.get(ch) || 0;
      });
      summaryEl.textContent = `已选 ${draft.size} / ${subj.chapters.length} 章 · 共 ${totalQ} 题`;
      if (confirmBtn) {
        confirmBtn.disabled = draft.size === 0;
        confirmBtn.textContent = draft.size > 0 ? `确定 (${totalQ} 题)` : '请至少选 1 章';
      }
    }

    selectAllBtn.addEventListener('click', () => {
      draft = new Set(subj.chapters);
      updateModalUI();
    });
    invertBtn.addEventListener('click', () => {
      const next = new Set();
      subj.chapters.forEach((ch) => {
        if (!draft.has(ch)) next.add(ch);
      });
      draft = next;
      updateModalUI();
    });
    clearBtn.addEventListener('click', () => {
      draft.clear();
      updateModalUI();
    });

    openModal({
      title: `筛选章节 · ${subj.name}`,
      bodyEl: wrap,
      buttons: [
        { text: '取消', cls: 'btn-ghost' },
        {
          text: '确定',
          cls: 'btn-primary',
          onClick: () => {
            if (draft.size === 0) return;
            const prevAvail = new Set(getFilteredPool(true).map((q) => q.type));
            state.selectedSubjectIds.add(subj.id);
            state.selectedChapters.set(subj.id, draft);
            syncTypesOnSubjectChange(prevAvail);
            renderSetup();
          },
        },
      ],
    });
    confirmBtn = els.modalFooter.children[1] || null;
    updateModalUI();
  }

  function syncTypesOnSubjectChange(prevAvailableTypes = new Set()) {
    const pool = getFilteredPool(true);
    const availableTypes = new Set(pool.map((q) => q.type));
    const kept = new Set(Array.from(state.selectedTypes).filter((t) => availableTypes.has(t)));
    if (kept.size === 0) {
      state.selectedTypes = availableTypes;
      return;
    }
    availableTypes.forEach((t) => {
      if (!prevAvailableTypes.has(t)) kept.add(t);
    });
    state.selectedTypes = kept;
  }

  function toggleSubject(subjId) {
    const prevAvailable = new Set(getFilteredPool(true).map((q) => q.type));
    if (state.selectedSubjectIds.has(subjId)) {
      state.selectedSubjectIds.delete(subjId);
    } else {
      state.selectedSubjectIds.add(subjId);
      const subj = state.subjects.find((s) => s.id === subjId);
      if (subj && !state.selectedChapters.has(subjId)) {
        state.selectedChapters.set(subjId, new Set(subj.chapters));
      }
    }
    syncTypesOnSubjectChange(prevAvailable);
    renderSetup();
  }

  function renderStep2() {
    const hasSubjects = state.selectedSubjectIds.size > 0;
    els.step2Panel.classList.toggle('disabled', !hasSubjects);
    els.step2Placeholder.classList.toggle('hidden', hasSubjects);
    els.step2Controls.classList.toggle('hidden', !hasSubjects);
    if (!hasSubjects) return;

    const fullPool = getFilteredPool(true);
    const typeCounts = new Map();
    fullPool.forEach((q) => {
      typeCounts.set(q.type, (typeCounts.get(q.type) || 0) + 1);
    });

    els.typeChips.innerHTML = '';
    const orderedTypes = getTypeOrder(prefs.typeSortMode).filter((t) => typeCounts.has(t));
    Array.from(typeCounts.keys()).forEach((t) => {
      if (!orderedTypes.includes(t)) orderedTypes.push(t);
    });

    orderedTypes.forEach((t) => {
      const active = state.selectedTypes.has(t);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `type-chip ${active ? 'active' : ''}`;
      chip.innerHTML = `<span>${escapeHtml(TYPE_LABELS[t] || t)}</span><span class="chip-count">${typeCounts.get(t)}</span>`;
      chip.addEventListener('click', () => {
        if (state.selectedTypes.has(t)) {
          if (state.selectedTypes.size > 1) {
            state.selectedTypes.delete(t);
          } else {
            showToast('至少保留一种题型', 'warn');
            return;
          }
        } else {
          state.selectedTypes.add(t);
        }
        renderStep2();
      });
      els.typeChips.appendChild(chip);
    });

    const filteredPool = getFilteredPool(false);
    const maxCount = filteredPool.length;
    els.availableCountHint.textContent = `（可选 ${maxCount} 题）`;
    els.customCountInput.max = String(Math.max(1, maxCount));

    let targetCount = maxCount;
    if (state.countMode === 'custom') {
      targetCount = Math.min(maxCount, Math.max(1, Number(state.customCount) || 1));
    } else if (state.countMode !== 'all') {
      targetCount = Math.min(maxCount, Number(state.countMode));
    }

    const subjNames = state.subjects
      .filter((s) => state.selectedSubjectIds.has(s.id))
      .map((s) => s.name);
    const subjSummary = subjNames.length > 2 ? `${subjNames.slice(0, 2).join('、')} 等 ${subjNames.length} 科` : subjNames.join('、');
    els.startSummary.textContent = `${subjSummary} · 共 ${targetCount} 题`;
    els.startQuizBtn.textContent = `${state.practiceMode === 'study' ? '开始背题' : '开始练习'} · ${targetCount} 题`;
    els.startQuizBtn.disabled = maxCount === 0;
  }

  function startQuizFromSetup() {
    const pool = getFilteredPool(false);
    if (!pool.length) {
      showToast('当前筛选下没有题目', 'warn');
      return;
    }
    const maxCount = pool.length;
    let targetCount = maxCount;
    if (state.countMode === 'custom') {
      targetCount = Math.min(maxCount, Math.max(1, Number(state.customCount) || 1));
    } else if (state.countMode !== 'all') {
      targetCount = Math.min(maxCount, Number(state.countMode));
    }

    const sortMode = prefs.typeSortMode;
    let picked;
    if (state.orderMode === 'random') {
      picked = shuffle(pool).slice(0, targetCount);
      if (sortMode !== 'mixed') {
        picked = sortQuestionsByTypeMode(picked, sortMode);
      }
    } else {
      const base = sortMode !== 'mixed' ? sortQuestionsByTypeMode(pool, sortMode) : pool;
      picked = base.slice(0, targetCount);
    }

    const subjNames = state.subjects
      .filter((s) => state.selectedSubjectIds.has(s.id))
      .map((s) => s.name);
    const title = subjNames.length > 2 ? `${subjNames[0]} 等 ${subjNames.length} 科混合` : subjNames.join(' + ');

    startSession(picked.map((q) => q.id), title, state.practiceMode, state.orderMode, false, sortMode, state.timerMode);
  }

  function startSession(
    questionIds,
    title,
    mode = 'quiz',
    orderMode = 'seq',
    confirmed = false,
    typeSortMode = prefs.typeSortMode,
    timerOption = 'none'
  ) {
    if (!confirmed && state.session && !state.session.finished) {
      return openModal({
        title: '覆盖当前进度？',
        bodyHtml: '开始新练习将覆盖未完成的进度。',
        buttons: [
          { text: '取消', cls: 'btn-ghost' },
          {
            text: '开始新练习',
            cls: 'btn-primary',
            onClick: () => startSession(questionIds, title, mode, orderMode, true, typeSortMode, timerOption),
          },
        ],
      });
    }
    const records = {};
    const optionOrders = {};
    questionIds.forEach((id) => {
      records[id] = { status: 'pending', selected: null, textAnswer: null, revealed: false, wrongOnce: false };
      if (prefs.shuffleOptions) {
        const q = state.questionMap.get(id);
        if (q && (q.type === 'single' || q.type === 'multiple') && Array.isArray(q.options) && q.options.length > 1) {
          optionOrders[id] = shuffle(q.options.map((o) => o.key));
        }
      }
    });
    let timerMode = 'none';
    let timerLimitSec = 0;
    if (timerOption === 'up') {
      timerMode = 'up';
    } else if (Number(timerOption) > 0) {
      timerMode = 'down';
      timerLimitSec = Number(timerOption);
    }
    state.studyRevealedIds.clear();
    state.studyRevealedBlanks.clear();
    state.session = {
      title,
      mode,
      orderMode,
      typeSortMode,
      optionOrders,
      timerMode,
      timerLimitSec,
      elapsedSec: 0,
      questionIds,
      currentIndex: 0,
      records,
      updatedAt: Date.now(),
    };
    state.navDirection = null;
    saveSession(true);
    closeSheetDrawer();
    switchView('practice');
    renderPractice();
  }

  function isStudyMode() {
    return Boolean(state.session && state.session.mode === 'study');
  }

  // ---------- Practice View ----------
  function currentQuestion() {
    if (!state.session) return null;
    const id = state.session.questionIds[state.session.currentIndex];
    return state.questionMap.get(id) || null;
  }

  function currentRecord() {
    if (!state.session) return null;
    const id = state.session.questionIds[state.session.currentIndex];
    if (!state.session.records[id]) {
      state.session.records[id] = { status: 'pending', selected: null, textAnswer: null, revealed: false, wrongOnce: false };
    }
    return state.session.records[id];
  }

  function getSessionOptions(q, sess = state.session) {
    const raw = Array.isArray(q.options) ? q.options : [];
    const customOrder = q.type !== 'judge' && sess?.optionOrders?.[q.id];
    if (!Array.isArray(customOrder) || customOrder.length !== raw.length) {
      return raw.map((o) => ({ displayKey: o.key, origKey: o.key, text: o.text }));
    }
    const byOrig = new Map(raw.map((o) => [o.key, o]));
    if (!customOrder.every((k) => byOrig.has(k))) {
      return raw.map((o) => ({ displayKey: o.key, origKey: o.key, text: o.text }));
    }
    return customOrder.map((origKey, idx) => {
      const opt = byOrig.get(origKey);
      return {
        displayKey: DISPLAY_LETTERS[idx] || opt.key,
        origKey: opt.key,
        text: opt.text,
      };
    });
  }

  function formatSessionAnswer(q, origAnswer, sess = state.session) {
    const rawStr = Array.isArray(origAnswer) ? origAnswer.join('') : String(origAnswer || '');
    if (q.type === 'judge' || !sess?.optionOrders?.[q.id]) {
      return rawStr;
    }
    const displayOpts = getSessionOptions(q, sess);
    const origToDisp = new Map(displayOpts.map((o) => [o.origKey, o.displayKey]));
    const keys = Array.isArray(origAnswer) ? origAnswer : rawStr.split('');
    return keys
      .map((k) => origToDisp.get(k) || k)
      .sort()
      .join('');
  }

  function updatePracticeLiveStats() {
    if (!els.practiceLiveStats) return;
    const sess = state.session;
    if (!sess) {
      els.practiceLiveStats.classList.add('hidden');
      return;
    }
    let correct = 0;
    let wrong = 0;
    let fuzzy = 0;
    sess.questionIds.forEach((id) => {
      const st = sess.records[id]?.status;
      if (st === 'correct') correct += 1;
      else if (st === 'wrong') wrong += 1;
      else if (st === 'fuzzy') fuzzy += 1;
    });
    if (correct + wrong + fuzzy === 0) {
      els.practiceLiveStats.classList.add('hidden');
      els.practiceLiveStats.innerHTML = '';
      return;
    }
    const parts = [];
    if (sess.mode === 'study') {
      parts.push(`<span class="stat-ok">已记 ${correct}</span>`);
      if (fuzzy > 0) parts.push(`<span class="stat-fuz">模糊 ${fuzzy}</span>`);
    } else {
      parts.push(`<span class="stat-ok">✓ ${correct}</span>`);
      if (wrong > 0) parts.push(`<span class="stat-err">✕ ${wrong}</span>`);
      if (fuzzy > 0) parts.push(`<span class="stat-fuz">模糊 ${fuzzy}</span>`);
    }
    els.practiceLiveStats.innerHTML = parts.join('');
    els.practiceLiveStats.classList.remove('hidden');
  }

  function updateKbdHints(q, rec) {
    if (!els.kbdHintBar) return;
    els.kbdHintBar.classList.toggle('hidden', !prefs.showHints);
    if (!prefs.showHints || !q || !rec) return;

    const hints = [];
    if (state.session?.finished) {
      hints.push('<span><kbd>←</kbd><kbd>→</kbd> 切题</span>');
    } else if (isStudyMode()) {
      if (isStudyMasked(q)) hints.push('<span><kbd>Space</kbd> 显答案</span>');
      hints.push('<span><kbd>1</kbd> 模糊</span>');
      hints.push('<span><kbd>2</kbd> 已记住</span>');
      hints.push('<span><kbd>←</kbd><kbd>→</kbd> 切题</span>');
    } else if (isObjective(q)) {
      if (canChoose(rec)) {
        const len = (q.options || []).length;
        hints.push(`<span><kbd>A-${DISPLAY_LETTERS[Math.max(0, len - 1)] || 'D'}</kbd> 选答</span>`);
        if (q.type === 'multiple') hints.push('<span><kbd>Enter</kbd> 提交</span>');
      } else {
        hints.push('<span><kbd>→</kbd> 下一题</span>');
      }
      hints.push('<span><kbd>←</kbd> 上一题</span>');
    } else if (!rec.revealed) {
      hints.push('<span><kbd>Enter</kbd> 下一步</span>');
      hints.push('<span><kbd>←</kbd> 上一题</span>');
    } else {
      hints.push('<span><kbd>1</kbd> 模糊</span>');
      hints.push('<span><kbd>2</kbd> 答对了</span>');
      hints.push('<span><kbd>←</kbd><kbd>→</kbd> 切题</span>');
    }
    hints.push('<span><kbd>F</kbd> 收藏</span>');
    els.kbdHintBar.innerHTML = hints.join('');
  }

  function jumpToNextPending() {
    const sess = state.session;
    if (!sess || !sess.questionIds.length) return;
    const total = sess.questionIds.length;
    for (let offset = 1; offset <= total; offset++) {
      const idx = (sess.currentIndex + offset) % total;
      const rec = sess.records[sess.questionIds[idx]];
      const st = rec?.status || 'pending';
      if (st === 'pending' || st === 'skipped') {
        clearAutoAdvance();
        state.navDirection = idx > sess.currentIndex ? 'next' : idx < sess.currentIndex ? 'prev' : null;
        sess.currentIndex = idx;
        saveSession(true);
        closeSheetDrawer();
        renderPractice();
        return;
      }
    }
    showToast('全部题目已作答', 'success');
  }

  // ---------- Practice Timer & Study Mask ----------
  function formatClock(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function renderPracticeTimer() {
    if (!els.practiceTimer) return;
    const sess = state.session;
    if (!sess || !sess.timerMode || sess.timerMode === 'none') {
      els.practiceTimer.classList.add('hidden');
      els.practiceTimer.classList.remove('timer-warn', 'timer-danger');
      return;
    }
    els.practiceTimer.classList.remove('hidden', 'timer-warn', 'timer-danger');
    if (sess.timerMode === 'down') {
      const rem = Math.max(0, (sess.timerLimitSec || 0) - (sess.elapsedSec || 0));
      els.practiceTimer.textContent = `⏱ ${formatClock(rem)}`;
      if (rem <= 60) els.practiceTimer.classList.add('timer-danger');
      else if (rem <= 300) els.practiceTimer.classList.add('timer-warn');
    } else {
      els.practiceTimer.textContent = `⏱ ${formatClock(sess.elapsedSec || 0)}`;
    }
  }

  function stopPracticeTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function startPracticeTimer() {
    stopPracticeTimer();
    renderPracticeTimer();
    const sess = state.session;
    if (!sess || sess.finished || !sess.timerMode || sess.timerMode === 'none') return;
    state.timerTickSaveCounter = 0;
    state.timerInterval = setInterval(() => {
      const cur = state.session;
      if (!cur || cur.finished || state.view !== 'practice') {
        stopPracticeTimer();
        return;
      }
      if (els.modalOverlay.open || document.visibilityState !== 'visible') return;
      cur.elapsedSec = (cur.elapsedSec || 0) + 1;
      renderPracticeTimer();
      state.timerTickSaveCounter += 1;
      if (cur.timerMode === 'down' && cur.elapsedSec >= (cur.timerLimitSec || 0)) {
        stopPracticeTimer();
        saveSession(true);
        playTone('wrong');
        showToast('考试时间到，已自动交卷', 'warn', 2200);
        openSummary(true);
        return;
      }
      if (state.timerTickSaveCounter >= 5) {
        state.timerTickSaveCounter = 0;
        saveSession(true);
      }
    }, 1000);
  }

  function isStudyMasked(q) {
    return Boolean(
      q &&
      isStudyMode() &&
      !state.session?.finished &&
      prefs.studyMask &&
      !state.studyRevealedIds.has(q.id)
    );
  }

  function revealStudyQuestion(q) {
    if (!q) return;
    state.studyRevealedIds.add(q.id);
    state.studyRevealedBlanks.delete(q.id);
    state.navDirection = null;
    renderPractice();
  }

  function renderStudyMaskPrompt(q) {
    els.qFeedback.classList.remove('hidden', 'fb-correct', 'fb-wrong');
    els.qFeedback.classList.add('fb-reveal');
    els.qFeedback.innerHTML = '';

    if (q.type === 'fill') {
      const parts = String(q.answer || '')
        .split(/[;；]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 1) {
        let revSet = state.studyRevealedBlanks.get(q.id);
        if (!revSet) {
          revSet = new Set();
          state.studyRevealedBlanks.set(q.id, revSet);
        }
        const wrap = document.createElement('div');
        wrap.className = 'mask-blanks-wrap';
        parts.forEach((ansPart, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          const isRev = revSet.has(i);
          btn.className = `mask-blank-chip ${isRev ? 'revealed' : ''}`;
          btn.textContent = isRev ? `${i + 1}. ${ansPart}` : `第 ${i + 1} 空 · 点击揭晓`;
          btn.addEventListener('click', () => {
            revSet.add(i);
            if (revSet.size >= parts.length) {
              revealStudyQuestion(q);
            } else {
              btn.classList.add('revealed');
              btn.textContent = `${i + 1}. ${ansPart}`;
            }
          });
          wrap.appendChild(btn);
        });
        const row = document.createElement('div');
        row.className = 'mask-reveal-all-row';
        const allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = 'text-btn';
        allBtn.textContent = '显示全部答案与解析';
        allBtn.addEventListener('click', () => revealStudyQuestion(q));
        row.appendChild(allBtn);
        els.qFeedback.append(wrap, row);
        return;
      }
    }

    const cardBtn = document.createElement('button');
    cardBtn.type = 'button';
    cardBtn.className = 'mask-reveal-card';
    cardBtn.innerHTML = `
      <span>点击或按空格显示答案与解析</span>
      <span class="mask-reveal-sub">先在脑海里回忆一下再对照</span>
    `;
    cardBtn.addEventListener('click', () => revealStudyQuestion(q));
    els.qFeedback.appendChild(cardBtn);
  }

  function renderPractice() {
    clearAutoAdvance();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    const sess = state.session;
    const q = currentQuestion();
    if (!sess || !q) {
      switchView('setup');
      return;
    }
    const rec = currentRecord();
    const study = isStudyMode();
    const total = sess.questionIds.length;
    const idx = sess.currentIndex;

    els.finishQuizBtn.textContent = sess.finished ? '返回结果' : study ? '结束背题' : '交卷';
    els.practiceModeSwitch.classList.toggle('hidden', !!sess.finished);
    if (els.studyMaskBtn) {
      els.studyMaskBtn.classList.toggle('hidden', !study || !!sess.finished);
      els.studyMaskBtn.classList.toggle('active', Boolean(prefs.studyMask));
      els.studyMaskBtn.textContent = prefs.studyMask ? '遮挡自测 · 开' : '遮挡自测';
    }
    renderPracticeTimer();
    els.saveProgressBtn.classList.toggle('hidden', !!sess.finished);
    els.qCounter.textContent = `${idx + 1} / ${total}`;
    els.progressFill.style.width = `${((idx + 1) / total) * 100}%`;

    if (els.practiceModeSwitch) {
      els.practiceModeSwitch.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === (study ? 'study' : 'quiz'));
      });
    }

    if (els.sheetLegend) {
      els.sheetLegend.innerHTML = study
        ? '<span><i class="dot dot-correct"></i>已记住</span><span><i class="dot dot-fuzzy"></i>模糊</span><span><i class="dot dot-pending"></i>未标记</span>'
        : '<span><i class="dot dot-correct"></i>正确</span><span><i class="dot dot-wrong"></i>错误</span><span><i class="dot dot-fuzzy"></i>模糊</span><span><i class="dot dot-skipped"></i>跳过</span><span><i class="dot dot-pending"></i>未答</span>';
    }

    // Directional card swap animation
    els.questionCard.classList.remove('swap-next', 'swap-prev');
    if (state.navDirection === 'next' || state.navDirection === 'prev') {
      void els.questionCard.offsetWidth;
      els.questionCard.classList.add(state.navDirection === 'next' ? 'swap-next' : 'swap-prev');
    }
    state.navDirection = null;

    els.qSubjectTag.textContent = q.subjectName || '';
    if (q.chapter && q.chapter !== '期末复习题库' && q.chapter !== '期末复习题' && q.chapter !== '总复习题库') {
      els.qChapterTag.textContent = q.chapter;
      els.qChapterTag.classList.remove('hidden');
    } else {
      els.qChapterTag.classList.add('hidden');
    }
    els.qTypeTag.textContent = q.typeLabel;

    const isFav = state.favorites.has(q.id);
    els.qFavBtn.classList.toggle('active', isFav);

    els.qStem.textContent = q.stem;
    els.qFeedback.className = 'q-feedback hidden';
    els.qFeedback.innerHTML = '';

    if (isObjective(q)) {
      els.qOptions.classList.remove('hidden');
      els.qSubjective.classList.add('hidden');
      renderObjectiveOptions(q, rec);
    } else if (study || sess.finished) {
      els.qOptions.classList.add('hidden');
      els.qSubjective.classList.add('hidden');
      if (isStudyMasked(q)) {
        renderStudyMaskPrompt(q);
      } else {
        showSubjectiveAnswer(q, sess.finished && !study ? rec : null);
      }
    } else {
      els.qOptions.classList.add('hidden');
      els.qSubjective.classList.remove('hidden');
      renderSubjectiveArea(q, rec);
    }

    els.prevQBtn.disabled = idx === 0;
    renderPracticeActions(q, rec);
    renderAnswerSheet();
    updatePracticeLiveStats();
    updateKbdHints(q, rec);
    if (els.practiceLayout && els.answerSheet) {
      els.practiceLayout.classList.toggle('sheet-collapsed', els.answerSheet.classList.contains('hidden'));
    }
  }

  function renderObjectiveOptions(q, rec) {
    els.qOptions.innerHTML = '';
    const study = isStudyMode() || state.session.finished;
    const maskedStudy = isStudyMasked(q);
    const isMulti = q.type === 'multiple';
    if (!study && rec.status === 'correct') rec.revealed = true;
    const selectedSet = new Set(
      Array.isArray(rec.selected) ? rec.selected : rec.selected ? [rec.selected] : []
    );

    const displayOptions = getSessionOptions(q, state.session);
    displayOptions.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';

      if (study) {
        btn.classList.add('study-opt');
        btn.disabled = true;
        if (!maskedStudy && q.answer.includes(opt.origKey)) {
          btn.classList.add('correct');
        }
      } else if (isMulti) {
        if (selectedSet.has(opt.origKey)) btn.classList.add('selected');
        if (rec.revealed || rec.status === 'correct') {
          if (q.answer.includes(opt.origKey) && (rec.revealed || selectedSet.has(opt.origKey))) {
            btn.classList.remove('selected');
            btn.classList.add('correct');
          } else if (selectedSet.has(opt.origKey) && !q.answer.includes(opt.origKey)) {
            btn.classList.remove('selected');
            btn.classList.add('wrong');
          }
        }
      } else {
        if (rec.selected === opt.origKey) {
          if (opt.origKey === q.answer) btn.classList.add('correct');
          else btn.classList.add('wrong');
        } else if (rec.revealed && opt.origKey === q.answer) {
          btn.classList.add('correct');
        }
      }

      btn.innerHTML = `
        <span class="opt-key">${escapeHtml(opt.displayKey)}</span>
        <span class="opt-text">${escapeHtml(opt.text)}</span>
      `;

      if (!study) {
        btn.disabled = rec.revealed || rec.status === 'correct';
        btn.addEventListener('click', () => handleOptionClick(q, rec, opt.origKey));
      }
      els.qOptions.appendChild(btn);
    });

    if (maskedStudy) {
      renderStudyMaskPrompt(q);
    } else if (study) {
      showObjectiveFeedback(q, true, true);
      if (!isStudyMode() && rec.selected) {
        const first = rec.firstAnswer || rec.selected;
        els.qFeedback.querySelector('.fb-title').prepend('你的选择：' + formatSessionAnswer(q, first) + ' · ');
      }
    } else if (rec.wrongOnce || rec.status === 'wrong') {
      if (rec.revealed) {
        showObjectiveFeedback(q, false, true);
        const corrected = rec.corrected ?? (Array.isArray(rec.selected)
          ? rec.selected.slice().sort().join('') === q.answer.split('').sort().join('')
          : rec.selected === q.answer);
        els.qFeedback.querySelector('.fb-title').prepend(
          corrected ? '已订正 · ' : '回答错误 · ');
      } else {
        showObjectiveFeedback(q, false, false);
      }
    } else if (rec.revealed || rec.status === 'correct') {
      showObjectiveFeedback(q, true, false);
    }
  }

  function canChoose(rec) {
    return Boolean(rec && !state.autoAdvanceTimer && !isStudyMode() && !state.session?.finished && !rec.revealed && rec.status !== 'correct');
  }

  function handleOptionClick(q, rec, key) {
    if (!canChoose(rec)) return;
    if (q.type === 'multiple') {
      const cur = new Set(Array.isArray(rec.selected) ? rec.selected : []);
      if (cur.has(key)) cur.delete(key);
      else cur.add(key);
      rec.selected = Array.from(cur).sort();
      saveSession(true);
      renderObjectiveOptions(q, rec);
      return;
    }
    rec.selected = key;
    gradeChoice(q, rec, key === q.answer);
  }

  function submitMultipleChoice() {
    const q = currentQuestion();
    const rec = currentRecord();
    if (!canChoose(rec) || !q || q.type !== 'multiple') return;
    if (!rec.selected?.length) return showToast('请先选择选项', 'warn');
    gradeChoice(q, rec, rec.selected.slice().sort().join('') === q.answer.split('').sort().join(''));
  }

  function gradeChoice(q, rec, right) {
    const retrying = rec.wrongOnce || rec.status === 'wrong';
    if (!retrying) {
      rec.firstAnswer = rec.selected;
      rec.retryAllowed = prefs.retry;
      recordMistakeOutcome(q.id, right ? 'correct' : 'wrong');
    }
    rec.wrongOnce = Boolean(retrying || !right);
    rec.status = rec.wrongOnce ? 'wrong' : 'correct';
    rec.corrected = Boolean(retrying && right);
    rec.revealed = right || rec.retryAllowed === false;
    saveSession(true);
    renderObjectiveOptions(q, rec);
    renderPracticeActions(q, rec);
    renderAnswerSheet();
    updatePracticeLiveStats();
    updateKbdHints(q, rec);
    if (!right) {
      playTone('wrong');
      if (q.type === 'multiple') {
        els.qOptions.classList.remove('shake');
        void els.qOptions.offsetWidth;
        els.qOptions.classList.add('shake');
      }
      showToast('回答错误', 'error', 1350);
      return;
    }
    playTone('correct');
    showToast(retrying ? '订正正确' : '回答正确', 'success', 1050);
    if (!retrying && prefs.auto && state.session.currentIndex + 1 < state.session.questionIds.length) {
      state.autoAdvanceTimer = setTimeout(goNextQuestion, prefs.autoDelay || 750);
    }
  }

  function showObjectiveFeedback(q, isCorrect, peekOnly) {
    els.qFeedback.classList.remove('hidden', 'fb-correct', 'fb-wrong', 'fb-reveal');
    const displayAns = formatSessionAnswer(q, q.answer);
    if (isCorrect && !peekOnly) {
      els.qFeedback.classList.add('fb-correct');
      els.qFeedback.innerHTML = `
        <div class="fb-title">回答正确 · 答案：${escapeHtml(displayAns)}</div>
        ${q.explanation ? `<div class="fb-exp">${escapeHtml(q.explanation)}</div>` : ''}
      `;
    } else if (peekOnly) {
      els.qFeedback.classList.add('fb-reveal');
      els.qFeedback.innerHTML = `
        <div class="fb-title">参考答案：${escapeHtml(displayAns)}</div>
        ${q.explanation ? `<div class="fb-exp">${escapeHtml(q.explanation)}</div>` : ''}
      `;
    } else {
      els.qFeedback.classList.add('fb-wrong');
      els.qFeedback.innerHTML = `<div class="fb-title">回答错误</div>`;
    }
  }

  function renderSubjectiveArea(q, rec) {
    if (q.type === 'fill') {
      els.fillInputs.classList.remove('hidden');
      els.subjTextarea.classList.add('hidden');
      const count = Math.max(1, q.blanks || 1);
      const savedArr = Array.isArray(rec.textAnswer) ? rec.textAnswer : new Array(count).fill('');
      els.fillInputs.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const wrap = document.createElement('div');
        wrap.className = 'fill-item';
        const label = document.createElement('label');
        label.textContent = count > 1 ? `第 ${i + 1} 空` : '填写答案';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'fill-input';
        input.placeholder = '在此处填写你的作答...';
        input.value = savedArr[i] || '';
        input.addEventListener('input', () => {
          const cur = Array.isArray(rec.textAnswer) ? rec.textAnswer.slice() : new Array(count).fill('');
          cur[i] = input.value;
          rec.textAnswer = cur;
          saveSession(true);
        });
        wrap.appendChild(label);
        wrap.appendChild(input);
        els.fillInputs.appendChild(wrap);
      }
    } else {
      els.fillInputs.classList.add('hidden');
      els.subjTextarea.classList.remove('hidden');
      els.subjTextarea.value = typeof rec.textAnswer === 'string' ? rec.textAnswer : '';
      els.subjTextarea.oninput = () => {
        rec.textAnswer = els.subjTextarea.value;
        saveSession(true);
      };
    }

    if (rec.revealed) {
      showSubjectiveAnswer(q);
    }
  }

  function hasSubjectiveInput(q, rec) {
    if (q.type === 'fill') {
      return Array.isArray(rec.textAnswer) && rec.textAnswer.some((v) => String(v || '').trim().length > 0);
    }
    return typeof rec.textAnswer === 'string' && rec.textAnswer.trim().length > 0;
  }

  function showSubjectiveAnswer(q, reviewRec = null) {
    els.qFeedback.classList.remove('hidden', 'fb-correct', 'fb-wrong', 'fb-reveal');
    els.qFeedback.classList.add('fb-reveal');
    let userHtml = '';
    if (reviewRec && hasSubjectiveInput(q, reviewRec)) {
      const txt = Array.isArray(reviewRec.textAnswer)
        ? reviewRec.textAnswer.map((v) => String(v || '').trim() || '（空）').join('；')
        : String(reviewRec.textAnswer).trim();
      userHtml = `<div class="fb-user-ans">你的作答：${escapeHtml(txt)}</div>`;
    }
    els.qFeedback.innerHTML = `
      ${userHtml}
      <div class="fb-title">参考答案</div>
      <div class="fb-answer">${escapeHtml(q.answer)}</div>
      ${q.explanation ? `<div class="fb-exp">${escapeHtml(q.explanation)}</div>` : ''}
    `;
  }

  function handleSubjectiveNext(q, rec) {
    if (!hasSubjectiveInput(q, rec)) {
      rec.status = 'skipped';
      saveSession(true);
      goNextQuestion();
    } else {
      rec.revealed = true;
      saveSession(true);
      showSubjectiveAnswer(q);
      renderPracticeActions(q, rec);
      updateKbdHints(q, rec);
    }
  }

  function renderPracticeActions(q, rec) {
    els.qActionsRight.innerHTML = '';
    const isLast = state.session.currentIndex === state.session.questionIds.length - 1;

    if (state.session.finished) {
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn btn-secondary';
      next.textContent = isLast ? '返回结果' : '下一题';
      next.onclick = goNextQuestion;
      els.qActionsRight.appendChild(next);
      return;
    }

    if (isStudyMode()) {
      const fuzzyBtn = document.createElement('button');
      fuzzyBtn.type = 'button';
      fuzzyBtn.className = 'btn btn-amber';
      fuzzyBtn.textContent = '模糊';
      fuzzyBtn.addEventListener('click', () => {
        rec.status = 'fuzzy';
        saveSession(true);
        goNextQuestion();
      });

      const knownBtn = document.createElement('button');
      knownBtn.type = 'button';
      knownBtn.className = 'btn btn-emerald';
      knownBtn.textContent = '已记住';
      knownBtn.addEventListener('click', () => {
        rec.status = 'correct';
        saveSession(true);
        goNextQuestion();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn btn-secondary';
      nextBtn.textContent = isLast ? '结束背题' : '下一题';
      nextBtn.addEventListener('click', goNextQuestion);

      els.qActionsRight.appendChild(fuzzyBtn);
      els.qActionsRight.appendChild(knownBtn);
      els.qActionsRight.appendChild(nextBtn);
      return;
    }

    if (isObjective(q)) {
      if (q.type === 'multiple' && !rec.revealed) {
        const subBtn = document.createElement('button');
        subBtn.type = 'button';
        subBtn.className = 'btn btn-primary';
        subBtn.textContent = '提交答案';
        subBtn.addEventListener('click', submitMultipleChoice);
        els.qActionsRight.appendChild(subBtn);
      }
      if (rec.wrongOnce && !rec.revealed) {
        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'btn btn-ghost';
        peekBtn.textContent = '查看答案';
        peekBtn.addEventListener('click', () => {
          rec.revealed = true;
          rec.corrected = false;
          saveSession(true);
          renderObjectiveOptions(q, rec);
          renderPracticeActions(q, rec);
          updateKbdHints(q, rec);
        });
        els.qActionsRight.appendChild(peekBtn);
      }
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn btn-secondary';
      nextBtn.textContent = isLast ? '交卷' : (rec.revealed || rec.wrongOnce ? '下一题' : '跳过');
      nextBtn.addEventListener('click', () => {
        if (rec.status === 'pending') {
          rec.status = 'skipped';
          saveSession(true);
        }
        goNextQuestion();
      });
      els.qActionsRight.appendChild(nextBtn);
      return;
    }

    // Subjective Actions
    if (!rec.revealed) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn btn-primary';
      nextBtn.textContent = isLast ? '完成' : '下一题';
      nextBtn.addEventListener('click', () => handleSubjectiveNext(q, rec));
      els.qActionsRight.appendChild(nextBtn);
    } else {
      const fuzzyBtn = document.createElement('button');
      fuzzyBtn.type = 'button';
      fuzzyBtn.className = 'btn btn-amber';
      fuzzyBtn.textContent = '模糊';
      fuzzyBtn.addEventListener('click', () => gradeSubjectiveSelf(q, rec, 'fuzzy'));

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'btn btn-emerald';
      okBtn.textContent = '答对了';
      okBtn.addEventListener('click', () => gradeSubjectiveSelf(q, rec, 'correct'));

      els.qActionsRight.appendChild(fuzzyBtn);
      els.qActionsRight.appendChild(okBtn);

      if (rec.status === 'correct' || rec.status === 'fuzzy') {
        const goBtn = document.createElement('button');
        goBtn.type = 'button';
        goBtn.className = 'btn btn-secondary';
        goBtn.textContent = isLast ? '交卷' : '下一题';
        goBtn.addEventListener('click', goNextQuestion);
        els.qActionsRight.appendChild(goBtn);
      }
    }
  }

  function gradeSubjectiveSelf(q, rec, status) {
    rec.status = status;
    if (!isStudyMode() && !rec.vaultLogged) {
      rec.vaultLogged = true;
      recordMistakeOutcome(q.id, status);
    }
    saveSession(true);
    goNextQuestion();
  }

  function goNextQuestion() {
    clearAutoAdvance();
    if (!state.session) return;
    if (state.session.currentIndex < state.session.questionIds.length - 1) {
      state.session.currentIndex += 1;
      state.navDirection = 'next';
      saveSession(true);
      renderPractice();
    } else {
      openSummary(false);
    }
  }

  function goPrevQuestion() {
    clearAutoAdvance();
    if (!state.session || state.session.currentIndex <= 0) return;
    state.session.currentIndex -= 1;
    state.navDirection = 'prev';
    saveSession(true);
    renderPractice();
  }

  function toggleFavoriteCurrent() {
    const q = currentQuestion();
    if (!q) return;
    if (state.favorites.has(q.id)) {
      state.favorites.delete(q.id);
      showToast('已移出收藏夹');
    } else {
      state.favorites.add(q.id);
      showToast('已加入收藏夹', 'success');
    }
    saveFavorites();
    els.qFavBtn.classList.toggle('active', state.favorites.has(q.id));
    renderAnswerSheet();
  }

  // ---------- Answer Sheet ----------
  function renderAnswerSheet() {
    const sess = state.session;
    if (!sess) return;
    const sortMode = sess.typeSortMode;
    const grouped = sortMode === 'obj-first' || sortMode === 'subj-first';
    const order = getTypeOrder(sortMode);
    const groups = new Map(order.map((type) => [type, []]));
    const fragment = document.createDocumentFragment();

    let doneCount = 0;
    sess.questionIds.forEach((id, idx) => {
      const rec = sess.records[id] || { status: 'pending' };
      if (rec.status && rec.status !== 'pending' && rec.status !== 'skipped') {
        doneCount += 1;
      }
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `sheet-cell ${idx === sess.currentIndex ? 'current' : ''} st-${rec.status || 'pending'}`;
      cell.textContent = String(idx + 1);
      if (state.favorites.has(id)) {
        const dot = document.createElement('span');
        dot.className = 'fav-dot';
        cell.appendChild(dot);
      }
      cell.addEventListener('click', () => {
        clearAutoAdvance();
        state.navDirection = idx > sess.currentIndex ? 'next' : idx < sess.currentIndex ? 'prev' : null;
        sess.currentIndex = idx;
        saveSession(true);
        closeSheetDrawer();
        renderPractice();
      });
      if (!grouped) {
        fragment.appendChild(cell);
        return;
      }
      const type = state.questionMap.get(id)?.type || '其他';
      if (!groups.has(type)) groups.set(type, []);
      groups.get(type).push(cell);
    });

    if (grouped) {
      for (const [type, cells] of groups) {
        if (!cells.length) continue;
        const heading = document.createElement('h4');
        heading.className = 'sheet-type';
        const label = TYPE_LABELS[type] || type;
        heading.textContent = `${label} · ${cells.length} 题`;
        fragment.append(heading, ...cells);
      }
    }

    const total = sess.questionIds.length;
    if (els.sheetBtnCount) {
      els.sheetBtnCount.textContent = `${doneCount}/${total}`;
    }
    if (els.sheetProgressFill) {
      els.sheetProgressFill.style.width = `${total > 0 ? Math.round((doneCount / total) * 100) : 0}%`;
    }
    els.sheetGrid.replaceChildren(fragment);

    const curCell = els.sheetGrid.querySelector('.sheet-cell.current');
    if (curCell && els.sheetGrid.clientHeight > 0) {
      const gr = els.sheetGrid.getBoundingClientRect();
      const cr = curCell.getBoundingClientRect();
      if (cr.top < gr.top) {
        els.sheetGrid.scrollTop -= (gr.top - cr.top) + 6;
      } else if (cr.bottom > gr.bottom) {
        els.sheetGrid.scrollTop += (cr.bottom - gr.bottom) + 6;
      }
    }
  }

  function openSheetDrawer() {
    els.answerSheet.classList.add('open');
    els.sheetBackdrop.classList.remove('hidden');
  }

  function closeSheetDrawer() {
    els.answerSheet.classList.remove('open');
    els.sheetBackdrop.classList.add('hidden');
  }

  // ---------- Summary ----------
  function renderSummaryRing(pct, label, colorVar) {
    if (!els.summaryRing) return;
    const r = 48;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - Math.max(0, Math.min(100, pct)) / 100);
    els.summaryRing.innerHTML = `
      <svg viewBox="0 0 118 118" aria-hidden="true">
        <circle class="ring-bg" cx="59" cy="59" r="${r}"></circle>
        <circle class="ring-fg" cx="59" cy="59" r="${r}" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}" style="stroke:${colorVar}"></circle>
      </svg>
      <div class="ring-center">
        <div class="ring-pct">${pct}%</div>
        <div class="ring-lbl">${escapeHtml(label)}</div>
      </div>
    `;
    const fg = els.summaryRing.querySelector('.ring-fg');
    if (fg) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fg.style.strokeDashoffset = offset.toFixed(2);
        });
      });
    }
  }

  function openSummary(confirmed = false) {
    clearAutoAdvance();
    const sess = state.session;
    if (!sess) return;
    let correct = 0, wrong = 0, fuzzy = 0, skipped = 0, pending = 0;
    const reviewIds = [];

    sess.questionIds.forEach((id) => {
      const st = (sess.records[id] && sess.records[id].status) || 'pending';
      if (st === 'correct') correct++;
      else if (st === 'wrong') { wrong++; reviewIds.push(id); }
      else if (st === 'fuzzy') { fuzzy++; reviewIds.push(id); }
      else if (st === 'skipped') skipped++;
      else pending++;
    });

    const total = sess.questionIds.length;
    const study = sess.mode === 'study';
    const remaining = skipped + pending;
    if (remaining && confirmed !== true && !sess.finished) {
      const action = study ? '结束背题' : '交卷';
      return openModal({
        title: '确定' + action + '吗？',
        bodyHtml: '还有 ' + remaining + ' 题未完成。',
        buttons: [
          { text: '继续答题', cls: 'btn-ghost' },
          { text: '确认' + action, cls: 'btn-primary', onClick: () => openSummary(true) },
        ],
      });
    }

    const wasFinished = Boolean(sess.finished);
    sess.finished = true;
    stopPracticeTimer();
    saveSession(true);
    if (els.summaryHeading) {
      els.summaryHeading.textContent = study ? '背题完成' : '练习完成';
    }

    let pct = 0;
    let attemptedCount = 0;
    if (study) {
      attemptedCount = correct + fuzzy;
      pct = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
      const timeBox = (sess.elapsedSec || 0) > 0
        ? `<div class="stat-box"><div class="stat-val">${formatClock(sess.elapsedSec)}</div><div class="stat-lbl">总用时</div></div>`
        : '';
      els.summaryStats.innerHTML = `
        <div class="stat-box"><div class="stat-val">${total}</div><div class="stat-lbl">总题数</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--emerald)">${correct}</div><div class="stat-lbl">已记住</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--amber)">${fuzzy}</div><div class="stat-lbl">模糊</div></div>
        <div class="stat-box"><div class="stat-val">${skipped + pending + wrong}</div><div class="stat-lbl">未标记</div></div>
        ${timeBox}
      `;
      renderSummaryRing(pct, '掌握率', 'var(--emerald)');
    } else {
      attemptedCount = correct + wrong + fuzzy;
      pct = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
      const elapsed = sess.elapsedSec || 0;
      const avgSec = attemptedCount > 0 ? Math.max(1, Math.round(elapsed / attemptedCount)) : 0;
      const timeBox = elapsed > 0
        ? `<div class="stat-box"><div class="stat-val">${formatClock(elapsed)}</div><div class="stat-lbl">用时${avgSec ? ` · ${avgSec}s/题` : ''}</div></div>`
        : '';
      els.summaryStats.innerHTML = `
        <div class="stat-box"><div class="stat-val">${total}</div><div class="stat-lbl">总题数</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--emerald)">${correct}</div><div class="stat-lbl">答对</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--rose)">${wrong}</div><div class="stat-lbl">错误</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--amber)">${fuzzy}</div><div class="stat-lbl">模糊</div></div>
        <div class="stat-box"><div class="stat-val">${skipped + pending}</div><div class="stat-lbl">未完成</div></div>
        ${timeBox}
      `;
      renderSummaryRing(pct, '正确率', pct >= 80 ? 'var(--emerald)' : 'var(--accent)');
    }

    els.retryReviewBtn.textContent = study ? '巩固模糊题' : '巩固错题与模糊题';
    els.retryReviewBtn.classList.toggle('hidden', reviewIds.length === 0);
    els.retryReviewBtn.onclick = () => {
      const sortMode = prefs.typeSortMode;
      const sorted = sortIdsByTypeMode(reviewIds, sortMode);
      startSession(sorted, `${sess.title} · 巩固`, sess.mode || 'quiz', sess.orderMode || 'seq', false, sortMode);
    };

    switchView('summary');
    if (prefs.fxEnabled && !wasFinished && attemptedCount >= 5 && pct === 100) {
      setTimeout(() => {
        FishBurst.burstFromElement(els.summaryRing, 18);
      }, 280);
    }
  }

  // ---------- Favorites & Mistake Vault View ----------
  function formatFullAnswerPreview(q) {
    if (q.options && q.type !== 'judge') {
      const matched = q.options.filter((o) => q.answer.includes(o.key)).map((o) => `${o.key}. ${o.text}`).join('  ');
      if (matched) return `答案：${matched}`;
    } else if (q.type === 'judge') {
      return `答案：${q.answer === 'A' ? '对（√）' : '错（×）'}`;
    }
    return String(q.answer || '').includes('\n') ? `答案：\n${q.answer}` : `答案：${q.answer}`;
  }

  function renderFavoritesView() {
    const isMistakes = state.vaultTab === 'mistakes';
    if (els.vaultTabSwitch) {
      els.vaultTabSwitch.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === state.vaultTab);
      });
    }
    updateMistakeIndicators();

    const validIds = isMistakes
      ? getActiveMistakeIds()
      : Array.from(state.favorites).filter((id) => state.questionMap.has(id));
    els.favTotalLabel.textContent = `${validIds.length} 题`;

    const curFilter = els.favSubjectFilter.value || 'all';
    els.favSubjectFilter.innerHTML = '<option value="all">全部学科</option>';
    state.subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      els.favSubjectFilter.appendChild(opt);
    });
    els.favSubjectFilter.value = curFilter;

    const kw = (state.favSearch || '').trim().toLowerCase();
    const filteredIds = validIds.filter((id) => {
      const q = state.questionMap.get(id);
      if (!q) return false;
      if (curFilter !== 'all' && q.subjectId !== curFilter) return false;
      if (kw) {
        const hay = `${q.stem} ${q.answer} ${q.explanation || ''} ${q.subjectName || ''} ${q.chapter || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    els.studyFavsBtn.textContent = isMistakes ? '背错题' : '背收藏题';
    els.practiceFavsBtn.textContent = isMistakes ? '刷错题' : '刷收藏题';

    els.studyFavsBtn.disabled = filteredIds.length === 0;
    els.studyFavsBtn.onclick = () => {
      if (!filteredIds.length) return;
      const sortMode = prefs.typeSortMode;
      startSession(sortIdsByTypeMode(filteredIds, sortMode), isMistakes ? '错题背诵' : '收藏夹背题', 'study', 'seq', false, sortMode);
    };

    els.practiceFavsBtn.disabled = filteredIds.length === 0;
    els.practiceFavsBtn.onclick = () => {
      if (!filteredIds.length) return;
      const sortMode = prefs.typeSortMode;
      startSession(sortIdsByTypeMode(filteredIds, sortMode), isMistakes ? '错题本重练' : '收藏夹巩固', 'quiz', 'seq', false, sortMode);
    };

    els.favList.innerHTML = '';
    if (!filteredIds.length) {
      const emptyMsg = validIds.length
        ? (isMistakes ? '没有匹配的错题' : '没有匹配的收藏题目')
        : (isMistakes ? '暂无待消灭错题' : '暂无收藏题目');
      els.favList.innerHTML = `<div class="empty-hint">${emptyMsg}</div>`;
      return;
    }

    filteredIds.forEach((id) => {
      const q = state.questionMap.get(id);
      const card = document.createElement('div');
      card.className = 'fav-card';

      const mInfo = isMistakes ? state.mistakes[id] : null;
      const head = document.createElement('div');
      head.className = 'fav-card-head';
      head.innerHTML = `
        <div class="q-tags">
          <span class="q-tag tag-subject">${escapeHtml(q.subjectName || '')}</span>
          ${q.chapter ? `<span class="q-tag tag-chapter">${escapeHtml(q.chapter)}</span>` : ''}
          <span class="q-tag tag-type">${escapeHtml(q.typeLabel)}</span>
          ${mInfo ? `<span class="mistake-meta-pill">错 ${mInfo.wrong} 次 · 掌握 ${mInfo.streak || 0}/2</span>` : ''}
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'text-btn';
      actionBtn.textContent = isMistakes ? '标为已掌握' : '取消收藏';
      actionBtn.addEventListener('click', () => {
        if (isMistakes) {
          if (state.mistakes[id]) {
            state.mistakes[id].active = false;
            saveMistakes();
          }
          showToast('已移出错题本', 'success');
        } else {
          state.favorites.delete(id);
          saveFavorites();
          showToast('已移出收藏夹');
        }
        renderFavoritesView();
      });
      head.appendChild(actionBtn);
      card.appendChild(head);

      const stem = document.createElement('div');
      stem.className = 'fav-card-stem';
      stem.textContent = q.stem;
      card.appendChild(stem);

      const ansBox = document.createElement('div');
      ansBox.className = 'fav-card-ans';
      let ansText = formatFullAnswerPreview(q);
      if (q.explanation) ansText += `\n解析：${q.explanation}`;
      ansBox.textContent = ansText;
      card.appendChild(ansBox);

      els.favList.appendChild(card);
    });
  }

  // ---------- Backup & Custom Bank Modal ----------
  function openBackupModal() {
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '12px';

    const desc = document.createElement('div');
    desc.textContent = '导出或恢复进度与收藏，也可导入本地题库 JSON。';
    wrap.appendChild(desc);

    const btnGrid = document.createElement('div');
    btnGrid.style.display = 'flex';
    btnGrid.style.flexWrap = 'wrap';
    btnGrid.style.gap = '8px';

    const expBtn = document.createElement('button');
    expBtn.type = 'button';
    expBtn.className = 'btn btn-primary btn-sm';
    expBtn.textContent = '导出进度与收藏';
    expBtn.addEventListener('click', () => {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        favorites: Array.from(state.favorites),
        mistakes: state.mistakes,
        session: state.session,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qbank-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已导出备份文件', 'success');
    });

    const impLabel = document.createElement('label');
    impLabel.className = 'btn btn-secondary btn-sm';
    impLabel.textContent = '导入进度备份';
    const impInput = document.createElement('input');
    impInput.type = 'file';
    impInput.accept = '.json';
    impInput.hidden = true;
    impInput.addEventListener('change', async () => {
      const f = impInput.files[0];
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (Array.isArray(d.favorites)) {
          state.favorites = new Set(d.favorites);
          saveFavorites();
        }
        if (d.mistakes && typeof d.mistakes === 'object' && !Array.isArray(d.mistakes)) {
          state.mistakes = d.mistakes;
          saveMistakes();
        }
        if (d.session && Array.isArray(d.session.questionIds)) {
          state.session = normalizeSession(d.session);
          saveSession(true);
        }
        if (d.session) switchView('setup');
        renderResumeBanner();
        if (state.view === 'favorites') renderFavoritesView();
        closeModal();
        showToast('备份恢复成功', 'success');
      } catch (_) {
        showToast('备份文件格式有误', 'error');
      }
    });
    impLabel.appendChild(impInput);

    const bankLabel = document.createElement('label');
    bankLabel.className = 'btn btn-secondary btn-sm';
    bankLabel.textContent = '追加学科题库 JSON';
    const bankInput = document.createElement('input');
    bankInput.type = 'file';
    bankInput.accept = '.json';
    bankInput.multiple = true;
    bankInput.hidden = true;
    bankInput.addEventListener('change', async () => {
      const files = Array.from(bankInput.files || []);
      const added = [];
      for (const f of files) {
        try {
          const json = JSON.parse(await f.text());
          if (json && json.id && Array.isArray(json.questions)) {
            added.push(json);
          }
        } catch (_) {}
      }
      if (!added.length) {
        showToast('未识别到有效题库 JSON', 'error');
        return;
      }
      let existing = [];
      try {
        existing = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_SUBJECTS) || '[]');
      } catch (_) {}
      const map = new Map(existing.map((s) => [s.id, s]));
      added.forEach((s) => map.set(s.id, s));
      localStorage.setItem(STORAGE_KEYS.CUSTOM_SUBJECTS, JSON.stringify(Array.from(map.values())));
      registerSubjects(added);
      renderSetup();
      closeModal();
      showToast(`已导入 ${added.length} 个学科`, 'success');
    });
    bankLabel.appendChild(bankInput);

    btnGrid.appendChild(expBtn);
    btnGrid.appendChild(impLabel);
    btnGrid.appendChild(bankLabel);
    wrap.appendChild(btnGrid);

    openModal({
      title: '数据备份与题库导入',
      bodyEl: wrap,
      buttons: [{ text: '关闭', cls: 'btn-ghost' }],
    });
  }

  // ---------- Settings Modal ----------
  function openSettings() {
    openModal({
      title: '设置',
      bodyHtml: `
        <div class="preferences">
          <div class="pref-section-title">组卷与出题</div>
          <div class="pref-item">
            <span class="pref-text">
              <strong>题型排布</strong>
              <small>顺序与随机组卷均按此排列，题号始终递增</small>
            </span>
            <div class="pref-seg" id="pref-sort-seg" role="group" aria-label="题型排布">
              <button type="button" class="pref-seg-btn ${prefs.typeSortMode === 'obj-first' ? 'active' : ''}" data-sort="obj-first">先选择</button>
              <button type="button" class="pref-seg-btn ${prefs.typeSortMode === 'subj-first' ? 'active' : ''}" data-sort="subj-first">先大题</button>
              <button type="button" class="pref-seg-btn ${prefs.typeSortMode === 'mixed' ? 'active' : ''}" data-sort="mixed">混排</button>
            </div>
          </div>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>打乱选项顺序</strong>
              <small>单选与多选题随机重排选项（新练习生效）</small>
            </span>
            <input type="checkbox" id="pref-shuffle-opt">
          </label>

          <div class="pref-section-title">作答体验</div>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>答错后允许重选</strong>
              <small>关闭后答错将直接显示答案</small>
            </span>
            <input type="checkbox" id="pref-retry">
          </label>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>答对后自动下一题</strong>
            </span>
            <input type="checkbox" id="pref-auto">
          </label>
          <div class="pref-item ${prefs.auto ? '' : 'disabled'}" id="pref-delay-row">
            <span class="pref-text">
              <strong>自动跳转延迟</strong>
            </span>
            <div class="pref-seg" id="pref-delay-seg" role="group" aria-label="自动跳转延迟">
              <button type="button" class="pref-seg-btn ${prefs.autoDelay === 500 ? 'active' : ''}" data-delay="500">快 0.5s</button>
              <button type="button" class="pref-seg-btn ${prefs.autoDelay === 750 ? 'active' : ''}" data-delay="750">适中</button>
              <button type="button" class="pref-seg-btn ${prefs.autoDelay === 1300 ? 'active' : ''}" data-delay="1300">慢 1.3s</button>
            </div>
          </div>

          <div class="pref-section-title">界面与辅助</div>
          <div class="pref-item">
            <span class="pref-text">
              <strong>题目字号</strong>
            </span>
            <div class="pref-seg" id="pref-font-seg" role="group" aria-label="题目字号">
              <button type="button" class="pref-seg-btn ${prefs.fontSize === 'md' ? 'active' : ''}" data-size="md">标准</button>
              <button type="button" class="pref-seg-btn ${prefs.fontSize === 'lg' ? 'active' : ''}" data-size="lg">偏大</button>
              <button type="button" class="pref-seg-btn ${prefs.fontSize === 'xl' ? 'active' : ''}" data-size="xl">更大</button>
            </div>
          </div>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>作答音效</strong>
            </span>
            <input type="checkbox" id="pref-sound">
          </label>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>快捷键提示</strong>
              <small>桌面端题目下方显示快捷按键</small>
            </span>
            <input type="checkbox" id="pref-hints">
          </label>
          <label class="pref-item pref-item-clickable">
            <span class="pref-text">
              <strong>趣味彩蛋</strong>
              <small>显示顶部摸鱼按钮与满分特效</small>
            </span>
            <input type="checkbox" id="pref-fx">
          </label>

          <div class="pref-actions">
            <div class="pref-actions-row">
              <button type="button" class="btn btn-secondary" id="backup">备份、恢复与导入题库</button>
              <button type="button" class="btn btn-secondary" id="view-changelog">更新说明 v${escapeHtml(APP_VERSION)}</button>
            </div>
          </div>
        </div>`,
      buttons: [{ text: '完成', cls: 'btn-primary' }],
    });

    const shuffleOptEl = $('pref-shuffle-opt');
    const retryEl = $('pref-retry');
    const autoEl = $('pref-auto');
    const delayRow = $('pref-delay-row');
    const soundEl = $('pref-sound');
    const hintsEl = $('pref-hints');
    const fxEl = $('pref-fx');

    shuffleOptEl.checked = prefs.shuffleOptions;
    retryEl.checked = prefs.retry;
    autoEl.checked = prefs.auto;
    soundEl.checked = prefs.sound;
    hintsEl.checked = prefs.showHints;
    fxEl.checked = prefs.fxEnabled;

    $('pref-sort-seg').querySelectorAll('.pref-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.typeSortMode = btn.dataset.sort;
        $('pref-sort-seg').querySelectorAll('.pref-seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        savePrefs();
        if (state.view === 'setup') renderStep2();
      });
    });

    shuffleOptEl.onchange = () => {
      prefs.shuffleOptions = shuffleOptEl.checked;
      savePrefs();
    };

    retryEl.onchange = () => {
      prefs.retry = retryEl.checked;
      savePrefs();
    };

    autoEl.onchange = () => {
      prefs.auto = autoEl.checked;
      delayRow.classList.toggle('disabled', !prefs.auto);
      savePrefs();
    };

    soundEl.onchange = () => {
      prefs.sound = soundEl.checked;
      savePrefs();
      if (prefs.sound) playTone('correct');
    };

    hintsEl.onchange = () => {
      prefs.showHints = hintsEl.checked;
      applyPrefs();
      savePrefs();
      if (state.view === 'practice') updateKbdHints(currentQuestion(), currentRecord());
    };

    fxEl.onchange = () => {
      prefs.fxEnabled = fxEl.checked;
      applyPrefs();
      savePrefs();
    };

    $('pref-delay-seg').querySelectorAll('.pref-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.autoDelay = Number(btn.dataset.delay);
        $('pref-delay-seg').querySelectorAll('.pref-seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        savePrefs();
      });
    });

    $('pref-font-seg').querySelectorAll('.pref-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.fontSize = btn.dataset.size;
        $('pref-font-seg').querySelectorAll('.pref-seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        applyPrefs();
        savePrefs();
      });
    });

    $('backup').onclick = () => {
      closeModal();
      openBackupModal();
    };

    $('view-changelog').onclick = () => {
      closeModal();
      openReleaseNotesModal();
    };
  }

  // ---------- Global Cross-Subject Search Modal ----------
  function highlightText(text, kw) {
    const raw = String(text || '');
    if (!kw) return escapeHtml(raw);
    const lower = raw.toLowerCase();
    const target = kw.toLowerCase();
    let out = '';
    let pos = 0;
    let idx = lower.indexOf(target, pos);
    while (idx !== -1) {
      out += escapeHtml(raw.slice(pos, idx));
      out += `<mark class="hl">${escapeHtml(raw.slice(idx, idx + target.length))}</mark>`;
      pos = idx + target.length;
      idx = lower.indexOf(target, pos);
    }
    out += escapeHtml(raw.slice(pos));
    return out;
  }

  function openGlobalSearchModal() {
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '10px';

    const bar = document.createElement('div');
    bar.className = 'gsearch-bar';

    const input = document.createElement('input');
    input.type = 'search';
    input.id = 'global-search-input';
    input.className = 'gsearch-input';
    input.placeholder = '输入题干、选项、答案或解析关键词...';
    input.setAttribute('aria-label', '全局搜索题库');

    const subjSelect = document.createElement('select');
    subjSelect.className = 'select-sm';
    subjSelect.setAttribute('aria-label', '按学科过滤搜索结果');
    subjSelect.innerHTML = '<option value="all">全部学科</option>';
    state.subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      subjSelect.appendChild(opt);
    });

    bar.append(input, subjSelect);

    const metaEl = document.createElement('div');
    metaEl.className = 'gsearch-meta';

    const listEl = document.createElement('div');
    listEl.className = 'gsearch-list';

    wrap.append(bar, metaEl, listEl);

    function renderResults() {
      const kw = input.value.trim();
      const kwLower = kw.toLowerCase();
      const subjFilter = subjSelect.value;

      if (!kw && subjFilter === 'all') {
        metaEl.textContent = `共 ${state.questionMap.size} 题，输入关键词跨学科检索`;
        listEl.innerHTML = '';
        return;
      }

      const matches = [];
      for (const subj of state.subjects) {
        if (subjFilter !== 'all' && subj.id !== subjFilter) continue;
        for (const q of subj.questions) {
          if (kwLower) {
            const optsStr = Array.isArray(q.options) ? q.options.map((o) => `${o.key}.${o.text}`).join(' ') : '';
            const hay = `${q.stem} ${optsStr} ${q.answer} ${q.explanation || ''} ${q.chapter || ''}`.toLowerCase();
            if (!hay.includes(kwLower)) continue;
          }
          matches.push(q);
          if (matches.length >= 60) break;
        }
        if (matches.length >= 60) break;
      }

      const capped = matches.slice(0, 40);
      metaEl.textContent = matches.length > 40
        ? '匹配超过 40 题，显示前 40 题（可补充关键词缩小范围）'
        : `找到 ${matches.length} 题`;
      listEl.innerHTML = '';

      if (!capped.length) {
        listEl.innerHTML = '<div class="empty-hint">未找到匹配的题目</div>';
        return;
      }

      capped.forEach((q) => {
        const item = document.createElement('div');
        item.className = 'gsearch-item';

        const head = document.createElement('div');
        head.className = 'gsearch-item-head';
        head.innerHTML = `
          <div class="q-tags">
            <span class="q-tag tag-subject">${escapeHtml(q.subjectName || '')}</span>
            ${q.chapter ? `<span class="q-tag tag-chapter">${escapeHtml(q.chapter)}</span>` : ''}
            <span class="q-tag tag-type">${escapeHtml(q.typeLabel)}</span>
          </div>
        `;

        const favBtn = document.createElement('button');
        favBtn.type = 'button';
        favBtn.className = 'text-btn';
        const refreshFavLabel = () => {
          favBtn.textContent = state.favorites.has(q.id) ? '★ 已收藏' : '☆ 收藏';
        };
        refreshFavLabel();
        favBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (state.favorites.has(q.id)) {
            state.favorites.delete(q.id);
            showToast('已移出收藏夹');
          } else {
            state.favorites.add(q.id);
            showToast('已加入收藏夹', 'success');
          }
          saveFavorites();
          refreshFavLabel();
          if (state.view === 'favorites') renderFavoritesView();
        });
        head.appendChild(favBtn);

        const stem = document.createElement('div');
        stem.className = 'gsearch-stem';
        stem.innerHTML = highlightText(q.stem, kw);

        const ans = document.createElement('div');
        ans.className = 'gsearch-ans';
        ans.innerHTML = highlightText(formatFullAnswerPreview(q), kw);

        const detail = document.createElement('div');
        detail.className = 'gsearch-detail hidden';
        const optHtml = Array.isArray(q.options) && q.type !== 'judge'
          ? `<div>${q.options.map((o) => `${escapeHtml(o.key)}. ${highlightText(o.text, kw)}`).join('\n')}</div>`
          : '';
        const expHtml = q.explanation ? `<div>解析：${highlightText(q.explanation, kw)}</div>` : '';
        detail.innerHTML = (optHtml || expHtml) ? `${optHtml}${expHtml}` : '<div>暂无更多解析</div>';

        item.addEventListener('click', () => {
          detail.classList.toggle('hidden');
        });

        item.append(head, stem, ans, detail);
        listEl.appendChild(item);
      });
    }

    input.addEventListener('input', renderResults);
    subjSelect.addEventListener('change', renderResults);

    openModal({
      title: '全局快搜题库',
      bodyEl: wrap,
      buttons: [{ text: '关闭', cls: 'btn-ghost' }],
      wide: true,
    });
    renderResults();
    requestAnimationFrame(() => input.focus());
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    els.brandBtn.addEventListener('click', () => {
      if (state.view === 'practice') saveSession(true);
      switchView('setup');
    });

    els.navSetupBtn.addEventListener('click', () => {
      if (state.view === 'practice') saveSession(true);
      switchView('setup');
    });

    els.navFavBtn.addEventListener('click', () => {
      if (state.view === 'practice') saveSession(true);
      switchView('favorites');
    });

    if (els.fishEggBtn) {
      els.fishEggBtn.addEventListener('click', () => {
        playTone('fish');
        FishBurst.burstFromElement(els.fishEggBtn, 18);
      });
    }

    els.settingsBtn.addEventListener('click', openSettings);
    if (els.globalSearchBtn) {
      els.globalSearchBtn.addEventListener('click', openGlobalSearchModal);
    }
    if (els.mistakePracticeBtn) {
      els.mistakePracticeBtn.addEventListener('click', () => {
        const ids = getActiveMistakeIds();
        if (!ids.length) {
          showToast('暂无待消灭错题');
          return;
        }
        const sortMode = prefs.typeSortMode;
        startSession(sortIdsByTypeMode(ids, sortMode), '错题本重练', 'quiz', 'seq', false, sortMode);
      });
    }
    if (els.mistakeViewBtn) {
      els.mistakeViewBtn.addEventListener('click', () => {
        state.vaultTab = 'mistakes';
        switchView('favorites');
      });
    }
    if (els.vaultTabSwitch) {
      els.vaultTabSwitch.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.vaultTab = btn.dataset.tab || 'favorites';
          renderFavoritesView();
        });
      });
    }
    els.modalOverlay.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeModal();
    });
    els.modalCloseBtn.addEventListener('click', closeModal);
    els.modalOverlay.addEventListener('click', (e) => {
      if (e.target === els.modalOverlay) closeModal();
    });

    if (els.updateLaterBtn) {
      els.updateLaterBtn.addEventListener('click', () => {
        dismissedUpdateVersion = pendingRemoteVersion;
        if (els.updateBanner) els.updateBanner.classList.add('hidden');
      });
    }
    if (els.updateNowBtn) {
      els.updateNowBtn.addEventListener('click', applyAppUpdate);
    }

    els.dirFallbackInput.addEventListener('change', () => handleLocalFiles(els.dirFallbackInput.files));
    els.jsonFallbackInput.addEventListener('change', () => handleLocalFiles(els.jsonFallbackInput.files));

    els.resumeContinueBtn.addEventListener('click', () => {
      state.navDirection = null;
      switchView('practice');
      renderPractice();
    });

    els.resumeDiscardBtn.addEventListener('click', () => {
      openModal({
        title: '清除未完成进度',
        bodyHtml: '清除后将移除未完成进度，收藏夹不受影响。',
        buttons: [
          { text: '取消', cls: 'btn-ghost' },
          {
            text: '确定清除',
            cls: 'btn-primary',
            onClick: () => {
              state.session = null;
              saveSession(true);
              renderResumeBanner();
              showToast('已清除进度');
            },
          },
        ],
      });
    });

    els.selectAllSubjectsBtn.addEventListener('click', () => {
      const prevAvail = new Set(getFilteredPool(true).map((q) => q.type));
      state.subjects.forEach((s) => {
        state.selectedSubjectIds.add(s.id);
        if (!state.selectedChapters.has(s.id)) {
          state.selectedChapters.set(s.id, new Set(s.chapters));
        }
      });
      syncTypesOnSubjectChange(prevAvail);
      renderSetup();
    });

    els.clearSubjectsBtn.addEventListener('click', () => {
      state.selectedSubjectIds.clear();
      state.selectedTypes.clear();
      renderSetup();
    });

    els.selectAllTypesBtn.addEventListener('click', () => {
      const pool = getFilteredPool(true);
      state.selectedTypes = new Set(pool.map((q) => q.type));
      renderStep2();
    });

    els.countPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-btn');
      if (!btn) return;
      state.countMode = btn.dataset.count;
      els.countPresets.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
      els.customCountInput.value = '';
      renderStep2();
    });

    els.customCountInput.addEventListener('input', () => {
      const val = parseInt(els.customCountInput.value, 10);
      if (val > 0) {
        state.countMode = 'custom';
        state.customCount = val;
        els.countPresets.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      } else {
        state.countMode = 'all';
        const allBtn = els.countPresets.querySelector('[data-count="all"]');
        if (allBtn) allBtn.classList.add('active');
      }
      renderStep2();
    });

    if (els.setupModeSegmented) {
      els.setupModeSegmented.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.practiceMode = btn.dataset.mode;
          els.setupModeSegmented.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
          renderStep2();
        });
      });
    }

    if (els.orderSegmented) {
      els.orderSegmented.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.orderMode = btn.dataset.order;
          els.orderSegmented.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });
    }

    if (els.timerPresets) {
      els.timerPresets.querySelectorAll('.preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.timerMode = btn.dataset.timer || 'none';
          els.timerPresets.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });
    }

    if (els.studyMaskBtn) {
      els.studyMaskBtn.addEventListener('click', () => {
        prefs.studyMask = !prefs.studyMask;
        state.studyRevealedIds.clear();
        state.studyRevealedBlanks.clear();
        savePrefs();
        renderPractice();
      });
    }

    if (els.practiceModeSwitch) {
      els.practiceModeSwitch.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!state.session) return;
          const nextMode = btn.dataset.mode;
          if (state.session.mode === nextMode) return;
          const sess = state.session;
          [sess.records, sess.otherRecords] = [sess.otherRecords || {}, sess.records];
          sess.mode = nextMode;
          sess.finished = false;
          state.navDirection = null;
          saveSession(true);
          renderPractice();
          showToast(nextMode === 'study' ? '已切换为背题模式' : '已切换为刷题模式', 'default', 1200);
        });
      });
    }

    els.startQuizBtn.addEventListener('click', startQuizFromSetup);

    els.exitPracticeBtn.addEventListener('click', () => {
      saveSession(true);
      switchView('setup');
    });

    els.saveProgressBtn.addEventListener('click', () => saveSession(false));
    els.prevQBtn.addEventListener('click', goPrevQuestion);
    els.qFavBtn.addEventListener('click', toggleFavoriteCurrent);

    els.sheetToggleBtn.addEventListener('click', () => {
      if (window.innerWidth <= 960) {
        openSheetDrawer();
      } else {
        els.answerSheet.classList.toggle('hidden');
        if (els.practiceLayout) {
          els.practiceLayout.classList.toggle('sheet-collapsed', els.answerSheet.classList.contains('hidden'));
        }
      }
    });
    if (els.sheetNextPendingBtn) {
      els.sheetNextPendingBtn.addEventListener('click', jumpToNextPending);
    }
    els.sheetCloseBtn.addEventListener('click', closeSheetDrawer);
    els.sheetBackdrop.addEventListener('click', closeSheetDrawer);

    els.finishQuizBtn.addEventListener('click', () => openSummary(false));
    els.summarySheetBtn.addEventListener('click', () => {
      state.navDirection = null;
      switchView('practice');
      renderPractice();
    });
    els.summaryHomeBtn.addEventListener('click', () => switchView('setup'));

    els.favSubjectFilter.addEventListener('change', renderFavoritesView);
    if (els.favSearchInput) {
      els.favSearchInput.addEventListener('input', () => {
        state.favSearch = els.favSearchInput.value;
        renderFavoritesView();
      });
    }

    // Keyboard shortcuts on PC
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const existingSearch = $('global-search-input');
        if (els.modalOverlay.open && existingSearch) {
          existingSearch.focus();
        } else {
          openGlobalSearchModal();
        }
        return;
      }

      if (els.modalOverlay.open) return;

      const activeTag = document.activeElement && document.activeElement.tagName;
      if (e.key === '/' && activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
        e.preventDefault();
        openGlobalSearchModal();
        return;
      }

      if (state.view !== 'practice') return;
      if (e.key === 'Escape') {
        closeSheetDrawer();
        return;
      }

      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const q = currentQuestion();
      const rec = currentRecord();
      if (!q || !rec) return;

      if ((e.code === 'Space' || e.key === ' ') && isStudyMasked(q)) {
        e.preventDefault();
        revealStudyQuestion(q);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFavoriteCurrent();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevQuestion();
        return;
      }
      if (e.key === 'ArrowRight' && (isStudyMode() || state.session?.finished || rec.revealed)) {
        e.preventDefault();
        goNextQuestion();
        return;
      }

      if ((isStudyMode() || (!isObjective(q) && rec.revealed)) && !state.session?.finished) {
        if (e.key === '1') {
          e.preventDefault();
          gradeSubjectiveSelf(q, rec, 'fuzzy');
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          gradeSubjectiveSelf(q, rec, 'correct');
          return;
        }
      }

      if (isObjective(q) && canChoose(rec)) {
        const displayOpts = getSessionOptions(q, state.session);
        const numIdx = ['1', '2', '3', '4', '5', '6', '7', '8'].indexOf(e.key);
        let chosen = numIdx >= 0 ? displayOpts[numIdx] : null;
        if (!chosen) {
          const upper = e.key.toUpperCase();
          chosen = displayOpts.find((o) => o.displayKey === upper);
        }
        if (chosen) {
          e.preventDefault();
          handleOptionClick(q, rec, chosen.origKey);
          return;
        }
      }

      if (e.key === 'Enter') {
        if (isStudyMode() || state.session?.finished) {
          e.preventDefault();
          goNextQuestion();
        } else if (q.type === 'multiple' && canChoose(rec)) {
          e.preventDefault();
          submitMultipleChoice();
        } else if (!isObjective(q) && !rec.revealed) {
          e.preventDefault();
          handleSubjectiveNext(q, rec);
        }
      }
    });

    bindTouchGestures();
  }

  function bindTouchGestures() {
    if (els.questionCard) {
      let startX = 0;
      let startY = 0;
      let dx = 0;
      let dy = 0;
      let dragging = false;
      let blocked = false;

      els.questionCard.addEventListener('touchstart', (e) => {
        if (state.view !== 'practice' || els.modalOverlay.open || e.touches.length !== 1) {
          blocked = true;
          return;
        }
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
          blocked = true;
          return;
        }
        blocked = false;
        dragging = false;
        dx = 0;
        dy = 0;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        els.questionCard.classList.remove('swipe-snap');
      }, { passive: true });

      els.questionCard.addEventListener('touchmove', (e) => {
        if (blocked || e.touches.length !== 1) return;
        dx = e.touches[0].clientX - startX;
        dy = e.touches[0].clientY - startY;
        if (!dragging) {
          if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
            blocked = true;
            return;
          }
          if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            dragging = true;
            els.questionCard.classList.add('swiping');
          }
        }
        if (dragging) {
          const offset = Math.sign(dx) * Math.min(48, Math.abs(dx) * 0.42);
          els.questionCard.style.transform = `translateX(${offset}px)`;
        }
      }, { passive: true });

      const finishCardSwipe = () => {
        els.questionCard.classList.remove('swiping');
        els.questionCard.classList.add('swipe-snap');
        els.questionCard.style.transform = '';
        if (!dragging || Math.abs(dx) < 62) {
          dragging = false;
          return;
        }
        const swipeDx = dx;
        dragging = false;
        const q = currentQuestion();
        const rec = currentRecord();
        if (!q || !rec || !state.session) return;
        if (swipeDx > 0) {
          if (state.session.currentIndex > 0) goPrevQuestion();
        } else if (isStudyMode() || state.session.finished || rec.revealed || rec.wrongOnce) {
          goNextQuestion();
        } else if (isObjective(q)) {
          if (rec.status === 'pending') {
            rec.status = 'skipped';
            saveSession(true);
          }
          goNextQuestion();
        } else {
          handleSubjectiveNext(q, rec);
        }
      };

      els.questionCard.addEventListener('touchend', finishCardSwipe, { passive: true });
      els.questionCard.addEventListener('touchcancel', finishCardSwipe, { passive: true });
    }

    const sheetHeader = els.answerSheet?.querySelector('.sheet-header');
    if (els.answerSheet && (els.sheetDragHandle || sheetHeader)) {
      let sy = 0;
      let sdy = 0;
      let sDragging = false;
      const onStart = (e) => {
        if (window.innerWidth > 960 || !els.answerSheet.classList.contains('open') || e.touches.length !== 1) return;
        sy = e.touches[0].clientY;
        sdy = 0;
        sDragging = true;
      };
      const onMove = (e) => {
        if (!sDragging || e.touches.length !== 1) return;
        sdy = Math.max(0, e.touches[0].clientY - sy);
        if (sdy > 6) {
          els.answerSheet.style.transform = `translateY(${Math.min(220, sdy)}px)`;
        }
      };
      const onEnd = () => {
        if (!sDragging) return;
        sDragging = false;
        els.answerSheet.style.transform = '';
        if (sdy > 60) closeSheetDrawer();
      };
      [els.sheetDragHandle, sheetHeader].forEach((node) => {
        if (!node) return;
        node.addEventListener('touchstart', onStart, { passive: true });
        node.addEventListener('touchmove', onMove, { passive: true });
        node.addEventListener('touchend', onEnd, { passive: true });
        node.addEventListener('touchcancel', onEnd, { passive: true });
      });
    }
  }

  // ---------- Init ----------
  initTheme();
  loadStoredState();
  bindEvents();
  loadAllBanks();
  initVersionFlow();
})();
