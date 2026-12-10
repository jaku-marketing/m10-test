
(function () {
  "use strict";
  var box = document.querySelector(".fv__visual");
  var img = document.querySelector(".fv__kv");
  if (!box || !img || !box.dataset.slides) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function list(v) { return (v || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean); }
  var sets = { pc: list(box.dataset.slides), sp: list(box.dataset.slidesSp) };
  if (sets.pc.length < 2) return;
  var mq = window.matchMedia("(max-width:767px)");
  function modeNow() { return sets.sp.length === sets.pc.length && mq.matches ? "sp" : "pc"; }

  var HOLD = 4.5, MOVE = 1.8, FIRST = 1.6; // 見せる秒・切り替える秒・幕が開いてから最初に替わるまでの秒
  var cv = document.createElement("canvas");
  cv.className = "fv__gl"; cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl", { premultipliedAlpha: false, antialias: true });
  if (!gl) return;
  box.insertBefore(cv, img.nextSibling);

  var VS = [
    "attribute vec2 aPos;attribute vec2 aCen;attribute float aOff;attribute vec3 aBary;",
    "uniform float uProg;varying vec2 vUv;varying vec3 vBary;varying float vP;varying float vP1;",
    "void main(){",
    " float o=1.0-aOff;",
    " float p=clamp((uProg-o*0.6)/0.4,0.0,1.0);",
    " vP=p; vP1=clamp((uProg-clamp(o-0.2,0.0,1.0)*0.6)/0.4,0.0,1.0);",
    " vUv=aPos*0.5+0.5; vBary=aBary;",
    " vec2 d=aPos-aCen; float a=-p*3.14159265;",
    " float x=d.x*cos(a); float z=d.x*sin(a);",
    " float w=1.0+z*1.2;",
    " gl_Position=vec4(aCen+vec2(x,d.y)/w,0.0,1.0);",
    "}"].join("\n");
  var FS = [
    "precision mediump float;",
    "uniform sampler2D uTex;uniform vec4 uCover;varying vec2 vUv;varying vec3 vBary;varying float vP;varying float vP1;",
    "void main(){",
    " vec4 t=texture2D(uTex,vUv*uCover.xy+uCover.zw);",
    " float m=min(min(vBary.x,vBary.y),vBary.z);",
    " float line=1.0-smoothstep(0.0,0.001+0.09*vP1,m);",
    " float opa=smoothstep(0.5,1.0,1.0-vP);",
    " gl_FragColor=vec4(t.rgb+vec3(line*vP1),opa);",
    "}"].join("\n");
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pg = gl.createProgram();
  gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pg);
  var L = { pos: gl.getAttribLocation(pg, "aPos"), cen: gl.getAttribLocation(pg, "aCen"), off: gl.getAttribLocation(pg, "aOff"), bary: gl.getAttribLocation(pg, "aBary") };
  var U = { prog: gl.getUniformLocation(pg, "uProg"), cover: gl.getUniformLocation(pg, "uCover"), tex: gl.getUniformLocation(pg, "uTex") };
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  
  function mesh(cols, rows) {
    var v = [];
    function tri(a, b, c) {
      var cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
      var off = Math.min(1, Math.max(0, (cy + 1) / 2 * 0.88 + Math.random() * 0.12));
      [[a, 1, 0, 0], [b, 0, 1, 0], [c, 0, 0, 1]].forEach(function (q) { v.push(q[0][0], q[0][1], cx, cy, off, q[1], q[2], q[3]); });
    }
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var x0 = i / cols * 2 - 1, x1 = (i + 1) / cols * 2 - 1, y0 = j / rows * 2 - 1, y1 = (j + 1) / rows * 2 - 1;
      if ((i + j) % 2) { tri([x0, y0], [x1, y0], [x1, y1]); tri([x0, y0], [x1, y1], [x0, y1]); }
      else { tri([x0, y0], [x1, y0], [x0, y1]); tri([x1, y0], [x1, y1], [x0, y1]); }
    }
    return new Float32Array(v);
  }
  
  var flat = new Float32Array([-1, -1, 0, 0, 0, 1, 1, 1, 1, -1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, -1, -1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, -1, 1, 0, 0, 0, 1, 1, 1]);
  var bGrid = gl.createBuffer(), bFlat = gl.createBuffer(), nGrid = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, bFlat); gl.bufferData(gl.ARRAY_BUFFER, flat, gl.STATIC_DRAW);
  function bind(buf) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    var st = 32;
    gl.enableVertexAttribArray(L.pos); gl.vertexAttribPointer(L.pos, 2, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(L.cen); gl.vertexAttribPointer(L.cen, 2, gl.FLOAT, false, st, 8);
    gl.enableVertexAttribArray(L.off); gl.vertexAttribPointer(L.off, 1, gl.FLOAT, false, st, 16);
    gl.enableVertexAttribArray(L.bary); gl.vertexAttribPointer(L.bary, 3, gl.FLOAT, false, st, 20);
  }

  var W = 0, H = 0;
  function resize() {
    var r = box.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
    var cols = r.width < 768 ? 16 : 36, rows = Math.max(4, Math.round(cols * r.height / r.width));
    var g = mesh(cols, rows); nGrid = g.length / 8;
    gl.bindBuffer(gl.ARRAY_BUFFER, bGrid); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW);
  }

  
  function mk(src) {
    var t = { t: gl.createTexture(), w: 0, h: 0, ok: false }, im = new Image();
    im.onload = function () {
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      t.w = im.naturalWidth; t.h = im.naturalHeight; t.ok = true;
    };
    im.src = src;
    return t;
  }
  var texSets = {};
  function load(m) { if (!texSets[m]) texSets[m] = sets[m].map(mk); return texSets[m]; }
  var mode = modeNow(), srcs = sets[mode], tex = load(mode), want = mode;
  
  function onMode() { want = modeNow(); if (want !== mode) load(want); }
  if (mq.addEventListener) mq.addEventListener("change", onMode); else mq.addListener(onMode);
  function swapMode() {
    if (want === mode) return;
    var t = texSets[want];
    if (!t[cur].ok || !t[(cur + 1) % t.length].ok) return;
    mode = want; srcs = sets[mode]; tex = t;
  }
  function cover(t) {
    var pos = getComputedStyle(img).objectPosition.split(" ").map(function (s) { return parseFloat(s) / 100; });
    var fx = isNaN(pos[0]) ? 0.5 : pos[0], fy = isNaN(pos[1]) ? 0.5 : pos[1];
    var A = W / H, a = t.w / t.h, sx = 1, sy = 1;
    if (A > a) sy = a / A; else sx = A / a;
    return [sx, sy, (1 - sx) * fx, (1 - sy) * (1 - fy)];
  }
  function draw(cur, nxt, p) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.tex, 0);
    if (p > 0) {
      gl.bindTexture(gl.TEXTURE_2D, tex[nxt].t); gl.uniform4fv(U.cover, cover(tex[nxt])); gl.uniform1f(U.prog, 0);
      bind(bFlat); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex[cur].t); gl.uniform4fv(U.cover, cover(tex[cur])); gl.uniform1f(U.prog, p);
    bind(bGrid); gl.drawArrays(gl.TRIANGLES, 0, nGrid);
  }

  
  var cur = 0, t0 = null, last = null, running = false, visible = true, started = false;
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function loop(now) {
    if (!running) return;
    var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1); last = now;
    t0 += dt;
    swapMode();
    var nxt = (cur + 1) % srcs.length;
    if (!tex[cur].ok || !tex[nxt].ok) { t0 = Math.min(t0, HOLD); }
    var p = t0 < HOLD ? 0 : Math.min(1, (t0 - HOLD) / MOVE);
    draw(cur, nxt, ease(p));
    if (p >= 1) { cur = nxt; t0 = 0; }
    requestAnimationFrame(loop);
  }
  function play() { if (running || !started || !visible || document.hidden) return; running = true; last = null; requestAnimationFrame(loop); }
  function stop() { running = false; }
  function begin() {
    if (started) return;
    started = true; t0 = HOLD - FIRST; resize();
    box.classList.add("is-gl");
    play();
  }
  window.addEventListener("resize", function () { if (started) resize(); });
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : play(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? play() : stop(); }).observe(box);
  
  function wait() {
    if (document.body.classList.contains("is-loaded") && tex[0].ok) setTimeout(begin, 3400);
    else setTimeout(wait, 150);
  }
  wait();
})();
