import first from './wb45-u1.js';
import second from './wb45-u4.js';
import third from './wb45-u7.js';
import last from './wb45-u10.js';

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

export function mountPractice(root, page, keyPages) {
  root.replaceChildren();
  const groups = exercises[page];
  const fields = [];
  const prefix = 'b45.answers.v1.' + page + '.';
  const warning = element('div', root);
  warning.setAttribute('role', 'alert');
  const storageError = () => { warning.textContent = 'Không lưu được trên máy. Sao chép câu trả lời trước khi rời trang.'; };
  element('h3', root, 'Phiếu trả lời · Trang ' + page);
  element('p', root, 'Mỗi ô 1 điểm. Bỏ qua hoa thường và khoảng trắng thừa. Giữ đúng chính tả, dấu câu và dạng từ. Câu tự đối chiếu không tính điểm.').className = 'small muted';
  const summary = element('div', root);
  summary.setAttribute('role', 'status');
  let checked = false;
  function progress() {
    const auto = fields.filter(f => f.key !== '?');
    const done = auto.filter(f => f.input.value.trim()).length;
    const right = auto.filter(f => gradeAnswer(f.key, f.input.value) === 'correct').length;
    summary.textContent = (checked ? 'Đúng ' + right + '/' + auto.length + ' · Sai ' + (done-right)
      : 'Đã điền ' + done + '/' + auto.length) + ' · Trống ' + (auto.length-done) +
      ' · Tự đối chiếu ' + (fields.length-auto.length);
  }
  for (const [index,[title, answers, note, labels]] of groups.entries()) {
    const block = element('fieldset', root);
    element('legend', block, title);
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
      const label = element('label', grid);
      const manual = key === '?';
      if (manual) label.className = 'wb-open';
      element('span', label, 'Câu ' + (names?.[i] ?? i+1) + (manual ? ' · Tự đối chiếu' : ''));
      const input = element(manual ? 'textarea' : choices ? 'select' : 'input', label);
      if (choices) input.append(new Option('Chọn…',''), ...choices.map(v => new Option(v,v)));
      if (manual) input.rows = 4;
      if (key.includes('~')) input.placeholder = 'Cách nhau bằng dấu phẩy';
      input.autocomplete = 'off';
      input.spellcheck = false;
      const feedback = element('small', label);
      const id = prefix + index + '.' + i;
      try {
        const saved = localStorage.getItem(id) ?? '';
        input.value = choices?.find(v => normalize(v) === normalize(saved)) ?? saved;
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
  const button = element('button', root, 'Chấm bài trang ' + page);
  button.className = 'btn primary';
  const result = element('p', root);
  result.setAttribute('role', 'status');
  const review = element('button', root, 'Xem câu cần sửa đầu tiên');
  review.className = 'btn';
  review.hidden = true;
  review.onclick = () => root.querySelector('[aria-invalid=true]')?.focus();
  root.oninput = () => { result.textContent = ''; review.hidden = true; };
  button.onclick = () => {
    checked = true;
    for (const {input,key,feedback} of fields) {
      const state = gradeAnswer(key, input.value);
      input.setAttribute('aria-invalid', String(state === 'wrong' || state === 'blank'));
      const expected = key.replaceAll('~', ', ').replaceAll('/', ' hoặc ');
      feedback.textContent = state === 'manual' ? 'Tự đối chiếu với sách' :
        state === 'correct' ? '✓ Đúng' : (state === 'blank' ? 'Bỏ trống' : 'Sai') + ' · Đáp án: ' + expected;
    }
    progress();
    review.hidden = !root.querySelector('[aria-invalid=true]');
    result.textContent = summary.textContent + '. Xem lại từng câu phía trên. Đáp án sách trang ' + keyPages.join('–') + '.';
  };
  progress();
}
