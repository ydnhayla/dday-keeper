/* 만료일 지킴이 — 앱 로직 (직접 작성, 외부 라이브러리 없음) */
(function () {
  'use strict';

  var STORAGE_KEY = 'ddayKeeper.v1';
  var MAX_AMOUNT = 1000000000;
  var CATS = {
    gifticon: { label: '기프티콘', cls: 'cat-gifticon' },
    trial: { label: '구독체험', cls: 'cat-trial' },
    coupon: { label: '쿠폰', cls: 'cat-coupon' },
    etc: { label: '기타', cls: 'cat-etc' }
  };
  var ICONS = {
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.4"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17"/></svg>',
    calendarPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.4"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17M12 13.2v5M9.5 15.7h5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.8 12.4 4.6 4.6 9.8-10.4"/></svg>',
    circle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10 11v4.6M14 11v4.6"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 19.5h4l10-10a2.5 2.5 0 0 0-3.5-3.5l-10 10v3.5Z"/><path d="m13.8 7.2 3 3"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 19.5h15"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4 4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-5.4 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.6" r="2.3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3.1 2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 4.2 1.3 5.8 1.8 6.4H4.2C4.7 15.3 6 13.7 6 9.5Z"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6 21 20H3L12 3.6Z"/><path d="M12 9.3v5M12 17.4h.01"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>'
  };

  var state = {
    items: [],
    filter: 'all',
    search: '',
    sort: 'due',
    editId: null,
    lastDeleted: null
  };

  var el = {};
  var fmtWon = new Intl.NumberFormat('ko-KR');
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  /* ── 날짜·금액 유틸 ─────────────────────── */
  function todayStart() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  }
  function parseDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return null;
    var p = str.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (d.getFullYear() !== Number(p[0]) || d.getMonth() !== Number(p[1]) - 1 || d.getDate() !== Number(p[2])) return null;
    return d;
  }
  function diffDays(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return null;
    return Math.round((d.getTime() - todayStart()) / 86400000);
  }
  function isoToday() {
    var n = new Date();
    return [n.getFullYear(), String(n.getMonth() + 1).padStart(2, '0'), String(n.getDate()).padStart(2, '0')].join('-');
  }
  function fmtDate(dateStr) {
    var p = String(dateStr || '').split('-');
    if (p.length !== 3) return dateStr || '';
    var d = parseDate(dateStr);
    var wd = d ? ' (' + WEEKDAYS[d.getDay()] + ')' : '';
    return p[0] + '.' + p[1] + '.' + p[2] + wd;
  }
  function fmtWonValue(n) {
    return fmtWon.format(Math.round(n)) + '원';
  }
  function amountText(n) {
    return n > 0 ? fmtWonValue(n) : '금액 미입력';
  }
  function ddayLabel(diff) {
    if (diff === null) return '—';
    if (diff === 0) return 'D-DAY';
    return diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff);
  }
  function ddayPhrase(diff) {
    if (diff === null) return '';
    if (diff === 0) return '오늘 만료';
    if (diff === 1) return '내일 만료';
    if (diff > 1) return diff + '일 남음';
    return Math.abs(diff) + '일 지남';
  }
  function statusOf(item) {
    if (item.used) return 'done';
    var diff = diffDays(item.expires);
    if (diff === null) return 'over';
    if (diff < 0) return 'over';
    if (diff <= 3) return 'urgent';
    if (diff <= 7) return 'soon';
    return 'active';
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'it-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function clampAmount(v) {
    var n = Math.round(Number(v));
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(n, MAX_AMOUNT);
  }

  /* ── 저장 ─────────────────────────────── */
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.items)) return [];
      return data.items.map(normalize).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = String(raw.name || '').trim().slice(0, 80);
    if (!name) return null;
    var expires = parseDate(raw.expires) ? raw.expires : null;
    if (!expires) return null;
    var cat = CATS[raw.category] ? raw.category : 'etc';
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      name: name,
      category: cat,
      amount: clampAmount(raw.amount),
      expires: expires,
      memo: String(raw.memo || '').trim().slice(0, 120),
      used: raw.used === true,
      usedAt: typeof raw.usedAt === 'string' ? raw.usedAt : null,
      remind3: raw.remind3 !== false,
      remind1: raw.remind1 !== false,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString()
    };
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ app: 'dday-keeper', version: 1, savedAt: new Date().toISOString(), items: state.items }));
      return true;
    } catch (e) {
      toast('저장하지 못했습니다. 브라우저 저장 공간(시크릿 모드)을 확인해 주세요.', { warn: true, duration: 6000 });
      return false;
    }
  }

  /* ── 집계 ─────────────────────────────── */
  function summary() {
    var s = { used: 0, usable: 0, soon: 0, expired: 0, usedCount: 0, usableCount: 0, soonCount: 0, expiredCount: 0 };
    state.items.forEach(function (it) {
      var diff = diffDays(it.expires);
      if (it.used) { s.used += it.amount; s.usedCount++; return; }
      if (diff === null || diff < 0) { s.expired += it.amount; s.expiredCount++; return; }
      s.usable += it.amount; s.usableCount++;
      if (diff <= 3) { s.soon += it.amount; s.soonCount++; }
    });
    return s;
  }

  /* ── 렌더 ─────────────────────────────── */
  function render() {
    renderSummary();
    renderTabs();
    renderList();
  }

  function setMoney(id, value, suffix) {
    var node = document.getElementById(id);
    if (!node) return;
    node.textContent = fmtWon.format(Math.round(value));
    var small = node.parentNode && node.parentNode.querySelector('small');
    if (small && suffix) small.textContent = suffix;
  }

  function renderSummary() {
    var s = summary();
    setMoney('sumUsed', s.used, '원');
    setMoney('sumUsable', s.usable, '원');
    setMoney('sumSoon', s.soon, '원');
    setMoney('sumExpired', s.expired, '원');
    setText('cntUsed', s.usedCount + '건');
    setText('cntUsable', s.usableCount + '건');
    setText('cntSoon', s.soonCount + '건');
    setText('cntExpired', s.expiredCount + '건');

    setMoney('heroUsable', s.usable, '원');
    setMoney('heroSoon', s.soon, '원');
    setMoney('heroExpired', s.expired, '원');
    setMoney('heroUsed', s.used, '원');
    var emptyNote = document.getElementById('heroNote');
    if (emptyNote) {
      emptyNote.textContent = state.items.length
        ? '항목 ' + state.items.length + '개를 브라우저에만 저장하고 있습니다.'
        : '아직 등록한 항목이 없습니다. 아래에서 첫 항목을 추가해 보세요.';
    }
    var allIcs = document.getElementById('exportAllBtn');
    if (allIcs) {
      var active = activeItems().length;
      allIcs.disabled = active === 0;
      allIcs.title = active ? active + '개 일정을 내려받습니다' : '내보낼 항목이 없습니다';
    }
  }
  function setText(id, text) {
    var n = document.getElementById(id);
    if (n) n.textContent = text;
  }

  function matchesFilter(it) {
    if (state.filter === 'used') return it.used;
    if (state.filter === 'expired') return !it.used && (diffDays(it.expires) || 0) < 0;
    if (state.filter === 'all') return true;
    return it.category === state.filter;
  }
  function matchesSearch(it) {
    if (!state.search) return true;
    var q = state.search.toLowerCase();
    return (it.name + ' ' + it.memo).toLowerCase().indexOf(q) !== -1;
  }
  function filtered() {
    return state.items.filter(function (it) { return matchesFilter(it) && matchesSearch(it); });
  }
  function sortList(list) {
    var by = state.sort;
    return list.slice().sort(function (a, b) {
      if (by === 'amount') return b.amount - a.amount || a.expires.localeCompare(b.expires);
      if (by === 'added') return (b.createdAt || '').localeCompare(a.createdAt || '');
      var ad = diffDays(a.expires), bd = diffDays(b.expires);
      if (a.used !== b.used) return a.used ? 1 : -1;
      return ad - bd;
    });
  }

  function renderTabs() {
    var counts = { all: state.items.length, used: 0, expired: 0, gifticon: 0, trial: 0, coupon: 0, etc: 0 };
    state.items.forEach(function (it) {
      counts[it.category] = (counts[it.category] || 0) + 1;
      if (it.used) counts.used++;
      else if ((diffDays(it.expires) || 0) < 0) counts.expired++;
    });
    Object.keys(counts).forEach(function (k) {
      var node = document.querySelector('[data-count="' + k + '"]');
      if (node) node.textContent = counts[k] ? counts[k] : '';
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      tab.setAttribute('aria-pressed', String(tab.getAttribute('data-filter') === state.filter));
    });
  }

  function ticketHtml(it) {
    var diff = diffDays(it.expires);
    var status = statusOf(it);
    var cat = CATS[it.category] || CATS.etc;
    var urgent = !it.used && diff !== null && diff >= 0 && diff <= 3;
    var meta = '<span>' + ICONS.clock + '만료 ' + escapeHtml(fmtDate(it.expires)) + '</span>';
    if (it.memo) meta += '<span>' + ICONS.pin + escapeHtml(it.memo) + '</span>';

    var ddayTitle = it.used ? '사용 완료' : (diff !== null && diff < 0 ? '기한이 지났습니다' : '만료까지 ' + Math.max(diff, 0) + '일');
    return '' +
      '<article class="ticket" data-status="' + status + '" data-id="' + escapeHtml(it.id) + '" aria-label="' + escapeHtml(it.name) + '">' +
        '<div class="ticket-main">' +
          '<div class="ticket-top">' +
            '<span class="cat ' + cat.cls + '">' + cat.label + '</span>' +
            '<span class="dday" title="' + escapeHtml(ddayTitle) + '">' + ddayLabel(diff) + '</span>' +
            (urgent ? '<span class="badge-3day">3일 내</span>' : '') +
          '</div>' +
          '<h3>' + escapeHtml(it.name) + '</h3>' +
          '<div class="ticket-meta">' + meta + '</div>' +
        '</div>' +
        '<div class="ticket-stub">' +
          '<span class="amount' + (it.amount ? '' : ' zero') + '">' + escapeHtml(amountText(it.amount)) + '</span>' +
          '<span class="date">' + escapeHtml(it.used ? '사용 완료' : ddayPhrase(diff)) + '</span>' +
          '<div class="ticket-actions">' +
            '<button type="button" class="icon-btn" data-act="toggle" aria-pressed="' + (it.used ? 'true' : 'false') + '" aria-label="' + (it.used ? '사용 완료 해제' : '사용 완료로 표시') + '" title="' + (it.used ? '사용 완료 해제' : '사용 완료로 표시') + '">' + (it.used ? ICONS.check : ICONS.circle) + '</button>' +
            '<button type="button" class="icon-btn" data-act="ics" aria-label="이 항목을 캘린더 파일로 내려받기" title="캘린더(.ics)로 내려받기">' + ICONS.calendarPlus + '</button>' +
            '<button type="button" class="icon-btn" data-act="edit" aria-label="수정" title="수정">' + ICONS.pencil + '</button>' +
            '<button type="button" class="icon-btn danger" data-act="delete" aria-label="삭제" title="삭제">' + ICONS.trash + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function groupHtml(title, list, emptyText) {
    if (!list.length) return '';
    return '<section class="list-group">' +
      '<h3 class="list-group-title">' + escapeHtml(title) + ' <span class="muted">' + list.length + '</span></h3>' +
      '<div class="list-grid">' + list.map(ticketHtml).join('') + '</div>' +
      '</section>';
  }

  function renderList() {
    var wrap = el.itemList;
    if (!wrap) return;
    if (!state.items.length) {
      wrap.innerHTML = '' +
        '<div class="empty">' +
          '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">' +
            '<rect x="14" y="26" width="68" height="48" rx="8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="5 5" opacity=".5"/>' +
            '<path d="M14 44h68" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 4" opacity=".4"/>' +
            '<circle cx="48" cy="50" r="16" fill="none" stroke="currentColor" stroke-width="3"/>' +
            '<path d="M48 42v9l6 4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
            '<path d="M66 20c0-3 2-5 5-5M74 26c3 0 5-2 5-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
          '</svg>' +
          '<h3>아직 비어 있어요</h3>' +
          '<p>기프티콘·구독 무료체험·포인트 쿠폰을 등록하면 D-Day와 사라질 금액을 바로 보여 드립니다.</p>' +
          '<div class="hero-actions">' +
            '<button type="button" class="btn btn-soft" id="seedBtn">예시 3개로 둘러보기</button>' +
            '<a class="btn btn-ghost" href="#add-form">직접 등록하기</a>' +
          '</div>' +
        '</div>';
      var seed = document.getElementById('seedBtn');
      if (seed) seed.addEventListener('click', seedSamples);
      return;
    }

    var list = filtered();
    if (!list.length) {
      var messages = {
        used: ['사용 완료한 항목이 없습니다.', '항목을 다 쓰고 체크하면 이곳에 쌓입니다.'],
        expired: ['기한이 지난 항목이 없습니다.', '이게 가장 좋은 상태입니다.'],
        search: ['검색 결과가 없습니다.', '이름이나 메모에 들어 있는 다른 단어로 찾아보세요.']
      };
      var msg = state.search ? messages.search : (messages[state.filter] || ['이 카테고리에 항목이 없습니다.', '위에서 새 항목을 추가해 보세요.']);
      wrap.innerHTML = '<div class="empty"><h3>' + escapeHtml(msg[0]) + '</h3><p>' + escapeHtml(msg[1]) + '</p></div>';
      return;
    }

    if (state.filter === 'used') {
      wrap.innerHTML = groupHtml('사용 완료', list.slice().sort(function (a, b) { return (b.usedAt || '').localeCompare(a.usedAt || ''); }));
      return;
    }
    if (state.filter === 'expired') {
      wrap.innerHTML = groupHtml('기한 지난 항목', list.slice().sort(function (a, b) { return b.expires.localeCompare(a.expires); }));
      return;
    }

    var active = [], used = [], expired = [];
    list.forEach(function (it) {
      if (it.used) used.push(it);
      else if ((diffDays(it.expires) || 0) < 0) expired.push(it);
      else active.push(it);
    });
    var html = groupHtml('지금 챙길 것', sortList(active));
    html += groupHtml('기한 지난 항목', sortList(expired).sort(function (a, b) { return b.expires.localeCompare(a.expires); }));
    html += groupHtml('사용 완료', sortList(used).sort(function (a, b) { return (b.usedAt || '').localeCompare(a.usedAt || ''); }));
    wrap.innerHTML = html || '<div class="empty"><h3>표시할 항목이 없습니다.</h3><p>다른 탭을 선택해 보세요.</p></div>';
  }

  /* ── 폼 ─────────────────────────────── */
  function fillForm(it) {
    state.editId = it ? it.id : null;
    document.body.classList.toggle('editing', !!it);
    el.name.value = it ? it.name : '';
    el.amount.value = it && it.amount ? String(it.amount) : '';
    el.expires.value = it ? it.expires : '';
    el.memo.value = it ? it.memo : '';
    el.remind3.checked = it ? it.remind3 !== false : true;
    el.remind1.checked = it ? it.remind1 !== false : true;
    var cat = it ? it.category : 'gifticon';
    Array.prototype.forEach.call(document.querySelectorAll('input[name="category"]'), function (r) { r.checked = r.value === cat; });
    el.submit.innerHTML = it ? ICONS.check + '수정 저장' : ICONS.plus + '등록하기';
    el.cancel.hidden = !it;
    if (it) {
      el.formTitle.textContent = '항목 수정';
      el.name.focus();
      el.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      el.formTitle.textContent = '새 항목 등록';
    }
  }

  function readForm() {
    var catNode = document.querySelector('input[name="category"]:checked');
    var name = el.name.value.trim();
    var expires = el.expires.value;
    var errors = [];
    if (!name) errors.push('이름을 입력해 주세요.');
    if (name.length > 80) errors.push('이름은 80자까지 입력할 수 있습니다.');
    if (!parseDate(expires)) errors.push('만료일을 정확히 선택해 주세요.');
    if (errors.length) {
      toast(errors[0], { warn: true });
      (name ? el.expires : el.name).focus();
      return null;
    }
    return {
      name: name,
      category: catNode ? catNode.value : 'gifticon',
      amount: clampAmount(el.amount.value || 0),
      expires: expires,
      memo: el.memo.value.trim().slice(0, 120),
      remind3: el.remind3.checked,
      remind1: el.remind1.checked
    };
  }

  function onSubmit(e) {
    e.preventDefault();
    var data = readForm();
    if (!data) return;
    var now = new Date().toISOString();
    if (state.editId) {
      var it = state.items.find(function (x) { return x.id === state.editId; });
      if (!it) { fillForm(null); return; }
      Object.keys(data).forEach(function (k) { it[k] = data[k]; });
      it.updatedAt = now;
      save();
      toast('‘' + it.name + '’ 항목을 수정했습니다.');
    } else {
      var item = Object.assign({ id: uid(), used: false, usedAt: null, createdAt: now, updatedAt: now }, data);
      state.items.push(item);
      save();
      toast('‘' + item.name + '’ 등록 완료. ' + ddayPhrase(diffDays(item.expires)) + '입니다.');
    }
    fillForm(null);
    render();
  }

  /* ── 항목 동작 ─────────────────────────── */
  function findItem(node) {
    var art = node.closest('.ticket');
    if (!art) return null;
    var id = art.getAttribute('data-id');
    return state.items.find(function (x) { return x.id === id; }) || null;
  }

  function onClickList(e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var it = findItem(btn);
    if (!it) return;
    var act = btn.getAttribute('data-act');
    if (act === 'toggle') toggleUsed(it);
    else if (act === 'ics') exportIcs([it], [it]);
    else if (act === 'edit') fillForm(it);
    else if (act === 'delete') deleteItem(it);
  }

  function toggleUsed(it) {
    it.used = !it.used;
    it.usedAt = it.used ? new Date().toISOString() : null;
    it.updatedAt = new Date().toISOString();
    save();
    render();
    if (it.used) {
      toast('‘' + it.name + '’ 사용 완료. ' + (it.amount ? fmtWonValue(it.amount) + '을 챙겼습니다.' : '잘 챙기셨습니다.'));
    } else {
      toast('‘' + it.name + '’ 사용 완료를 해제했습니다.');
    }
  }

  function deleteItem(it) {
    var idx = state.items.indexOf(it);
    if (idx < 0) return;
    state.items.splice(idx, 1);
    save();
    if (state.editId === it.id) fillForm(null);
    render();
    state.lastDeleted = { item: it, index: idx };
    toast('‘' + it.name + '’을(를) 삭제했습니다.', {
      duration: 7000,
      action: {
        label: '되돌리기',
        onClick: function () {
          if (state.items.some(function (x) { return x.id === it.id; })) {
            toast('이미 목록에 있는 항목입니다.');
            return;
          }
          state.items.splice(Math.min(idx, state.items.length), 0, it);
          save();
          render();
          toast('삭제한 항목을 되돌렸습니다.');
        }
      }
    });
  }

  /* ── .ics 내보내기 ─────────────────────── */
  function icsEscape(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  function foldLine(line) {
    var enc = new TextEncoder();
    var out = [], cur = '', bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      var b = enc.encode(ch).length;
      if (bytes + b > 73) { out.push(cur); cur = ' ' + ch; bytes = 1 + b; }
      else { cur += ch; bytes += b; }
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function icsDate(dateStr) { return String(dateStr).replace(/-/g, ''); }
  function nextDay(dateStr) {
    var d = parseDate(dateStr);
    d.setDate(d.getDate() + 1);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('');
  }
  function dtstamp() {
    return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }
  function activeItems() {
    return state.items.filter(function (it) { return !it.used && (diffDays(it.expires) || 0) >= 0; });
  }

  function buildIcs(items) {
    var stamp = dtstamp();
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//dday-keeper//만료일 지킴이//KO',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:만료일 지킴이',
      'X-WR-TIMEZONE:Asia/Seoul'
    ];
    items.forEach(function (it) {
      var cat = CATS[it.category] || CATS.etc;
      var desc = '금액: ' + (it.amount ? fmtWonValue(it.amount) : '미입력');
      if (it.memo) desc += ' / 사용처·메모: ' + it.memo;
      desc += ' / 만료일: ' + it.expires + ' / 만료일 지킴이에서 내보냄';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + icsEscape(it.id) + '@dday-keeper');
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;VALUE=DATE:' + icsDate(it.expires));
      lines.push('DTEND;VALUE=DATE:' + nextDay(it.expires));
      lines.push(foldLine('SUMMARY:' + icsEscape('[' + cat.label + '] ' + it.name + ' 만료')));
      lines.push(foldLine('DESCRIPTION:' + icsEscape(desc)));
      lines.push('CATEGORIES:' + icsEscape(cat.label));
      lines.push('TRANSP:TRANSPARENT');
      if (it.remind3 !== false) {
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(it.name + ' 만료 3일 전'), 'TRIGGER:-P2DT15H', 'END:VALARM');
      }
      if (it.remind1 !== false) {
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(it.name + ' 만료 1일 전'), 'TRIGGER:-PT15H', 'END:VALARM');
      }
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function safeName(name) {
    return String(name).replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'item';
  }

  function exportIcs(items, source) {
    if (!items.length) { toast('내보낼 항목이 없습니다.', { warn: true }); return; }
    var today = isoToday().replace(/-/g, '');
    var filename = items.length === 1
      ? '만료일-' + safeName(items[0].name) + '-' + icsDate(items[0].expires) + '.ics'
      : '만료일-지킴이-' + today + '.ics';
    download(filename, buildIcs(items), 'text/calendar');
    toast(items.length + '개 일정을 .ics로 내보냈습니다. 캘린더 앱에서 열어 등록하세요.', { duration: 6000 });
  }

  /* ── JSON 백업·복원 ────────────────────── */
  function backupJson() {
    if (!state.items.length) { toast('백업할 항목이 없습니다.', { warn: true }); return; }
    var payload = {
      app: 'dday-keeper',
      version: 1,
      exportedAt: new Date().toISOString(),
      note: '만료일 지킴이 백업 파일. 개인정보가 아닌 사용자가 입력한 항목만 들어 있습니다.',
      items: state.items
    };
    download('만료일-지킴이-백업-' + isoToday().replace(/-/g, '') + '.json', JSON.stringify(payload, null, 2), 'application/json');
    toast(state.items.length + '개 항목을 JSON으로 백업했습니다.');
  }

  function onImportFile(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast('2MB 이하의 백업 파일만 복원할 수 있습니다.', { warn: true }); e.target.value = ''; return; }
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); } catch (err) { toast('JSON 파일을 읽지 못했습니다. 백업 파일인지 확인해 주세요.', { warn: true }); return; }
      var rawItems = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : null);
      if (!rawItems) { toast('백업 파일 형식이 아닙니다(items 배열 없음).', { warn: true }); return; }
      var incoming = rawItems.map(normalize).filter(Boolean);
      if (!incoming.length) { toast('복원할 수 있는 항목이 없습니다.', { warn: true }); return; }
      openImportDialog(incoming);
    };
    reader.onerror = function () { toast('파일을 읽지 못했습니다.', { warn: true }); };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  }

  function openImportDialog(incoming) {
    state.pendingImport = incoming;
    var existing = {};
    state.items.forEach(function (it) { existing[it.id] = it; });
    var added = 0, updated = 0;
    incoming.forEach(function (it) {
      var old = existing[it.id];
      if (!old) added++;
      else if ((it.updatedAt || '') > (old.updatedAt || '')) updated++;
    });
    var summary = '백업 항목 ' + incoming.length + '개를 읽었습니다. 새 항목 ' + added + '개' +
      (updated ? ', 더 최근 내용으로 갱신 ' + updated + '개' : '') + '.';
    var node = document.getElementById('importSummary');
    if (node) node.textContent = summary;
    var dlg = document.getElementById('importDialog');
    if (dlg && dlg.showModal) dlg.showModal();
    else applyImport('replace');
  }

  function applyImport(mode) {
    var incoming = state.pendingImport || [];
    if (!incoming.length) return;
    if (mode === 'replace') {
      state.items = incoming;
    } else {
      var index = {};
      state.items.forEach(function (it, i) { index[it.id] = i; });
      incoming.forEach(function (it) {
        var pos = index[it.id];
        if (pos === undefined) { state.items.push(it); index[it.id] = state.items.length - 1; }
        else if ((it.updatedAt || '') > (state.items[pos].updatedAt || '')) state.items[pos] = it;
      });
    }
    save();
    fillForm(null);
    render();
    state.pendingImport = null;
    closeDialogs();
    toast(mode === 'replace' ? '백업으로 덮어썼습니다. (' + incoming.length + '개)' : '백업을 합쳤습니다. (총 ' + state.items.length + '개)');
  }

  /* ── 예시·전체 삭제 ────────────────────── */
  function datePlus(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  function seedSamples() {
    var now = new Date().toISOString();
    var samples = [
      { name: '예시 · 카페 아메리카노 T', category: 'gifticon', amount: 4500, expires: datePlus(2), memo: '선물받은 기프티콘 · 사용처 확인' },
      { name: '예시 · 온라인 강의 무료체험', category: 'trial', amount: 29000, expires: datePlus(5), memo: '체험 종료 전 해지해야 결제 안 됨' },
      { name: '예시 · 배달 앱 5천원 할인쿠폰', category: 'coupon', amount: 5000, expires: datePlus(12), memo: '최소 주문금액 1만 5천원' }
    ];
    samples.forEach(function (s) {
      state.items.push(Object.assign({ id: uid(), used: false, usedAt: null, remind3: true, remind1: true, createdAt: now, updatedAt: now }, s));
    });
    save();
    render();
    toast('예시 3개를 넣었습니다. 이름의 ‘예시’를 지우고 실제 항목처럼 고쳐 쓰세요.', { duration: 7000 });
  }

  function wipeAll() {
    var dlg = document.getElementById('wipeDialog');
    if (dlg && dlg.showModal) dlg.showModal();
    else if (window.confirm('저장된 모든 항목을 삭제할까요? 되돌릴 수 없습니다.')) doWipe();
  }
  function doWipe() {
    state.items = [];
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    fillForm(null);
    render();
    closeDialogs();
    toast('모든 항목을 삭제했습니다.');
  }

  /* ── 토스트 ───────────────────────────── */
  function toast(message, opts) {
    opts = opts || {};
    var area = document.getElementById('toastArea');
    if (!area) return;
    var box = document.createElement('div');
    box.className = 'toast' + (opts.warn ? ' warn' : '');
    box.setAttribute('role', 'status');
    box.textContent = message;
    if (opts.action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-sm';
      b.style.cssText = 'margin-left:.6rem;background:rgba(255,255,255,.14);color:inherit;border-color:rgba(255,255,255,.3)';
      b.textContent = opts.action.label;
      b.addEventListener('click', function () {
        opts.action.onClick();
        box.remove();
      });
      box.appendChild(b);
    }
    while (area.children.length >= 3) area.removeChild(area.firstElementChild);
    area.appendChild(box);
    var ms = opts.duration || 4200;
    setTimeout(function () {
      box.style.opacity = '0';
      box.style.transition = 'opacity .2s';
      setTimeout(function () { box.remove(); }, 220);
    }, ms);
  }

  function closeDialogs() {
    Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
  }

  /* ── 초기화 ───────────────────────────── */
  function init() {
    el.form = document.getElementById('add-form');
    el.formTitle = document.getElementById('formTitle');
    el.name = document.getElementById('itemName');
    el.amount = document.getElementById('itemAmount');
    el.expires = document.getElementById('itemExpires');
    el.memo = document.getElementById('itemMemo');
    el.remind3 = document.getElementById('remind3');
    el.remind1 = document.getElementById('remind1');
    el.submit = document.getElementById('submitBtn');
    el.cancel = document.getElementById('cancelEdit');
    el.itemList = document.getElementById('itemList');
    if (!el.form || !el.itemList) return;

    state.items = load();
    render();

    el.form.addEventListener('submit', onSubmit);
    el.cancel.addEventListener('click', function (e) { e.preventDefault(); fillForm(null); });
    el.itemList.addEventListener('click', onClickList);

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      tab.addEventListener('click', function () {
        state.filter = tab.getAttribute('data-filter');
        render();
      });
    });

    var search = document.getElementById('searchInput');
    if (search) search.addEventListener('input', function () { state.search = search.value.trim(); renderList(); });
    var sort = document.getElementById('sortSelect');
    if (sort) sort.addEventListener('change', function () { state.sort = sort.value; renderList(); });

    var exportAll = document.getElementById('exportAllBtn');
    if (exportAll) exportAll.addEventListener('click', function () { exportIcs(activeItems()); });
    var backupBtn = document.getElementById('backupBtn');
    if (backupBtn) backupBtn.addEventListener('click', backupJson);
    var restoreBtn = document.getElementById('restoreBtn');
    var importFile = document.getElementById('importFile');
    if (restoreBtn && importFile) restoreBtn.addEventListener('click', function () { importFile.click(); });
    if (importFile) importFile.addEventListener('change', onImportFile);
    var wipeBtn = document.getElementById('wipeBtn');
    if (wipeBtn) wipeBtn.addEventListener('click', wipeAll);

    var importDlg = document.getElementById('importDialog');
    if (importDlg) {
      importDlg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-import]');
        if (b) {
          var mode = b.getAttribute('data-import');
          if (mode === 'cancel') { importDlg.close(); state.pendingImport = null; }
          else applyImport(mode);
        }
        if (e.target === importDlg) importDlg.close();
      });
    }
    var wipeDlg = document.getElementById('wipeDialog');
    if (wipeDlg) {
      wipeDlg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-wipe]');
        if (b && b.getAttribute('data-wipe') === 'yes') doWipe();
        if (b && b.getAttribute('data-wipe') === 'no') wipeDlg.close();
        if (e.target === wipeDlg) wipeDlg.close();
      });
    }

    var navToggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (navToggle && nav) {
      navToggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(open));
      });
      nav.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') { nav.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.editId) fillForm(null);
    });

    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
