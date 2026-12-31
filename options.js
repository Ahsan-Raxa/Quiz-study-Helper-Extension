const ids = ['apiUrl', 'apiKey', 'model'];
const $ = id => document.getElementById(id);
chrome.storage.local.get(ids).then(v => ids.forEach(i => $(i).value = v[i] || ''));
$('save').onclick = async () => {
  try {
    const url = new URL($('apiUrl').value.trim());
    const ok = await chrome.permissions.request({ origins: [`${url.protocol}//${url.hostname}/*`] });
    if (!ok) return $('status').textContent = 'Allow access to the API address to continue.';
    await chrome.storage.local.set(Object.fromEntries(ids.map(i => [i, $(i).value.trim()])));
    $('status').textContent = 'Settings saved.';
  } catch { $('status').textContent = 'Enter a full API URL starting with https://'; }
};
