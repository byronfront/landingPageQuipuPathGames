(function () {
  "use strict";

  var STORAGE_KEY = "quipu-lang";
  var SUPPORTED = ["en", "es", "ru"];
  var DEFAULT_LANG = "en";
  /** Button ids and langSwitcher JSON key names */
  var LANG_UI = [
    { code: "en", btnId: "lang-en", short: "enShort", current: "enCurrent", aria: "enAria" },
    { code: "es", btnId: "lang-es", short: "esShort", current: "esCurrent", aria: "esAria" },
    { code: "ru", btnId: "lang-ru", short: "ruShort", current: "ruCurrent", aria: "ruAria" },
  ];

  function getByPath(obj, path) {
    return path.split(".").reduce(function (acc, key) {
      if (acc == null) return null;
      var idx = Number(key);
      if (!isNaN(idx) && Array.isArray(acc)) return acc[idx];
      return acc[key];
    }, obj);
  }

  function formatTemplate(str, vars) {
    if (!str) return "";
    return str.replace(/\{\{(\w+)\}\}/g, function (_, name) {
      return vars[name] != null ? String(vars[name]) : "";
    });
  }

  function applySlideI18n(root, dict) {
    var cap = dict.carousel && dict.carousel.captions;
    var alts = dict.carousel && dict.carousel.alts;
    if (!cap || !alts) return;
    root.querySelectorAll("[data-slide-key]").forEach(function (li) {
      var k = li.getAttribute("data-slide-key");
      if (!k) return;
      var c = cap[k];
      var a = alts[k];
      if (c) li.setAttribute("data-caption", c);
      var img = li.querySelector("img");
      if (img && a) img.setAttribute("alt", a);
    });
  }

  function applyDictionary(dict) {
    window.__QUIPU_DICT__ = dict;

    if (dict.meta && dict.meta.title) {
      document.title = dict.meta.title;
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!key) return;
      var val = getByPath(dict, key);
      if (val == null) return;
      if (el.tagName === "IMG") {
        el.setAttribute("alt", val);
      } else {
        el.textContent = val;
      }
    });

    var carouselRoot = document.querySelector(".hero-carousel");
    if (carouselRoot && dict.carousel) {
      carouselRoot.setAttribute("aria-label", dict.carousel.ariaLabel);
      var dotsGroup = carouselRoot.querySelector(".carousel-dots");
      if (dotsGroup) dotsGroup.setAttribute("aria-label", dict.carousel.ariaChooseSlide);
      var prevBtn = carouselRoot.querySelector(".carousel-prev");
      var nextBtn = carouselRoot.querySelector(".carousel-next");
      if (prevBtn) prevBtn.setAttribute("aria-label", dict.carousel.prev);
      if (nextBtn) nextBtn.setAttribute("aria-label", dict.carousel.next);
      applySlideI18n(carouselRoot, dict);
    }

    var nav = document.querySelector(".nav");
    if (nav && dict.nav && dict.nav.ariaLabel) {
      nav.setAttribute("aria-label", dict.nav.ariaLabel);
    }

    var langGroup = document.querySelector(".lang-switcher");
    if (langGroup && dict.langSwitcher && dict.langSwitcher.ariaLabel) {
      langGroup.setAttribute("aria-label", dict.langSwitcher.ariaLabel);
    }

    document.dispatchEvent(
      new CustomEvent("quipu:locale-ready", { detail: { dict: dict } })
    );
  }

  function detectBrowserLang() {
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    var low = nav.toLowerCase();
    if (low.indexOf("es") === 0) return "es";
    if (low.indexOf("ru") === 0) return "ru";
    return "en";
  }

  function getStoredLang() {
    try {
      var s = localStorage.getItem(STORAGE_KEY);
      if (s && SUPPORTED.indexOf(s) !== -1) return s;
    } catch (e) {
      /* private mode */
    }
    return null;
  }

  function setStoredLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      /* ignore */
    }
  }

  /**
   * Resolve locale JSON against this script's URL so fetch works even when the page URL
   * is not the site root (e.g. /subdir/page.html) or when relative "locales/" would 404.
   */
  function getLocaleUrl(lang) {
    var el = document.querySelector("script[data-quipu-i18n]");
    var baseSrc = el && el.src;
    if (baseSrc) {
      try {
        return new URL("../locales/" + lang + ".json", baseSrc).href;
      } catch (e) {
        console.warn("Quipu i18n: could not build URL from script src", e);
      }
    }
    try {
      return new URL("locales/" + lang + ".json", window.location.href).href;
    } catch (e2) {
      return "locales/" + lang + ".json";
    }
  }

  function cloneLocale(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /** Copia embebida en js/locales-bundle.js — necesaria con protocolo file:// (fetch bloqueado por CORS). */
  function getBundledLocale(lang) {
    var fb = window.QUIPU_LOCALES_FALLBACK;
    if (!fb || typeof fb !== "object") return null;
    var raw = fb[lang];
    if (!raw) return null;
    return cloneLocale(raw);
  }

  async function fetchLocale(lang) {
    var url = getLocaleUrl(lang);
    var res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("locale fetch failed: " + lang + " (" + res.status + ") " + url);
    return res.json();
  }

  async function loadLocale(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = DEFAULT_LANG;

    if (window.location.protocol === "file:") {
      var fromBundle = getBundledLocale(lang) || getBundledLocale(DEFAULT_LANG);
      if (fromBundle) return fromBundle;
      console.error(
        "Quipu i18n: con file:// no funciona fetch(). Falta js/locales-bundle.js o está desactualizado. Ejecuta: node build-locales-bundle.js"
      );
      return null;
    }

    try {
      return await fetchLocale(lang);
    } catch (e1) {
      var fallback = getBundledLocale(lang) || getBundledLocale(DEFAULT_LANG);
      if (fallback) {
        console.info("Quipu i18n: usando traducciones embebidas (fetch falló).");
        return fallback;
      }
      if (lang !== DEFAULT_LANG) {
        try {
          return await fetchLocale(DEFAULT_LANG);
        } catch (e2) {
          console.error("Quipu i18n: could not load any locale", e2);
          return null;
        }
      }
      console.error("Quipu i18n: could not load locale", e1);
      return null;
    }
  }

  function updateLangButtons(lang, dict) {
    var ls = dict.langSwitcher || {};
    LANG_UI.forEach(function (spec) {
      var btn = document.getElementById(spec.btnId);
      if (!btn) return;
      var isCurrent = lang === spec.code;
      btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
      var currentLabel = ls[spec.current] || ls[spec.short];
      var otherLabel = ls[spec.aria];
      btn.setAttribute(
        "aria-label",
        isCurrent ? (currentLabel || spec.code.toUpperCase()) : (otherLabel || spec.code)
      );
    });
  }

  /** Exposed for carousel live region / dots */
  window.quipuFormatTemplate = formatTemplate;

  async function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = DEFAULT_LANG;
    var dict = await loadLocale(lang);
    if (!dict) {
      console.warn(
        "Quipu i18n: no se pudo cargar el idioma. ¿file:// o carpeta incorrecta? Usa un servidor local y revisa la consola."
      );
      return;
    }
    document.documentElement.lang = lang;
    setStoredLang(lang);
    applyDictionary(dict);
    updateLangButtons(lang, dict);
  }

  function bindLangSwitcher() {
    LANG_UI.forEach(function (spec) {
      var btn = document.getElementById(spec.btnId);
      if (!btn) return;
      var code = spec.code;
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        setLang(code).catch(function (err) {
          console.error("Quipu i18n:", err);
        });
      });
    });
  }

  async function init() {
    bindLangSwitcher();
    var initial = getStoredLang() || detectBrowserLang();
    if (SUPPORTED.indexOf(initial) === -1) initial = DEFAULT_LANG;
    var dict = await loadLocale(initial);
    if (!dict) {
      console.error(
        "Quipu i18n: no se cargó el idioma inicial. Con file:// suele fallar fetch(); ejecuta desde la raíz del proyecto: python3 -m http.server"
      );
      return;
    }
    document.documentElement.lang = initial;
    setStoredLang(initial);
    applyDictionary(dict);
    updateLangButtons(initial, dict);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
