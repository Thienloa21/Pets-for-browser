(function () {
  "use strict";
  if (globalThis.VioletSorceress) return;
  const settings = {enabled:true, paused:false, platforms:true};
  const GESTURES = {
    rune: {frames:[16,17,18,19,16], timing:[100,180,490,230,180]},
    stretch: {frames:[20,21,22,23,16], timing:[190,460,210,250,120]},
    signature: {frames:[24,25,26,27,8], timing:[150,210,320,250,160]},
  };
  const META = {elf:{name:'Багровая чародейка',dog:false,a:{
    walk:[0,8,120],run:[0,8,85], 'sit-down':[0,1,1000],sleep:[0,1,650],
    groom:[0,1,1000],jump:[0,1,1000],held:[0,1,1000],belly:[0,1,1000],
    rune:[0,GESTURES.rune.frames.length,GESTURES.rune.timing],
    signature:[0,GESTURES.signature.frames.length,GESTURES.signature.timing],
    stretch:[0,GESTURES.stretch.frames.length,GESTURES.stretch.timing],slap:[0,1,1000],eat:[0,1,1000]}}};
  const ACTION_FRAMES = {sleep:15, groom:9, belly:14, slap:9};
  const WALK_FRAMES = [0, 1, 2, 7, 4, 5, 6, 7];
  const RUN_FRAMES = [0, 1, 2, 3, 4, 5, 6, 7];
  const WALK_CYCLE_DISTANCE = 60, RUN_CYCLE_DISTANCE = 96;
  const MAX = 1, SZ = 200, G = 2200, WALK = 42, RUN = 118;
  const ANIMATION_SPEED = 1.1;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now();
  const NAMES_CAT = ['Мора'], NAMES_DOG = NAMES_CAT;
  const MORA_PHRASES = ['Аметист ещё тёплый.', 'Немного магии?', 'Я рядом.', 'Плащу тоже нужен отдых.'];
  const CUSTOM_PHRASES = ['Идём дальше?', 'Я рядом.', 'Передохнём?'];
  const speech = () => pick(customArt ? customArt.phrases ?? CUSTOM_PHRASES : MORA_PHRASES);
  const gestureDuration = name => GESTURES[name].timing.reduce((total, ms) => total + ms, 0) / 1000;
  // --- изоляция от стилей сайта: всё внутри shadow DOM
  const host = document.createElement("div"); host.id = "violet-sorceress-companion";
  host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483000";
  const root = host.attachShadow({mode: "open"});
  root.innerHTML = `<style>
    :host{all:initial}
    *{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    .pet{position:fixed;left:0;top:0;width:${SZ}px;height:${SZ}px;pointer-events:auto;cursor:grab;touch-action:none}
    .pet.held{cursor:grabbing}
    @media (prefers-reduced-motion:reduce){.pet canvas{transition:none}}
    .pet[data-signature="vanish"] canvas{opacity:.24}
    .pet[data-signature="emperor"] canvas{filter:drop-shadow(2px 0 #a32047) drop-shadow(0 0 7px #d03c60)}
    .pet canvas{pointer-events:none;transition:transform .11s ease-out}
    .pet[data-press="lift"] canvas{transform:translateY(-5px)}
    .pet canvas{width:${SZ}px;height:${SZ}px;display:block;image-rendering:pixelated}
    .pet canvas[data-basketball]{position:absolute;top:-72px;width:384px;height:272px}
    .pet canvas[data-basketball="right"]{left:0}
    .pet canvas[data-basketball="left"]{right:0}
    .ball{position:fixed;left:0;top:0;width:16px;height:16px;pointer-events:auto;cursor:pointer;background:#3f226a;clip-path:polygon(25% 0,75% 0,75% 12.5%,87.5% 12.5%,87.5% 25%,100% 25%,100% 75%,87.5% 75%,87.5% 87.5%,75% 87.5%,75% 100%,25% 100%,25% 87.5%,12.5% 87.5%,12.5% 75%,0 75%,0 25%,12.5% 25%,12.5% 12.5%,25% 12.5%)}
    .ball::before{content:"";position:absolute;inset:2px 4px 4px 2px;background:#a35fee;box-shadow:inset 2px 2px #d5b7ff}
    .ball::after{content:"";position:absolute;left:4px;top:4px;width:4px;height:2px;background:#fff}
    .bub{position:fixed;z-index:5;width:max-content;max-width:min(180px,calc(100vw - 16px));text-align:center;background:#fff;color:#2b2118;border:2px solid #2b2118;border-radius:12px;padding:4px 9px;font:600 12px/1.3 system-ui;pointer-events:none;white-space:normal;overflow-wrap:anywhere}
    .bub[data-side="top"]::after{content:"";position:absolute;left:var(--tail-x,50%);bottom:-8px;transform:translateX(-50%);border:6px solid transparent;border-top-color:#2b2118}
    .fx{position:fixed;pointer-events:none;font:700 15px system-ui;animation:fx 1.2s ease-out forwards}
    .zz{color:#8a8fb5;font-size:13px}
    @keyframes fx{0%{opacity:1;transform:translate(0,0) scale(.6)}100%{opacity:0;transform:translate(var(--dx),-46px) scale(1.2)}}
    .menu{position:fixed;z-index:5;pointer-events:auto;background:#201b29;color:#f7f1ff;border:1px solid #4b3e58;border-radius:12px;box-shadow:0 8px 24px #100b1a38;padding:6px;min-width:188px;font-size:13px}
    .menu h4{margin:3px 7px 5px;padding-bottom:5px;border-bottom:1px solid #3e354a;font-size:13px}
    .menu button{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;color:inherit;text-align:left;padding:7px 8px;border-radius:9px;font:inherit;cursor:pointer}
    .menu button:hover,.menu button:focus-visible{background:#362943}.menu button:focus-visible{outline:2px solid #d7b6ff;outline-offset:-2px}
    .grid{display:grid;grid-template-columns:repeat(5,40px);gap:4px;padding:4px}
    .grid button{width:40px;height:40px;padding:0;justify-content:center}
    .grid canvas{width:36px;height:36px;image-rendering:pixelated}
    .sep{height:1px;background:#e3d4bf;margin:6px 4px}
    @media (prefers-reduced-motion:reduce){.fx{animation:none;display:none}}
  </style>`;
  const ui = document.createElement("div"); root.appendChild(ui);

  // --- атласы
  const atlas = new Image();
  atlas.src = chrome.runtime.getURL(VioletSorceressSprites.file);
  let customArt = null, artRequest = 0;

  // --- мир
  const pets = []; let ball = null, menu = null;
  const floor = () => window.innerHeight;
  const W = () => document.documentElement.clientWidth || window.innerWidth;
  // --- площадки: верхние края видимых элементов сайта (заголовки, картинки, кнопки, карточки)
  let plats = [];
  const SEL = "h1,h2,h3,h4,img,picture,video,button,input,textarea,select,table,blockquote,pre,figure,nav,header,footer,aside,section,article,main,form,li,div,[role=button],[class*=card],[class*=btn],[class*=banner],[class*=hero]";
  function scanPlats() {
    if (!settings.platforms) { plats = []; return }
    const out = [], vh = floor(), vw = W();
    for (const el of document.querySelectorAll(SEL)) {
      if (out.length >= 80) break;
      if (el === host || el === document.body || el === document.documentElement) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 85 || r.height < 16 || r.top < 170 || r.top > vh - 35 || r.right < 60 || r.left > vw - 60) continue;
      const style = getComputedStyle(el);
      if (style.visibility !== 'visible' || +style.opacity < .1 || style.display === 'contents') continue;
      // Check at the visible portion, including blocks partially outside the viewport.
      const hit = document.elementFromPoint(clamp((Math.max(0,r.left)+Math.min(vw,r.right))/2,5,vw-5),r.top+3);
      if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;   // верх элемента не перекрыт
      if (out.some(p => Math.abs(p.top - r.top) < 8 && p.l < r.right && r.left < p.r)) continue;
      out.push({el, l: r.left, r: r.right, top: r.top});
    }
    plats = out;
  }
  const groundBounds = () => { const margin = Math.min(40, W()/2); return [margin, Math.max(margin, W()-margin)] };
  const platRect = el => {
    const r = el.getBoundingClientRect(), style = getComputedStyle(el), b = groundBounds();
    const l = Math.max(b[0], r.left+20), right = Math.min(b[1], r.right-20);
    return {l, r:right, top:r.top, ok:el.isConnected && style.visibility==='visible' && style.display!=='none' && +style.opacity>=.1 && r.width>70 && r.top>160 && r.top<floor()-20 && right>=l};
  };

  class Pet {
    constructor(sp, name) {
      this.sp = sp; this.m = META[sp]; this.dog = this.m.dog; this.name = name || pick(this.dog ? NAMES_DOG : NAMES_CAT);
      this.el = document.createElement("div"); this.el.className = "pet"; this.el.setAttribute("aria-label", this.name + " — нажмите для меню, перетащите для перемещения"); this.el.title = this.name;
      this.cv = document.createElement("canvas"); 
      this.cv.width = this.cv.height = VioletSorceressSprites.canvasSize;
      this.ctx = this.cv.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.el.appendChild(this.cv); ui.appendChild(this.el);
      this.x = W() + SZ * .6; this.y = floor(); this.vx = 0; this.vy = 0; this.face = -1;
      this.mode = "idle"; this.timer = 0; this.then = null; this.energy = rnd(.5, 1); this.boredom = rnd(0, .5); this.key = "";
      this.motion = 0; this.gait = 0; this.landing = 0; this.pressFrame = null;
      this.play("walk"); this.bind();
    }
    has(a) { return !!this.m.a[a] }
    play(a, loop = true, start = 0) {
      if (!this.has(a)) a = this.has("sit-down") ? "sit-down" : "walk";
      if (this.anim === a && loop && this.loop) return;
      this.anim = a; this.loop = loop; this.fi = Math.min(start, this.m.a[a][1] - 1); this.acc = 0;
    }
    ms(i) { const t = this.m.a[this.anim][2]; return Array.isArray(t) ? t[i % t.length] : t }
    after(s, fn) { this.timer = s; this.then = fn }
    stopAction() {
      this.basket = null;
      this.chase = null; this.arrive = null; this.then = null; this.timer = 0;
      this.entering = false; this.motion = 0;
    }
    rest(a, seconds, next) {
      if (this.mode === 'held') return;
      if (this.mode === 'air') { this.land = () => this.rest(a, seconds, next); return; }
      this.stopAction(); this.mode = 'idle'; this.play(a, a === 'sleep'); this.after(seconds, next);
    }
    fall() {
      this.stopAction(); this.plat = null; this.landPlat = null; this.land = null;
      this.mode = 'air'; this.vx = this.vy = 0; this.play('jump', false);
    }
    sit(t) { this.stopAction(); this.mode = "idle"; this.play("sit-down", false); this.after(t || rnd(2, 5), () => this.choose()) }
    bounds() { if (this.plat) { const r = platRect(this.plat); return [r.l, r.r] } return groundBounds() }
    goTo(x, speed, cb, free) { const b = this.bounds(); this.timer = 0; this.then = null; if (this.mode !== "move") this.gait = .375; this.mode = "move"; this.entering = !!free; this.target = free ? x : clamp(x, b[0], b[1]); this.speed = speed; this.play(speed > 90 ? "run" : "walk"); this.fi = Math.floor(this.gait * WALK_FRAMES.length); this.arrive = cb }
    say(text) {
      if (this.bub) this.bub.remove();
      const b = document.createElement("div"); b.className = "bub"; b.textContent = text; ui.appendChild(b); this.bub = b; this.positionBubble();
      clearTimeout(this.bubT); this.bubT = setTimeout(() => { b.remove(); if (this.bub === b) this.bub = null }, 2600);
    }
    fx(ch, cls = "") {
      const d = document.createElement("div"); d.className = "fx " + cls; d.textContent = ch;
      d.style.left = (this.x - 6 + rnd(-14, 14)) + "px"; d.style.top = (this.y - SZ * .8) + "px"; d.style.setProperty("--dx", rnd(-16, 16) + "px");
      ui.appendChild(d); setTimeout(() => d.remove(), 1300);
    }
    choose() {
      if (this.anim === "sleep") { this.energy = 1; return this.wake() }
      if (this.energy < .2) return this.sleep();
      if (settings.platforms && Math.random() < (this.plat ? .45 : .3)) {
        if (this.plat && Math.random() < .45) return this.jumpDown();
        if (this.hop()) return;
      }
      const r = Math.random(), d = this.dog;
      if (r < .34) return this.goTo(this.x + rnd(-1, 1) * rnd(120, 420), WALK, () => this.sit(rnd(1.5, 4)));
      if (r < .42) return this.goTo(this.x + rnd(-1, 1) * rnd(200, 600), RUN, () => this.sit(rnd(1, 3)));
      if (customArt?.signature && r >= .54 && r < .66) return this.signature();
      if (customArt?.hoop && r < .54) return this.castRune();
      if (r < .52) return this.act(d ? "scratch" : "groom", rnd(2.5, 4.5));
      if (r < .60) return this.act("belly", rnd(3, 6));
      if (r < .66) return this.castRune();
      if (r < .71) { this.act(d ? "bark" : "slap", 1.7); if (Math.random() < .5) this.say(speech()); return }
      if (r < .76) return this.sleep();
      if (r < .82) { this.say(speech()); return this.sit(rnd(2, 4)) }
      this.sit(rnd(2, 6));
    }
    act(a, sec) { this.rest(a, sec, () => this.sit(rnd(1, 2.5))) }
    sleep() { this.rest('sleep', rnd(12,25), () => { this.energy=1; this.wake() }) }
    gesture(name) {
      this.act(name, gestureDuration(name));
    }
    castRune() { this.playSpecial('rune', customArt?.hoop) }
    signature() {
      if (customArt?.signature) this.playSpecial('signature', customArt.signature.hoop);
    }
    playSpecial(name, move) {
      const selected = customArt;
      if (!move || !selected?.basketImage) return this.gesture(name);
      if (['air','held','crouch'].includes(this.mode)) return;

      const reach = move.distance + 44;
      const room = this.face > 0 ? W() - this.x : this.x;
      const face = room >= reach ? this.face : this.x <= W() / 2 ? 1 : -1;
      this.stopAction();
      const begin = () => {
        if (selected !== customArt) return this.sit();
        this.face = face;
        const scene = BasketballScene.create(selected.basketImage, move, name === 'signature');
        this.rest(name, scene.duration, () => this.sit(rnd(1, 2.5)));
        this.basket = scene;
        this.draw();
        if (Math.random() < .45) this.say(speech());
      };
      const target = face > 0 ? Math.min(this.x, Math.max(40, W() - reach))
        : Math.max(this.x, Math.min(W() - 40, reach));
      if (!this.plat && Math.abs(target - this.x) > 12) this.goTo(target, RUN, begin);
      else begin();
    }
    wake() { this.gesture('stretch') }
    hop() {
      if (!settings.platforms || this.entering || ['air','held','crouch'].includes(this.mode)) return false;
      scanPlats();
      const candidates = plats.map(p=>({el:p.el,r:platRect(p.el)})).filter(p=>
        p.el!==this.plat && p.r.ok && this.y-p.r.top < 340 && this.y-p.r.top > -340 &&
        Math.abs(clamp(this.x,p.r.l,p.r.r)-this.x)<520);
      candidates.sort((a,b)=>Math.abs(a.r.top-this.y)+Math.abs((a.r.l+a.r.r)/2-this.x)*.4-
        Math.abs(b.r.top-this.y)-Math.abs((b.r.l+b.r.r)/2-this.x)*.4);
      const candidate = candidates[Math.floor(Math.random()*Math.min(3,candidates.length))];
      if (!candidate) return false;
      this.jumpOn(candidate.el);return true;
    }
    jump(tx, ty, cb, toPlat) {
      if (['air','held','crouch'].includes(this.mode)) return;
      this.stopAction();
      this.face=tx>=this.x?1:-1;this.mode='crouch';this.play('jump',false);
      this.after(.3,()=>{
        if (toPlat) {
          const r=platRect(toPlat);
          if (!settings.platforms || !r.ok) return this.sit(1);
          tx=clamp(tx,r.l,r.r);ty=r.top;
          this.flightRect={l:r.l,r:r.r,top:r.top};
        }
        const rise=Math.max(0,this.y-ty);
        const T=clamp(.58+Math.abs(tx-this.x)/1200+rise/1600,.6,1.1);
        this.vx=(tx-this.x)/T;this.vy=(ty-this.y-.5*G*T*T)/T;
        this.mode='air';this.plat=null;this.landPlat=toPlat||null;this.land=cb;
      });
    }
    jumpOn(el) {
      const r=platRect(el);if(!settings.platforms || !r.ok) return this.sit(1);
      const tx=clamp(this.x+rnd(-80,80),Math.max(40,r.l),Math.min(W()-40,r.r));
      this.jump(tx,r.top,()=>{this.sit(rnd(1,2));},el);
    }
    jumpDown() { this.jump(clamp(this.x + rnd(-1, 1) * rnd(80, 260), 40, W() - 40), floor(), () => this.sit(rnd(1, 2.5))) }
    pet() {
      for (let i = 0; i < 3; i++) setTimeout(() => this.fx("❤"), i * 130);
      if (Math.random() < .4) this.say(speech());
      if (this.anim === "sleep" || ['air','held'].includes(this.mode)) return;
      this.rest('sit-down', rnd(2,3.5), () => this.choose());
    }
    remove() { chrome.storage.local.set({enabled:false}); }
    bind() {
      let down = null, hist = [], pressTimer;
      const clearPress = () => {
        clearTimeout(pressTimer);
        this.pressFrame = null;
        delete this.el.dataset.press;
      };
      this.el.addEventListener("pointerdown", e => {
        if (!e.isPrimary || e.button !== 0 || down) return;
        e.preventDefault(); e.stopPropagation();
        const pointer = down = {id:e.pointerId, x:e.clientX, y:e.clientY, moved:false, pressed:false};
        hist = [[e.clientX,e.clientY,now()]];
        this.el.setPointerCapture(e.pointerId);
        pressTimer = setTimeout(() => {
          if (down !== pointer || pointer.moved || !settings.enabled || this.mode === 'air') return;
          pointer.pressed = true;
          closeMenu();
          this.sit(1.2);
          this.landing = 0;
          this.pressFrame = 10;
          this.draw();
          pressTimer = setTimeout(() => {
            if (down !== pointer || pointer.moved || !settings.enabled) return;
            this.pressFrame = 12;
            this.el.dataset.press = 'lift';
            this.draw();
          }, 110);
        }, 160);
      });
      this.el.addEventListener("pointermove", e => {
        if (!down || e.pointerId !== down.id) return;
        if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; clearPress(); closeMenu(); this.stopAction(); this.mode = "held"; this.plat=null; this.landPlat=null; this.land=null;this.el.classList.add("held"); this.play("held"); if (this.bub) this.bub.remove() }
        if (down.moved) { this.x = e.clientX; this.y = e.clientY + SZ * .55; hist.push([e.clientX, e.clientY, now()]); if (hist.length > 6) hist.shift(); this.draw() }
      });
      const up = e => {
        if (!down || e.pointerId !== down.id) return; const d = down; down = null; clearPress();
        if (this.el.hasPointerCapture(e.pointerId)) this.el.releasePointerCapture(e.pointerId);
        if (!d.moved) {
          if (d.pressed) this.draw();
          else if (e.type === 'pointerup') petMenu(this, e.clientX, e.clientY);
          return;
        }
        // Only the last 120 ms contribute to a throw; holding still cancels momentum.
        hist.push([e.clientX, e.clientY, now()]);
        hist = hist.filter(v => now()-v[2] <= 120);
        const a = hist[0], b = hist[hist.length - 1], dt = Math.max(.016, (b[2] - a[2]) / 1000);
        this.vx = clamp((b[0] - a[0]) / dt, -1400, 1400); this.vy = clamp((b[1] - a[1]) / dt, -1400, 900);
        if (e.type !== 'pointerup') this.vx = this.vy = 0;
        this.el.classList.remove("held"); this.mode = "air"; this.plat = null; this.landPlat = null; this.land = null; this.play("jump", false, 4);
      };
      this.el.addEventListener("pointerup", up); this.el.addEventListener("pointercancel", up); this.el.addEventListener("lostpointercapture", up);
    }
    tick(dt) {
      if (this.pressFrame !== null) return;
      const fl = floor();
      this.landing = Math.max(0, this.landing - dt);
      if (this.mode !== "move") this.motion = 0;
      // анимация
      if (!settings.platforms) this.landPlat=null;
      if (!settings.platforms && this.plat && this.mode !== "held") this.fall();
      const n = this.m.a[this.anim][1];
      const walking = this.anim === "walk" || this.anim === "run";
      this.acc += walking ? 0 : dt * 1000;
      while (this.acc >= this.ms(this.fi)) { this.acc -= this.ms(this.fi); if (this.fi + 1 >= n) { if (this.loop) this.fi = 0; else { this.acc = 0; break } } else this.fi++ }
      this.energy = clamp(this.energy - dt / (this.mode === "move" && this.speed > 90 ? 60 : 240), 0, 1);
      if (this.mode === "air") {
        if (this.landPlat && this.flightRect) {
          const r=platRect(this.landPlat);
          if (r.ok) {
            this.x+=(r.l+r.r-this.flightRect.l-this.flightRect.r)/2;
            this.y+=r.top-this.flightRect.top;this.flightRect=r;
          } else { this.landPlat=null;this.land=null; }
        }
        const py=this.y;this.x+=this.vx*dt;this.y+=this.vy*dt+.5*G*dt*dt;this.vy+=G*dt;
        if (this.vy > 0) for (const el of this.landPlat ? [this.landPlat] : settings.platforms ? plats.map(p => p.el) : []) {   // приземление на элемент сайта
          const r = platRect(el);
          if (r.ok && py <= r.top + 4 && this.y >= r.top && this.x >= r.l - 10 && this.x <= r.r + 10) {
            this.landing = .28;
            this.y = r.top; this.x = clamp(this.x, r.l, r.r); this.vx = this.vy = 0; this.mode = "idle"; this.plat = el; this.landPlat = null;
            const cb = this.land; this.land = null; cb ? cb() : this.sit(rnd(1, 2.5)); break;
          }
        }
        if (this.x < 30) { this.x = 30; this.vx = Math.abs(this.vx) * .5 } if (this.x > W() - 30) { this.x = W() - 30; this.vx = -Math.abs(this.vx) * .5 }
        if (this.vx) this.face = this.vx > 0 ? 1 : -1;
        if (this.mode === "air" && this.y >= fl) { this.landing = .28; this.mode = "idle"; this.y = fl; this.vx = this.vy = 0; this.plat = null; this.landPlat = null; const cb = this.land; this.land = null; if (cb) cb(); else this.sit(rnd(1, 2.5)) }
      } else if (this.mode !== "held") {
        if (this.plat) {   // стоим на элементе: едем вместе с ним при прокрутке, пропал — падаем
          const r = platRect(this.plat);
          if (!r.ok) this.fall();
          else { this.y = r.top; this.x = clamp(this.x, r.l, r.r) }
        } else this.y = fl;
        if (this.mode === "move") {
          const b = this.bounds(); this.target = clamp(this.chase ? this.chase.x : this.target, b[0], b[1]);
          const d = this.target - this.x;
          if (Math.abs(d) > .1) this.face = d > 0 ? 1 : -1;
          const acceleration = this.speed > 90 ? 420 : 180;
          const desired = Math.min(this.speed, Math.sqrt(2 * acceleration * Math.abs(d)));
          this.motion += clamp(desired - this.motion, -acceleration * dt, acceleration * dt);
          const distance = Math.min(Math.abs(d), this.motion * dt);
          this.x += Math.sign(d) * distance;
          // Advance by ground covered: slow steps during acceleration, no skating at rest.
          this.gait = (this.gait + distance / (this.anim === "run" ? RUN_CYCLE_DISTANCE : WALK_CYCLE_DISTANCE)) % 1;
          this.fi = Math.floor(this.gait * this.m.a[this.anim][1]);
          if (Math.abs(d) <= Math.max(.1, distance)) {
            this.x = this.target; this.motion = 0; this.mode = "idle";
            const cb = this.arrive; this.arrive = null; if (cb) cb(); else this.sit();
          }
        } else if (!menu && this.timer > 0 && (this.timer -= dt) <= 0 && this.then) { const f = this.then; this.then = null; f() }
        if (!this.entering && !this.plat) this.x = clamp(this.x, 30, W() - 30);
      }
      // мячик рядом — играем
      if (!menu && ball && !this.entering && !this.plat && this.mode !== "held" && this.mode !== "air" && this.mode !== "crouch" && this.anim !== "sleep" && !GESTURES[this.anim] && !this.chase && Math.random() < dt * .8) {
        if (Math.abs(ball.x - this.x) < 600) { this.chase = ball; this.goTo(ball.x, RUN, null); this.arrive = () => this.hit() }
      }
      if (this.chase && this.mode === "move" && ball && Math.abs(ball.x - this.x) < 34 && ball.y > fl - 40) this.hit();
      const dashSpeed = customArt?.signature?.dashSpeed;
      if (dashSpeed && this.anim === 'signature' && this.fi === 2 && this.mode === 'idle') {
        this.x = clamp(this.x + this.face * dashSpeed * dt, ...this.bounds());
      }
      this.basket?.tick(dt);
      if (this.anim === "sleep" && Math.random() < dt * .7) this.fx("z", "zz");
      this.draw();
    }
    hit() {
      this.chase = null; if (!ball) return this.sit();
      this.mode = "idle"; this.face = ball.x >= this.x ? 1 : -1; this.play(this.has("pounce") && Math.random() < .4 ? "pounce" : (this.dog ? "jump" : "slap"), false);
      if (Math.abs(ball.x - this.x) < 70 && ball.y > floor() - 50) { ball.vx = this.face * rnd(250, 520); ball.vy = -rnd(220, 560) }
      this.after(.9, () => Math.random() < .7 && ball ? (this.chase = ball, this.goTo(ball.x, RUN, null), this.arrive = () => this.hit()) : this.sit(rnd(1.5, 3)));
    }
    positionBubble() {
      if (!this.bub) return;
      const v = this.visualRect || {x:32,y:6,width:96,height:151};
      const px = this.x - SZ/2, py = this.y - SZ + 1;
      const left = px + (this.face < 0 ? SZ-v.x-v.width : v.x);
      const top = py+v.y, right=left+v.width, bottom=top+v.height;
      const r = this.bub.getBoundingClientRect(), gap=16, margin=8;
      let x=clamp(this.x-r.width/2,margin,Math.max(margin,W()-r.width-margin));
      let y=top-r.height-gap, side='top';
      if (y < margin) {
        side='side';
        if (right+gap+r.width <= W()-margin) x=right+gap;
        else if (left-gap-r.width >= margin) x=left-gap-r.width;
        else { side='bottom'; y=bottom+gap; }
        if (side==='side') y=clamp(top,margin,Math.max(margin,innerHeight-r.height-margin));
      }
      this.bub.dataset.side=side;
      this.bub.style.setProperty('--tail-x', clamp(this.x-x, 10, Math.max(10,r.width-10))+'px');
      this.bub.style.left=x+'px'; this.bub.style.top=clamp(y,margin,Math.max(margin,innerHeight-r.height-margin))+'px';
    }
    draw() {
      const accent = this.anim === 'signature' && this.fi === 2 && this.mode === 'idle'
        ? customArt?.signature?.effect : '';
      const currentAccent = this.el.dataset.signature ?? '';
      if ((accent ?? '') !== currentAccent) this.el.dataset.signature = accent ?? '';
      const normalFrame = this.mode === 'move' ? (this.anim === 'run' || customArt?.useEveryWalkFrame ? RUN_FRAMES : WALK_FRAMES)[this.fi]
        : this.mode === 'held' ? 12
        : this.mode === 'crouch' ? 10
        : this.mode === 'air' ? 11
        : this.landing > 0 ? 13
        : GESTURES[this.anim]?.frames[this.fi] ?? ACTION_FRAMES[this.anim] ?? 8;
      const frame = this.pressFrame ?? normalFrame;
      const scene = this.basket;
      const desiredWidth = scene ? BasketballScene.width : VioletSorceressSprites.canvasSize;
      if (this.cv.width !== desiredWidth) {
        this.cv.width = desiredWidth;
        this.cv.height = scene ? BasketballScene.height : desiredWidth;
        this.ctx.imageSmoothingEnabled = false;
        this.key = '';
      }
      if (scene) this.cv.dataset.basketball = this.face > 0 ? 'right' : 'left';
      else delete this.cv.dataset.basketball;
      const k = scene ? 'basket:' + scene.frame + ':' + this.face : frame + ':' + this.face;
      if (scene && k !== this.key) {
        scene.draw(this.ctx, this.face);
        this.key = k;
      } else if (!scene && k!==this.key && (customArt || (atlas.complete && atlas.naturalWidth))) {
        const c=this.ctx,w=this.cv.width;c.clearRect(0,0,w,w);c.save();
        if (this.face<0) { c.translate(w,0);c.scale(-1,1); }
        const {x,y,width,height}=customArt ? customArt.draw(c,frame) : VioletSorceressSprites.draw(c,atlas,frame);
        const scale=SZ/w;
        this.visualRect={x:x*scale,y:y*scale,width:width*scale,height:height*scale};
        c.restore();this.key=k;
      }
      this.el.style.transform=`translate(${(this.x-SZ/2).toFixed(2)}px,${(this.y-SZ+1).toFixed(2)}px)`;
      this.positionBubble();
    }
  }

  // --- мячик
  function throwBall(x) {
    if (!ball) { const el = document.createElement("div"); el.className = "ball"; ui.appendChild(el); ball = {el, rot: 0}; el.addEventListener("pointerdown", e => { e.stopPropagation(); ball.vx = rnd(-500, 500); ball.vy = -rnd(500, 800) }) }
    Object.assign(ball, {x: x ?? rnd(80, W() - 80), y: 40, vx: rnd(-260, 260), vy: rnd(0, 120), born: now()});
  }
  function tickBall(dt) {
    if (!ball) return; const b = ball, fl = floor() - 1, px = b.x;
    b.vy += G * .9 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > fl) { b.y = fl; b.vy = Math.abs(b.vy) > 120 ? -Math.abs(b.vy) * .55 : 0; b.vx *= Math.pow(.25, dt) }
    if (b.x < 8) { b.x = 8; b.vx = Math.abs(b.vx) * .7 } if (b.x > W() - 8) { b.x = W() - 8; b.vx = -Math.abs(b.vx) * .7 }
    b.rot += (b.x - px) / 8 * 57; b.el.style.transform = `translate(${b.x - 8}px,${b.y - 16}px) rotate(${b.rot | 0}deg)`;
    if (now() - b.born > 90000 && Math.abs(b.vx) < 5) removeBall();
  }
  function removeBall() { if (!ball) return; ball.el.remove(); ball = null; for (const p of pets) if (p.chase) { p.chase = null; p.sit() } }

  // --- меню
  function closeMenu() { if (menu) { menu.remove(); menu = null } }
  function openMenu(x, y, build) {
    closeMenu(); menu = document.createElement("div"); menu.className = "menu"; build(menu); ui.appendChild(menu);
    const r = menu.getBoundingClientRect(); menu.style.left = clamp(x - r.width / 2, 8, W() - r.width - 8) + "px"; menu.style.top = clamp(y - r.height - 12, 8, window.innerHeight - r.height - 8) + "px";
  }
  const btn = (m, text, fn) => { const b = document.createElement("button"); b.textContent = text; b.onclick = e => { e.stopPropagation(); closeMenu(); fn() }; m.appendChild(b); return b };
  function petMenu(p, x, y) {
    openMenu(x, y - 30, m => {
      const h = document.createElement("h4"); h.textContent = customArt ? p.name : `${p.name} · ${p.m.name}`; m.appendChild(h);
      btn(m, "❤  Уделить внимание", () => p.pet());
      btn(m, "✧  Магический шар", () => throwBall(p.x + p.face * 60));
      btn(m, customArt?.actionLabel ?? "✧  Показать руну", () => p.castRune());
      if (customArt?.signature) btn(m, customArt.signature.label, () => p.signature());
      if (customArt?.warmupLabel) btn(m, customArt.warmupLabel, () => p.wake());
      btn(m, "✖  Убрать", () => p.remove());
      if (pets.length > 1) btn(m, "✖  Убрать всех", clearAll);
      btn(m, "☾  Отдохнуть", () => p.sleep());
      btn(m, "✦  На соседний блок", () => { if (!p.hop()) p.say("Рядом нет доступной площадки."); });
      btn(m, "↓  Спрыгнуть вниз", () => p.jumpDown());
      btn(m, settings.paused ? "▶  Продолжить" : "Ⅱ  Пауза", () => chrome.storage.local.set({paused:!settings.paused}));
    });
    p.pet();
  }
  document.addEventListener("pointerdown", e => { if (menu && !e.composedPath().includes(menu)) closeMenu() }, true);

  function clearAll() { chrome.storage.local.set({enabled:false}); }
  function addPet(sp, name) {   // новый питомец выходит справа снизу
    if (!META[sp] || pets.length >= MAX) return; const p = new Pet(sp, name); pets.push(p);
    p.entering = true; p.goTo(clamp(W()*.7, ...groundBounds()), WALK, () => { p.entering = false; p.sit(rnd(1.5, 3)) }, true);
    p.draw();
    return p;
  }

  let ready = false;
  function sync() {
    host.style.display = settings.enabled ? 'block' : 'none';
    if (ready && settings.enabled && !pets.length) addPet('elf', customArt?.name ?? 'Мора');
    if (settings.paused) for (const p of pets) p.draw();
    if (!settings.enabled) { closeMenu(); removeBall(); for (const p of pets) if (p.basket || p.anim === 'signature') p.sit(); }
    if (!settings.platforms) plats = [];
  }
  async function updateArt(selected) {
    const request = ++artRequest;
    let art = null;
    try {
      if (CompanionCharacters.bundled.has(selected)) {
        art = await CompanionCharacters.openBundled(selected);
      } else if (selected?.startsWith(CompanionCharacters.prefix)) {
        const record = (await chrome.storage.local.get(selected))[selected];
        if (record) art = await CompanionCharacters.open(record);
      }
    } catch (error) {
      console.warn('Не удалось открыть спрайт персонажа', error);
    }
    if (request !== artRequest) { art?.close(); return; }
    customArt?.close();
    customArt = art;
    closeMenu();
    for (const p of pets) {
      if (p.basket || p.anim === 'signature') p.sit();
      clearTimeout(p.bubT); p.bub?.remove(); p.bub = null;
      p.name = p.el.title = art?.name ?? 'Мора';
      p.el.setAttribute('aria-label', p.name + ' — нажмите для меню, перетащите для перемещения');
      p.key = '';
      p.draw();
    }
  }
  async function start() {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes[CompanionCharacters.selectionKey]) {
        void updateArt(changes[CompanionCharacters.selectionKey].newValue);
      }
      for (const key of Object.keys(settings)) if (changes[key]) settings[key] = changes[key].newValue ?? true;
      sync();
    });
    const initial = await chrome.storage.local.get({...settings,[CompanionCharacters.selectionKey]:''});
    for (const key of Object.keys(settings)) settings[key] = initial[key];
    if (!artRequest) await updateArt(initial[CompanionCharacters.selectionKey]);
    document.documentElement.appendChild(host);
    const mountObserver = new MutationObserver(() => {
      if (!host.isConnected) document.documentElement.appendChild(host);
    });
    mountObserver.observe(document.documentElement, {childList:true});
    atlas.addEventListener('load', () => { for (const p of pets) p.draw(); }, {once: true});
    sync();
    const boot = () => setTimeout(() => {
      ready = true;
      sync();
    }, 5000);
    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot, {once: true});
    let last = now(), scanT = 0;
    addEventListener('scroll', () => { scanT = Math.min(scanT, .3) }, {passive:true});
    const loop = t => {
      const dt = Math.min(.05, (t-last)/1000); last=t;
      if (!document.hidden && settings.enabled && !settings.paused) {
        if ((scanT -= dt) <= 0) { scanT=2; scanPlats(); }
        for (const p of pets) p.tick(dt * ANIMATION_SPEED);
        tickBall(dt);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    chrome.runtime.onMessage.addListener((msg, sender, reply) => {
      if (settings.enabled && !ready && ['ball', 'hop', 'wake'].includes(msg.action)) {
        ready = true;
        sync();
      }
      if (msg.action === 'ball' && settings.enabled) throwBall();
      if (msg.action === 'hop' && settings.enabled) for(const p of pets) { if(!p.hop()) p.say('Рядом нет доступной площадки.'); }
      if (msg.action === 'wake' && settings.enabled) for (const p of pets) { p.energy=1; p.wake(); }
      reply({ok:true});
    });
  }
  // Isolated extension world only; the host page cannot call this API.
  globalThis.VioletSorceress = {pets, settings, host, throwBall, scanPlats, get ball(){return ball}, get platforms(){return plats}};
  start().catch(console.error);
})();
