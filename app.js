(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- контакты из config.js ---------- */
  var phones = (C.phones || []).map(function (p) {
    return '<a href="tel:' + p.tel + '">' + p.label + "</a>";
  }).join("");
  document.querySelectorAll("[data-phones]").forEach(function (el) { el.innerHTML = phones; });
  var firstTel = C.phones && C.phones[0] ? "tel:" + C.phones[0].tel : "#";
  document.querySelectorAll("[data-call]").forEach(function (el) { el.href = firstTel; });
  document.querySelectorAll("[data-map]").forEach(function (el) { el.href = C.mapUrl || "#"; });
  document.querySelectorAll("[data-taxi]").forEach(function (el) { el.href = C.taxiUrl || "#"; });

  /* ---------- навигация ---------- */
  var nav = document.querySelector(".nav");
  var burger = document.getElementById("burger");
  function onScroll() {
    nav.classList.toggle("is-solid", window.scrollY > 40);
    thermo();
  }
  burger.addEventListener("click", function () {
    var open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    nav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  });
  document.querySelectorAll(".nav__links a").forEach(function (a) {
    a.addEventListener("click", function () {
      if (burger.getAttribute("aria-expanded") === "true") burger.click();
    });
  });

  /* ---------- термометр: прокрутка = температура ---------- */
  var merc = document.querySelector(".thermo__mercury");
  var tval = document.getElementById("thermoVal");
  function thermo() {
    var max = document.documentElement.scrollHeight - innerHeight;
    var k = max > 0 ? Math.min(1, scrollY / max) : 0;
    merc.style.height = (10 + k * 90) + "%";
    tval.textContent = Math.round(40 + k * 70);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- веник: рисуем ветки и листья ---------- */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function drawVenik(svg, seed) {
    var r = rng(seed || 7), ns = "http://www.w3.org/2000/svg", out = "";
    var greens = ["#5f7a3a", "#6f8b42", "#7f9b4f", "#4d6630", "#8aa458", "#566f33"];
    var twigs = 26;
    for (var i = 0; i < twigs; i++) {
      var t = i / (twigs - 1);
      var ex = 22 + t * 156 + (r() - .5) * 14;
      var ey = 300 + Math.sin(t * Math.PI) * 50 + (r() - .5) * 16;
      var cx = 100 + (ex - 100) * .35;
      out += '<path d="M100 120 Q' + cx.toFixed(1) + ' 210 ' + ex.toFixed(1) + " " + ey.toFixed(1) + '" stroke="#5a3d22" stroke-width="1.6" fill="none"/>';
    }
    // листья
    var leaves = 170;
    for (var j = 0; j < leaves; j++) {
      var a = r(), b = .25 + r() * .75;
      var ex2 = 22 + a * 156, ey2 = 300 + Math.sin(a * Math.PI) * 50;
      var x = 100 + (ex2 - 100) * b + (r() - .5) * 18;
      var y = 120 + (ey2 - 120) * b + (r() - .5) * 18;
      var rot = (x - 100) * .6 + (r() - .5) * 70 + 90;
      var s = .75 + r() * .6;
      var col = greens[Math.floor(r() * greens.length)];
      out += '<path transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + rot.toFixed(0) + ") scale(" + s.toFixed(2) + ')" d="M0 0 C6 -7 16 -6 22 0 C16 6 6 7 0 0Z" fill="' + col + '"/>';
      if (r() > .6) out += '<path transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + rot.toFixed(0) + ") scale(" + s.toFixed(2) + ')" d="M1 0 H20" stroke="#3e5222" stroke-width=".8"/>';
    }
    // рукоять
    out += '<path d="M88 10 L84 122 H116 L112 10Z" fill="#7a5532"/>';
    for (var k = 0; k < 7; k++) out += '<path d="M' + (90 + k * 3.4) + ' 12 V120" stroke="#5a3d22" stroke-width="1"/>';
    out += '<rect x="82" y="34" width="36" height="9" rx="2" fill="#c9a46a"/><rect x="81" y="92" width="38" height="9" rx="2" fill="#c9a46a"/>';
    out += '<path d="M100 10 Q100 -6 100 -10" stroke="#c9a46a" stroke-width="3" fill="none"/>';
    svg.innerHTML = out;
  }
  var vh = document.getElementById("venikHero");
  if (vh) drawVenik(vh, 11);

  /* ---------- пар (canvas) ---------- */
  var sprite = (function () {
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,248,238,.5)");
    gr.addColorStop(.4, "rgba(255,248,238,.2)");
    gr.addColorStop(1, "rgba(255,248,238,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return c;
  })();

  function Steam(canvas, opts) {
    this.c = canvas; this.g = canvas.getContext("2d"); this.o = opts; this.p = [];
    this.mx = -9999; this.my = -9999; this.visible = true;
    this.resize(); var self = this;
    addEventListener("resize", function () { self.resize(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; }).observe(canvas);
    }
    if (opts.pointer) {
      canvas.parentElement.addEventListener("pointermove", function (e) {
        var b = canvas.getBoundingClientRect(); self.mx = e.clientX - b.left; self.my = e.clientY - b.top;
      });
      canvas.parentElement.addEventListener("pointerleave", function () { self.mx = self.my = -9999; });
    }
  }
  Steam.prototype.resize = function () {
    var d = Math.min(devicePixelRatio || 1, 2), b = this.c.getBoundingClientRect();
    this.w = b.width; this.h = b.height;
    this.c.width = Math.max(1, b.width * d); this.c.height = Math.max(1, b.height * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  };
  Steam.prototype.spawn = function (x, y, power, o) {
    power = power || 1; o = o || {};
    this.p.push({
      x: x, y: y,
      vx: (o.vx || 0) + (Math.random() - .5) * (o.spread || .9) * power,
      vy: -(.35 + Math.random() * .6) * power,
      r: (o.r || 26) + Math.random() * 44, gr: .3 + Math.random() * .4,
      st: o.stretch || 1,
      life: 0, max: (o.life || 300) + Math.random() * 260,
      a: (o.a || .3) + Math.random() * .3, ph: Math.random() * 6.28
    });
  };
  Steam.prototype.step = function () {
    var srcs = this.o.sources(this), i, s;
    for (i = 0; i < srcs.length; i++) {
      s = srcs[i];
      if (Math.random() < s.rate) this.spawn(s.x + (Math.random() - .5) * s.w, s.y + (Math.random() - .5) * (s.h || 0), s.power, s);
    }
    for (i = this.p.length - 1; i >= 0; i--) {
      var q = this.p[i];
      q.life++; q.ph += .012;
      q.x += q.vx + Math.sin(q.ph) * .35; q.y += q.vy; q.r += q.gr; q.vy *= .998;
      var dx = q.x - this.mx, dy = q.y - this.my, dd = dx * dx + dy * dy;
      if (dd < 22000) { var f = (22000 - dd) / 22000 * .6; q.x += dx / Math.sqrt(dd + 1) * f * 3; q.y += dy / Math.sqrt(dd + 1) * f; }
      if (q.life > q.max || q.y + q.r < -40) this.p.splice(i, 1);
    }
    if (this.p.length > 520) this.p.splice(0, this.p.length - 520);
  };
  Steam.prototype.draw = function () {
    var g = this.g; g.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.p.length; i++) {
      var q = this.p[i], t = q.life / q.max;
      g.globalAlpha = q.a * Math.sin(Math.PI * t) * (this.o.alpha || 1);
      g.drawImage(sprite, q.x - q.r * q.st, q.y - q.r, q.r * 2 * q.st, q.r * 2);
    }
    g.globalAlpha = 1;
  };
  var engines = [];
  function loop() {
    for (var i = 0; i < engines.length; i++) if (engines[i].visible) { engines[i].step(); engines[i].draw(); }
    requestAnimationFrame(loop);
  }
  function settle(e) { for (var i = 0; i < 360; i++) e.step(); e.draw(); }

  function relRect(el, canvas) {
    var a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }

  var heroCanvas = document.getElementById("heroSteam");
  var stonesEl = document.querySelector(".stones");
  var bucketEl = document.querySelector(".bucket");
  var hero = new Steam(heroCanvas, {
    pointer: true,
    sources: function (e) {
      var st = relRect(stonesEl, heroCanvas), bu = relRect(bucketEl, heroCanvas);
      return [
        { x: st.x + st.w / 2, y: st.y + st.h * .3, w: st.w * .8, rate: .4, power: 1.7, spread: 1.6, r: 18, life: 220, a: .26 },
        { x: bu.x + bu.w / 2, y: bu.y + bu.h * .32, w: bu.w * .5, rate: .14, power: .8 },
        { x: e.w / 2, y: e.h + 40, w: e.w * 1.1, rate: .7, power: 1.3, r: 40, a: .25 },
        /* стелющийся туман: медленные вытянутые полосы */
        { x: e.w / 2, y: e.h * .78, h: e.h * .35, w: e.w * 1.3, rate: .06, power: .08, stretch: 3.2, vx: .35, r: 70, life: 700, a: .22, spread: .3 }
      ];
    }
  });
  engines.push(hero);

  document.querySelectorAll(".hall__art").forEach(function (art) {
    var cv = art.querySelector("canvas");
    var e = new Steam(cv, {
      alpha: .8, pointer: true,
      sources: function (e) { return [{ x: e.w * .5, y: e.h + 20, w: e.w, rate: .5, power: .9, a: .35 }]; }
    });
    engines.push(e);
  });

  var bc = document.getElementById("bookingSteam");
  if (bc) engines.push(new Steam(bc, {
    sources: function (e) { return [
      { x: e.w * .3, y: e.h + 40, w: e.w * .8, rate: .45, power: 1.1 },
      { x: e.w * .5, y: e.h * .7, h: e.h * .5, w: e.w * 1.3, rate: .05, power: .06, stretch: 3, vx: .3, r: 80, life: 800, a: .18, spread: .3 }
    ]; }
  }));
  /* пар в тёмных разделах */
  document.querySelectorAll("canvas[data-steam]").forEach(function (cv) {
    engines.push(new Steam(cv, { pointer: true, alpha: .85, sources: function (e) { return [
      { x: e.w * .5, y: e.h + 40, w: e.w * 1.1, rate: .35, power: 1, r: 36 },
      { x: e.w * .5, y: e.h * .75, h: e.h * .4, w: e.w * 1.3, rate: .04, power: .06, stretch: 3, vx: -.3, r: 80, life: 800, a: .16, spread: .3 }
    ]; } }));
  });

  if (reduce) engines.forEach(settle);
  else { engines.forEach(function (e) { for (var i = 0; i < 160; i++) e.step(); }); requestAnimationFrame(loop); }

  /* ---------- «Поддать пару» ---------- */
  var splashBtn = document.getElementById("splashBtn");
  var busy = false;
  splashBtn.addEventListener("click", function () {
    if (busy) return; busy = true;
    bucketEl.classList.add("is-pour");
    setTimeout(function () {
      stonesEl.classList.remove("is-hiss"); void stonesEl.offsetWidth; stonesEl.classList.add("is-hiss");
      var st = relRect(stonesEl, heroCanvas);
      for (var i = 0; i < 90; i++) hero.spawn(st.x + st.w * (.2 + Math.random() * .6), st.y + st.h * .3, 2.4 + Math.random() * 1.6, { spread: 2.2, r: 34, a: .4 });
      if (reduce) settle(hero);
    }, 380);
    setTimeout(function () { bucketEl.classList.remove("is-pour"); busy = false; }, 1100);
  });

  /* ---------- выбор веника ---------- */
  document.querySelectorAll(".venik-card").forEach(function (b, _, all) {
    b.addEventListener("click", function () {
      all.forEach(function (x) { x.classList.remove("is-active"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("is-active"); b.setAttribute("aria-pressed", "true");
    });
  });

  /* ---------- онлайн-запись: виджет или калькулятор ---------- */
  var widget = document.getElementById("bookingWidget");
  var calc = document.getElementById("calc");
  if (C.bookingEmbed && C.bookingEmbed.trim()) {
    widget.hidden = false; calc.hidden = true;
    var tmp = document.createElement("div"); tmp.innerHTML = C.bookingEmbed;
    Array.prototype.forEach.call(tmp.childNodes, function (n) {
      if (n.nodeName === "SCRIPT") {
        var s = document.createElement("script");
        Array.prototype.forEach.call(n.attributes, function (a) { s.setAttribute(a.name, a.value); });
        s.text = n.text; widget.appendChild(s);
      } else widget.appendChild(n.cloneNode(true));
    });
  }

  var state = { hours: 3, guests: 6 };
  var P = C.prices || { weekdayHour: 1900, weekendHour: 2200, baseGuests: 7, extraGuestHour: 200 };
  var fmt = function (n) { return n.toLocaleString("ru-RU") + " ₽"; };
  function hoursWord(n) { var m = n % 10, h = n % 100; return (m === 1 && h !== 11) ? "час" : (m >= 2 && m <= 4 && (h < 12 || h > 14)) ? "часа" : "часов"; }
  function recalc() {
    calc.hours.value = state.hours; calc.guests.value = state.guests;
    var day = calc.day.value, hall = calc.hall.value;
    var total = document.getElementById("calcTotal"), note = document.getElementById("calcNote"), cta = document.getElementById("calcCall");
    var extra = Math.max(0, state.guests - P.baseGuests);
    if (day === "evening") {
      total.textContent = fmt(2600 * state.hours) + "+";
      note.textContent = "Вечером 2600–3700 ₽ в час, точную цену назовёт администратор";
    } else {
      var rate = day === "weekend" ? P.weekendHour : P.weekdayHour;
      var sum = state.hours * (rate + extra * P.extraGuestHour);
      total.textContent = fmt(sum);
      note.textContent = state.hours + " " + hoursWord(state.hours) + " × " + fmt(rate) + (extra ? " + " + extra + " гост. × " + P.extraGuestHour + " ₽/ч" : "");
    }
    if (C.bookingUrl) { cta.href = C.bookingUrl; cta.target = "_blank"; cta.rel = "noopener"; }
    else { cta.href = firstTel; cta.textContent = "Позвонить и забронировать"; }
    cta.setAttribute("aria-label", "Забронировать " + hall.toLowerCase() + " зал");
  }
  calc.addEventListener("click", function (e) {
    var b = e.target.closest("[data-step]"); if (!b) return;
    var s = b.getAttribute("data-step").split(":"), key = s[0], d = +s[1];
    var lim = key === "hours" ? [1, 24] : [1, 25];
    state[key] = Math.min(lim[1], Math.max(lim[0], state[key] + d)); recalc();
  });
  calc.addEventListener("change", recalc);
  calc.addEventListener("submit", function (e) { e.preventDefault(); });
  document.querySelectorAll("[data-hall]").forEach(function (a) {
    a.addEventListener("click", function () {
      var r = calc.querySelector('input[value="' + a.getAttribute("data-hall") + '"]'); if (r) { r.checked = true; recalc(); }
    });
  });
  recalc();
})();
