/* Швейник — мобильный прототип.
   Чистый JS без сборки и внешних зависимостей. Данные — в localStorage. */
(function () {
  "use strict";

  var DATA = window.SEW_DATA;
  if (!DATA) return;

  var STORAGE_KEY = "shveynik.recipes.v1";
  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");

  /* ——— Иконки ——— */

  var ICON_PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    home: '<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10.2V19h13v-8.8"/><path d="M10 19v-5h4v5"/>',
    journal: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8h6M9 11.7h6M9 15.4h4"/>',
    diag: '<circle cx="12" cy="12" r="8.7"/><path d="M9.6 9.4a2.5 2.5 0 1 1 4 2c-.8.6-1.6 1.1-1.6 2.4"/><circle cx="12" cy="17" r="0.7" fill="currentColor" stroke="none"/>',
    stitch: '<path d="M3 15l4.5-7 4.5 8 4.5-8 4.5 7"/>',
    ref: '<path d="M4 5.6c2.8-1 5.3-1 8 .5 2.7-1.5 5.2-1.5 8-.5V19c-2.8-1-5.3-1-8 .5-2.7-1.5-5.2-1.5-8-.5z"/><path d="M12 6.1v13.4"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.4v2.3M12 18.3v2.3M3.4 12h2.3M18.3 12h2.3M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6"/>',
    bulb: '<path d="M9.3 18h5.4M10.2 21h3.6"/><path d="M8.6 14.4a5.8 5.8 0 1 1 6.8 0c-.7.6-1 1.3-1 2.1h-4.8c0-.8-.3-1.5-1-2.1z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.7" r="0.7" fill="currentColor" stroke="none"/>'
  };

  var LOGO_SVG = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="10" y="9" width="12" height="14" rx="2"/><path d="M7 6h18v3.2H7zM7 23h18v3.2H7z"/>' +
    '<path d="M13 12.5l6 2M13 16l6 2M13 19.5l4.5 1.5"/><path d="M25 18c2.5 1.5 2 5.5-1 6.5"/></svg>';

  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || "") + "</svg>";
  }

  /* ——— Мелкие помощники ——— */

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function plural(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function uid() {
    return "r-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function fabricTypeOf(id) {
    for (var i = 0; i < DATA.fabricTypes.length; i++) {
      if (DATA.fabricTypes[i].id === id) return DATA.fabricTypes[i];
    }
    return null;
  }

  function stitchLengthDisplay(value) {
    var s = String(value == null ? "" : value).trim();
    if (!s) return "";
    return /[а-яa-z]/i.test(s) ? s : s + " мм";
  }

  function machinePatternByNo(no) {
    if (!DATA.machine || !DATA.machine.patterns || no == null) return null;
    var key = String(no);
    for (var i = 0; i < DATA.machine.patterns.length; i++) {
      if (DATA.machine.patterns[i].no === key) return DATA.machine.patterns[i];
    }
    return null;
  }

  function machinePatternLabel(no) {
    var p = machinePatternByNo(no);
    if (!p) return no ? String(no) : "";
    return p.no === "BH" ? "Петля BH" : "№ " + p.no + " — " + p.title;
  }

  function machinePatternShort(no) {
    var p = machinePatternByNo(no);
    if (!no) return "";
    return p && p.no === "BH" ? "Петля BH" : "№ " + no;
  }

  function clip(text, max) {
    var s = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max - 1);
    var space = cut.lastIndexOf(" ");
    if (space > max * 0.6) cut = cut.slice(0, space);
    return cut.replace(/[\s,.;:—–-]+$/, "") + "…";
  }

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  /* ——— Хранилище ——— */

  var storage = null;
  try {
    storage = window.localStorage;
    var probe = "__shveynik_probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
  } catch (e) {
    storage = null;
  }

  var state = { recipes: [] };

  var ui = {
    draft: null,
    editId: null,
    auto: { needle: null, thread: null, foot: null, stitchNo: null },
    checked: {},
    recognition: null,
    toastTimer: null,
    machineGroup: "all"
  };

  var FORM_FIELDS = ["fabric", "fabricType", "needle", "thread", "foot", "stitchNo", "stitchLength", "stitchWidth", "tension", "note"];

  function makeSeed() {
    var now = Date.now();
    return DATA.demos.map(function (demo, index) {
      return Object.assign({}, demo, {
        id: "demo-" + (index === 0 ? "cotton" : "knit"),
        createdAt: now - (2 - index) * 60000,
        updatedAt: now - (2 - index) * 60000
      });
    });
  }

  function normalizeRecipe(raw) {
    var r = raw && typeof raw === "object" ? raw : {};
    var out = { id: r.id ? String(r.id) : uid(), demo: !!r.demo };
    FORM_FIELDS.forEach(function (field) {
      out[field] = r[field] == null ? "" : String(r[field]);
    });
    if (out.fabricType && !fabricTypeOf(out.fabricType)) out.fabricType = "";
    out.createdAt = Number(r.createdAt) || Date.now();
    out.updatedAt = Number(r.updatedAt) || out.createdAt;
    return out;
  }

  function loadRecipes() {
    if (storage) {
      try {
        var raw = storage.getItem(STORAGE_KEY);
        if (raw !== null) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed.map(normalizeRecipe);
        }
      } catch (e) {
        /* испорченное хранилище — начнём с примеров */
      }
    }
    var seed = makeSeed();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(seed));
      } catch (e) {
        /* нет места или запрещено — работаем в памяти */
      }
    }
    return seed;
  }

  function persistRecipes() {
    if (!storage) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state.recipes));
      return true;
    } catch (e) {
      return false;
    }
  }

  function userRecipes() {
    return state.recipes
      .filter(function (r) { return !r.demo; })
      .slice()
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }

  function demoRecipes() {
    return state.recipes.filter(function (r) { return r.demo; });
  }

  /* ——— Поиск ——— */

  var STOP_WORDS = {};
  ("и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им более всегда конечно всю между какие какое каких чём чему свое своей свои мою твой наша нашей наши ваш ваша ваши её которую который которая которое которые которых которой нужно нужен нужна подскажи подскажите помогите помоги пожалуйста делать делается случилось случилась такое такая можешь сказать напиши расскажи бывает почему отчего").split(" ").forEach(function (w) { STOP_WORDS[w] = true; });

  var STEM_ENDINGS = ["иями", "ями", "ами", "ого", "его", "ому", "ему", "ыми", "ими", "ая", "яя", "ое", "ее", "ые", "ие", "ую", "юю", "их", "ых", "ой", "ей", "ий", "ый", "ом", "ем", "ах", "ях", "ов", "ев", "ам", "ям", "а", "я", "ы", "и", "у", "ю", "е", "о", "ь", "й"];

  function normalizeText(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/(\d)[,.](\d)/g, "$1\u0001$2")
      .replace(/[^a-zа-я0-9\u0001]+/gi, " ")
      .replace(/\u0001/g, ".")
      .trim();
  }

  function tokenize(text) {
    var normalized = normalizeText(text);
    if (!normalized) return [];
    var out = [];
    var seen = {};
    normalized.split(" ").forEach(function (word) {
      if (!word || (word.length < 2 && !/^\d+$/.test(word)) || STOP_WORDS[word] || seen[word]) return;
      seen[word] = true;
      out.push(word);
    });
    return out;
  }

  function stemWord(word) {
    if (word.length <= 3) return word;
    for (var i = 0; i < STEM_ENDINGS.length; i++) {
      var end = STEM_ENDINGS[i];
      if (word.length - end.length >= 3 && word.slice(-end.length) === end) {
        return word.slice(0, -end.length);
      }
    }
    return word;
  }

  function formsMatch(a, b) {
    a = stemWord(a);
    b = stemWord(b);
    if (a === b) return true;
    var min = Math.min(a.length, b.length);
    if (min < 3) return false;
    // Только совпадение по основе или по началу слова: «иглы» ↔ «игла»,
    // «пропускает» ↔ «пропуски», но не «неведомый» ↔ «неверная».
    return a.indexOf(b) === 0 || b.indexOf(a) === 0;
  }

  // 0 — нет совпадения, 1 — общее начало слова, 2 — одна основа, 3 — точное слово.
  function matchLevel(token, queryToken) {
    if (token === queryToken) return 3;
    var a = stemWord(token);
    var b = stemWord(queryToken);
    if (a === b) return 2;
    if (formsMatch(token, queryToken)) return 1;
    return 0;
  }

  function bestLevel(tokens, queryToken) {
    var best = 0;
    for (var i = 0; i < tokens.length; i++) {
      var level = matchLevel(tokens[i], queryToken);
      if (level > best) best = level;
      if (best === 3) break;
    }
    return best;
  }

  function fieldPoints(level, base) {
    if (level === 3) return base;
    if (level === 2) return base * 0.82;
    if (level === 1) return base * 0.58;
    return 0;
  }

  function prepareDoc(doc) {
    doc._title = tokenize(doc.title || "");
    doc._keys = tokenize(doc.keywords || "");
    doc._body = tokenize(doc.body || "");
    return doc;
  }

  function buildDocs() {
    var docs = [];

    DATA.diagnostics.forEach(function (d) {
      docs.push({
        kind: "diag",
        kindLabel: "Диагностика",
        title: d.title,
        summary: d.summary,
        keywords: [d.keywords.join(" "), d.title, d.category === "seam" ? "шов строчка" : "машина машинка"].join(" "),
        body: [d.summary, d.steps.join(" "), d.note || ""].join(" "),
        href: "#/diag/" + d.id
      });
    });

    DATA.stitches.forEach(function (s) {
      docs.push({
        kind: "stitch",
        kindLabel: "Стежок",
        title: s.title,
        summary: s.summary,
        keywords: [s.keywords.join(" "), s.tag, "стежок стежки строчка шов операция"].join(" "),
        body: [s.summary, s.when, s.steps.join(" "), s.tip || ""].join(" "),
        href: "#/stitch/" + s.id
      });
    });

    docs.push(prepareDoc({
      kind: "needle",
      kindLabel: "Иглы",
      title: "Как читать маркировку иглы",
      summary: DATA.needleMarking.text,
      keywords: "маркировка размер номер толщина иглы 90/14 80/12 70/10 60/8 что значит означает расшифровка игла иглы",
      body: [DATA.needleMarking.metric, DATA.needleMarking.us, DATA.needleMarking.text].join(" "),
      href: "#/reference/needles"
    }));

    DATA.needleGuide.forEach(function (g) {
      docs.push({
        kind: "needle",
        kindLabel: "Иглы",
        title: g.fabric + " — " + g.needle,
        summary: g.why,
        keywords: [g.keywords.join(" "), g.needle, "игла иглы иглу иголка"].join(" "),
        body: g.why,
        href: "#/reference/needles"
      });
    });

    DATA.needleTypes.forEach(function (t) {
      docs.push({
        kind: "needle",
        kindLabel: "Иглы",
        title: t.name,
        summary: t.why,
        keywords: [t.keywords.join(" "), t.name, "игла иглы иголка"].join(" "),
        body: t.why,
        href: "#/reference/needles"
      });
    });

    DATA.threadGuide.forEach(function (t) {
      docs.push({
        kind: "thread",
        kindLabel: "Нитки",
        title: t.name,
        summary: t.purpose,
        keywords: [t.keywords.join(" "), t.name, "нитка нитки нить ниток нитку нитки"].join(" "),
        body: t.purpose,
        href: "#/reference/threads"
      });
    });

    DATA.threadRules.forEach(function (r) {
      docs.push({
        kind: "rule",
        kindLabel: "Правило",
        title: r.title,
        summary: r.text,
        keywords: ["нитка нитки нить ниток подбор правила " + r.title, r.text].join(" "),
        body: r.text,
        href: "#/reference/threads"
      });
    });

    DATA.feet.forEach(function (f) {
      docs.push({
        kind: "foot",
        kindLabel: "Лапки",
        title: f.name,
        summary: f.purpose,
        keywords: [f.keywords.join(" "), f.name, "лапка лапки лапку лапок"].join(" "),
        body: f.purpose,
        href: "#/reference/feet"
      });
    });

    if (DATA.machine) {
      docs.push({
        kind: "machine",
        kindLabel: "Моя машинка",
        title: "Моя машинка — " + DATA.machine.title,
        summary: DATA.machine.intro,
        keywords: "janome джаноме 5124 decor excel pro машинка машина моя машинка регуляторы бегунки окно подсказка ширина длина натяжение лапки карта 24 строчки петля",
        body: DATA.machine.facts.join(" "),
        href: "#/reference/machine"
      });
      DATA.machine.patterns.forEach(function (p) {
        docs.push({
          kind: "machine",
          kindLabel: p.group === "buttonhole" ? "Петля машинки" : "Строчка машинки",
          title: p.no === "BH" ? "Петля BH — петля на машинке" : "Строчка " + p.no + " — " + p.title,
          summary: p.use,
          keywords: [p.title, p.use, p.note || "", "janome 5124 моя машинка строчка номер " + p.no + " ширина " + p.width + " длина " + p.length + " натяжение " + p.tension + " лапка " + p.foot].join(" "),
          body: [p.use, p.note || "", p.width, p.length, p.tension, p.foot].join(" "),
          href: "#/machine/patterns"
        });
      });
    }

    state.recipes.forEach(function (r) {
      var ft = fabricTypeOf(r.fabricType);
      var bits = [];
      if (ft) bits.push(ft.full);
      if (r.needle) bits.push("Игла: " + r.needle);
      if (r.thread) bits.push("Нитка: " + r.thread);
      if (r.foot) bits.push("Лапка: " + r.foot);
      if (r.stitchNo) bits.push("Строчка: " + machinePatternLabel(r.stitchNo));
      if (r.stitchLength) bits.push("Длина стежка: " + stitchLengthDisplay(r.stitchLength));
      if (r.stitchWidth) bits.push("Ширина: " + r.stitchWidth);
      if (r.tension) bits.push("Натяжение: " + r.tension);
      if (r.note) bits.push(r.note);
      docs.push({
        kind: "recipe",
        kindLabel: r.demo ? "Пример настройки" : "Моя настройка",
        title: r.fabric || "Без названия",
        summary: bits.join(" · ") || "Настройка без параметров",
        keywords: [
          r.fabric, ft ? ft.full : "", r.needle, r.thread, r.foot, r.stitchNo, machinePatternLabel(r.stitchNo), r.stitchLength, r.stitchWidth, r.tension, r.note,
          "настройка журнал моя настройка длина ширина стежок стежка натяжение строчка"
        ].join(" "),
        body: bits.join(" "),
        href: "#/recipe/" + encodeURIComponent(r.id)
      });
    });

    return docs.map(prepareDoc);
  }

  function runSearch(query) {
    var qTokens = tokenize(query);
    if (!qTokens.length) return { primary: [], related: [], exact: false };
    var docs = buildDocs();
    var exact = [];
    var partial = [];
    var qStems = qTokens.map(stemWord);
    var needleQuery = qStems.some(function (s) { return s === "игл" || s === "иголк" || s === "игол"; });
    var threadQuery = qStems.some(function (s) { return s === "нитк" || s === "нит" || s === "ниточк"; });
    var footQuery = qStems.some(function (s) { return s === "лапк"; });

    docs.forEach(function (doc) {
      var matched = 0;
      var score = 0;
      qTokens.forEach(function (qt) {
        var titleLevel = bestLevel(doc._title, qt);
        var keyLevel = bestLevel(doc._keys, qt);
        var bodyLevel = bestLevel(doc._body, qt);
        if (!titleLevel && !keyLevel && !bodyLevel) return;
        matched++;
        if (titleLevel) score += fieldPoints(titleLevel, 9);
        else if (keyLevel) score += fieldPoints(keyLevel, 5);
        else score += fieldPoints(bodyLevel, 1.6);
      });
      if (!matched) return;
      // Если спрашивают про иглу, нитку или лапку — сначала показываем шпаргалку,
      // а не просто любое упоминание в тексте.
      if (needleQuery && doc.kind === "needle") score += 3;
      if (threadQuery && (doc.kind === "thread" || doc.kind === "rule")) score += 2.5;
      if (footQuery && doc.kind === "foot") score += 3;
      if (matched === qTokens.length) exact.push({ doc: doc, score: score + 3 });
      else partial.push({ doc: doc, score: score + matched * 1.2 });
    });

    function byScore(a, b) {
      return b.score - a.score || a.doc.title.localeCompare(b.doc.title, "ru");
    }
    exact.sort(byScore);
    partial.sort(byScore);

    if (exact.length) {
      return {
        primary: exact.slice(0, 12).map(function (x) { return x.doc; }),
        related: partial.slice(0, 4).map(function (x) { return x.doc; }),
        exact: true
      };
    }
    return {
      primary: partial.slice(0, 8).map(function (x) { return x.doc; }),
      related: [],
      exact: false
    };
  }

  /* ——— Общие куски разметки ——— */

  function shell(content, active, options) {
    options = options || {};
    var nav = options.noNav ? "" : bottomNav(active);
    return '<main class="page ' + (options.pageClass || "") + '">' + content + "</main>" + nav;
  }

  function topbar(eyebrow, title, actionHtml) {
    return '<header class="topbar"><div><p class="eyebrow">' + esc(eyebrow) + "</p><h1>" + esc(title) + "</h1></div>" + (actionHtml || "") + "</header>";
  }

  function bottomNav(active) {
    var items = [
      { id: "home", href: "#/", label: "Главная", icon: "home" },
      { id: "journal", href: "#/journal", label: "Журнал", icon: "journal" },
      { id: "diagnostics", href: "#/diagnostics", label: "Что не так", icon: "diag" },
      { id: "stitches", href: "#/stitches", label: "Стежки", icon: "stitch" },
      { id: "reference", href: "#/reference/needles", label: "Шпаргалки", icon: "ref" }
    ];
    return '<nav class="bottom-nav" aria-label="Основные разделы">' + items.map(function (item) {
      var current = active === item.id ? ' aria-current="page"' : "";
      return '<a class="nav-item" href="' + item.href + '"' + current + ">" + icon(item.icon) + "<span>" + item.label + "</span></a>";
    }).join("") + "</nav>";
  }

  function queryChipsHtml(light, list, label) {
    var items = list && list.length ? list : DATA.searchExamples;
    var html = '<div class="query-chips' + (light ? " query-chips--light" : "") + '">';
    if (label) html += '<p class="query-chips-label">' + esc(label) + "</p>";
    items.forEach(function (q) {
      html += '<a class="query-chip' + (light ? " query-chip--light" : "") + '" href="#/search?q=' + encodeURIComponent(q) + '">' + esc(q) + "</a>";
    });
    return html + "</div>";
  }

  function searchFormHtml(inputId, value, placeholder) {
    var ph = placeholder || "Например: петляет";
    return '<form class="js-search-form search-form" role="search">' +
      '<div class="search-field">' +
      '<span class="search-ico">' + icon("search") + "</span>" +
      '<label class="sr-only" for="' + inputId + '">Что ищете?</label>' +
      '<input id="' + inputId + '" name="q" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(ph) + '" data-placeholder="' + esc(ph) + '" value="' + esc(value || "") + '">' +
      '<button type="button" class="mic-btn" data-action="voice" aria-label="Голосовой поиск" title="Сказать голосом">' + icon("mic") + "</button>" +
      "</div></form>";
  }

  /* ——— Главная ——— */

  function homeView() {
    var user = userRecipes();
    var count = user.length;
    var sub;
    if (count) {
      sub = "Сохранено " + count + " " + plural(count, "настройка", "настройки", "настроек") + ". Последняя — «" + esc(user[0].fabric || "Без названия") + "».";
    } else {
      sub = "Пока пусто. Сохраните первую удачную настройку — и она не потеряется.";
    }

    var html = '<header class="home-head"><div class="brand">' +
      '<span class="brand-mark">' + LOGO_SVG + "</span>" +
      '<div><p class="brand-kicker">Журнал настроек и подсказки</p><h1 class="brand-name">Швейник</h1></div>' +
      "</div></header>" +

      '<section class="search-panel" aria-labelledby="home-search-title">' +
      '<h2 id="home-search-title">Что подсказать?</h2>' +
      '<p class="search-lead">Опишите, что случилось, или найдите свою настройку.</p>' +
      searchFormHtml("home-search-input", "", "Например: петляет") +
      queryChipsHtml(false, null, "Часто спрашивают:") +
      "</section>" +

      '<section class="journal-tile" aria-label="Журнал настроек">' +
      '<div class="journal-tile-top">' +
      '<span class="journal-tile-icon">' + icon("journal") + "</span>" +
      '<div><p class="eyebrow" style="margin-bottom:2px">Журнал настроек</p>' +
      '<h2 class="journal-tile-title">Удачные настройки</h2>' +
      '<p class="journal-tile-sub">' + sub + "</p></div>" +
      "</div>" +
      '<div class="journal-tile-actions">' +
      '<a class="btn btn-primary" href="#/recipe/new">' + icon("plus") + "Новая настройка</a>" +
      '<a class="btn btn-ghost" href="#/journal">Открыть журнал</a>' +
      "</div></section>" +

      '<a class="machine-home-card" href="#/reference/machine">' +
      '<span class="machine-home-thumb"><img src="assets/machine-hero.jpg" alt="" width="1000" height="677"></span>' +
      '<span class="machine-home-text">' +
      '<span class="eyebrow">Моя машинка</span>' +
      "<strong>Janome Decor Excel Pro 5124</strong>" +
      "<span>Регуляторы, фото и карта 24 строчек</span>" +
      "</span>" +
      '<span class="machine-map-arrow">' + icon("chevron") + "</span>" +
      "</a>" +

      '<section class="home-section" aria-labelledby="home-hints-title">' +
      '<div class="section-head"><h2 id="home-hints-title">Подсказки</h2></div>' +
      '<div class="quick-grid">' +
      '<a class="quick-card quick-card--wide" href="#/diagnostics">' +
      '<span class="quick-icon quick-icon--diag">' + icon("diag") + "</span>" +
      '<div class="quick-body"><h3>Что не так со швом?</h3><p>Петляет, пропускает стежки, машина стучит — разберём по шагам.</p></div>' +
      '<span class="quick-arrow">' + icon("chevron") + "</span>" +
      "</a>" +
      '<a class="quick-card" href="#/stitches">' +
      '<span class="quick-arrow">' + icon("chevron") + "</span>" +
      '<span class="quick-icon quick-icon--stitch">' + icon("stitch") + "</span>" +
      "<h3>Стежки и подгибки</h3><p>Какой стежок для чего: трикотаж, молния, потайной низ.</p>" +
      "</a>" +
      '<a class="quick-card" href="#/reference/needles">' +
      '<span class="quick-arrow">' + icon("chevron") + "</span>" +
      '<span class="quick-icon quick-icon--ref">' + icon("ref") + "</span>" +
      "<h3>Иглы, нитки, лапки</h3><p>Что подходит к ткани и что значит маркировка.</p>" +
      "</a>" +
      "</div></section>" +

      '<p class="home-note">' + icon("lock") + "<span>Работает без интернета. Записи хранятся только на этом телефоне.</span></p>";

    return shell(html, "home", { pageClass: "page--home" });
  }

  /* ——— Журнал ——— */

  function settingHtml(label, value, wide, accent) {
    return '<div class="setting' + (wide ? " setting--wide" : "") + (accent ? " setting--accent" : "") + '">' +
      "<dt>" + esc(label) + "</dt><dd>" + esc(value) + "</dd></div>";
  }

  function recipeCard(r) {
    var ft = fabricTypeOf(r.fabricType);
    var settings = [];
    if (r.needle) settings.push(settingHtml("Игла", r.needle, false, true));
    if (r.thread) settings.push(settingHtml("Нитка", r.thread, false, false));
    if (r.foot) settings.push(settingHtml("Лапка", r.foot, true, false));
    if (r.stitchNo) settings.push(settingHtml("Строчка", machinePatternShort(r.stitchNo), false, false));
    if (r.stitchLength) settings.push(settingHtml("Длина стежка", stitchLengthDisplay(r.stitchLength), false, false));
    if (r.stitchWidth) settings.push(settingHtml("Ширина стежка", r.stitchWidth, false, false));
    if (r.tension) settings.push(settingHtml("Натяжение", r.tension, false, false));

    var card = '<a class="recipe-card" href="#/recipe/' + encodeURIComponent(r.id) + '">' +
      '<div class="recipe-top"><div><h3 class="recipe-title">' + esc(r.fabric || "Без названия") + "</h3>" +
      '<p class="recipe-type">' + esc(ft ? ft.full : "Тип ткани не указан") + "</p></div>" +
      (r.demo ? '<span class="demo-badge">Пример</span>' : "") + "</div>";

    if (settings.length) {
      card += '<dl class="settings-grid">' + settings.join("") + "</dl>";
    } else {
      card += '<p class="field-help" style="margin-top:10px">Параметры пока не заполнены — нажмите, чтобы дополнить.</p>';
    }
    if (r.note) card += '<p class="recipe-note">' + esc(r.note) + "</p>";
    card += '<div class="recipe-foot"><span>Открыть и изменить</span>' + icon("chevron") + "</div></a>";
    return card;
  }

  function journalView() {
    var user = userRecipes();
    var demos = demoRecipes();
    var html = topbar("Ваша копилка", "Журнал настроек",
      '<a class="icon-btn icon-btn--accent" href="#/recipe/new" aria-label="Добавить настройку">' + icon("plus") + "</a>") +
      '<p class="page-lead">Каждая запись — удачная комбинация: ткань, игла, нитка, лапка, стежок, натяжение. Нажмите на карточку, чтобы изменить.</p>';

    if (user.length) {
      html += user.map(recipeCard).join("");
    } else {
      html += '<div class="empty"><div class="empty-icon">' + icon("journal") + "</div>" +
        "<h3>Здесь будет ваша копилка</h3>" +
        "<p>Запишите ткань, иглу, нитку и натяжение удачного шва. В следующий раз не придётся подбирать заново.</p>" +
        '<a class="btn btn-primary" href="#/recipe/new">' + icon("plus") + "Новая настройка</a></div>";
    }

    if (demos.length) {
      html += '<section class="demo-block" aria-labelledby="demo-title"><div class="demo-head">' +
        '<h2 id="demo-title">Примеры</h2>' +
        "<p>Так выглядит запись. Можно открыть, изменить под себя или удалить.</p></div>" +
        demos.map(recipeCard).join("") + "</section>";
    }
    return shell(html, "journal");
  }

  /* ——— Форма настройки ——— */

  var NEEDLE_OPTIONS = [
    "Универсальная 70/10", "Универсальная 80/12", "Универсальная 90/14", "Универсальная 100/16",
    "Microtex 60/8", "Microtex 70/10", "Microtex 80/12",
    "Jersey 75/11", "Jersey 90/14", "Stretch 75/11", "Stretch 90/14",
    "Denim 90/14", "Denim 100/16", "Denim 110/18",
    "Leather 90/14", "Leather 100/16", "Topstitch 80/12",
    "Quilting 75/11", "Embroidery 75/11", "Twin 75/11", "Twin 90/14"
  ];
  var THREAD_OPTIONS = [
    "Полиэстер №40–50", "Полиэстер №60–80", "Полиэстер №30–40",
    "Хлопок №40–60", "Нить с эластаном", "Шёлковая нить", "Мононить"
  ];
  var FOOT_OPTIONS = DATA.feet.map(function (f) { return f.name; });

  function datalistHtml(id, options) {
    return '<datalist id="' + id + '">' + options.map(function (opt) {
      return '<option value="' + esc(opt) + '"></option>';
    }).join("") + "</datalist>";
  }

  function hintPanelHtml(typeId) {
    var ft = fabricTypeOf(typeId);
    if (!ft) {
      return '<div class="hint-panel hint-panel--empty" id="fabric-hint">' +
        '<p class="hint-title">' + icon("bulb") + "Подсказка по игле, нитке и лапке</p>" +
        '<p class="hint-tip" style="margin-top:0">Выберите тип ткани — покажем, что обычно подходит. Поля можно поправить под себя.</p>' +
        "</div>";
    }
    var pno = DATA.machine && DATA.machine.fabricDefaults ? DATA.machine.fabricDefaults[ft.id] : "";
    var pattern = pno ? machinePatternByNo(pno) : null;
    return '<div class="hint-panel" id="fabric-hint" aria-live="polite">' +
      '<p class="hint-title">' + icon("bulb") + "Подсказка для ткани «" + esc(ft.label) + "»</p>" +
      '<p class="hint-row"><span class="hint-key">Игла</span><span class="hint-val">' + esc(ft.needle) + "</span></p>" +
      '<p class="hint-row"><span class="hint-key">Нитка</span><span class="hint-val">' + esc(ft.thread) + "</span></p>" +
      '<p class="hint-row"><span class="hint-key">Лапка</span><span class="hint-val">' + esc(ft.foot) + "</span></p>" +
      (pattern ? '<p class="hint-row"><span class="hint-key">Строчка</span><span class="hint-val">' + esc(machinePatternLabel(pno)) + "</span></p>" : "") +
      (ft.tip ? '<p class="hint-tip">' + esc(ft.tip) + "</p>" : "") +
      "</div>";
  }

  function formView(recipe) {
    var isEdit = !!recipe;
    var base = { fabric: "", fabricType: "", needle: "", thread: "", foot: "", stitchNo: "", stitchLength: "", stitchWidth: "", tension: "", note: "" };
    FORM_FIELDS.forEach(function (field) {
      if (recipe && recipe[field] != null) base[field] = String(recipe[field]);
    });
    ui.draft = base;
    ui.editId = isEdit ? recipe.id : null;
    ui.auto = { needle: null, thread: null, foot: null, stitchNo: null };

    var d = ui.draft;
    var chips = DATA.fabricTypes.map(function (ft) {
      var active = d.fabricType === ft.id;
      return '<button type="button" class="chip' + (active ? " is-active" : "") + '" data-action="set-fabric-type" data-type="' + ft.id + '" aria-pressed="' + (active ? "true" : "false") + '">' + esc(ft.label) + "</button>";
    }).join("");
    var patternOptions = '<option value="">Не выбрана</option>' + (DATA.machine ? DATA.machine.patterns.map(function (p) {
      return '<option value="' + esc(p.no) + '"' + (d.stitchNo === p.no ? " selected" : "") + ">" + esc(machinePatternLabel(p.no)) + "</option>";
    }).join("") : "");

    var html = '<div class="form-top"><a class="icon-btn" href="#/journal" aria-label="Назад в журнал">' + icon("back") + "</a>" +
      '<div><p class="eyebrow">Журнал настроек' + (recipe && recipe.demo ? " · пример" : "") + "</p><h1>" + (isEdit ? "Настройка" : "Новая настройка") + "</h1></div></div>" +

      '<form id="recipe-form" novalidate autocomplete="off">' +

      '<section class="form-card">' +
      '<div class="field">' +
      '<label for="f-fabric">Ткань или изделие <span class="req" aria-hidden="true">*</span></label>' +
      '<input type="text" id="f-fabric" name="fabric" value="' + esc(d.fabric) + '" placeholder="Например, лён, летнее платье" maxlength="80" enterkeyhint="next">' +
      '<p class="field-error" id="fabric-error" role="alert" hidden>Напишите, для какой ткани или изделия настройка.</p>' +
      "</div>" +
      '<div class="field">' +
      '<span class="field-label" id="fabric-type-label">Тип ткани</span>' +
      '<div class="chip-select" role="group" aria-labelledby="fabric-type-label">' + chips + "</div>" +
      '<p class="field-help">Выберите — подставим иглу, нитку и лапку. Потом можно поменять.</p>' +
      "</div>" +
      hintPanelHtml(d.fabricType) +
      "</section>" +

      '<section class="form-card">' +
      '<h2 class="form-card-title">Настройки машины</h2>' +

      '<div class="field">' +
      '<label for="f-needle">Игла</label>' +
      '<input type="text" id="f-needle" name="needle" list="needle-options" value="' + esc(d.needle) + '" placeholder="Например, Универсальная 80/12" maxlength="80" enterkeyhint="next">' +
      '<p class="field-help">Тип и номер через пробел — например, Jersey 75/11.</p>' +
      "</div>" +

      '<div class="field">' +
      '<label for="f-thread">Нитка</label>' +
      '<input type="text" id="f-thread" name="thread" list="thread-options" value="' + esc(d.thread) + '" placeholder="Например, Полиэстер №40–50" maxlength="80" enterkeyhint="next">' +
      '<p class="field-help">Материал и номер; бывает с эластаном.</p>' +
      "</div>" +

      '<div class="field">' +
      '<label for="f-foot">Лапка</label>' +
      '<input type="text" id="f-foot" name="foot" list="foot-options" value="' + esc(d.foot) + '" placeholder="Например, Универсальная" maxlength="80" enterkeyhint="next">' +
      "</div>" +

      '<div class="field">' +
      '<label for="f-stitchNo">Строчка на машинке</label>' +
      '<select id="f-stitchNo" name="stitchNo">' + patternOptions + "</select>" +
      '<p class="field-help">Номер на круглом диске. У Janome Decor Excel Pro 5124 — от 1 до 24 или BH (петля).</p>' +
      "</div>" +

      '<div class="field-row">' +
      '<div class="field"><label for="f-stitchLength">Длина стежка</label><div class="input-suffix"><input type="text" id="f-stitchLength" name="stitchLength" value="' + esc(d.stitchLength) + '" placeholder="2,5" inputmode="decimal" maxlength="14" enterkeyhint="next"><span>мм</span></div></div>' +
      '<div class="field"><label for="f-stitchWidth">Ширина стежка</label><input type="text" id="f-stitchWidth" name="stitchWidth" value="' + esc(d.stitchWidth) + '" placeholder="4" inputmode="decimal" maxlength="14" enterkeyhint="next"></div>' +
      "</div>" +
      '<div class="field field--spaced"><label for="f-tension">Натяжение</label><input type="text" id="f-tension" name="tension" value="' + esc(d.tension) + '" placeholder="4" inputmode="decimal" maxlength="16" enterkeyhint="done"></div>' +
      '<p class="field-help" style="margin-top:9px">Длина и ширина — по шкалам вашей машинки (у Janome 5124: длина 0–4, ширина 0–6). Натяжение — цифра на её шкале. У строчек 2 и 16–24 длина задаётся автоматически.</p>' +
      "</section>" +

      '<section class="form-card">' +
      '<div class="field">' +
      '<label for="f-note">Заметка <span style="font-weight:500;color:var(--quiet)">— необязательно</span></label>' +
      '<textarea id="f-note" name="note" maxlength="600" placeholder="Что важно помнить: как лёг шов, на какой ткани проверяли, ширина зигзага…">' + esc(d.note) + "</textarea>" +
      "</div>" +
      "</section>" +

      datalistHtml("needle-options", NEEDLE_OPTIONS) +
      datalistHtml("thread-options", THREAD_OPTIONS) +
      datalistHtml("foot-options", FOOT_OPTIONS) +

      '<p class="form-disclaimer">Цифры — ориентир: у разных машин своя шкала натяжения. Номера строчек и диапазоны даны для Janome Decor Excel Pro 5124. Проверяйте на лоскутке той же ткани в два слоя.</p>' +

      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary btn-block">' + (isEdit ? "Сохранить изменения" : "Сохранить настройку") + "</button>" +
      '<a class="btn btn-ghost btn-block" href="#/journal">Отмена</a>' +
      "</div>" +

      (isEdit ? '<div class="danger-zone">' +
        '<button type="button" class="link-danger" data-action="ask-delete">Удалить настройку</button>' +
        '<div class="delete-confirm" id="delete-confirm" role="alertdialog" aria-labelledby="delete-question" hidden>' +
        '<p id="delete-question">Удалить «' + esc(recipe.fabric || "Без названия") + '»? Настройку нельзя будет вернуть.</p>' +
        '<div class="delete-confirm-actions">' +
        '<button type="button" class="btn btn-danger" data-action="confirm-delete">Да, удалить</button>' +
        '<button type="button" class="btn btn-ghost" data-action="cancel-delete">Оставить</button>' +
        "</div></div></div>" : "") +

      "</form>";

    return shell(html, "", { noNav: true, pageClass: "page--form" });
  }

  function applyFabricType(typeId) {
    if (!ui.draft) return;
    var ft = fabricTypeOf(typeId);
    if (!ft) return;
    ui.draft.fabricType = typeId;

    var defaults = {
      needle: ft.needle,
      thread: ft.thread,
      foot: ft.foot,
      stitchNo: DATA.machine && DATA.machine.fabricDefaults ? (DATA.machine.fabricDefaults[typeId] || "") : ""
    };
    ["needle", "thread", "foot", "stitchNo"].forEach(function (field) {
      var input = document.getElementById("f-" + field);
      var current = (input ? input.value : ui.draft[field] || "").trim();
      var lastAuto = ui.auto[field];
      var next = defaults[field] || "";
      if (next && (!current || current === lastAuto)) {
        if (input) input.value = next;
        ui.draft[field] = next;
        ui.auto[field] = next;
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll('.chip[data-action="set-fabric-type"]'), function (btn) {
      var on = btn.getAttribute("data-type") === typeId;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var panel = document.getElementById("fabric-hint");
    if (panel) panel.outerHTML = hintPanelHtml(typeId);
  }

  function saveRecipeFromForm() {
    var form = document.getElementById("recipe-form");
    if (!form) return;
    var draft = {};
    FORM_FIELDS.forEach(function (field) {
      if (field === "fabricType") {
        draft.fabricType = ui.draft ? ui.draft.fabricType : "";
        return;
      }
      var el = form.elements[field];
      draft[field] = el ? String(el.value).trim() : "";
    });
    if (!draft.fabric) {
      var fabricInput = document.getElementById("f-fabric");
      var errorEl = document.getElementById("fabric-error");
      if (errorEl) errorEl.hidden = false;
      if (fabricInput) {
        fabricInput.classList.add("is-invalid");
        fabricInput.focus();
        if (fabricInput.scrollIntoView) fabricInput.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      return;
    }
    var now = Date.now();
    var persisted;
    if (ui.editId) {
      var index = -1;
      for (var i = 0; i < state.recipes.length; i++) {
        if (state.recipes[i].id === ui.editId) { index = i; break; }
      }
      if (index >= 0) {
        var prev = state.recipes[index];
        state.recipes[index] = Object.assign({}, prev, draft, { demo: false, updatedAt: now });
      } else {
        state.recipes.push(Object.assign({ id: ui.editId, demo: false, createdAt: now, updatedAt: now }, draft));
      }
      persisted = persistRecipes();
    } else {
      state.recipes.push(Object.assign({ id: uid(), demo: false, createdAt: now, updatedAt: now }, draft));
      persisted = persistRecipes();
    }
    ui.draft = null;
    ui.editId = null;
    ui.auto = { needle: null, thread: null, foot: null, stitchNo: null };
    var go = function () {
      location.hash = "#/journal";
      showToast(persisted ? "Настройка сохранена" : "Не удалось сохранить в память браузера — запись пропадёт после перезагрузки");
    };
    go();
  }

  /* ——— Диагностика ——— */

  function problemCard(d) {
    return '<a class="problem-card" data-category="' + d.category + '" href="#/diag/' + d.id + '">' +
      '<span class="problem-icon">' + icon(d.category === "seam" ? "stitch" : "gear") + "</span>" +
      '<div class="problem-body"><h3 class="problem-title">' + esc(d.title) + "</h3>" +
      '<p class="problem-summary">' + esc(d.summary) + "</p></div>" +
      '<span class="problem-chevron">' + icon("chevron") + "</span></a>";
  }

  function diagnosticsView() {
    var seam = DATA.diagnostics.filter(function (d) { return d.category === "seam"; });
    var machine = DATA.diagnostics.filter(function (d) { return d.category === "machine"; });
    var html = topbar("Пошаговые подсказки", "Что не так?") +
      '<p class="page-lead">Выберите, что беспокоит. Проверяйте по порядку — от простого к сложному. Шаги можно отмечать.</p>' +
      '<h2 class="list-heading">Со швом</h2>' + seam.map(problemCard).join("") +
      '<h2 class="list-heading">С машинкой</h2>' + machine.map(problemCard).join("");
    return shell(html, "diagnostics");
  }

  function diagnosticDetailView(d) {
    var catLabel = d.category === "seam" ? "Шов" : "Машина";
    var steps = d.steps.map(function (text, i) {
      var key = d.id + "-" + i;
      var id = "step-" + key;
      var checked = ui.checked[key] ? " checked" : "";
      return '<li class="step"><input class="step-check" type="checkbox" id="' + id + '" data-key="' + key + '"' + checked + '>' +
        '<label for="' + id + '"><span class="step-box" aria-hidden="true"></span><span class="step-text">' + esc(text) + "</span></label></li>";
    }).join("");
    var related = (d.related || []).map(function (link) {
      return '<a class="related-link" href="' + link.href + '"><span>' + esc(link.label) + "</span>" + icon("chevron") + "</a>";
    }).join("");

    var html = '<header class="detail-head">' +
      '<a class="icon-btn" href="#/diagnostics" aria-label="Назад к диагностике">' + icon("back") + "</a>" +
      '<span class="type-badge" data-kind="diag">Диагностика · ' + catLabel + "</span></header>" +
      '<h1 class="detail-title">' + esc(d.title) + "</h1>" +
      '<p class="detail-summary">' + esc(d.summary) + "</p>" +
      '<section class="steps-card" aria-labelledby="steps-heading">' +
      '<h2 class="card-heading" id="steps-heading">Что проверить по порядку</h2>' +
      '<p class="field-help" style="margin:0 3px 4px 0">Отмечайте шаги, которые уже сделали.</p>' +
      '<ol class="steps">' + steps + "</ol></section>" +
      (d.note ? '<aside class="note-box"><strong>Важно</strong>' + esc(d.note) + "</aside>" : "") +
      (related ? '<nav class="related" aria-label="Смотрите также">' + related + "</nav>" : "");
    return shell(html, "diagnostics");
  }

  /* ——— Стежки ——— */

  var TAG_CLASSES = { "База": "", "Трикотаж": "tag--teal", "Подгибка": "tag--gold", "Фурнитура": "tag--berry", "Край": "tag--slate" };

  function tagClass(tag) {
    return TAG_CLASSES[tag] || "";
  }

  function stitchesView() {
    var cards = DATA.stitches.map(function (s) {
      return '<a class="stitch-card" href="#/stitch/' + s.id + '">' +
        '<div class="stitch-card-top"><span class="tag-pill ' + tagClass(s.tag) + '">' + esc(s.tag) + "</span></div>" +
        '<h3 class="stitch-title">' + esc(s.title) + "</h3>" +
        '<p class="stitch-summary">' + esc(s.summary) + "</p>" +
        '<span class="stitch-chevron">' + icon("chevron") + "</span></a>";
    }).join("");
    var html = topbar("Шпаргалка по операциям", "Стежки и подгибки") +
      '<p class="page-lead">Какой стежок для чего и что подкрутить, чтобы получилось аккуратно.</p>' +
      cards;
    return shell(html, "stitches");
  }

  function stitchDetailView(s) {
    var steps = s.steps.map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("");
    var html = '<header class="detail-head">' +
      '<a class="icon-btn" href="#/stitches" aria-label="Назад к стежкам">' + icon("back") + "</a>" +
      '<span class="tag-pill ' + tagClass(s.tag) + '">Стежок · ' + esc(s.tag) + "</span></header>" +
      '<h1 class="detail-title">' + esc(s.title) + "</h1>" +
      '<p class="detail-summary">' + esc(s.summary) + "</p>" +
      '<section class="when-box"><h2 class="card-heading">Когда использовать</h2><p>' + esc(s.when) + "</p></section>" +
      '<section class="steps-card" aria-labelledby="stitch-steps-heading">' +
      '<h2 class="card-heading" id="stitch-steps-heading">Как настроить</h2>' +
      '<ol class="simple-steps">' + steps + "</ol></section>" +
      (s.tip ? '<aside class="tip-box"><strong>Совет</strong>' + esc(s.tip) + "</aside>" : "") +
      '<nav class="related" aria-label="Смотрите также">' +
      '<a class="related-link" href="#/reference/needles"><span>Подобрать иглу и нитку</span>' + icon("chevron") + "</a>" +
      '<a class="related-link" href="#/diagnostics"><span>Что не так со швом?</span>' + icon("chevron") + "</a>" +
      "</nav>";
    return shell(html, "stitches");
  }

  /* ——— Шпаргалки ——— */

  function needlesReferenceHtml() {
    var m = DATA.needleMarking;
    var parts = m.example.split("/");
    var guide = DATA.needleGuide.map(function (g) {
      return '<article class="ref-card"><p class="ref-fabric">' + esc(g.fabric) + "</p>" +
        '<h3 class="ref-name">' + esc(g.needle) + "</h3>" +
        '<p class="ref-why">' + esc(g.why) + "</p></article>";
    }).join("");
    var types = DATA.needleTypes.map(function (t) {
      return '<article class="ref-card"><h3 class="ref-glossary-title">' + esc(t.name) + "</h3>" +
        '<p class="ref-why">' + esc(t.why) + "</p></article>";
    }).join("");

    return '<section class="marking-card" aria-labelledby="marking-title">' +
      '<div class="marking-top">' +
      '<div class="marking-number" aria-hidden="true"><span>' + esc(parts[0] || "") + "</span><b>/</b><span>" + esc(parts[1] || "") + "</span></div>" +
      '<div><p class="marking-title" id="marking-title">' + esc(m.title) + "</p>" +
      '<div class="marking-legend"><div>' + esc(m.metric) + "</div><div>" + esc(m.us) + "</div></div></div>" +
      "</div>" +
      '<p class="marking-text">' + esc(m.text) + "</p></section>" +
      '<h2 class="list-heading">Какая игла для какой ткани</h2>' +
      '<div class="ref-stack">' + guide + "</div>" +
      '<h2 class="list-heading">Типы игл — для чего каждая</h2>' +
      '<div class="ref-stack">' + types + "</div>";
  }

  function threadsReferenceHtml() {
    var rows = DATA.threadGuide.map(function (t) {
      return '<article class="ref-card"><h3 class="ref-name">' + esc(t.name) + "</h3>" +
        '<p class="ref-why">' + esc(t.purpose) + "</p></article>";
    }).join("");
    var rules = DATA.threadRules.map(function (r) {
      return '<div class="rule-card"><h3>' + esc(r.title) + "</h3><p>" + esc(r.text) + "</p></div>";
    }).join("");
    return '<div class="info-strip">' + icon("info") + "<p>№ — толщина нитки: чем меньше число, тем толще нить. №40 толще, чем №60. Верхняя и нижняя нитки должны быть одной толщины.</p></div>" +
      '<h2 class="list-heading" style="margin-top:4px">Виды ниток</h2>' +
      '<div class="ref-stack">' + rows + "</div>" +
      '<h2 class="list-heading">Как подобрать нитку</h2>' +
      rules;
  }

  function feetReferenceHtml() {
    var rows = DATA.feet.map(function (f) {
      return '<article class="ref-card"><h3 class="ref-glossary-title">' + esc(f.name) + "</h3>" +
        '<p class="ref-why">' + esc(f.purpose) + "</p></article>";
    }).join("");
    return '<h2 class="list-heading" style="margin-top:0">Для чего какая лапка</h2>' +
      '<div class="ref-stack">' + rows + "</div>";
  }

  function machineCountText(group) {
    if (!DATA.machine) return "";
    var total = DATA.machine.patterns.length;
    if (!group || group === "all") return "Все " + total + " позиций: 24 строчки и петля BH.";
    var n = DATA.machine.patterns.filter(function (p) { return p.group === group; }).length;
    return "Показано " + n + " из " + total + ".";
  }

  function machineProfileHtml() {
    var m = DATA.machine;
    if (!m) return "";
    var facts = m.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("");
    return '<article class="machine-hero-card">' +
        '<div class="machine-hero-media">' +
          '<img class="machine-hero-img" src="assets/machine-hero.jpg" width="1000" height="677" alt="Швейная машина Janome Decor Excel Pro 5124">' +
          '<span class="machine-hero-tag">Фото твоей машинки</span>' +
        '</div>' +
        '<div class="machine-hero-body">' +
          '<p class="eyebrow">Janome</p>' +
          '<h2 class="machine-hero-title">Decor Excel Pro 5124</h2>' +
          '<p class="machine-hero-lead">' + esc(m.intro) + "</p>" +
          '<ul class="machine-fact-list">' + facts + "</ul>" +
        "</div>" +
      "</article>" +

      '<a class="machine-map-cta" href="#/machine/patterns">' +
        '<span class="machine-map-cta-icon">' + icon("stitch") + "</span>" +
        '<span class="machine-map-cta-text">' +
          '<span class="eyebrow">Карта строчек</span>' +
          "<strong>24 строчки и петля BH</strong>" +
          '<span class="machine-map-cta-sub">Номер на диске → что он делает, какая лапка и настройки</span>' +
        "</span>" +
        '<span class="machine-map-arrow">' + icon("chevron") + "</span>" +
      "</a>" +

      '<section class="machine-section" aria-labelledby="machine-controls-title">' +
        '<div class="section-head"><h2 id="machine-controls-title">Где что крутить</h2></div>' +

        '<article class="machine-guide-card">' +
          '<figure class="machine-photo">' +
            '<img src="assets/machine-panel.jpg" width="1100" height="389" loading="lazy" alt="Панель Janome: шкалы, окно-подсказка и нумерованный ряд строчек">' +
          "</figure>" +
          '<div class="machine-guide-body">' +
            '<p class="eyebrow">Панель-подсказка</p>' +
            "<h3>Машинка сама показывает ориентиры</h3>" +
            "<p>Круглый ребристый диск на правой боковине выбирает строчку. Поворачивайте его, пока красная метка на панели не встанет под нужным номером.</p>" +
            '<ul class="machine-bullets">' +
              "<li><b>Три красные полосы</b> в окне — рекомендуемые натяжение (шкала 0–9), ширина (0–6) и длина (0–4).</li>" +
              "<li><b>Буквы над узорами</b> (A, G, F, C, R) — какая лапка нужна.</li>" +
              "<li><b>Красная полоса</b> — рекомендуемый диапазон для выбранной строчки, а не жёсткое правило. Проверяйте на лоскутке.</li>" +
            "</ul>" +
          "</div>" +
        "</article>" +

        '<article class="machine-guide-card">' +
          '<figure class="machine-photo machine-photo--controls">' +
            '<img src="assets/machine-controls.jpg" width="900" height="692" loading="lazy" alt="Три бегунка справа: ширина, длина и скорость">' +
            '<span class="photo-pin" style="left:71%;top:43%">1</span>' +
            '<span class="photo-pin" style="left:71%;top:64%">2</span>' +
            '<span class="photo-pin" style="left:71%;top:85%">3</span>' +
          "</figure>" +
          '<div class="machine-guide-body">' +
            '<p class="eyebrow">Три бегунка справа</p>' +
            "<h3>Ширина, длина и скорость</h3>" +
            '<ol class="machine-slider-list">' +
              '<li><span class="slider-num">1</span><div><h4>Ширина зигзага — верхний</h4><p>0–6. Чем больше цифра, тем шире зигзаг (до 6,5 мм). Для прямой строчки №1 этот бегунок двигает иглу влево или ставит её по центру.</p></div></li>' +
              '<li><span class="slider-num">2</span><div><h4>Длина стежка — средний</h4><p>0–4. Чем больше цифра, тем длиннее стежок. У строчек 2 и 16–24 длина задаётся автоматически, бегунок на них не влияет.</p></div></li>' +
              '<li><span class="slider-num">3</span><div><h4>Скорость — нижний</h4><p>Одна стрелка — медленно, две — быстрее, три — быстро. Для плотных тканей, петли и сложных узоров выбирайте скорость ниже.</p></div></li>' +
            "</ol>" +
            '<div class="machine-extra">' +
              "<p><b>Выбор строчки</b> — круглый ребристый диск на правой боковине.</p>" +
              "<p><b>Натяжение верхней нити</b> — слева вверху, под откидной крышкой. Шкала 0–9; окно на панели показывает рекомендуемый диапазон. Для прямой строчки это 2–6.</p>" +
              "<p><b>Петля</b> — лапка R: пуговицу вложите в держатель, рычаг петли опустите до упора. Сначала сделайте пробную петлю на лоскутке.</p>" +
            "</div>" +
          "</div>" +
        "</article>" +

        '<article class="machine-guide-card">' +
          '<figure class="machine-photo">' +
            '<img src="assets/machine-needle.jpg" width="900" height="618" loading="lazy" alt="Игольная пластина, лапка и шпулька под прозрачной крышкой">' +
          "</figure>" +
          '<div class="machine-guide-body">' +
            '<p class="eyebrow">Игла и шпулька</p>' +
            "<h3>Что видно на пластине</h3>" +
            '<ul class="machine-bullets">' +
              "<li><b>Лапка</b> стоит над иглой. Меняя её, поднимите иглу, нажмите рычажок сзади держателя и наденьте новую лапку до щелчка.</li>" +
              "<li><b>Шпулька</b> лежит под прозрачной крышкой. Нить должна идти по белым направляющим, как на фото.</li>" +
              "<li><b>Разметка на пластине</b> помогает вести припуск: 5/8″ ≈ 1,6 см, 3/8″ ≈ 1 см.</li>" +
            "</ul>" +
            '<p class="machine-small">Перед заменой иглы и чисткой челночного отсека выключайте машину.</p>' +
          "</div>" +
        "</article>" +
      "</section>";
  }

  function machinePatternCardHtml(p) {
    function cell(label, value) {
      return "<div><dt>" + esc(label) + "</dt><dd>" + esc(value) + "</dd></div>";
    }
    return '<article class="machine-pattern-card" data-group="' + esc(p.group) + '" data-pattern="' + esc(p.no) + '" id="machine-pattern-' + esc(p.no) + '">' +
      '<div class="machine-pattern-head">' +
        '<span class="machine-pattern-no">' + esc(p.no) + "</span>" +
        '<div class="machine-pattern-heading">' +
          '<h2 class="machine-pattern-title">' + esc(p.title) + "</h2>" +
          '<p class="machine-pattern-use">' + esc(p.use) + "</p>" +
        "</div>" +
      "</div>" +
      '<dl class="machine-pattern-settings">' +
        cell("Ширина", p.width) + cell("Длина", p.length) + cell("Лапка", p.foot) + cell("Натяжение", p.tension) +
      "</dl>" +
      (p.note ? '<p class="machine-pattern-note">' + esc(p.note) + "</p>" : "") +
      (p.link ? '<a class="machine-pattern-link" href="' + esc(p.link) + '"><span>' + esc(p.linkLabel || "Подробнее") + "</span>" + icon("chevron") + "</a>" : "") +
    "</article>";
  }

  function applyMachineFilter(group) {
    if (!DATA.machine) return;
    if (!group) group = "all";
    ui.machineGroup = group;
    var cards = app.querySelectorAll(".machine-pattern-card");
    Array.prototype.forEach.call(cards, function (card) {
      card.hidden = group !== "all" && card.getAttribute("data-group") !== group;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.machine-filters .chip[data-action="filter-machine"]'), function (btn) {
      var on = btn.getAttribute("data-group") === group;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var count = document.getElementById("machine-pattern-count");
    if (count) count.textContent = machineCountText(group);
  }

  function machinePatternsView() {
    var m = DATA.machine;
    if (!m) return notFoundView();
    var filters = [{ id: "all", label: "Все" }].concat(m.patternGroups);
    // Фильтр — временный: при новом входе в карту снова показываем все строчки.
    ui.machineGroup = "all";
    var activeGroup = "all";
    var chips = filters.map(function (g) {
      var active = g.id === activeGroup;
      return '<button type="button" class="chip' + (active ? " is-active" : "") + '" data-action="filter-machine" data-group="' + esc(g.id) + '" aria-pressed="' + (active ? "true" : "false") + '">' + esc(g.label) + "</button>";
    }).join("");
    var cards = m.patterns.map(machinePatternCardHtml).join("");
    var feet = m.feet.map(function (f) {
      return '<li><span class="foot-letter">' + esc(f.letter) + "</span><span>" + esc(f.name) + "</span></li>";
    }).join("");
    var html = '<div class="form-top">' +
        '<a class="icon-btn" href="#/reference/machine" aria-label="Назад к машинке">' + icon("back") + "</a>" +
        '<div><p class="eyebrow">Janome Decor Excel Pro 5124</p><h1>Строчки на диске</h1></div>' +
      "</div>" +
      '<p class="page-lead">Поверните круглый диск на правой боковине до нужного номера. Панель сама покажет натяжение, ширину, длину и лапку.</p>' +
      '<div class="machine-filter-head">' +
        '<div class="chip-select machine-filters" role="group" aria-label="Группа строчек">' + chips + "</div>" +
        '<p class="machine-count" id="machine-pattern-count" aria-live="polite">' + esc(machineCountText(activeGroup)) + "</p>" +
      "</div>" +
      '<div class="machine-pattern-list" id="machine-pattern-list">' + cards + "</div>" +
      '<section class="machine-feet-card" aria-labelledby="machine-feet-title">' +
        '<h2 class="list-heading" id="machine-feet-title">Буквы лапок</h2>' +
        '<ul class="machine-feet-list">' + feet + "</ul>" +
      "</section>" +
      '<p class="form-disclaimer">Диапазоны — из инструкции Janome Decor Excel Pro 5124. У строчек 2 и 16–24 длина задаётся автоматически. Названия узоров 16–18 и 22–23 даны по рисунку на панели. Проверяйте на лоскутке.</p>';
    return shell(html, "reference");
  }

  function referenceView(tab) {
    if (tab !== "needles" && tab !== "threads" && tab !== "feet" && tab !== "machine") tab = "needles";
    var tabs = [
      { id: "needles", label: "Иглы" },
      { id: "threads", label: "Нитки" },
      { id: "feet", label: "Лапки" },
      { id: "machine", label: "Машина" }
    ];
    var segmented = '<nav class="segmented" aria-label="Разделы шпаргалки">' + tabs.map(function (t) {
      return '<a class="segment' + (t.id === tab ? " is-active" : "") + '" href="#/reference/' + t.id + '"' + (t.id === tab ? ' aria-current="page"' : "") + ">" + t.label + "</a>";
    }).join("") + "</nav>";

    var isMachine = tab === "machine";
    var body = tab === "needles" ? needlesReferenceHtml() : tab === "threads" ? threadsReferenceHtml() : tab === "feet" ? feetReferenceHtml() : machineProfileHtml();
    var html = topbar(isMachine ? "Janome Decor Excel Pro 5124" : "Карманные шпаргалки", isMachine ? "Моя машинка" : "Иглы, нитки, лапки") +
      '<p class="page-lead">' + (isMachine ? "Фото твоей машинки, назначение регуляторов и все 24 строчки с настройками." : "Коротко о том, что помогает подобрать иглу, нитку и лапку под ткань.") + "</p>" +
      segmented + body +
      '<p class="form-disclaimer" style="margin-top:18px">' + (isMachine ? "Номера, диапазоны и рекомендации — из инструкции Janome Decor Excel Pro 5124. Это ориентиры: проверяйте на лоскутке." : "Это ориентиры. Настройки зависят от машины, ткани и нитки — проверяйте на лоскутке.") + "</p>";
    return shell(html, "reference");
  }

  /* ——— Поиск: экран ——— */

  function resultCard(doc) {
    return '<a class="result-card" href="' + doc.href + '">' +
      '<span class="type-badge" data-kind="' + doc.kind + '">' + esc(doc.kindLabel) + "</span>" +
      '<h3 class="result-title">' + esc(doc.title) + "</h3>" +
      '<p class="result-snippet">' + esc(clip(doc.summary, 180)) + "</p></a>";
  }

  function searchResultsHtml(q) {
    if (!q) {
      return '<div class="search-empty"><h2>Спросите своими словами</h2>' +
        "<p>Например: «петляет», «пропускает стежки», «игла для трикотажа». Поиск идёт по журналу, диагностике, стежкам, шпаргалкам и карте машинки.</p>" +
        queryChipsHtml(true) + "</div>";
    }
    var res = runSearch(q);
    if (!res.primary.length) {
      return '<div class="search-empty"><h2>Ничего не нашлось</h2>' +
        "<p>Попробуйте короче или другими словами: «петляет», «игла», «трикотаж».</p>" +
        queryChipsHtml(true, ["петляет", "игла", "трикотаж"]) + "</div>";
    }
    var total = res.primary.length + res.related.length;
    var countLabel = res.exact
      ? "Нашлось <b>" + total + "</b> " + plural(total, "подсказка", "подсказки", "подсказок") + " по запросу «" + esc(q) + "»"
      : "Точного совпадения нет. Вот что похоже по смыслу:";
    var html = '<div class="search-results-head"><p class="result-count">' + countLabel + "</p></div>" +
      res.primary.map(resultCard).join("");
    if (res.related.length) {
      html += '<h2 class="list-heading">Ещё по теме</h2>' + res.related.map(resultCard).join("");
    }
    return html;
  }

  function searchView(q) {
    var query = String(q || "").trim();
    var html = topbar("Журнал, диагностика, шпаргалки", "Поиск") +
      searchFormHtml("search-input", query, "Например: петляет") +
      '<div id="search-results" aria-live="polite">' + searchResultsHtml(query) + "</div>";
    return shell(html, "");
  }

  function notFoundView() {
    return shell('<div class="not-found"><h1>Такой страницы нет</h1><p>Возможно, ссылка устарела.</p><a class="btn btn-primary" href="#/">На главную</a></div>', "");
  }

  /* ——— Маршрутизация ——— */

  function safeDecode(segment) {
    try { return decodeURIComponent(segment); } catch (e) { return segment; }
  }

  function parseHash() {
    var raw = location.hash || "";
    if (raw.charAt(0) === "#") raw = raw.slice(1);
    if (!raw) raw = "/";
    var qIndex = raw.indexOf("?");
    var path = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    var query = qIndex >= 0 ? raw.slice(qIndex + 1) : "";
    return {
      segments: path.split("/").filter(Boolean).map(safeDecode),
      params: new URLSearchParams(query)
    };
  }

  function viewFor(route) {
    var s = route.segments;
    if (!s.length) return homeView();
    var top = s[0];
    if (top === "journal" && s.length === 1) return journalView();
    if (top === "recipe" && s.length === 2) {
      if (s[1] === "new") return formView(null);
      var recipe = null;
      for (var i = 0; i < state.recipes.length; i++) {
        if (state.recipes[i].id === s[1]) { recipe = state.recipes[i]; break; }
      }
      return recipe ? formView(recipe) : notFoundView();
    }
    if (top === "diagnostics" && s.length === 1) return diagnosticsView();
    if (top === "diag" && s.length === 2) {
      var diag = DATA.diagnostics.filter(function (d) { return d.id === s[1]; })[0];
      return diag ? diagnosticDetailView(diag) : notFoundView();
    }
    if (top === "stitches" && s.length === 1) return stitchesView();
    if (top === "stitch" && s.length === 2) {
      var stitch = DATA.stitches.filter(function (st) { return st.id === s[1]; })[0];
      return stitch ? stitchDetailView(stitch) : notFoundView();
    }
    if (top === "machine" && s.length === 2 && s[1] === "patterns") return machinePatternsView();
    if (top === "reference") return referenceView(s[1] || "needles");
    if (top === "search") return searchView(route.params.get("q") || "");
    return notFoundView();
  }

  function render() {
    var route = parseHash();
    app.innerHTML = viewFor(route);
    window.scrollTo(0, 0);
  }

  /* ——— Тост ——— */

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 3400);
  }

  /* ——— Голосовой поиск ——— */

  function startVoiceSearch(btn) {
    var form = btn.closest("form");
    var input = form ? form.querySelector('input[name="q"]') : null;

    if (ui.recognition) {
      try { ui.recognition.abort(); } catch (e) { /* уже остановлен */ }
      return;
    }

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("Голосовой ввод не поддерживается этим браузером. Напишите запрос.");
      if (input) input.focus();
      return;
    }

    var rec;
    try { rec = new SR(); } catch (e) {
      showToast("Не получилось включить микрофон. Напишите запрос.");
      return;
    }
    rec.lang = "ru-RU";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    ui.recognition = rec;

    var finished = false;
    var defaultPlaceholder = input ? (input.getAttribute("data-placeholder") || "Что случилось? Напр.: петляет") : "";

    function cleanup() {
      if (finished) return;
      finished = true;
      ui.recognition = null;
      btn.classList.remove("is-listening");
      btn.setAttribute("aria-label", "Голосовой поиск");
      if (input) input.placeholder = defaultPlaceholder;
    }

    btn.classList.add("is-listening");
    btn.setAttribute("aria-label", "Слушаю… Нажмите, чтобы остановить");
    if (input) input.placeholder = "Говорите…";
    showToast("Слушаю… Скажите, что случилось");

    rec.onresult = function (event) {
      var text = "";
      try { text = String(event.results[0][0].transcript || "").trim(); } catch (e) { text = ""; }
      cleanup();
      if (!text || !input || !form) {
        showToast("Не удалось распознать. Попробуйте ещё раз или напишите запрос.");
        return;
      }
      input.value = text;
      showToast("Ищу: «" + text + "»");
      if (typeof form.requestSubmit === "function") {
        try { form.requestSubmit(); return; } catch (e) { /* ниже — обычный submit */ }
      }
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    };

    rec.onerror = function (event) {
      var code = event && event.error;
      cleanup();
      if (code === "aborted") return;
      if (code === "not-allowed" || code === "service-not-allowed") {
        showToast("Разрешите микрофон, чтобы искать голосом.");
      } else if (code === "no-speech") {
        showToast("Не расслышала. Попробуйте ещё раз или напишите запрос.");
      } else if (code === "network") {
        showToast("Голосовой поиск не работает без сети. Напишите запрос.");
      } else {
        showToast("Не получилось распознать. Напишите запрос.");
      }
    };

    rec.onend = function () {
      cleanup();
    };

    try {
      rec.start();
    } catch (e) {
      cleanup();
      showToast("Не получилось включить микрофон. Напишите запрос.");
    }
  }

  /* ——— События ——— */

  app.addEventListener("submit", function (event) {
    var form = event.target;
    if (form.classList && form.classList.contains("js-search-form")) {
      event.preventDefault();
      var input = form.querySelector('input[name="q"]');
      var q = input ? String(input.value || "").trim() : "";
      if (!q) {
        showToast("Напишите, что ищете");
        if (input) input.focus();
        return;
      }
      if (input) input.blur();
      var next = "#/search?q=" + encodeURIComponent(q);
      if (location.hash === next) {
        var box = document.getElementById("search-results");
        if (box) box.innerHTML = searchResultsHtml(q);
      } else {
        location.hash = next;
      }
      return;
    }
    if (form.id === "recipe-form") {
      event.preventDefault();
      saveRecipeFromForm();
    }
  });

  app.addEventListener("click", function (event) {
    var el = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!el) return;
    var action = el.getAttribute("data-action");

    if (action === "set-fabric-type") {
      applyFabricType(el.getAttribute("data-type"));
      return;
    }
    if (action === "filter-machine") {
      applyMachineFilter(el.getAttribute("data-group"));
      return;
    }
    if (action === "voice") {
      startVoiceSearch(el);
      return;
    }
    if (action === "ask-delete") {
      var box = document.getElementById("delete-confirm");
      if (box) {
        box.hidden = false;
        el.hidden = true;
        var first = box.querySelector("button");
        if (first) first.focus();
      }
      return;
    }
    if (action === "cancel-delete") {
      var box2 = document.getElementById("delete-confirm");
      if (box2) box2.hidden = true;
      var trigger = document.querySelector('[data-action="ask-delete"]');
      if (trigger) { trigger.hidden = false; trigger.focus(); }
      return;
    }
    if (action === "confirm-delete") {
      if (!ui.editId) return;
      var before = state.recipes.length;
      state.recipes = state.recipes.filter(function (r) { return r.id !== ui.editId; });
      if (state.recipes.length === before) return;
      var persisted = persistRecipes();
      ui.editId = null;
      ui.draft = null;
      location.hash = "#/journal";
      showToast(persisted ? "Настройка удалена" : "Настройка удалена, но браузер не сохранил изменения");
    }
  });

  app.addEventListener("input", function (event) {
    var target = event.target;
    if (!target || !target.name) return;
    if (target.closest && target.closest("#recipe-form") && ui.draft) {
      if (FORM_FIELDS.indexOf(target.name) !== -1) {
        ui.draft[target.name] = target.value;
      }
      if (target.name === "fabric") {
        target.classList.remove("is-invalid");
        var errorEl = document.getElementById("fabric-error");
        if (errorEl) errorEl.hidden = true;
      }
    }
  });

  app.addEventListener("change", function (event) {
    var target = event.target;
    if (target && target.name && ui.draft && target.closest && target.closest("#recipe-form") && FORM_FIELDS.indexOf(target.name) !== -1) {
      ui.draft[target.name] = target.value;
    }
    if (target && target.classList && target.classList.contains("step-check")) {
      var key = target.getAttribute("data-key");
      if (key) {
        if (target.checked) ui.checked[key] = true;
        else delete ui.checked[key];
      }
    }
  });

  window.addEventListener("hashchange", function () {
    if (ui.recognition) {
      try { ui.recognition.abort(); } catch (e) { /* ignore */ }
    }
    render();
  });

  /* ——— Старт ——— */

  state.recipes = loadRecipes();
  render();
})();
