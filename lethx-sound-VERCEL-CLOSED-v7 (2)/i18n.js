
(function(){
  const SUPPORTED = ["es","en"];
  const STORAGE_KEY = "lethx_lang";

  function getDefault(){
    const nav = (navigator.language || "es").toLowerCase();
    return nav.startsWith("en") ? "en" : "es";
  }
  function current(){
    const url = new URL(window.location.href);
    const q = (url.searchParams.get("lang") || "").toLowerCase();
    if (SUPPORTED.includes(q)) return q;
    const saved = (localStorage.getItem(STORAGE_KEY) || "").toLowerCase();
    if (SUPPORTED.includes(saved)) return saved;
    return getDefault();
  }

  async function load(lang){
    const res = await fetch((window.__BASE_PATH__ || "") + "locales/" + lang + ".json");
    if (!res.ok) throw new Error("Failed to load locale: " + lang);
    return await res.json();
  }

  function apply(dict, lang){
    document.documentElement.lang = lang;

    // text nodes
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      const val = dict[key];
      if (typeof val === "string") el.textContent = val;
    });

    // placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = dict[key];
      if (typeof val === "string") el.setAttribute("placeholder", val);
    });

    // HTML blocks (for multi-paragraph bios, etc.)
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      const key = el.getAttribute("data-i18n-html");
      const val = dict[key];
      if (typeof val === "string") el.innerHTML = val;
    });

    // toggle active UI
    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
      const b = btn.getAttribute("data-lang-btn");
      btn.classList.toggle("active", b === lang);
      btn.setAttribute("aria-pressed", b === lang ? "true" : "false");
    });
  }

  async function setLang(lang){
    if (!SUPPORTED.includes(lang)) return;
    localStorage.setItem(STORAGE_KEY, lang);
    try {
      const dict = await load(lang);
      apply(dict, lang);
    } catch (e) {
      console.warn(e);
    }
  }

  window.LethxI18n = { setLang };

  document.addEventListener("DOMContentLoaded", async () => {
    // compute base path for artist subpages
    // if current path contains /artists/, base path is ../
    if (window.location.pathname.includes("/artists/")) window.__BASE_PATH__ = "../";
    else window.__BASE_PATH__ = "";

    const lang = current();
    await setLang(lang);

    // wire buttons
    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
      btn.addEventListener("click", () => setLang(btn.getAttribute("data-lang-btn")));
    });
  });
})();
