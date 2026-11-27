(() => {
  'use strict';

  const size = 200;
  const tile = 224;
  const inset = 12;
  const columns = 4;
  const rows = 6;
  const selectionKey = 'selectedCharacter';
  const prefix = 'character:';
  const bundled = new Map([
    ['liora', {name:'Лиора', file:'assets/liora.png', frames:VioletSorceressSprites.lioraFrames,
      phrases:['Слышишь, как шепчет лес?', 'Пусть тропа расцветёт.', 'Изумруд укажет дорогу.']}],
    ['cryon', {name:'Король-лич Крион', file:'assets/cryon.png',
      frames:VioletSorceressSprites.cryonFrames, actionLabel:'❄  Морозный взмах',
      phrases:['Мороз помнит каждый след.', 'Здесь воцарится тишина.', 'Лёд выдержит.']}],
    ['aomine', {name:'Аомине Дайки', file:'assets/aomine.png',
      frames:VioletSorceressSprites.aomineFrames, useEveryWalkFrame:true,
      actionLabel:'🏀  Бросок с отклонением',
      signature:{label:'🏀  Бросок без формы', hoop:{distance:118,arc:29,releaseHeight:122,flight:0.4}},
      hoop:{distance:138, arc:48, releaseHeight:153, flight:.49},
      phrases:['Попробуй остановить этот бросок.', 'У меня свой ритм.', 'Кольцо вижу. Хватит.']}],
    ['kise', {name:'Кисэ Рёта · Поток', file:'assets/kise.png',
      frames:VioletSorceressSprites.kiseFrames, useEveryWalkFrame:true,
      actionLabel:'⚡  Идеальное копирование', warmupLabel:'🏀  Вращать мяч',
      signature:{label:'⚡  Комбо идеальных копий', hoop:{distance:68,arc:12,releaseHeight:158,flight:0.23}},
      hoop:{distance:69, arc:15, releaseHeight:153, flight:.25},
      phrases:['Поймал движение. Теперь повторю.', 'В Потоке всё становится яснее!', 'Смотри, как это делается!']}],
    ['kuroko', {name:'Куроко Тэцуя', file:'assets/kuroko.png',
      frames:VioletSorceressSprites.kurokoFrames, useEveryWalkFrame:true, actionLabel:'🏀  Призрачный бросок',
      signature:{label:'💨  Исчезающий проход', effect:'vanish', dashSpeed:200},
      hoop:{distance:111, arc:32, releaseHeight:117, flight:0.41},
      phrases:['Следите за мячом.', 'Я помогу команде.', 'Иногда результат важнее того, кто на виду.']}],
    ['midorima', {name:'Мидорима Синтаро', file:'assets/midorima.png',
      frames:VioletSorceressSprites.midorimaFrames, useEveryWalkFrame:true, actionLabel:'🏀  Дальний трёхочковый',
      signature:{label:'🏀  Трёхочковый с передачи', hoop:{distance:204,arc:101,releaseHeight:166,flight:0.65}},
      hoop:{distance:210, arc:105, releaseHeight:155, flight:0.71},
      phrases:['Решают подготовка и точность.', 'Сегодня талисман со мной.', 'С этой дистанции я тоже попаду.']}],
    ['murasakibara', {name:'Мурасакибара Ацуси', file:'assets/murasakibara.png',
      frames:VioletSorceressSprites.murasakibaraFrames, useEveryWalkFrame:true, actionLabel:'🏀  Данк двумя руками',
      signature:{label:'✋  Блок-шот', hoop:{distance:72,arc:20,releaseHeight:155,flight:0.42,deflect:true}},
      hoop:{distance:60, arc:10, releaseHeight:160, flight:0.19},
      phrases:['После игры хочу сладкого.', 'Кольцо ближе, чем кажется.', 'Ладно, один данк.']}],
    ['akashi', {name:'Акаши Сэйдзюро', file:'assets/akashi.png',
      frames:VioletSorceressSprites.akashiFrames, useEveryWalkFrame:true, actionLabel:'🏀  Проход Императорского глаза',
      signature:{label:'👁  Финт Императорского глаза', effect:'emperor', dashSpeed:120},
      hoop:{distance:84, arc:24, releaseHeight:140, flight:0.32},
      phrases:['Я вижу следующий шаг.', 'Держите темп.', 'Выбирай момент, затем действуй.']}],
  ]);

  function canvas(width, height = width) {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    return surface;
  }

  function visibleBounds(ctx, x = 0, y = 0, width = size, height = width) {
    const {data} = ctx.getImageData(x, y, width, height);
    let left = width, top = height, right = 0, bottom = 0;
    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        if (data[(py * width + px) * 4 + 3] === 0) continue;
        left = Math.min(left, px);
        top = Math.min(top, py);
        right = Math.max(right, px + 1);
        bottom = Math.max(bottom, py + 1);
      }
    }
    return right > left ? {x:left, y:top, width:right-left, height:bottom-top} : null;
  }

  async function importPng(file, name) {
    if (file.size > 2 * 1024 * 1024) throw new Error('Выберите PNG размером до 2 МБ.');
    const header = new DataView(await file.slice(0, 24).arrayBuffer());
    if (header.byteLength < 24 || header.getUint32(0) !== 0x89504e47 ||
        header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(12) !== 0x49484452) {
      throw new Error('Выберите файл PNG.');
    }
    const width = header.getUint32(16), height = header.getUint32(20);
    if (!width || !height || width > 2048 || height > 2048) {
      throw new Error('Размер PNG должен быть от 1 до 2048 пикселей по каждой стороне.');
    }
    const image = await createImageBitmap(file).catch(() => {
      throw new Error('PNG не удалось открыть. Сохраните его заново и повторите импорт.');
    });
    try {
      const animated = width === tile * columns && height === tile * rows;
      const surface = animated ? canvas(width, height) : canvas(size);
      const ctx = surface.getContext('2d', {willReadFrequently:true});
      ctx.imageSmoothingEnabled = false;
      const frames = [];
      if (animated) {
        ctx.drawImage(image, 0, 0);
        for (let frame = 0; frame < columns * rows; frame++) {
          const x = (frame % columns) * tile;
          const y = Math.floor(frame / columns) * tile;
          const bounds = visibleBounds(ctx, x, y, tile);
          if (!bounds) throw new Error(`Кадр ${frame + 1} пуст. Заполните все 24 кадра атласа.`);
          const {x:left,y:top,width,height} = bounds;
          if (left < inset || top < inset || left + width > tile - inset || top + height > tile - inset) {
            throw new Error(`Кадр ${frame + 1} выходит за рабочую область. Оставьте по 12 прозрачных пикселей по краям.`);
          }
          frames.push({x:left-inset,y:top-inset,width,height});
        }
      } else {
        const source = canvas(width, height).getContext('2d', {willReadFrequently:true});
        source.drawImage(image, 0, 0);
        const crop = visibleBounds(source, 0, 0, width, height);
        if (!crop) throw new Error('В PNG нет видимого изображения.');
        const scale = Math.min(176 / crop.width, 148 / crop.height);
        const drawWidth = Math.max(1, Math.round(crop.width * scale));
        const drawHeight = Math.max(1, Math.round(crop.height * scale));
        ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height,
          Math.floor((size - drawWidth) / 2), 194 - drawHeight, drawWidth, drawHeight);
        const bounds = visibleBounds(ctx);
        if (!bounds) throw new Error('В PNG нет видимого изображения.');
        frames.push(bounds);
      }
      return {name, frames, png:surface.toDataURL('image/png').split(',')[1]};
    } finally {
      image.close();
    }
  }

  function createArt(record, image, close, useEveryWalkFrame = false, basketImage) {
    const animated = record.frames.length > 1;
    return {
      name:record.name,
      actionLabel:record.actionLabel,
      warmupLabel:record.warmupLabel,
      phrases:record.phrases,
      hoop:record.hoop,
      signature:record.signature,
      basketImage,
      useEveryWalkFrame,
      close,
      draw(ctx, frame) {
        const bounds = record.frames[animated ? frame : 0];
        const {x,y,width,height} = bounds;
        const sx = animated ? (frame % columns) * tile + inset + x : x;
        const sy = animated ? Math.floor(frame / columns) * tile + inset + y : y;
        ctx.drawImage(image, sx, sy, width, height, x, y, width, height);
        return bounds;
      }
    };
  }

  async function open(record) {
    const bytes = Uint8Array.from(atob(record.png), char => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], {type:'image/png'}));
    return createArt(record, image, () => image.close(), true);
  }

  async function openBundled(id) {
    const entry = bundled.get(id);
    const image = new Image();
    image.src = chrome.runtime.getURL(entry.file);
    let basketImage;
    if (entry.hoop) {
      basketImage = new Image();
      basketImage.src = chrome.runtime.getURL(entry.file.replace('.png', '-basket.png'));
    }
    await Promise.all([image.decode(), basketImage?.decode()]);
    return createArt(entry, image, () => {}, entry.useEveryWalkFrame, basketImage);
  }

  globalThis.CompanionCharacters = {selectionKey, prefix, bundled, importPng, open, openBundled};
})();
