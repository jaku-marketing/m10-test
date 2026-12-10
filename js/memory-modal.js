
(function () {
  var gal = document.getElementById("gal");
  if (!gal) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var btns = [].slice.call(gal.querySelectorAll("button[data-full]"));
  var libs = ["js/vendor/gtf/three.min.js", "js/vendor/gtf/TweenLite.min.js", "js/vendor/gtf/GridToFullscreenEffect.js"];
  var large = [], ready = false, loading = false, fx = null, root, gl, cur = -1, lastFocus = null;

  function hasGL() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { return false; }
  }
  function load(i, done) {
    if (i >= libs.length) return done();
    var s = document.createElement("script");
    s.src = libs[i];
    s.onload = function () { load(i + 1, done); };
    document.body.appendChild(s);
  }
  function start() {
    if (loading || !hasGL()) return;
    loading = true;
    btns.forEach(function (b, i) { var im = new Image(); im.decoding = "async"; im.src = b.dataset.full; large[i] = im; });
    load(0, setup);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "800px 0px" });
    io.observe(gal);
  } else start();

  
  function frame() {
    var vw = window.innerWidth, vh = window.innerHeight, mob = vw <= 900;
    var w = Math.min(vw * (mob ? 0.92 : 0.8), 1440), h = w * 9 / 16, maxH = vh * (mob ? 0.6 : 0.76);
    if (h > maxH) { h = maxH; w = h * 16 / 9; }
    return { w: w, h: h, x: (vw - w) / 2, y: (vh - h) / 2 };
  }
  function putFrame() {
    var f = frame(), s = root.style;
    s.setProperty("--fx", f.x + "px"); s.setProperty("--fy", f.y + "px");
    s.setProperty("--fw", f.w + "px"); s.setProperty("--fh", f.h + "px");
  }
  
  function thumbCanvas(b) {
    var im = b.querySelector("img"), r = b.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.max(2, Math.round(r.width * dpr)), ch = Math.max(2, Math.round(r.height * dpr));
    var c = document.createElement("canvas"); c.width = cw; c.height = ch;
    var g = c.getContext("2d"), iw = im.naturalWidth || 1, ih = im.naturalHeight || 1;
    var k = Math.max(cw / iw, ch / ih), dw = iw * k, dh = ih * k;
    var op = (getComputedStyle(im).objectPosition || "50% 50%").split(" ");
    var px = parseFloat(op[0]) / 100, py = parseFloat(op[1] || "50%") / 100;
    if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
    g.drawImage(im, (cw - dw) * px, (ch - dh) * py, dw, dh);
    return c;
  }
  function tex(src) {
    var t = new THREE.Texture(src);
    t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }
  var largeTex = [];
  function setTex(i) {
    var u = fx.uniforms, c = thumbCanvas(btns[i]);
    u.uImage.value = tex(c); u.uImageRes.value.set(c.width, c.height);
    if (!largeTex[i]) largeTex[i] = tex(large[i]);
    u.uImageLarge.value = largeTex[i]; u.uImageLargeRes.value.set(large[i].naturalWidth, large[i].naturalHeight);
  }

  function setup() {
    if (!window.THREE || !window.TweenLite || typeof GridToFullscreenEffect === "undefined") return;

    root = document.createElement("div");
    root.className = "mm";
    root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "写真を大きく見る");
    var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    root.innerHTML =
      '<div class="mm__bg"></div><div class="mm__gl"></div><div class="mm__swap" aria-hidden="true"><img alt=""></div>' +
      '<button class="mm__close" type="button" aria-label="閉じる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
      '<button class="mm__nav mm__nav--prev" type="button" aria-label="前の写真">' + arrow + "</button>" +
      '<button class="mm__nav mm__nav--next" type="button" aria-label="次の写真">' + arrow + "</button>" +
      '<p class="mm__count" aria-live="polite"></p>';
    document.body.appendChild(root);
    gl = root.querySelector(".mm__gl");
    var dummy = document.createElement("div");

    class Fx extends GridToFullscreenEffect {
      
      recalculateUniforms() {
        if (this.currentImageIndex === -1) return;
        var rect = btns[this.currentImageIndex].getBoundingClientRect();
        var W = window.innerWidth, H = window.innerHeight, vs = this.getViewSize(), u = this.uniforms, m = this.mesh;
        var wv = rect.width * vs.width / W, hv = rect.height * vs.height / H;
        var x = rect.left * vs.width / W - vs.width / 2 + wv / 2, y = -(rect.top * vs.height / H - vs.height / 2) - hv / 2;
        m.scale.x = wv; m.scale.y = hv; m.position.x = x; m.position.y = y;
        u.uPlaneCenter.value.x = x / wv; u.uPlaneCenter.value.y = y / hv;
        u.uMeshScale.value.x = wv; u.uMeshScale.value.y = hv;
        var f = frame(), z = this.camera.position.z, near = (z - 1) / z; 
        u.uScaleToViewSize.value.x = (f.w * vs.width / W) * near / wv - 1;
        u.uScaleToViewSize.value.y = (f.h * vs.height / H) * near / hv - 1;
        var xi = rect.left > W - (rect.left + rect.width), yi = rect.top > H - (rect.top + rect.height);
        u.uClosestCorner.value = xi * 2 + yi;
      }
    }

    fx = new Fx(gl, dummy, {
      scrollContainer: null,
      activation: { type: "closestCorner" },
      timing: { duration: 2.6 },
      transformation: { type: "flipX" },
      flipBeizerControls: { c0: { x: 0.4, y: -0.8 }, c1: { x: 0.5, y: 0.9 } },
      easings: { toFullscreen: Power4.easeInOut, toGrid: Power3.easeInOut },
      onToFullscreenFinish: function () { root.classList.add("is-full"); root.querySelector(".mm__close").focus({ preventScroll: true }); },
      onToGridFinish: function (o) {
        if (btns[o.lastIndex]) btns[o.lastIndex].style.visibility = "";
        root.classList.remove("is-open", "is-closing");
        if (lastFocus) lastFocus.focus({ preventScroll: true });
      }
    });
    fx.init();
    
    if (fx.mesh) fx.mesh.frustumCulled = false;
    fx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    fx.renderer.setSize(window.innerWidth, window.innerHeight);

    window.addEventListener("resize", function () { if (root.classList.contains("is-open")) putFrame(); });
    root.querySelector(".mm__close").addEventListener("click", function (e) { e.stopPropagation(); close(); });
    root.querySelector(".mm__nav--prev").addEventListener("click", function (e) { e.stopPropagation(); go(-1); });
    root.querySelector(".mm__nav--next").addEventListener("click", function (e) { e.stopPropagation(); go(1); });
    root.addEventListener("click", function () { close(); });
    ["wheel", "touchmove"].forEach(function (t) { root.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    document.addEventListener("keydown", function (e) {
      if (!root.classList.contains("is-full")) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    }, true);
    ready = true;
  }

  function count() { root.querySelector(".mm__count").textContent = (cur + 1) + " / " + btns.length; }
  function open(i) {
    if (fx.isAnimating || fx.isFullscreen) return;
    lastFocus = document.activeElement;
    cur = i; count(); putFrame();
    fx.currentImageIndex = i; setTex(i);
    root.classList.add("is-open");
    btns[i].style.visibility = "hidden";
    fx.toFullscreen(i, { clientX: 0, clientY: 0 });
  }
  function close() {
    if (!fx || !fx.isFullscreen || fx.isAnimating || swapping) return;
    root.classList.remove("is-full"); root.classList.add("is-closing");
    fx.toGrid();
  }
  
  var swapping = false;
  function go(d) {
    if (!fx.isFullscreen || fx.isAnimating || swapping) return;
    var n = (cur + d + btns.length) % btns.length;
    if (!large[n] || !large[n].complete) return;
    swapping = true;
    var sw = root.querySelector(".mm__swap"), im = sw.querySelector("img");
    var prev = cur; cur = n; count();
    function finish() {
      if (!swapping) return;
      btns[prev].style.visibility = "";
      fx.currentImageIndex = n; setTex(n); fx.recalculateUniforms();
      btns[n].style.visibility = "hidden";
      fx.render();
      requestAnimationFrame(function () { sw.classList.remove("is-on", "is-run"); swapping = false; });
    }
    function run() {
      sw.dataset.dir = d > 0 ? "next" : "prev";
      sw.classList.remove("is-run"); sw.classList.add("is-on");
      void sw.offsetWidth;
      requestAnimationFrame(function () {
        sw.classList.add("is-run");
        var done = false;
        function end(e) { if (e && e.propertyName !== "clip-path") return; if (done) return; done = true; sw.removeEventListener("transitionend", end); finish(); }
        sw.addEventListener("transitionend", end);
        setTimeout(end, 1800); 
      });
    }
    
    im.src = large[n].src;
    if (im.decode) im.decode().then(run, run); else run();
  }

  
  gal.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button[data-full]");
    if (!b || !ready) return;
    var i = btns.indexOf(b);
    if (i < 0 || !large[i] || !large[i].complete || !large[i].naturalWidth) return;
    e.preventDefault(); e.stopImmediatePropagation();
    open(i);
  }, true);
})();
