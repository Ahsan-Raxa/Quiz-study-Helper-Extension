const $ = id => document.getElementById(id);
let saved = [], show = false, armed = false;

function render() {
  $('list').textContent = saved.length ? '' : 'Nothing saved yet. Open a quiz and choose "Save questions".';
  saved.forEach((q, i) => {
    const div = document.createElement('div');
    div.className = 'q';
    div.append(`${i + 1}. ${q.question}\n`);
    q.options.forEach(o => {
      const s = document.createElement('div');
      s.textContent = '○ ' + o;
      if (show && o === q.answer) s.className = 'ans';
      div.append(s);
    });
    $('list').append(div);
  });
}

chrome.storage.local.get('saved').then(v => { saved = v.saved || []; render(); });
$('reveal').onclick = () => { show = !show; $('reveal').textContent = show ? 'Hide answers' : 'Show answers'; render(); };
$('export').onclick = () => {
  const text = saved.map((q, i) => `${i + 1}. ${q.question}\n${q.options.map(o => '- ' + o).join('\n')}\nAI answer: ${q.answer || 'not asked'}`).join('\n\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = 'saved-questions.txt';
  a.click();
};
$('clear').onclick = async () => {
  if (!armed) { armed = true; return $('clear').textContent = 'Click again to delete all'; }
  saved = []; armed = false; $('clear').textContent = 'Delete all';
  await chrome.storage.local.set({ saved });
  render();
};
