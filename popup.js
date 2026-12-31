const $ = id => document.getElementById(id);
const say = t => $('status').textContent = t;

async function inPage(func, args = []) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
  return r.result;
}

// Runs inside the quiz page: finds radio/checkbox groups and their labels.
function readQuiz() {
  const groups = new Map();
  document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach((el, i) => {
    const key = el.name || 'single' + i;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  });
  const out = [];
  for (const inputs of groups.values()) {
    if (inputs.length < 2) continue;
    const boxes = inputs.map(el => el.labels?.[0] || el.closest('tr,li') || el.parentElement);
    let box = boxes[0];
    while (box.parentElement && !boxes.every(b => box.contains(b))) box = box.parentElement;
    const options = boxes.map(b => b.innerText.trim());
    const rest = () => options.reduce((t, o) => t.replace(o, ''), box.innerText).trim();
    while (rest().length < 15 && box.parentElement && box !== document.body) box = box.parentElement;
    const id = out.length;
    boxes.forEach((b, n) => b.dataset.qsh = id + '-' + n);
    out.push({ question: rest().slice(0, 2000), options });
  }
  return out;
}

function mark(answers) {
  document.querySelectorAll('[data-qsh]').forEach(e => e.style.outline = e.style.background = '');
  answers.forEach((n, q) => {
    const el = document.querySelector(`[data-qsh="${q}-${n}"]`);
    if (el) { el.style.background = '#fff3a3'; el.style.outline = '2px solid #b58900'; }
  });
}

async function run(withAI) {
  try {
    say('Reading page…');
    const quiz = await inPage(readQuiz);
    if (!quiz.length) return say('No multiple-choice questions found on this page.');
    let answers = [];
    if (withAI) {
      const { apiUrl } = await chrome.storage.local.get('apiUrl');
      if (!apiUrl) return say('Add your API details in Settings first.');
      say('Asking your AI model…');
      const res = await chrome.runtime.sendMessage({ quiz });
      if (res.error) return say(res.error);
      answers = res.answers;
      await inPage(mark, [answers]);
      say('Highlighted. AI can be wrong, so check each answer.');
    }
    const { saved = [] } = await chrome.storage.local.get('saved');
    quiz.forEach((q, i) => {
      const old = saved.find(s => s.question === q.question);
      const answer = q.options[answers[i]];
      if (old) { if (answer) old.answer = answer; }
      else if (!withAI) saved.push(q);
    });
    await chrome.storage.local.set({ saved });
    if (!withAI) say(`Saved ${quiz.length} question(s).`);
  } catch (e) { say('Could not do that: ' + e.message); }
}

$('ask').onclick = () => run(true);
$('save').onclick = () => run(false);
$('saved').onclick = () => chrome.tabs.create({ url: 'saved.html' });
$('settings').onclick = () => chrome.runtime.openOptionsPage();
