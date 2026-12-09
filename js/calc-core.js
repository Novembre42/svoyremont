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

  /* Предзаполнение полей из query-параметров: map {id поля: имя параметра}.
     Возвращает число применённых значений (для авто-расчёта после подстановки). */
  function prefill(map) {
    var qs;
    try { qs = new URLSearchParams(window.location.search); } catch (e) { return 0; }
    var applied = 0;
    for (var id in map) {
      if (!Object.prototype.hasOwnProperty.call(map, id)) continue;
      var v = qs.get(map[id]);
      if (v === null || v === "") continue;
      var el = document.getElementById(id);
      if (!el) continue;
      el.value = v;
      applied++;
    }
    return applied;
  }

  /* Цель Метрики через единую точку SRTrack (build.py). Параметры — только имя калькулятора,
     без персональных данных. Реестр целей: docs/INSTRUCTIONS_ANALYTICS.md §3. */
  function goal(name, calc) {
    if (window.SRTrack) window.SRTrack(name, { calc: calc || "unknown" });
  }

  /* Кнопки «Копировать результат», «Печать» и «Сбросить» под формой.
     calcName — имя калькулятора для целей аналитики. */
  function actions(root, form, result, calcName) {
    if (!root || !form || !result) return;
    var initial = result.innerHTML;
    var bar = document.createElement("div");
    bar.className = "calc-actions";

    if (form.addEventListener) {
      form.addEventListener("submit", function () { goal("calc_submit", calcName); });
    }

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Копировать результат";
    copyBtn.addEventListener("click", function () {
      goal("calc_copy", calcName);
      copy(plain(result)).then(function () {
        copyBtn.textContent = "Скопировано";
        setTimeout(function () { copyBtn.textContent = "Копировать результат"; }, 1500);
      });
    });

    var printBtn = document.createElement("button");
    printBtn.type = "button";
    printBtn.textContent = "Печать";
    printBtn.addEventListener("click", function () {
      goal("calc_print", calcName);
      try { window.print(); } catch (e) { /* печать недоступна — цель уже отправлена */ }
    });

    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.textContent = "Сбросить";
    resetBtn.addEventListener("click", function () {
      form.reset();
      result.innerHTML = initial;
    });

    bar.appendChild(copyBtn);
    bar.appendChild(printBtn);
    bar.appendChild(resetBtn);
    root.appendChild(bar);
  }

  window.CalcCore = { fmt: fmt, actions: actions, plain: plain, prefill: prefill, goal: goal };
})();