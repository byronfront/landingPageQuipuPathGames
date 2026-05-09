(function () {
  "use strict";

  var root = document.querySelector(".hero-carousel");
  if (!root) return;

  var slides = Array.prototype.slice.call(root.querySelectorAll(".carousel-slide"));
  var captionEl = document.getElementById("carouselCaption");
  var liveEl = document.getElementById("carousel-live");
  var dotsWrap = root.querySelector(".carousel-dots");
  var prevBtn = root.querySelector(".carousel-prev");
  var nextBtn = root.querySelector(".carousel-next");
  var autoplayMs = parseInt(root.getAttribute("data-autoplay-ms"), 10) || 5200;
  var i = 0;
  var timer = null;
  var inited = false;

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getDict() {
    return window.__QUIPU_DICT__;
  }

  function formatLive(cap) {
    var d = getDict();
    var tpl = d && d.carousel && d.carousel.liveAnnouncement;
    if (tpl && typeof window.quipuFormatTemplate === "function") {
      return window.quipuFormatTemplate(tpl, {
        current: i + 1,
        total: slides.length,
        caption: cap,
      });
    }
    return "Slide " + (i + 1) + " of " + slides.length + ". " + cap;
  }

  function dotAria(j) {
    var d = getDict();
    var tpl = d && d.carousel && d.carousel.dotAria;
    if (tpl && typeof window.quipuFormatTemplate === "function") {
      return window.quipuFormatTemplate(tpl, { n: j + 1, total: slides.length });
    }
    return "Go to image " + (j + 1) + " of " + slides.length;
  }

  function refreshDotLabels() {
    if (!dotsWrap) return;
    var dots = dotsWrap.querySelectorAll(".carousel-dot");
    dots.forEach(function (dot, j) {
      dot.setAttribute("aria-label", dotAria(j));
    });
  }

  function show(idx) {
    i = ((idx % slides.length) + slides.length) % slides.length;
    slides.forEach(function (slide, j) {
      var on = j === i;
      slide.classList.toggle("is-active", on);
      slide.setAttribute("aria-hidden", on ? "false" : "true");
    });
    var cap = slides[i].getAttribute("data-caption") || "";
    if (captionEl) captionEl.textContent = cap;
    if (liveEl) liveEl.textContent = formatLive(cap);

    var dots = dotsWrap ? dotsWrap.querySelectorAll(".carousel-dot") : [];
    dots.forEach(function (dot, j) {
      var sel = j === i;
      dot.classList.toggle("is-selected", sel);
      dot.setAttribute("aria-current", sel ? "true" : "false");
    });
  }

  function next() {
    show(i + 1);
  }

  function prev() {
    show(i - 1);
  }

  function stopAutoplay() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function startAutoplay() {
    if (reducedMotion || document.hidden) return;
    stopAutoplay();
    timer = setInterval(next, autoplayMs);
  }

  function restartAutoplay() {
    stopAutoplay();
    startAutoplay();
  }

  function buildDots() {
    if (!dotsWrap || !slides.length || dotsWrap.getAttribute("data-built") === "1") return;
    dotsWrap.setAttribute("data-built", "1");
    slides.forEach(function (_, j) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "carousel-dot";
      b.setAttribute("aria-label", dotAria(j));
      b.addEventListener("click", function () {
        show(j);
        restartAutoplay();
      });
      dotsWrap.appendChild(b);
    });
  }

  function bindControls() {
    if (prevBtn) prevBtn.addEventListener("click", function () { prev(); restartAutoplay(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { next(); restartAutoplay(); });

    root.addEventListener("mouseenter", stopAutoplay);
    root.addEventListener("mouseleave", startAutoplay);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function (e) {
      reducedMotion = e.matches;
      if (reducedMotion) stopAutoplay();
      else startAutoplay();
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
        restartAutoplay();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
        restartAutoplay();
      }
    });
  }

  function boot() {
    if (inited) return;
    inited = true;
    buildDots();
    bindControls();
    show(0);
    startAutoplay();
  }

  function onLocaleUpdate() {
    refreshDotLabels();
    show(i);
    if (inited) restartAutoplay();
  }

  /** Si locale-ready se disparó antes de registrar el listener, __QUIPU_DICT__ ya existe. */
  function bootIfLocaleAlreadyReady() {
    if (inited) return;
    if (getDict()) boot();
  }

  document.addEventListener("quipu:locale-ready", function () {
    if (!inited) {
      boot();
    } else {
      onLocaleUpdate();
    }
  });

  queueMicrotask(bootIfLocaleAlreadyReady);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootIfLocaleAlreadyReady);
  }
})();
