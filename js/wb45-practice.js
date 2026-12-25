import first from './wb45-u1.js';
import second from './wb45-u4.js';
import third from './wb45-u7.js';
import last from './wb45-u10.js';
import { wrapEnglish, wrapSmart } from './b45-lookup.js';
import text1 from './wb45-text1.js';
import text4 from './wb45-text4.js';
import text7 from './wb45-text7.js';
import text10 from './wb45-text10.js';

export const lessons = { ...text1, ...text4, ...text7, ...text10 };

export const exercises = { ...first, ...second, ...third, ...last };
const normalize = s => s.normalize('NFC').trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');

export function gradeAnswer(key, value) {
  if (key === '?') return 'manual';
  const input = normalize(value);
  if (!input) return 'blank';
  const correct = key.split('/').some(option => {
    if (!option.includes('~')) return input === normalize(option);
    const required = option.split('~').map(normalize).sort();
    const given = input.split(/[,;]/).map(normalize).sort();
    return required.length === given.length && required.every((v,i) => given[i] === v);
  });
  return correct ? 'correct' : 'wrong';
}

function element(tag, parent, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}

function english(parent, value, tag = 'p') {
  const node = element(tag, parent);
  node.className = 'wb-en';
  node.lang = 'en';
  node.innerHTML = wrapEnglish(value);
  return node;
}

function reading(parent, text) {
  const article = element('article', parent);
  article.className = 'wb-reading';
  const lines = text.split(/\n+/).filter(Boolean);
  for (const [i, line] of lines.entries())
    english(article, line, !i && line.length < 90 ? 'h4' : 'p');
}

function splitMaterialRuns(parts) {
  const isMaterialItem = x => Boolean(x?.passage || x?.figure || (typeof x === 'string' && x.length >= 220));
  // Group consecutive non-exercise items; a run is "material" if it has a passage, figure, or ≥ 220 chars total.
  const runs = [];
  let cur = null;
  parts.forEach((part, position) => {
    if (Array.isArray(part)) { cur = null; runs.push({ kind: 'ex', part, position }); return; }
    if (!cur) { cur = { kind: 'run', items: [] }; runs.push(cur); }
    cur.items.push({ part, position });
  });
  let pageHead = null;
  const material = [];
  const tasks = [];
  for (const [rIdx, r] of runs.entries()) {
    if (r.kind === 'ex') { tasks.push(r); continue; }
    const items = r.items.slice();
    // Keep a leading Unit/Skill banner at the top of the page when followed by more items
    if (rIdx === 0 && typeof items[0].part === 'string' && items[0].part.length < 120 && !isMaterialItem(items[0].part)) {
      pageHead = items.shift();
      if (!items.length) continue;
    }
    const chars = items.reduce((s, it) => s + (typeof it.part === 'string' ? it.part.length : 0), 0);
    const isMat = items.some(it => isMaterialItem(it.part)) || chars >= 220;
    if (isMat) material.push(...items);
    else tasks.push(...items.map(it => ({ kind: 'heading', ...it })));
  }
  return { pageHead, material, tasks };
}

export function mountPractice(root, page, keyPages) {
  root.replaceChildren();
  delete root.dataset.wbView;
  const groups = exercises[page];
  const fields = [];
  const prefix = 'b45.answers.v1.' + page + '.';
  const warning = element('div', root);
  warning.setAttribute('role', 'alert');
  const storageError = () => { warning.textContent = 'Không lưu được trên máy. Sao chép câu trả lời trước khi rời trang.'; };
  const topbar = element('div', root);
  topbar.className = 'wb-topbar';
  const summary = element('div', topbar);
  summary.setAttribute('role', 'status');
  const actions = element('div', topbar);
  actions.className = 'wb-top-actions';
  const button = element('button', actions, 'Chấm bài');
  button.className = 'btn primary';
  const review = element('button', actions, 'Xem câu cần sửa');
  review.className = 'btn';
  review.hidden = true;
  let checked = false;
  function progress() {
    const auto = fields.filter(f => f.key !== '?');
    const done = auto.filter(f => f.input.value.trim()).length;
    const right = auto.filter(f => gradeAnswer(f.key, f.input.value) === 'correct').length;
    summary.textContent = (checked ? 'Đúng ' + right + '/' + auto.length + ' · Sai ' + (done-right)
      : 'Đã điền ' + done + '/' + auto.length) + ' · Trống ' + (auto.length-done) +
      ' · Tự đối chiếu ' + (fields.length-auto.length);
  }
  const { pageHead, material, tasks } = splitMaterialRuns(lessons[page]);
  const hasSplit = material.length > 0;
  root.classList.toggle('wb-has-split', hasSplit);
  if (pageHead) {
    const head = element('div', root);
    head.className = 'wb-page-head';
    reading(head, pageHead.part);
  }
  let readHost = root, taskHost = root;
  if (hasSplit) {
    root.dataset.wbView = 'both';
    const hasText = material.some(it => it.part?.passage || (typeof it.part === 'string' && it.part.length >= 160));
    const readLabel = hasText ? '📖 Bài đọc' : '🖼️ Hình & Tài liệu';
    const tabs = element('div', root);
    tabs.className = 'wb-view-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Chế độ xem Workbook');
    const modes = [
      ['both', '📑 Đọc + Làm bài'],
      ['read', readLabel],
      ['tasks', '✏️ Câu hỏi (' + groups.length + ')'],
    ];
    const tabEls = modes.map(([mode, label]) => {
      const tab = element('span', tabs, label);
      tab.className = 'wb-vtab';
      tab.setAttribute('role', 'tab');
      tab.tabIndex = 0;
      tab.dataset.mode = mode;
      tab.setAttribute('aria-selected', String(mode === 'both'));
      const activate = () => {
        root.dataset.wbView = mode;
        tabEls.forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
      };
      tab.onclick = activate;
      tab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } };
      return tab;
    });
    const split = element('div', root);
    split.className = 'wb-split';
    readHost = element('section', split);
    readHost.className = 'wb-pane-read';
    readHost.setAttribute('aria-label', 'Tài liệu đọc và hình minh họa');
    const badge = element('div', readHost, readLabel);
    badge.className = 'wb-pane-badge';
    taskHost = element('section', split);
    taskHost.className = 'wb-pane-tasks';
    taskHost.setAttribute('aria-label', 'Câu hỏi và phiếu làm bài');
  }
  for (const { part, position } of material) {
    if (typeof part === 'string') { reading(readHost, part); continue; }
    if (part.passage) { reading(readHost, part.passage.join('\n')); continue; }
    if (part.figure) {
      const fig = element('figure', readHost);
      const image = element('img', fig);
      image.src = './assets/workbook45/figures/' + page + '-' + position + '.webp';
      image.alt = part.alt;
      image.loading = 'lazy';
      english(fig, part.alt, 'figcaption');
    }
  }
  for (const item of tasks) {
    if (item.kind === 'heading') { reading(taskHost, item.part); continue; }
    const [index, prompts, instruction] = item.part;
    const [title, answers, note, labels] = groups[index];
    const block = element('fieldset', taskHost);
    element('legend', block, title);
    if (instruction) english(block, instruction);
    if (note) element('p', block, note).className = 'small';
    const grid = element('div', block);
    const keys = answers.split('|');
    const names = labels?.split('|');
    let choices = keys.every(k => /^(Yes|No|Not Given|True|False)$/i.test(k)) && keys.length > 1
      ? (keys.some(k => /^(True|False)$/i.test(k)) ? ['True','False'] : ['Yes','No']) : null;
    if (choices && /not given/i.test(answers + note)) choices.push('Not Given');
    const range = note?.match(/\b([aA])[–-]([b-kB-K])\b/);
    if (range && keys.every(k => /^[a-k]$/i.test(k))) {
      const letters = 'ABCDEFGHIJK'.slice(0, range[2].toUpperCase().charCodeAt(0)-64);
      if (keys.every(k => letters.includes(k.toUpperCase()))) choices = [...letters];
    }
    if (keys.every(k => k === 'for' || k === 'since')) choices = ['for','since'];
    if (answers.includes('~')) element('p', block, 'Ô nhiều ý cần đủ các ý, cách nhau bằng dấu phẩy. Thứ tự tùy ý.').className = 'small';
    keys.forEach((key, i) => {
      const label = element('div', grid);
      label.className = 'wb-question';
      const manual = key === '?';
      const prompt = prompts[i];
      const text = prompt?.q ?? prompt ?? '';
      const caption = element('label', label);
      const name = names?.[i] ?? String(i+1);
      caption.innerHTML = 'Câu ' + wrapSmart(name) + (manual ? ' · Tự đối chiếu' : '');
      const options = prompt?.options;
      const values = options && !key.includes('~') ? options.map((_,j) => String.fromCharCode(65+j)) : choices;
      const input = document.createElement(manual ? 'textarea' : values ? 'select' : 'input');
      input.id = 'wb-' + page + '-' + index + '-' + i;
      caption.htmlFor = input.id;
      if (values) input.append(new Option('Chọn…',''), ...values.map(v => new Option(v,v)));
      const line = element('div', label);
      line.id = input.id + '-text';
      input.setAttribute('aria-describedby', line.id);
      if (text.includes('___') && text.split('___').length === 2 && !manual && !options) {
        const [before,after] = text.split('___');
        english(line, before, 'span');
        input.className = 'wb-gap';
        line.append(input);
        english(line, after, 'span');
      } else {
        if (text) english(line, text);
        if (options) options.forEach(option => english(line, option));
        label.append(input);
      }
      if (manual) input.rows = 4;
      if (key.includes('~')) input.placeholder = 'Cách nhau bằng dấu phẩy';
      input.autocomplete = 'off';
      input.spellcheck = false;
      const feedback = element('small', label);
      if (manual) {
        const counter = element('small', label);
        const count = () => { counter.textContent = (input.value.match(/\S+/g) || []).length + ' từ'; };
        input.addEventListener('input', count);
        queueMicrotask(count);
      }
      const id = prefix + index + '.' + i;
      try {
        const saved = localStorage.getItem(id) ?? '';
        input.value = values?.find(v => normalize(v) === normalize(saved)) ?? saved;
      } catch { storageError(); }
      fields.push({ input, key, feedback });
      input.oninput = () => {
        try { localStorage.setItem(id, input.value); } catch { storageError(); }
        if (checked) {
          checked = false;
          fields.forEach(f => { f.feedback.textContent = ''; f.input.removeAttribute('aria-invalid'); });
        }
        progress();
      };
    });
  }
  element('p', taskHost, 'Mỗi ô 1 điểm. Giữ đúng chính tả, dấu câu và dạng từ. Câu tự đối chiếu không tính điểm.').className = 'small muted';
  const result = element('p', taskHost);
  result.setAttribute('role', 'status');
  review.onclick = () => {
    if (root.dataset.wbView === 'read') {
      root.dataset.wbView = 'both';
      root.querySelectorAll('.wb-vtab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === 'both')));
    }
    root.querySelector('[aria-invalid=true]')?.focus();
  };
  root.oninput = () => { result.textContent = ''; review.hidden = true; };
  button.onclick = () => {
    checked = true;
    for (const {input,key,feedback} of fields) {
      const state = gradeAnswer(key, input.value);
      input.setAttribute('aria-invalid', String(state === 'wrong' || state === 'blank'));
      const expected = key.replaceAll('~', ', ').replaceAll('/', ' hoặc ');
      feedback.textContent = state === 'manual' ? 'Mở Đáp án để tự đối chiếu' :
        state === 'correct' ? '✓ Đúng' : (state === 'blank' ? 'Bỏ trống' : 'Sai') + ' · Đáp án: ';
      if (state === 'wrong' || state === 'blank') english(feedback, expected, 'span');
    }
    progress();
    review.hidden = !root.querySelector('[aria-invalid=true]');
    result.textContent = summary.textContent + '. Xem lại từng câu phía trên. Đáp án sách trang ' + keyPages.join('–') + '.';
  };
  progress();
}
