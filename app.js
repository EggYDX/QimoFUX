(() => {
  'use strict';

  const STORAGE_KEYS = {
    THEME: 'qbank_theme_v1',
    FAVS: 'qbank_favorites_v1',
    SESSION: 'qbank_session_v1',
    CUSTOM_SUBJECTS: 'qbank_custom_subjects_v1',
  };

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

  const state = {
    subjects: [], // { id, name, subtitle, chapters, questions, accent }
    questionMap: new Map(),
    selectedSubjectIds: new Set(),
    selectedChapters: new Map(), // subjectId -> Set<chapter>
    expandedChapters: new Set(),
    selectedTypes: new Set(),
    countMode: 'all', // '10'|'20'|'30'|'50'|'all'|'custom'
    customCount: 20,
    practiceMode: 'quiz', // 'quiz' | 'study'
    orderMode: 'seq', // 'seq' | 'random'
    favorites: new Set(),
    session: null,
    autoAdvanceTimer: null,
    view: 'setup',
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const els = {
    brandBtn: $('brand-btn'),
    navSetupBtn: $('nav-setup-btn'),
    navFavBtn: $('nav-fav-btn'),
    favBadge: $('fav-badge'),
    settingsBtn: $('settings-btn'),

    setupView: $('setup-view'),
    practiceView: $('practice-view'),
    favoritesView: $('favorites-view'),
    summaryView: $('summary-view'),

    resumeBanner: $('resume-banner'),
    resumeTitle: $('resume-title'),
    resumeMeta: $('resume-meta'),
    resumeContinueBtn: $('resume-continue-btn'),
    resumeDiscardBtn: $('resume-discard-btn'),

    fileProtocolNotice: $('file-protocol-notice'),
    dirFallbackInput: $('dir-fallback-input'),
    jsonFallbackInput: $('json-fallback-input'),

    subjectGrid: $('subject-grid'),
    selectAllSubjectsBtn: $('select-all-subjects-btn'),
    clearSubjectsBtn: $('clear-subjects-btn'),

    step2Panel: $('step2-panel'),
    step2Placeholder: $('step2-placeholder'),
    step2Controls: $('step2-controls'),
    selectAllTypesBtn: $('select-all-types-btn'),
    typeChips: $('type-chips'),
    availableCountHint: $('available-count-hint'),
    countPresets: $('count-presets'),
    customCountInput: $('custom-count-input'),
    setupModeSegmented: $('setup-mode-segmented'),
    orderSegmented: $('order-segmented'),
    startSummary: $('start-summary'),
    startQuizBtn: $('start-quiz-btn'),

    exitPracticeBtn: $('exit-practice-btn'),
    qCounter: $('q-counter'),
    progressFill: $('progress-fill'),
    practiceModeSwitch: $('practice-mode-switch'),
    saveProgressBtn: $('save-progress-btn'),
    sheetToggleBtn: $('sheet-toggle-btn'),
    finishQuizBtn: $('finish-quiz-btn'),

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

    answerSheet: $('answer-sheet'),
    sheetCloseBtn: $('sheet-close-btn'),
    sheetLegend: $('sheet-legend'),
    sheetGrid: $('sheet-grid'),
    sheetBackdrop: $('sheet-backdrop'),

    favTotalLabel: $('fav-total-label'),
    favSubjectFilter: $('fav-subject-filter'),
    studyFavsBtn: $('study-favs-btn'),
    practiceFavsBtn: $('practice-favs-btn'),
    favList: $('fav-list'),

    summaryHeading: $('summary-heading'),
    summaryStats: $('summary-stats'),
    retryReviewBtn: $('retry-review-btn'),
    summarySheetBtn: $('summary-sheet-btn'),
    summaryHomeBtn: $('summary-home-btn'),

    toastContainer: $('toast-container'),
    modalOverlay: $('modal-overlay'),
    modalToastSlot: $('modal-toast-slot'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalFooter: $('modal-footer'),
    modalCloseBtn: $('modal-close-btn'),
  };

  // ---------- Utilities ----------
  function showToast(msg, type = 'default', duration = 1800) {
    const t = document.createElement('div');
    t.className = `toast ${type !== 'default' ? 'toast-' + type : ''}`;
    t.setAttribute('role', 'status');
    t.textContent = ({ success: '✓ ', error: '✕ ', warn: '⚠ ' }[type] || '') + msg;
    const host = els.modalOverlay.open && els.modalToastSlot ? els.modalToastSlot : els.toastContainer;
    host.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateY(-6px)';
      t.style.transition = 'all 0.2s ease';
      setTimeout(() => t.remove(), 220);
    }, duration);
  }

  function openModal({ title, bodyHtml, bodyEl, buttons = [] }) {
    els.modalTitle.textContent = title;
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

  // ---------- Storage ----------
  function normalizeSession(sess) {
    // Older versions shared one set of answers and memory marks.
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
      const favRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVS) || '[]');
      if (Array.isArray(favRaw)) {
        state.favorites = new Set(favRaw);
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
        accent: subj.accent || '#2563eb',
        chapters,
        questions: subj.questions.map((q) => ({
          ...q,
          subjectId: subj.id,
          subjectName: subj.name || subj.id,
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

  // Fallback local file loader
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
    } else if (viewName === 'practice') {
      els.practiceView.classList.add('active');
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
    els.resumeMeta.textContent = `${isStudy ? '已标记' : '已作答'} ${answeredCount} / ${validIds.length} 题 · 上次保存 ${formatTime(sess.updatedAt)}`;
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
    if (!state.subjects.length) {
      els.subjectGrid.innerHTML = '<div class="empty-hint">暂无题库数据</div>';
      return;
    }

    state.subjects.forEach((subj) => {
      const isSelected = state.selectedSubjectIds.has(subj.id);
      const hasMultiChapters = subj.chapters.length > 1;
      const isExpanded = state.expandedChapters.has(subj.id);

      const card = document.createElement('div');
      card.className = `subject-card ${isSelected ? 'selected' : ''}`;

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
      const activeCh = state.selectedChapters.get(subj.id);
      const selectedCount = isSelected && activeCh && activeCh.size > 0
        ? subj.questions.filter((q) => activeCh.has(q.chapter)).length
        : subj.questions.length;
      foot.innerHTML = `<span>${selectedCount} 题${hasMultiChapters ? ` · ${subj.chapters.length} 章` : ''}</span>`;

      if (hasMultiChapters) {
        const chBtn = document.createElement('button');
        chBtn.type = 'button';
        chBtn.className = 'chapter-toggle-btn';
        chBtn.textContent = isExpanded ? '收起章节' : '筛选章节';
        chBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (state.expandedChapters.has(subj.id)) {
            state.expandedChapters.delete(subj.id);
          } else {
            state.expandedChapters.add(subj.id);
          }
          renderSubjectGrid();
        });
        foot.appendChild(chBtn);
      }
      card.appendChild(foot);

      if (hasMultiChapters && isExpanded) {
        const chBox = document.createElement('div');
        chBox.className = 'chapter-box';
        const curSet = state.selectedChapters.get(subj.id) || new Set(subj.chapters);
        subj.chapters.forEach((ch) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          pill.className = `chapter-pill ${curSet.has(ch) ? 'active' : ''}`;
          pill.textContent = ch;
          pill.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!state.selectedSubjectIds.has(subj.id)) {
              state.selectedSubjectIds.add(subj.id);
            }
            let set = state.selectedChapters.get(subj.id);
            if (!set) {
              set = new Set(subj.chapters);
              state.selectedChapters.set(subj.id, set);
            }
            const prevAvail = new Set(getFilteredPool(true).map((q) => q.type));
            if (set.has(ch)) {
              if (set.size > 1) set.delete(ch);
              else showToast('至少保留一个章节', 'warn');
            } else {
              set.add(ch);
            }
            syncTypesOnSubjectChange(prevAvail);
            renderSetup();
          });
          chBox.appendChild(pill);
        });
        card.appendChild(chBox);
      }

      els.subjectGrid.appendChild(card);
    });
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
    const orderedTypes = TYPE_ORDER.filter((t) => typeCounts.has(t));
    // Include any custom types not in TYPE_ORDER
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
    els.startQuizBtn.textContent = state.practiceMode === 'study' ? '开始背题' : '开始练习';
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

    const ordered = state.orderMode === 'random' ? shuffle(pool) : pool;
    const picked = ordered.slice(0, targetCount);

    const subjNames = state.subjects
      .filter((s) => state.selectedSubjectIds.has(s.id))
      .map((s) => s.name);
    const title = subjNames.length > 2 ? `${subjNames[0]} 等 ${subjNames.length} 科混合` : subjNames.join(' + ');

    startSession(picked.map((q) => q.id), title, state.practiceMode, state.orderMode);
  }

  function startSession(questionIds, title, mode = 'quiz', orderMode = 'seq', confirmed = false) {
    if (!confirmed && state.session && !state.session.finished) {
      return openModal({
        title: '覆盖当前进度？',
        bodyHtml: '开始新练习将覆盖未完成的进度。',
        buttons: [{ text: '取消', cls: 'btn-ghost' }, { text: '开始新练习', cls: 'btn-primary',
          onClick: () => startSession(questionIds, title, mode, orderMode, true) }]
      });
    }
    const records = {};
    questionIds.forEach((id) => {
      records[id] = { status: 'pending', selected: null, textAnswer: null, revealed: false, wrongOnce: false };
    });
    state.session = {
      title,
      mode,
      orderMode,
      questionIds,
      currentIndex: 0,
      records,
      updatedAt: Date.now(),
    };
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

    // Re-trigger subtle swap animation
    els.questionCard.style.animation = 'none';
    void els.questionCard.offsetWidth;
    els.questionCard.style.animation = '';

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
      showSubjectiveAnswer(q, sess.finished && !study ? rec : null);
    } else {
      els.qOptions.classList.add('hidden');
      els.qSubjective.classList.remove('hidden');
      renderSubjectiveArea(q, rec);
    }

    els.prevQBtn.disabled = idx === 0;
    renderPracticeActions(q, rec);
    renderAnswerSheet();
  }

  function renderObjectiveOptions(q, rec) {
    els.qOptions.innerHTML = '';
    const study = isStudyMode() || state.session.finished;
    const isMulti = q.type === 'multiple';
    if (!study && rec.status === 'correct') rec.revealed = true;
    const selectedSet = new Set(
      Array.isArray(rec.selected) ? rec.selected : rec.selected ? [rec.selected] : []
    );

    q.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';

      if (study) {
        btn.classList.add('study-opt');
        btn.disabled = true;
        if (q.answer.includes(opt.key)) {
          btn.classList.add('correct');
        }
      } else if (isMulti) {
        if (selectedSet.has(opt.key)) btn.classList.add('selected');
        if (rec.revealed || rec.status === 'correct') {
          if (q.answer.includes(opt.key) && (rec.revealed || selectedSet.has(opt.key))) {
            btn.classList.remove('selected');
            btn.classList.add('correct');
          } else if (selectedSet.has(opt.key) && !q.answer.includes(opt.key)) {
            btn.classList.remove('selected');
            btn.classList.add('wrong');
          }
        }
      } else {
        if (rec.selected === opt.key) {
          if (opt.key === q.answer) btn.classList.add('correct');
          else btn.classList.add('wrong');
        } else if (rec.revealed && opt.key === q.answer) {
          btn.classList.add('correct');
        }
      }

      btn.innerHTML = `
        <span class="opt-key">${escapeHtml(opt.key)}</span>
        <span class="opt-text">${escapeHtml(opt.text)}</span>
      `;

      if (!study) {
        btn.disabled = rec.revealed || rec.status === 'correct';
        btn.addEventListener('click', () => handleOptionClick(q, rec, opt.key, btn));
      }
      els.qOptions.appendChild(btn);
    });

    if (study) {
      showObjectiveFeedback(q, true, true);
      if (!isStudyMode() && rec.selected) {
        const first = rec.firstAnswer || rec.selected;
        els.qFeedback.querySelector('.fb-title').prepend('你的选择：' + (Array.isArray(first) ? first.join('') : first) + ' · ');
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
    }
    rec.wrongOnce = Boolean(retrying || !right);
    rec.status = rec.wrongOnce ? 'wrong' : 'correct';
    rec.corrected = Boolean(retrying && right);
    rec.revealed = right || rec.retryAllowed === false;
    saveSession(true);
    renderObjectiveOptions(q, rec);
    renderPracticeActions(q, rec);
    renderAnswerSheet();
    if (!right) {
      if (q.type === 'multiple') {
        els.qOptions.classList.remove('shake');
        void els.qOptions.offsetWidth;
        els.qOptions.classList.add('shake');
      }
      showToast('回答错误', 'error', 1400);
      return;
    }
    showToast(retrying ? '订正正确' : '回答正确', 'success', 1100);
    if (!retrying && prefs.auto && state.session.currentIndex + 1 < state.session.questionIds.length) {
      state.autoAdvanceTimer = setTimeout(goNextQuestion, 750);
    }
  }

  function showObjectiveFeedback(q, isCorrect, peekOnly) {
    els.qFeedback.classList.remove('hidden', 'fb-correct', 'fb-wrong', 'fb-reveal');
    if (isCorrect && !peekOnly) {
      els.qFeedback.classList.add('fb-correct');
      els.qFeedback.innerHTML = `
        <div class="fb-title">回答正确 · 答案：${escapeHtml(q.answer)}</div>
        ${q.explanation ? `<div class="fb-exp">${escapeHtml(q.explanation)}</div>` : ''}
      `;
    } else if (peekOnly) {
      els.qFeedback.classList.add('fb-reveal');
      els.qFeedback.innerHTML = `
        <div class="fb-title">参考答案：${escapeHtml(q.answer)}</div>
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

  function renderPracticeActions(q, rec) {
    els.qActionsRight.innerHTML = '';
    const isLast = state.session.currentIndex === state.session.questionIds.length - 1;

    if (state.session.finished) {
      const next = document.createElement('button');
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
        });
        els.qActionsRight.appendChild(peekBtn);
      }
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn btn-secondary';
      nextBtn.textContent = isLast ? '交卷' : '跳过';
      if (rec.revealed || rec.wrongOnce) nextBtn.textContent = isLast ? '交卷' : '下一题';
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
      nextBtn.addEventListener('click', () => {
        if (!hasSubjectiveInput(q, rec)) {
          rec.status = 'skipped';
          saveSession(true);
          goNextQuestion();
        } else {
          rec.revealed = true;
          saveSession(true);
          showSubjectiveAnswer(q);
          renderPracticeActions(q, rec);
        }
      });
      els.qActionsRight.appendChild(nextBtn);
    } else {
      const fuzzyBtn = document.createElement('button');
      fuzzyBtn.type = 'button';
      fuzzyBtn.className = 'btn btn-amber';
      fuzzyBtn.textContent = '模糊';
      fuzzyBtn.addEventListener('click', () => {
        rec.status = 'fuzzy';
        saveSession(true);
        goNextQuestion();
      });

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'btn btn-emerald';
      okBtn.textContent = '答对了';
      okBtn.addEventListener('click', () => {
        rec.status = 'correct';
        saveSession(true);
        goNextQuestion();
      });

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

  function goNextQuestion() {
    clearAutoAdvance();
    if (!state.session) return;
    if (state.session.currentIndex < state.session.questionIds.length - 1) {
      state.session.currentIndex += 1;
      saveSession(true);
      renderPractice();
    } else {
      openSummary();
    }
  }

  function goPrevQuestion() {
    clearAutoAdvance();
    if (!state.session || state.session.currentIndex <= 0) return;
    state.session.currentIndex -= 1;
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
    // Group only the navigation buttons. Legacy sessions have no reliable order flag.
    const grouped = sess.orderMode === 'seq';
    const groups = new Map(TYPE_ORDER.map(type => [type, []]));
    const fragment = document.createDocumentFragment();
    sess.questionIds.forEach((id, idx) => {
      const rec = sess.records[id] || { status: 'pending' };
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

    for (const [type, cells] of groups) {
      if (!cells.length) continue;
      const heading = document.createElement('h4');
      heading.className = 'sheet-type';
      const label = TYPE_LABELS[type] || type;
      heading.textContent = `${label} · ${cells.length} 题`;
      fragment.append(heading, ...cells);
    }
    els.sheetGrid.replaceChildren(fragment);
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
        buttons: [{ text: '继续答题', cls: 'btn-ghost' }, { text: '确认' + action, cls: 'btn-primary', onClick: () => openSummary(true) }]
      });
    }
    sess.finished = true;
    saveSession(true);
    if (els.summaryHeading) {
      els.summaryHeading.textContent = study ? '背题完成' : '练习完成';
    }

    if (study) {
      const marked = correct + fuzzy;
      const rate = marked > 0 ? Math.round((correct / marked) * 100) : 0;
      els.summaryStats.innerHTML = `
        <div class="stat-box"><div class="stat-val">${total}</div><div class="stat-lbl">总题数</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--emerald)">${correct}</div><div class="stat-lbl">已记住</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--amber)">${fuzzy}</div><div class="stat-lbl">模糊</div></div>
        <div class="stat-box"><div class="stat-val">${skipped + pending + wrong}</div><div class="stat-lbl">未标记</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--primary)">${rate}%</div><div class="stat-lbl">掌握率</div></div>
      `;
    } else {
      const attempted = correct + wrong + fuzzy;
      const acc = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
      els.summaryStats.innerHTML = `
        <div class="stat-box"><div class="stat-val">${total}</div><div class="stat-lbl">总题数</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--emerald)">${correct}</div><div class="stat-lbl">答对</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--rose)">${wrong}</div><div class="stat-lbl">错误</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--amber)">${fuzzy}</div><div class="stat-lbl">模糊</div></div>
        <div class="stat-box"><div class="stat-val">${skipped + pending}</div><div class="stat-lbl">未完成</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--primary)">${acc}%</div><div class="stat-lbl">正确率</div></div>
      `;
    }

    els.retryReviewBtn.textContent = study ? '巩固模糊题' : '巩固错题与模糊题';
    els.retryReviewBtn.classList.toggle('hidden', reviewIds.length === 0);
    els.retryReviewBtn.onclick = () => {
      startSession(reviewIds, `${sess.title} · 巩固`, sess.mode || 'quiz', sess.orderMode || 'legacy');
    };

    switchView('summary');
  }

  // ---------- Favorites View ----------
  function renderFavoritesView() {
    const validIds = Array.from(state.favorites).filter((id) => state.questionMap.has(id));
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

    const filteredIds = validIds.filter((id) => {
      if (curFilter === 'all') return true;
      const q = state.questionMap.get(id);
      return q && q.subjectId === curFilter;
    });

    els.studyFavsBtn.disabled = filteredIds.length === 0;
    els.studyFavsBtn.onclick = () => {
      if (!filteredIds.length) return;
      startSession(filteredIds, '收藏夹背题', 'study');
    };

    els.practiceFavsBtn.disabled = filteredIds.length === 0;
    els.practiceFavsBtn.onclick = () => {
      if (!filteredIds.length) return;
      startSession(filteredIds, '收藏夹巩固', 'quiz');
    };

    els.favList.innerHTML = '';
    if (!filteredIds.length) {
      els.favList.innerHTML = '<div class="empty-hint">暂无收藏题目</div>';
      return;
    }

    filteredIds.forEach((id) => {
      const q = state.questionMap.get(id);
      const card = document.createElement('div');
      card.className = 'fav-card';

      const head = document.createElement('div');
      head.className = 'fav-card-head';
      head.innerHTML = `
        <div class="q-tags">
          <span class="q-tag tag-subject">${escapeHtml(q.subjectName || '')}</span>
          ${q.chapter ? `<span class="q-tag tag-chapter">${escapeHtml(q.chapter)}</span>` : ''}
          <span class="q-tag tag-type">${escapeHtml(q.typeLabel)}</span>
        </div>
      `;

      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'text-btn';
      rmBtn.textContent = '取消收藏';
      rmBtn.addEventListener('click', () => {
        state.favorites.delete(id);
        saveFavorites();
        renderFavoritesView();
        showToast('已移出收藏夹');
      });
      head.appendChild(rmBtn);
      card.appendChild(head);

      const stem = document.createElement('div');
      stem.className = 'fav-card-stem';
      stem.textContent = q.stem;
      card.appendChild(stem);

      const ansBox = document.createElement('div');
      ansBox.className = 'fav-card-ans';
      let ansText = `答案：${q.answer}`;
      if (q.options && q.type !== 'judge') {
        const matched = q.options.filter((o) => q.answer.includes(o.key)).map((o) => `${o.key}. ${o.text}`).join('  ');
        if (matched) ansText = `答案：${matched}`;
      } else if (q.type === 'judge') {
        ansText = `答案：${q.answer === 'A' ? '对（√）' : '错（×）'}`;
      }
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

    els.settingsBtn.addEventListener('click', openSettings);
    els.modalOverlay.addEventListener('cancel', e => {
      e.preventDefault();
      closeModal();
    });
    els.modalCloseBtn.addEventListener('click', closeModal);
    els.modalOverlay.addEventListener('click', (e) => {
      if (e.target === els.modalOverlay) closeModal();
    });

    els.dirFallbackInput.addEventListener('change', () => handleLocalFiles(els.dirFallbackInput.files));
    els.jsonFallbackInput.addEventListener('change', () => handleLocalFiles(els.jsonFallbackInput.files));

    els.resumeContinueBtn.addEventListener('click', () => {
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
      state.subjects.forEach((s) => {
        state.selectedSubjectIds.add(s.id);
        if (!state.selectedChapters.has(s.id)) {
          state.selectedChapters.set(s.id, new Set(s.chapters));
        }
      });
      syncTypesOnSubjectChange();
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
      }
    });
    els.sheetCloseBtn.addEventListener('click', closeSheetDrawer);
    els.sheetBackdrop.addEventListener('click', closeSheetDrawer);

    els.finishQuizBtn.addEventListener('click', () => openSummary(false));
    els.summarySheetBtn.addEventListener('click', () => {
      switchView('practice');
      renderPractice();
    });
    els.summaryHomeBtn.addEventListener('click', () => switchView('setup'));

    els.favSubjectFilter.addEventListener('change', renderFavoritesView);

    // Keyboard shortcuts on PC
    document.addEventListener('keydown', (e) => {
      if (els.modalOverlay.open || state.view !== 'practice') return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFavoriteCurrent();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevQuestion();
      } else if (e.key === 'ArrowRight' && isStudyMode()) {
        e.preventDefault();
        goNextQuestion();
      }
    });
  }

  const prefs = { retry: true, auto: true };
  try {
    const saved = JSON.parse(localStorage.getItem('qbank_preferences_v1'));
    for (const k of Object.keys(prefs)) if (typeof saved?.[k] === 'boolean') prefs[k] = saved[k];
  } catch (_) {}

  let installPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
  });

  function openSettings() {
    openModal({
      title: '设置',
      bodyHtml: `
        <div class="preferences">
          <label class="pref-item">
            <span class="pref-text">
              <strong>答错后允许重选</strong>
              <small>关闭后答错将直接显示答案</small>
            </span>
            <input type="checkbox" id="retry">
          </label>
          <label class="pref-item">
            <span class="pref-text">
              <strong>答对后自动下一题</strong>
            </span>
            <input type="checkbox" id="auto">
          </label>
          <div class="pref-actions">
            <button type="button" class="btn btn-secondary" id="backup">备份、恢复与导入题库</button>
            <button type="button" class="btn btn-secondary" id="install">添加到主屏幕</button>
          </div>
          <div role="status" id="guide" class="pref-guide"></div>
        </div>`,
      buttons: [{ text: '完成', cls: 'btn-primary' }]
    });
    for (const k of Object.keys(prefs)) {
      $(k).checked = prefs[k];
      $(k).onchange = () => {
        prefs[k] = $(k).checked;
        try { localStorage.setItem('qbank_preferences_v1', JSON.stringify(prefs)); }
        catch (_) { $('guide').textContent = '当前浏览器无法保存设置，仅本次生效。'; }
      };
    }
    $('backup').onclick = () => { closeModal(); openBackupModal(); };
    $('install').onclick = async () => {
      const guide = $('guide');
      if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
        guide.textContent = '已从主屏幕打开。';
        return;
      }
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = null;
        try { await prompt.prompt(); return; } catch (_) {}
      }
      guide.textContent = 'iOS：Safari 点底部分享 → 添加到主屏幕；Android：浏览器菜单 → 添加到主屏幕。';
    };
  }

  // ---------- Init ----------
  initTheme();
  loadStoredState();
  bindEvents();
  loadAllBanks();
})();
