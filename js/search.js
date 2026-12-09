/* Поиск по сайту: /search.json + простое взвешенное сопоставление. Без зависимостей. */
(function () {
  "use strict";
  var input = document.getElementById("q");
  var status = document.getElementById("search-status");
  var list = document.getElementById("search-results");
  if (!input || !list || !status) return;

  var index = null;
  var timer = null;
  var lastGoal = "";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function tokenize(q) {
    return q.toLowerCase().split(/[^0-9a-zа-яё]+/i).filter(function (t) {
      return t.length >= 2;
    });
  }

  function snippet(text, tokens) {
    var low = text.toLowerCase();
    var pos = -1;
    for (var i = 0; i < tokens.length && pos === -1; i++) pos = low.indexOf(tokens[i]);
    if (pos === -1) pos = 0;
    var start = Math.max(0, pos - 60);
    var end = Math.min(text.length, pos + 120);
    return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
  }

  /* Простое стеммирование: для длинных токенов ищем по префиксу из 5 символов,
     чтобы «плитка» находила «плитки», «плитку» и т.п. */
  function stem(tok) {
    return tok.length >= 5 ? tok.slice(0, 5) : tok;
  }

  function has(hay, tok) {
    return hay.indexOf(tok) !== -1 || hay.indexOf(stem(tok)) !== -1;
  }

  /* Ищем все токены (логическое И); вес: заголовок 8, категория 4, текст 1. */
  function score(item, tokens) {
    var title = item.title.toLowerCase();
    var cat = (item.category || "").toLowerCase();
    var text = item.text.toLowerCase();
    var s = 0;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      var inTitle = has(title, t);
      var inCat = has(cat, t);
      var inText = has(text, t);
      if (!inTitle && !inCat && !inText) return -1;
      s += (inTitle ? 8 : 0) + (inCat ? 4 : 0) + (inText ? 1 : 0);
    }
    return s;
  }

  function render(tokens) {
    if (!tokens.length) {
      list.innerHTML = "";
      status.textContent = "Введите запрос — покажу подходящие материалы и калькуляторы.";
      return;
    }
    var hits = [];
    for (var i = 0; i < index.length; i++) {
      var s = score(index[i], tokens);
      if (s > 0) hits.push([s, index[i]]);
    }
    hits.sort(function (a, b) {
      return b[0] - a[0] || a[1].title.localeCompare(b[1].title, "ru");
    });
    hits = hits.slice(0, 20);
    if (!hits.length) {
      list.innerHTML = "";
      status.textContent = "Ничего не найдено. Попробуйте другие слова — например, «плитка» или «ламинат».";
      return;
    }
    status.textContent = "Найдено: " + hits.length + ".";
    var goalKey = tokens.join(" ");
    if (window.SRTrack && goalKey !== lastGoal) {
      lastGoal = goalKey;
      window.SRTrack("search_use");
    }
    list.innerHTML = hits.map(function (h) {
      var it = h[1];
      return "<li><h2><a href=\"" + esc(it.url) + "\">" + esc(it.title) + "</a></h2>" +
        "<p class=\"meta\">" + esc(it.category) + " · " + esc(it.date) + "</p>" +
        "<p class=\"snippet\">" + esc(snippet(it.text, tokens)) + "</p></li>";
    }).join("");
  }

  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (index) render(tokenize(input.value));
    }, 250);
  });

  fetch("/search.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      index = data;
      var m = window.location.search.match(/[?&]q=([^&]*)/);
      if (m) {
        input.value = decodeURIComponent(m[1].replace(/\+/g, " "));
        render(tokenize(input.value));
      }
    })
    .catch(function () {
      status.textContent = "Индекс поиска недоступен — попробуйте позже.";
    });
})();