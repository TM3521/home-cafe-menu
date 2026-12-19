// ===== 設定 =====
// ドリンクのカテゴリを増やすときはここに追加し、対応するJSONファイルを置く。
const CATEGORIES = [
  { id: 'coffee', label: 'コーヒー', src: 'coffee_data.json' },
  { id: 'tea',    label: 'お茶',   src: 'tea_data.json' },
  { id: 'other',  label: 'その他', src: 'other_data.json' },
];

// 各JSONの先頭に "sections": [{key または keys:[...], label, badge}] で見出しを定義する。
// keys を使うと複数グループを1つの見出しにまとめられる(期間限定は各カードに印が付く)。
// "nameOnly": true で名前だけのカード表示(詳細データはJSONに残る)。
// 各ドリンクに "note": "注釈" を書くと名前の下に小さく表示される。
// "notice"(帯の文言)と "legend": true(苦味の凡例)も指定可能。

const MAX = 13; // 苦味(intensity)の最大値

// ===== 描画 =====
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function barColor(v) {
  const t = v / MAX;
  const r = Math.round(0xd4 + (0x3a - 0xd4) * t);
  const g = Math.round(0xb8 + (0x20 - 0xb8) * t);
  const b = Math.round(0x7a + (0x10 - 0x7a) * t);
  return `rgb(${r},${g},${b})`;
}

function capsuleSVG(c) {
  return `<svg width="28" height="22" viewBox="0 0 44 36" fill="none" aria-hidden="true">
    <ellipse cx="22" cy="34" rx="20" ry="2.5" fill="${c.color}" opacity="0.3"/>
    <path d="M2 22 Q2 4 22 4 Q42 4 42 22 Q42 30 22 32 Q2 30 2 22Z" fill="${c.color}"/>
    <path d="M8 16 Q8 6 22 6 Q36 6 36 16 Q30 12 22 12 Q14 12 8 16Z" fill="${c.shine}" opacity="0.5"/>
    <ellipse cx="22" cy="32" rx="20" ry="2" fill="${c.color}" opacity="0.7"/>
  </svg>`;
}

function renderCard(c, nameOnly) {
  const note = c.note ? `<div class="note">${esc(c.note)}</div>` : '';
  if (nameOnly) return `<div class="card"><div class="coffee-name">${esc(c.name)}</div>${note}</div>`;
  const limited = c._limited ? '<span class="badge">期間限定</span>' : '';
  const pct = ((c.intensity || 0) / MAX * 100).toFixed(1);
  const tags = (c.aroma || []).map(a => `<span class="tag">${esc(a)}</span>`).join('');
  const decaf = c.decaf ? '<span class="tag-decaf">デカフェ</span>' : '';
  return `<div class="card">
    <div class="card-top">
      ${c.cap ? `<div>${capsuleSVG(c.cap)}</div>` : ''}
      <div>
        <div class="coffee-name">${esc(c.name)}</div>
        <div class="coffee-sub">${esc(c.sub || '')}${decaf}${limited}</div>
        ${note}
      </div>
    </div>
    ${c.intensity != null ? `<div class="intensity-row">
      <span class="int-label">苦味</span>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${barColor(c.intensity)}"></div></div>
      <span class="int-num">${c.intensity}</span>
    </div>` : ''}
    ${tags ? `<div class="aroma-row">${tags}</div>` : ''}
  </div>`;
}

const LEGEND = `<div class="legend"><span>苦味</span><div class="legend-bar">
  <div class="legend-seg" style="background:#d4b87a"></div><div class="legend-seg" style="background:#b08040"></div>
  <div class="legend-seg" style="background:#7a5020"></div><div class="legend-seg" style="background:#3a2010"></div>
  </div><span>← 軽い　濃い →</span></div>`;

function renderMenu(data) {
  const active = data.active || {};
  const html = (data.sections || []).map(s => {
    const keys = s.keys || [s.key];
    const merge = keys.length > 1;
    const items = keys.flatMap(k => (active[k] || []).map(c => ({ ...c, _limited: merge && k === 'limited' })));
    if (!items.length) return '';
    return `<section class="section">
      <div class="section-label"><span>${s.label}</span>${s.badge ? `<span class="badge">${s.badge}</span>` : ''}</div>
      <div class="grid">${items.map(c => renderCard(c, data.nameOnly)).join('')}</div>
    </section>`;
  }).join('');
  const notice = data.notice || '';
  const legend = !!data.legend;
  const head = (notice || legend) ? `<div style="text-align:center;margin-bottom:6px">${notice ? `<span class="notice">${esc(notice)}</span>` : ''}${legend ? LEGEND : ''}</div>` : '';
  return head + (html || '<p>現在ご用意できるメニューはありません。</p>');
}

// ===== 起動 =====
const menuEl = document.getElementById('menu');
const tabsEl = document.getElementById('tabs');
const cache = {};

async function show(cat) {
  [...tabsEl.children].forEach(b => b.setAttribute('aria-selected', b.dataset.id === cat.id));
  menuEl.textContent = '読み込み中…';
  try {
    if (!cache[cat.id]) cache[cat.id] = await (await fetch(cat.src, { cache: 'no-cache' })).json();
    menuEl.innerHTML = renderMenu(cache[cat.id]);
  } catch (e) {
    menuEl.textContent = 'メニューを読み込めませんでした。';
    console.error(e);
  }
}

tabsEl.innerHTML = CATEGORIES.map(c => `<button type="button" role="tab" data-id="${c.id}">${esc(c.label)}</button>`).join('');
if (CATEGORIES.length === 1) tabsEl.classList.add('single');
tabsEl.addEventListener('click', e => {
  const cat = CATEGORIES.find(c => c.id === e.target.dataset.id);
  if (cat) show(cat);
});
document.getElementById('footer-note').textContent = `${new Date().getFullYear()}年${new Date().getMonth() + 1}月現在のラインナップ`;
show(CATEGORIES[0]);
