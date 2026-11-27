'use strict';
const defaults = {enabled:true, paused:false, platforms:true};
async function init() {
  const settings = await chrome.storage.local.get(defaults);
  for (const key of Object.keys(defaults)) {
    const input = document.getElementById(key);
    input.checked = settings[key];
    input.addEventListener('change', async () => {
      await chrome.storage.local.set({[key]:input.checked});
      document.getElementById('status').textContent = 'Сохранено. Настройка применяется во всех вкладках.';
    });
  }
  for (const action of ['ball','wake']) document.getElementById(action).addEventListener('click', async () => {
    const status = document.getElementById('status');
    try {
      const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
      const {enabled} = await chrome.storage.local.get({enabled:true});
      if (!enabled) { status.textContent = 'Сначала включите «Показывать на сайтах».'; return; }
      await chrome.storage.local.set({paused:false});
      await chrome.tabs.sendMessage(tab.id,{action});
      document.getElementById('paused').checked=false;
      status.textContent = action === 'ball' ? 'Магический шар уже на странице.' : 'Персонаж просыпается.';
    } catch {
      status.textContent = 'Обновите вкладку после установки. На служебных страницах браузера расширения недоступны.';
    }
  });
}
init().catch(error => { document.getElementById('status').textContent=error.message; });
