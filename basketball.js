(() => {
  'use strict';

  // Each row is a illustrated action. Every cell includes the athlete, ball and hoop.
  const width = 384;
  const height = 272;

  function create(image, move, alternate) {
    const timings = [.21, .23, Math.max(.19, move.flight * .65), .43];
    let frame = 0;
    let elapsed = 0;
    return {
      duration: timings.reduce((sum, seconds) => sum + seconds, 0),
      tick(dt) {
        elapsed += dt;
        while (frame < timings.length - 1 && elapsed >= timings[frame]) {
          elapsed -= timings[frame];
          frame++;
        }
      },
      get frame() { return frame; },
      draw(ctx, face) {
        ctx.save();
        if (face < 0) { ctx.translate(width, 0); ctx.scale(-1, 1); }
        const x = frame * width;
        const y = alternate ? height : 0;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
        ctx.restore();
      }
    };
  }

  globalThis.BasketballScene = {create, width, height};
})();
