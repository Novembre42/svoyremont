/* Общий каркас калькуляторов: формат, копирование, сброс. Без зависимостей.
   Подключается ДО скрипта конкретного калькулятора. */
(function () {
  "use strict";

  function fmt(n, digits) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: digits === undefined ? 1 : digits });
  }

  function plain(el) {
    return (el.innerText || "").replace(/\s+/g, " ").trim();
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* без буфера — молча пропускаем */ }
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* Кнопки «Копировать результат» и «Сбросить» под формой. */
  function actions(root, form, result) {
    if (!root || !form || !result) return;
    var initial = result.innerHTML;
    var bar = document.createElement("div");
    bar.className = "calc-actions";

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Копировать результат";
    copyBtn.addEventListener("click", function () {
      copy(plain(result)).then(function () {
        copyBtn.textContent = "Скопировано";
        setTimeout(function () { copyBtn.textContent = "Копировать результат"; }, 1500);
      });
    });

    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.textContent = "Сбросить";
    resetBtn.addEventListener("click", function () {
      form.reset();
      result.innerHTML = initial;
    });

    bar.appendChild(copyBtn);
    bar.appendChild(resetBtn);
    root.appendChild(bar);
  }

  window.CalcCore = { fmt: fmt, actions: actions, plain: plain };
})();