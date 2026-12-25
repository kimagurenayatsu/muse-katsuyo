'use strict';
const app = document.getElementById('app');
const KEY = 'muse_katsuyo_done_v1';
// 端末に残すのは「できた」の印だけ
let done = new Set();
try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(x => STEPS.some(s => s.id === x))); } catch (e) { /* 保存が使えなくても動く */ }
const saveDone = () => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (e) { /* 同上 */ } };
const picks = {};   // つなぐ：選んだ許可（画面を閉じると消える）
const ans = {};     // つかう：選んだ答え（同上）

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat(3).filter(x => x != null && x !== false));
  return e;
};
const btn = (text, fn, cls = '') => el('button', { class: 'btn ' + cls, type: 'button', on: { click: fn } }, text);
const h1 = (...t) => el('h1', { tabindex: -1, 'data-focus': true }, ...t);
const go = h => { location.hash = h; };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 下の方法で試す */ }
  const t = el('textarea', { readonly: true, class: 'off' }); t.value = text;
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  t.remove(); return ok;
}
// 押すと「コピーしました」に変わるボタン
function copyBtn(label, getText, cls = 'main', after) {
  const b = btn(label, async () => {
    const ok = await copy(getText());
    b.textContent = ok ? 'コピーしました' : 'コピーできません。文字を長押ししてください';
    b.classList.toggle('ok', ok); clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = label; b.classList.remove('ok'); }, 2600);
    if (ok && after) after();
  }, cls);
  return b;
}
const say = text => el('div', { class: 'say' }, el('p', {}, text), copyBtn('この言葉をコピー', () => text, 'small'));
const stamp = on => el('span', { class: 'stamp' + (on ? ' on' : ''), 'aria-hidden': 'true' }, on ? 'できた' : '');

function render() {
  const [page, ...r] = (location.hash.slice(1) || 'home').split('-'), sub = r.join('-');
  const pages = { home, start: () => step(sub) || startList(), connect: () => service(sub) || connectList(), use: () => useOne(sub) || useList() };
  const name = pages[page] ? page : 'home';
  document.body.className = 'p-' + name;
  document.querySelectorAll('.tabs a').forEach(a => a.getAttribute('href') === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  app.replaceChildren(...[pages[name]()].flat().filter(Boolean));
  scrollTo(0, 0);
  const f = app.querySelector('[data-focus]'); if (f && render.ran) f.focus({ preventScroll: true });
  render.ran = true;
}
addEventListener('hashchange', render);

// ---- 紹介。計測用の目印は付けない
const SHARE_TEXT = 'Museのはじめの設定と、使える頼み文がまとまってる！\nhttps://kimagurenayatsu.github.io/muse-katsuyo/\n#Muse活用帳';
const shareMsg = el('p', { class: 'fine', role: 'status' });
async function share() {
  if (navigator.share) {
    try { await navigator.share({ text: SHARE_TEXT }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  shareMsg.textContent = await copy(SHARE_TEXT) ? '紹介文をコピーしました。SNSやメッセージに貼ってください。' : '共有できませんでした。';
}

// ---- 表紙
function home() {
  const left = STEPS.length - done.size;
  const card = (cls, href, name, text, sub) => el('a', { class: 'sheet-link ' + cls, href }, el('b', {}, name), el('span', {}, text), sub ? el('small', {}, sub) : null);
  return [
    el('header', { class: 'cover' }, h1('Muse活用帳'), el('p', {}, 'AIアシスタント「Muse」の、はじめの設定と、そのまま貼れる頼み文。')),
    el('div', { class: 'links' },
      card('l-red', '#start', 'はじめる', 'これから始める人の、最初の設定', done.size ? (left ? `あと${left}つ` : '全部できました') : '9つ、15分くらい'),
      card('l-yellow', '#connect', 'つなぐ', 'Gmailやドライブの「許可」を決める', '必要な人だけ'),
      card('l-blue', '#use', 'つかう', '選んでコピーする、10個の頼み文', 'もう使っている人はここから')),
    el('div', { class: 'share' }, btn('友だちに紹介する', share), shareMsg),
    el('p', { class: 'fine' }, 'きまぐれなやつが個人で作った、非公式の案内です。Metaとは関係ありません。画面の名前や料金は変わることがあります（', CHECKED, 'に確認）。'),
    el('p', { class: 'fine' }, '「できた」の印だけを、この端末に残します。選んだ内容は残らず、どこにも送りません。使われた回数や、どのサイトから来たかだけを、個人がわからない形で数えています。'),
    el('p', { class: 'to-box' }, el('a', { href: 'https://kimagurenayatsu.github.io/ai-dougubako/' }, 'ほかのAIの道具を見る（AI道具箱）'))
  ];
}

// ---- はじめる
function startList() {
  const next = STEPS.find(s => !done.has(s.id));
  return [
    h1('はじめる'), el('p', { class: 'lead' }, next ? '上から順に、1つずつ。できたら印が付きます。' : '全部できました。「つかう」から、好きなものを試してみてください。'),
    el('ol', { class: 'stamps' }, STEPS.map(s => el('li', {}, el('a', { href: '#start-' + s.id }, stamp(done.has(s.id)), el('span', { class: 'st-name' }, s.name), el('span', { class: 'sr' }, done.has(s.id) ? '（できた）' : ''))))),
    el('div', { class: 'foot' }, next ? btn(done.size ? '続きから' : '最初から', () => go('start-' + next.id), 'main red') : btn('つかうへ進む', () => go('use'), 'main blue')),
    done.size ? el('p', { class: 'center' }, el('button', { class: 'text-btn', type: 'button', on: { click: () => { done.clear(); saveDone(); render(); } } }, '印を全部消す')) : null
  ];
}
function step(id) {
  const i = STEPS.findIndex(s => s.id === id); if (i < 0) return null;
  const s = STEPS[i];
  const move = () => go(i + 1 < STEPS.length ? 'start-' + STEPS[i + 1].id : 'start');
  const yes = btn(done.has(id) ? 'つぎへ' : 'できた', () => {
    if (done.has(id)) { move(); return; }
    done.add(id); saveDone(); if (done.size === STEPS.length) countEvent('muse-start-finish', 'Muse活用帳：はじめるを全部できた'); st.replaceWith(st = stamp(true)); st.classList.add('pop'); yes.disabled = true; setTimeout(move, 650);
  }, 'main red');
  let st = stamp(done.has(id));
  return [
    el('div', { class: 'step-top' }, el('p', { class: 'count' }, `${i + 1} / ${STEPS.length}`), st),
    h1(s.title), el('p', { class: 'lead' }, s.why),
    s.how ? el('ul', { class: 'how' }, s.how.map(x => el('li', {}, x))) : null,
    s.path ? el('section', { class: 'path' }, el('h2', {}, 'Museの中の場所'), el('ol', {}, s.path.map(x => el('li', {}, x)))) : null,
    s.say ? say(s.say) : null,
    s.promise ? el('section', { class: 'memo' }, el('h2', {}, '約束の文'), copyBtn('約束の文をコピー', () => PROMISE, 'main'), el('div', { class: 'long' }, PROMISE)) : null,
    s.note ? el('p', { class: 'note' }, s.note) : null,
    s.src ? el('p', { class: 'src' }, el('a', { href: HELP + s.src, target: '_blank', rel: 'noopener' }, 'Metaの公式ヘルプで確かめる')) : null,
    el('div', { class: 'foot' }, btn(done.has(id) ? '一覧へ' : 'あとで', done.has(id) ? () => go('start') : move), yes)
  ];
}

// ---- つなぐ
function connectList() {
  return [
    h1('つなぐ'), el('p', { class: 'lead' }, 'つなぐと便利になりますが、見られる情報も増えます。必要なものだけ、1つずつ。'),
    el('ul', { class: 'rows' }, SERVICES.map(s => el('li', {}, el('a', { href: '#connect-' + s.id }, el('b', {}, s.name), el('span', {}, s.lead))))),
    el('p', { class: 'note' }, 'つながなくても、「つかう」の多くは使えます。まずは何もつながずに慣れるのがおすすめです。')
  ];
}
function service(id) {
  const s = SERVICES.find(x => x.id === id); if (!s) return null;
  const p = picks[id] = picks[id] || s.ops.map(o => o[3]);
  const out = [h1(s.name), el('p', { class: 'lead' }, s.lead),
    el('section', { class: 'know' }, el('h2', {}, 'つなぐ前に'), el('p', {}, s.know), s.alt ? el('p', {}, s.alt) : null)];
  if (s.list) out.push(el('ul', { class: 'how' }, s.list.map(x => el('li', {}, x))));
  if (s.say) out.push(say(s.say));
  if (s.ops.length) {
    const table = el('table', {}), tb = el('tbody'); table.append(el('caption', {}, `${s.name}の設定表`), tb);
    const text = () => `${s.name}の許可を、次のように設定したいです。画面のどこを押せばいいか、1つずつ教えてください。設定が終わるまで、${s.name}は使わないでください。\n\n` + s.ops.map((o, i) => `・${o[0]}：${{ ok: '許可する', ask: 'その都度聞く', no: '却下する' }[p[i]]}`).join('\n');
    const sync = () => {
      tb.replaceChildren(...s.ops.map((o, i) => el('tr', {}, el('th', { scope: 'row' }, o[0]), el('td', { class: 'v-' + p[i] }, LEVELS[p[i]]))));
      app.querySelectorAll('.op').forEach((x, i) => x.querySelectorAll('input').forEach(r => { r.checked = r.value === p[i]; }));
    };
    out.push(el('h2', { class: 'h' }, '操作ごとに決める'),
      el('div', { class: 'preset' }, btn('おすすめ', () => { s.ops.forEach((o, i) => { p[i] = o[3]; }); sync(); }, 'small'), btn('全部その都度聞く', () => { s.ops.forEach((o, i) => { p[i] = 'ask'; }); sync(); }, 'small')),
      el('ul', { class: 'ops' }, s.ops.map((o, i) => el('li', { class: 'op' + (o[5] ? ' risky' : '') },
        el('h3', {}, o[0], o[5] ? el('i', {}, '取り消しにくい') : null),
        el('p', {}, el('b', {}, '便利'), o[1]), el('p', {}, el('b', {}, '注意'), o[2]),
        el('div', { class: 'seg', role: 'radiogroup', 'aria-label': o[0] }, Object.entries(LEVELS).map(([v, name]) => el('label', { class: 's-' + v }, el('input', { type: 'radio', name: `${id}-${i}`, value: v, checked: p[i] === v, disabled: !!o[4] && v === 'ok', on: { change: () => { p[i] = v; sync(); } } }), el('span', {}, name)))),
        o[4] ? el('p', { class: 'tiny' }, 'この操作は、毎回かならず確認が出ます。') : null))),
      el('section', { class: 'sheet' }, table, copyBtn('この設定をMuseに頼む文をコピー', text, 'main yellow')),
      el('p', { class: 'note' }, '自分で変えるときは、Museの「設定」→「アクセス許可」→「アクセス許可を管理」を開きます。画面の項目名は、この表と少しちがうことがあります。'));
    setTimeout(sync, 0);
  }
  out.push(el('div', { class: 'foot' }, btn('一覧へ', () => go('connect')), btn('つかうを見る', () => go('use'), 'main blue')));
  return out;
}

// ---- つかう
const svcName = id => SERVICES.find(s => s.id === id).name;
const plug = () => { const i = el('span', { class: 'plug', 'aria-hidden': 'true' }); i.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 3v5M16 3v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v4"/></svg>'; return i; };
// 一覧に出す連携の印
function connTag(u) {
  if (u.conn) return el('i', { class: 'conn must' }, plug(), `連携が必要：${svcName(u.conn)}`);
  if (u.opt) return el('i', { class: 'conn maybe' }, plug(), '選び方で連携が必要');
  return el('i', { class: 'conn none' }, '連携なしでOK');
}
const needs = (u, a) => [...new Set([u.conn, ...Object.values(a).flat().map(v => u.opt && u.opt[v])].filter(Boolean))];
const costTag = u => el('i', { class: 'cost c' + ['軽い', 'ふつう', '多め'].indexOf(u.cost) }, '使う量：' + u.cost);
function useList() {
  return [
    h1('つかう'), el('p', { class: 'lead' }, '選ぶだけで、Museに貼れる頼み文ができます。'),
    el('p', { class: 'legend' }, plug(), 'は、GmailやGoogleドライブなどを先につなぐ必要がある印です。'),
    GROUPS.map(g => el('section', { class: 'grp' }, el('h2', { class: 'h' }, g),
      el('ul', { class: 'rows' }, USES.filter(u => u.g === g).map(u => el('li', {}, el('a', { href: '#use-' + u.id }, el('b', {}, u.name, u.first ? el('i', { class: 'first' }, '最初の1つに') : null), el('span', {}, u.desc), el('span', { class: 'marks' }, connTag(u), costTag(u))))))))
  ].flat();
}
// できあがった後に使う、2つ目の頼み文
function moreBox(u) {
  const m = u.more, key = u.id + '-' + m.id;
  const a = ans[key] = ans[key] || Object.fromEntries(m.q.map(q => [q.k, q.o[q.d]]));
  const paper = el('div', { class: 'long' });
  const parts = () => {
    const x = m.make(a), out = [[x.intro + '\n\n']];
    x.lines.forEach(l => { out.push(['・' + l[0]]); if (l.length > 1) { out.push([l[1], 1]); out.push([l[2]]); } out.push(['\n']); });
    out.push(['\n【進め方】\n' + x.tail.map(t => '・' + t).join('\n')]);
    return out;
  };
  const chips = [];
  const sync = () => {
    paper.replaceChildren(...parts().map(([t, f]) => f ? el('mark', {}, t) : t));
    chips.forEach(([b, k, o]) => b.setAttribute('aria-pressed', a[k] === o));
  };
  const qs = m.q.map(q => el('fieldset', {}, el('legend', {}, q.t), el('div', { class: 'chips' }, q.o.map(o => {
    const b = el('button', { class: 'chip', type: 'button', on: { click: () => { a[q.k] = o; sync(); } } }, o);
    chips.push([b, q.k, o]); return b;
  }))));
  sync();
  return el('section', { class: 'more' }, el('h2', {}, m.name), el('p', { class: 'lead' }, m.lead), qs,
    el('div', { class: 'memo' }, el('h2', {}, `${m.name}頼み文`), paper,
      copyBtn(`${m.name}頼み文をコピー`, () => parts().map(x => x[0]).join(''), 'main', () => countEvent('muse-copy-' + key, 'Muse活用帳：' + u.name + '（' + m.name + '）'))));
}
function useOne(id) {
  const u = USES.find(x => x.id === id); if (!u) return null;
  const a = ans[id] = ans[id] || Object.fromEntries(u.q.map(q => [q.k, q.m ? q.d.map(i => q.o[i]) : q.o[q.d]]));
  const paper = el('div', { class: 'long' });
  const parts = () => {
    const m = u.make(a), out = [[m.intro + '\n\n']];
    m.lines.filter(Boolean).forEach(l => { out.push(['・' + l[0]]); if (l.length > 1) { out.push([l[1], 1]); out.push([l[2] || '']); } out.push(['\n']); });
    if (m.build) { out.push(['\n【進め方】\n']); BUILD.forEach(b => out.push([`・${b}\n`])); }
    else out.push(['・わからないことは想像で決めず、質問してください。\n']);
    return out;
  };
  const text = () => parts().map(x => x[0]).join('').trim();
  const sync = () => {
    const n = needs(u, a);
    link.className = 'link-box ' + (n.length ? 'must' : 'none');
    link.replaceChildren(...(n.length ? [el('p', {}, plug(), el('b', {}, '先に連携が必要です')), el('ul', {}, n.map(x => el('li', {}, el('a', { href: '#connect-' + x }, `${svcName(x)}の注意点`))))] : [el('p', {}, el('b', {}, '連携なしで使えます'))]));
    paper.replaceChildren(...parts().map(([t, f]) => f ? el('mark', {}, t) : t));
    qs.querySelectorAll('button[data-k]').forEach(b => { const v = a[b.dataset.k]; b.setAttribute('aria-pressed', [v].flat().includes(b.dataset.o)); });
  };
  const link = el('div', { role: 'status' });
  const qs = el('div', { class: 'qs' }, u.q.map(q => el('fieldset', {}, el('legend', {}, q.t, q.m ? el('small', {}, 'いくつでも') : null),
    el('div', { class: 'chips' }, q.o.map(o => el('button', { class: 'chip', type: 'button', 'data-k': q.k, 'data-o': o, on: { click: () => {
      if (q.m) a[q.k] = q.o.filter(x => x === o ? !a[q.k].includes(o) : a[q.k].includes(x)); else a[q.k] = o;
      sync();
    } } }, o, u.opt && u.opt[o] ? [plug(), el('span', { class: 'sr' }, '（連携が必要）')] : null))))));
  const res = [
    h1(u.name), el('p', { class: 'lead' }, u.desc, '。'),
    el('p', { class: 'tags' }, connTag(u), costTag(u), u.need ? el('i', { class: 'cost' }, '必要：' + u.need) : null),
    u.warn ? el('p', { class: 'warn' }, u.warn) : null,
    u.more ? el('p', {}, el('button', { class: 'text-btn jump', type: 'button', on: { click: () => app.querySelector('.more').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) } }, `もう作った人は「${u.more.name}」へ`)) : null,
    qs,
    link,
    el('section', { class: 'memo' }, el('h2', {}, 'できた頼み文'), paper),
    el('p', { class: 'note' }, 'Museの答えは毎回少し変わります。足りない所は、そのまま伝えて直してもらってください。'),
    u.next ? el('p', { class: 'note' }, u.next) : null,
    u.more ? moreBox(u) : null,
    el('div', { class: 'foot' }, btn('一覧へ', () => go('use')), copyBtn(u.more ? '最初の文をコピー' : '頼み文をコピー', text, 'main blue', () => countEvent('muse-copy-' + id, 'Muse活用帳：' + u.name)))
  ];
  sync();
  return res;
}
render();
