'use strict';
const status = document.getElementById('status');
const selector = document.getElementById('character');
const removeButton = document.getElementById('remove-character');
const importForm = document.getElementById('character-import');
const {prefix,selectionKey,bundled} = CompanionCharacters;
let menuRequest = 0;

async function refreshCharacters() {
  const request = ++menuRequest;
  const stored = await chrome.storage.local.get(null);
  if (request !== menuRequest) return;
  const characters = Object.entries(stored).filter(([id]) => id.startsWith(prefix));
  const choices = new Map([...bundled, ...characters]);
  selector.replaceChildren(new Option('Мора', ''),
    ...Array.from(choices, ([id, record]) => new Option(record.name, id)));
  const current = choices.has(stored[selectionKey]) ? stored[selectionKey] : '';
  selector.value = current;
  removeButton.hidden = !current.startsWith(prefix);
  const name = choices.get(current)?.name ?? 'Мора';
  const canvas = document.getElementById('portrait');
  canvas.setAttribute('aria-label', 'Портрет персонажа ' + name);
  canvas.width = canvas.height = VioletSorceressSprites.canvasSize;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (current) {
    const art = await (bundled.has(current)
      ? CompanionCharacters.openBundled(current) : CompanionCharacters.open(stored[current]));
    try { if (request === menuRequest) art.draw(ctx, 8); }
    finally { art.close(); }
  } else {
    const image = new Image();
    image.src = chrome.runtime.getURL(VioletSorceressSprites.file);
    await image.decode();
    if (request === menuRequest) VioletSorceressSprites.draw(ctx, image, 8);
  }
}

function showError(error) {
  status.textContent = error.message;
}

async function initCharacters() {
  selector.addEventListener('change', async () => {
    try { await chrome.storage.local.set({[selectionKey]:selector.value}); }
    catch (error) { showError(error); }
  });
  removeButton.addEventListener('click', async () => {
    const id = selector.value;
    if (!id.startsWith(prefix)) return;
    try {
      await chrome.storage.local.set({[selectionKey]:''});
      await chrome.storage.local.remove(id);
      status.textContent = 'Персонаж удалён. Выбрана Мора.';
    } catch (error) { showError(error); }
  });
  importForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = importForm.querySelector('button[type=submit]');
    const name = document.getElementById('import-name').value.trim();
    const file = document.getElementById('import-png').files[0];
    if (!name || !file) { status.textContent = 'Укажите имя и выберите PNG.'; return; }
    submit.disabled = true;
    try {
      const record = await CompanionCharacters.importPng(file, name);
      const id = prefix + crypto.randomUUID();
      await chrome.storage.local.set({[id]:record,[selectionKey]:id});
      importForm.reset();
      status.textContent = `Добавлен персонаж «${name}».`;
    } catch (error) {
      if (/quota/i.test(error.message)) status.textContent = 'Хранилище заполнено. Удалите ненужного персонажа или уменьшите PNG.';
      else showError(error);
    } finally {
      submit.disabled = false;
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && Object.keys(changes).some(key => key === selectionKey || key.startsWith(prefix))) {
      refreshCharacters().catch(showError);
    }
  });
  await refreshCharacters();
}

initCharacters().catch(showError);
