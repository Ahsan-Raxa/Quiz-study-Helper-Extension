chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  ask(msg.quiz).then(answers => reply({ answers }), e => reply({ error: e.message }));
  return true;
});

async function ask(quiz) {
  const { apiUrl, apiKey, model } = await chrome.storage.local.get(['apiUrl', 'apiKey', 'model']);
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
    body: JSON.stringify({ model, messages: [
      { role: 'system', content: 'Solve each multiple-choice question. Reply only with a JSON array holding, per question, the zero-based index of the correct option, or -1 if unsure.' },
      { role: 'user', content: JSON.stringify(quiz) }
    ] })
  });
  if (!res.ok) throw new Error('API error ' + res.status + '. Check your key, URL and model.');
  const text = (await res.json()).choices[0].message.content;
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('The model did not return a readable answer. Try again.');
  return JSON.parse(match[0]);
}
