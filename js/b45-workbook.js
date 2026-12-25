import { mountPractice } from './wb45-practice.js';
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
    <h3>Workbook · Unit ${num}</h3>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">
      ${starts[num-1].map((p,i) => `<button class="btn" data-page="${p}">${skills[i]} · ${p}</button>`).join('')}
    </div>
    <div class="row" style="flex-wrap:wrap;gap:8px">
      <select aria-label="Phần Workbook" style="font:inherit;padding:8px">
        <option>Bài tập</option><option>Lời thoại</option><option>Đáp án</option>
      </select>
      <button class="btn" data-prev aria-label="Trang trước">←</button>
      <select aria-label="Trang sách" style="font:inherit;padding:8px"></select>
      <button class="btn" data-next aria-label="Trang sau">→</button>
      <button class="btn" data-zoom>Phóng to</button>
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
    <div class="wb-layout">
    <div class="wb-sheet" style="overflow:auto;max-height:70vh" tabindex="0" aria-label="Nội dung trang sách">
      <img style="display:block;width:100%;max-width:none">
    </div>
    <div class="wb-practice"></div>
    </div>
    <label style="display:block;margin-top:12px"><strong></strong>
      <textarea rows="5" style="width:100%;box-sizing:border-box;font:inherit" placeholder="Ghi số câu và câu trả lời…"></textarea>
    </label>
    <small role="status"></small>`;
  const [section, page] = root.querySelectorAll('select');
  const img = root.querySelector('img');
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
    img.parentElement.scrollTop = img.parentElement.scrollLeft = 0;
    img.alt = section.value + ' · Unit ' + num + ' · trang ' + p;
    img.onerror = () => { img.alt = 'Không tải được trang ' + p + '. Kiểm tra kết nối và mở lại trang.'; };
    img.src = './assets/workbook45/' + p + '.webp';
    if (section.selectedIndex !== 0) return;
    task = p;
    mountPractice(root.querySelector('.wb-practice'), task, groups[2]);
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
    page.replaceChildren(...groups[section.selectedIndex].map(p => new Option('Trang ' + p, p)));
    if (!section.selectedIndex) page.value = String(task);
    show();
  };
  page.onchange = show;
  root.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => {
      task = Number(button.dataset.page);
      if (task === starts[num-1][1]) root.querySelector('details').open = true;
      section.selectedIndex = 0;
      section.onchange();
    };
  });
  prev.onclick = () => { page.selectedIndex--; show(); };
  next.onclick = () => { page.selectedIndex++; show(); };
  root.querySelector('[data-zoom]').onclick = e => {
    const zoom = img.style.width === '100%';
    img.style.width = zoom ? 'max(150%, 1050px)' : '100%';
    e.currentTarget.textContent = zoom ? 'Thu nhỏ' : 'Phóng to';
  };
  const audio = root.querySelector('audio');
  const recording = root.querySelector('details select');
  const error = root.querySelector('[role="alert"]');
  audio.onerror = () => { error.textContent = 'Không tải được bản ghi. Kiểm tra kết nối và thử lại.'; };
  recording.onchange = () => {
    audio.pause();
    error.textContent = '';
    audio.src = './assets/audio/band45/workbook/' + recording.value + '.mp3';
  };
  recording.onchange();
  section.onchange();
}
