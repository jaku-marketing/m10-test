
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  
  $$("i[data-icon]").forEach(function (el) {
    var svg = window.M10_ICONS && window.M10_ICONS[el.dataset.icon];
    if (svg) { el.innerHTML = svg; el.setAttribute("aria-hidden", "true"); }
  });

  
  function burst(canvas, delay) {
    if (reduce || !window.MorichConfetti || !canvas) return;
    var c = new window.MorichConfetti(canvas), t0 = null;
    function frame(now) {
      if (t0 === null) t0 = now + (delay || 0) * 1000;
      var t = (now - t0) / 1000;
      c.draw(t);
      if (t < 9.2) requestAnimationFrame(frame); else c.clear();
    }
    requestAnimationFrame(frame);
  }

  
  function start() {
    
    var intro = $(".fv__intro");
    if (intro && !reduce) { document.body.classList.add("is-intro"); setTimeout(open, 1900); return; }
    
    requestAnimationFrame(function () { requestAnimationFrame(open); });
  }
  function open() {
    document.body.classList.add("is-loaded");
    burst($("#fvFx"), 1.35);
    $$(".fv [data-rv]").forEach(function (el) { setTimeout(function () { el.classList.add("is-in"); }, reduce ? 0 : 900); });
  }
  var kv = $(".fv__kv");
  if (kv && !kv.complete) { kv.addEventListener("load", start, { once: true }); kv.addEventListener("error", start, { once: true }); }
  else start();

  
  var rv = $$("[data-rv]").filter(function (el) { return !el.closest(".fv"); });
  if (reduce || !("IntersectionObserver" in window)) {
    rv.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        (e.target._rv || e.target).classList.add("is-in"); io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    rv.forEach(function (el) {
      if (el.dataset.rv === "line" && el.parentElement) { el.parentElement._rv = el; io.observe(el.parentElement); }
      else io.observe(el);
    });
  }

  
  var hd = $("#hd"), fv = $("#fv");
  function onScroll() { hd.classList.toggle("is-solid", window.scrollY > (fv ? fv.offsetHeight * 0.55 : 40)); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var links = $$(".hd__nav a");
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach(function (s) { so.observe(s); });
  }
  
  var menu = $(".hd__menu");
  if (menu) $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.open = false; }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu && menu.open) { menu.open = false; $("summary", menu).focus(); } });

  
  var entry = $("#entry"), fired = false;
  
  if (entry && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { entry.classList.toggle("is-on", e.isIntersecting); }); }).observe(entry);
  }
  
  var prog = $("#program");
  if (prog && "IntersectionObserver" in window && !reduce) {
    var eo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !fired) { fired = true; burst($("#programFx"), 0.1); eo.disconnect(); } });
    }, { threshold: 0.2 });
    eo.observe(prog);
  }

  
  
  
  var unitW = function (el) { var a = el.children[0], b = el.children[1]; return (a && b) ? (b.offsetLeft - a.offsetLeft) : 1; };
  var slide = function (el, d, dir) {
    var w = unitW(el), x = d % w;
    el.style.transform = "translate3d(" + (dir > 0 ? x - w : 0 - x) + "px,0,0)";
  };
  if (!reduce) $$(".band").forEach(function (band) {
    var lines = $$(".band__line", band), rev = band.classList.contains("band--rev");
    var on = false, t0 = null;
    var tick = function (now) {
      if (!on) { t0 = null; return; }
      if (t0 === null) t0 = now;
      var t = (now - t0) / 1000;
      var r = band.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      var d = t * 48 + p * window.innerWidth * 0.3;
      lines.forEach(function (ln, i) {
        var dir = (i % 2 ? 1 : -1) * (rev ? -1 : 1);
        slide($(".band__row", ln), d, dir);
        slide($(".band__logos", ln), d * 0.8, -dir);
      });
      requestAnimationFrame(tick);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { var was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(tick); });
      }).observe(band);
    }
  });

  
  var lb = $("#lb"), lbImg = lb && $("img", lb);
  $$("#gal button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!lb || !lb.showModal) return;
      var im = $("img", b);
      lbImg.src = b.dataset.full; lbImg.alt = im ? im.alt : "";
      lb.showModal();
    });
  });
  if (lb) {
    $(".lb__close", lb).addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
  }
})();
