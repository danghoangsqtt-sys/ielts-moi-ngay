import { mountPractice, exercises } from './wb45-practice.js';
import { wrapEnglish } from './b45-lookup.js';
import { scriptsByTrack, keysByUnit } from './wb45-reference.js';
// Printed page numbers. Adjacent units share some script and key pages.
const scripts = [[66,67],[67,68],[68],[68,69],[70],[70,71],[71,72],[72,73],[73],[74]];
const keys = [[75],[75,76],[76,77],[77,78],[78,79],[79,80],[80],[80,81],[82],[82,83]];
export const tracks = [
  ['02','03','04'], ['05','06','07'], ['08','09'], ['10','11'], ['12','13'],
  ['14','15'], ['16','17'], ['18','19'], ['20','21'], ['22','23'],
];
// First exercise page by skill, in the order of the shortcut buttons.
export const starts = [
  [6,8,8,10,10,11], [12,14,15,15,16,17], [18,20,21,23,22,23],
  [25,26,24,27,28,29], [30,32,33,35,34,35], [36,38,39,40,39,41],
  [44,42,43,47,45,47], [48,50,49,52,51,53], [55,54,57,59,58,57],
  [60,62,63,65,64],
];
const skills = ['Reading','Listening','Vocabulary','Grammar','Writing','Spelling'];

export function workbookPages(num) {
  return [Array.from({ length: 6 }, (_, i) => num * 6 + i), scripts[num-1], keys[num-1]];
}

export function mountWorkbook(root, num) {
  const groups = workbookPages(num);
  const list = tracks[num-1];
  root.innerHTML = `
    <div class="row"><h3 class="grow">Workbook · Unit ${num}</h3>
    <button class="btn" data-size="-1" aria-label="Giảm cỡ chữ">A−</button>
    <button class="btn" data-size="1" aria-label="Tăng cỡ chữ">A+</button></div>
    <p class="muted small">Chạm vào từ tiếng Anh để tra nghĩa. Làm bài trực tiếp dưới từng câu hỏi.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">
      ${starts[num-1].map((p,i) => `<button class="btn" data-page="${p}" data-skill="${skills[i]}">${skills[i]}</button>`).join('')}
    </div>
    <div class="row" style="flex-wrap:wrap;gap:8px">
      <select aria-label="Phần Workbook" style="font:inherit;padding:8px">
        <option>Bài tập</option><option>Lời thoại</option><option>Đáp án</option>
      </select>
      <button class="btn" data-prev aria-label="Trang trước">←</button>
      <select aria-label="Phần học" style="font:inherit;padding:8px;min-width:0;flex:1"></select>
      <button class="btn" data-next aria-label="Trang sau">→</button>
    </div>
    <details style="margin:12px 0">
      <summary>Listening · Track ${list[0]}–${list.at(-1)}</summary>
      <select aria-label="Bản ghi Workbook" style="font:inherit;padding:8px;margin:8px 0">
        ${list.map(id => `<option value="${id}">Track ${id}${id === '23' ? ' · Grammar tr. 65' : ''}</option>`).join('')}
        ${num === 1 ? '<option value="01">Track 01 · Giới thiệu</option>' : ''}
      </select>
      <audio controls preload="none" style="width:100%"></audio>
      <div role="alert"></div>
    </details>
    <article class="wb-reference" hidden></article>
    <div class="wb-practice"></div>
    <details class="wb-notes" style="margin-top:14px">
      <summary><strong>Ghi chú</strong></summary>
      <textarea rows="4" style="width:100%;box-sizing:border-box;font:inherit;margin-top:8px" placeholder="Ghi chú từ mới hoặc nháp câu trả lời…"></textarea>
      <small role="status"></small>
    </details>`;
  const [section, page] = root.querySelectorAll('select');
  const reference = root.querySelector('.wb-reference');
  const practice = root.querySelector('.wb-practice');
  const recording = root.querySelector('details select');
  let size = 18;
  try { size = Math.max(16, Math.min(28, Number(localStorage.getItem('b45.font')) || 18)); } catch {}
  root.style.setProperty('--wb-size', size + 'px');
  root.querySelectorAll('[data-size]').forEach(btn => btn.onclick = () => {
    size = Math.max(16, Math.min(28, size + 2 * Number(btn.dataset.size)));
    root.style.setProperty('--wb-size', size + 'px');
    try { localStorage.setItem('b45.font', String(size)); } catch {}
  });
  const draft = root.querySelector('textarea');
  const status = root.querySelector('small');
  const prev = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  let task = groups[0][0];
  const storageKey = () => 'b45.workbook.page.' + task;
  function show() {
    const p = Number(page.value);
    prev.disabled = page.selectedIndex === 0;
    next.disabled = page.selectedIndex === page.length - 1;
    reference.hidden = section.selectedIndex === 0;
    practice.hidden = !reference.hidden;
    page.hidden = prev.hidden = next.hidden = section.selectedIndex === 2;
    if (section.selectedIndex === 1) {
      const id = page.value;
      if (recording.value !== id) { recording.value = id; recording.onchange(); }
      root.querySelector('details').open = true;
      reference.innerHTML = wrapEnglish(scriptsByTrack[id]);
      return;
    }
    if (section.selectedIndex === 2) {
      reference.innerHTML = wrapEnglish(keysByUnit[num]);
      return;
    }
    task = p;
    mountPractice(practice, task, groups[2]);
    root.querySelector('strong').textContent = 'Ghi chú · trang ' + task;
    draft.value = '';
    try {
      draft.value = localStorage.getItem(storageKey()) || '';
      status.textContent = 'Phiếu trả lời và ghi chú tự lưu trên trình duyệt này.';
    } catch { status.textContent = 'Trình duyệt đang chặn lưu bài.'; }
  }
  draft.oninput = () => {
    try {
      localStorage.setItem(storageKey(), draft.value);
      status.textContent = 'Đã lưu trên trình duyệt này.';
    } catch { status.textContent = 'Không lưu được. Hãy sao chép bài trước khi đổi trang.'; }
  };
  section.onchange = () => {
    if (section.selectedIndex === 1) {
      page.replaceChildren(...list.map(id => new Option('Track ' + id, id)));
      page.value = list.includes(recording.value) ? recording.value : list[0];
    } else if (!section.selectedIndex) {
      page.replaceChildren(...groups[0].map(p => {
        const names = [...new Set(exercises[p].map(([name]) => name.split(' · ')[0]))];
        return new Option(names.join(' / ') + ' · tr. ' + p, p);
      }));
      page.value = String(task);
    }
    show();
  };
  page.onchange = show;
  root.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => {
      task = Number(button.dataset.page);
      if (button.dataset.skill === 'Listening') root.querySelector('details').open = true;
      section.selectedIndex = 0;
      section.onchange();
      const target = [...practice.querySelectorAll('legend')].find(el => el.textContent.toLowerCase().includes(button.dataset.skill.toLowerCase()));
      if (target && button.dataset.skill !== 'Reading' && button.dataset.skill !== 'Listening')
        target.scrollIntoView({ block:'center' });
    };
  });
  prev.onclick = () => { page.selectedIndex--; show(); };
  next.onclick = () => { page.selectedIndex++; show(); };
  const audio = root.querySelector('audio');
  const error = root.querySelector('[role="alert"]');
  audio.onerror = () => { error.textContent = 'Không tải được bản ghi. Kiểm tra kết nối và thử lại.'; };
  recording.onchange = () => {
    audio.pause();
    error.textContent = '';
    audio.src = './assets/audio/band45/workbook/' + recording.value + '.mp3';
    if (section.selectedIndex === 1) {
      if (recording.value === '01') { section.selectedIndex = 0; section.onchange(); }
      else { page.value = recording.value; show(); }
    }
  };
  recording.onchange();
  section.onchange();
}
