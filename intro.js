/* Интро: густой пар, сквозь который «проходишь» внутрь сайта */
(function () {
  "use strict";
  var root = document.documentElement;
  var box = document.getElementById("intro");
  if (!box || root.className.indexOf("is-intro") < 0) { if (box) box.remove(); return; }

  var cv = document.getElementById("introCanvas"), g = cv.getContext("2d");
  var W, H, d = Math.min(devicePixelRatio || 1, 2);
  function size() { W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  size(); addEventListener("resize", size);

  // мягкое облачко
  var puff = document.createElement("canvas"); puff.width = puff.height = 128;
  var pg = puff.getContext("2d"), gr = pg.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,250,243,.9)"); gr.addColorStop(.5, "rgba(250,243,233,.35)"); gr.addColorStop(1, "rgba(250,243,233,0)");
  pg.fillStyle = gr; pg.fillRect(0, 0, 128, 128);

  // клубы пара в 3D: летят навстречу зрителю
  var P = [], N = 160;
  function make(z) { return { x: (Math.random() - .5) * 3.2, y: (Math.random() - .5) * 2.4, z: z, s: .6 + Math.random() * .9, a: .35 + Math.random() * .5 }; }
  for (var i = 0; i < N; i++) P.push(make(.3 + Math.random() * 3));

  var T = 4800, t0 = performance.now(), done = false;
  var ease = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

  function frame() {
    if (done) return;
    var now = performance.now();
    var t = Math.min(1, (now - t0) / T);
    var fly = Math.max(0, (t - .28) / .72);       // фаза «прохода»
    var speed = .004 + ease(fly) * .06;
    var cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;

    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    // плотная пелена пара: тёплая, светлее в центре
    var bg = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, "#f4ece1"); bg.addColorStop(1, "#cbbba8");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // клубы
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      p.z -= speed;
      if (p.z < .12) { if (fly < .7) { var n = make(3); P[i] = n; p = n; } else continue; }
      var k = 1 / p.z, sx = cx + p.x * k * W * .32, sy = cy + p.y * k * H * .32, r = 90 * k * p.s;
      g.globalAlpha = Math.min(1, p.a * Math.min(1, (3 - p.z) * .8));
      g.drawImage(puff, sx - r, sy - r, r * 2, r * 2);
    }

    // туннель: в центре открывается «окно» в сайт, края остаются в пару
    if (fly > 0) {
      var e = ease(fly), hole = e * R * 1.5;
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = 1;
      var h = g.createRadialGradient(cx, cy, hole * .15, cx, cy, Math.max(1, hole));
      h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(.6, "rgba(0,0,0,.85)"); h.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = h; g.fillRect(0, 0, W, H);
      if (e > .4 && root.className.indexOf("is-intro") >= 0) root.className = root.className.replace(" is-intro", "");
    }

    if (t < 1) requestAnimationFrame(frame); else finish();
  }

  function finish() {
    if (done) return; done = true;
    root.className = root.className.replace(" is-intro", "");
    box.classList.add("is-done");
    setTimeout(function () { box.remove(); }, 600);
  }
  box.addEventListener("click", finish);
  addEventListener("keydown", function k(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { finish(); removeEventListener("keydown", k); } });
  requestAnimationFrame(frame);
})();
