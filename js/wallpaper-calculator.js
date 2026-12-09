/* Калькулятор расхода обоев с учётом раппора. Без зависимостей. */
(function () {
  "use strict";
  var form = document.getElementById("wallpaper-form");
  if (!form) return;
  CalcCore.actions(document.getElementById("wallpaper-calc"), form, document.getElementById("wallpaper-result"), "wallpaper");

  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }
  function fmt(n, d) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("wallpaper-result");
    var length = num("wp-length");
    var width = num("wp-width");
    var height = num("wp-height");
    var rollW = num("wp-roll-width");
    var rollL = num("wp-roll-length");
    var repeat = num("wp-repeat");

    var errors = [];
    var checks = [
      ["Длина комнаты", length, 0.5, 100],
      ["Ширина комнаты", width, 0.5, 100],
      ["Высота стен", height, 1, 10],
      ["Ширина рулона", rollW, 0.1, 5],
      ["Длина рулона", rollL, 0.5, 100]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": от " + c[2] + " до " + c[3]);
    });
    if (repeat === null || repeat < 0 || repeat > 200) errors.push("Раппор: от 0 до 200 см");

    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      return;
    }

    var perimeter = 2 * (length + width);
    var strips = Math.ceil(perimeter / rollW);
    strips = Math.ceil(strips * 1.1); // +10% на подгонку и косяки

    var trim = 0.10; // припуск на подрезку сверху и снизу
    var drop = height + trim + repeat / 100;
    var stripsPerRoll = Math.floor(rollL / drop);
    if (stripsPerRoll < 1) {
      out.innerHTML = '<p class="calc-error">Длины рулона не хватает даже на одну полосу при такой высоте — проверьте параметры.</p>';
      return;
    }
    var rolls = Math.ceil(strips / stripsPerRoll);

    out.innerHTML =
      "<p><strong>Периметр комнаты:</strong> " + fmt(perimeter) + " м</p>" +
      "<p><strong>Полос с запасом 10%:</strong> " + strips.toLocaleString("ru-RU") + " шт. (высота полосы " + fmt(drop, 2) + " м)</p>" +
      "<p><strong>Полос в рулоне:</strong> " + stripsPerRoll.toLocaleString("ru-RU") + "</p>" +
      "<p><strong>Рулонов:</strong> " + rolls.toLocaleString("ru-RU") + "</p>" +
      '<p class="calc-formula">Формула: P = 2×(L+W) = ' + fmt(perimeter) +
      " м; полосы = округление вверх(P ÷ ширина рулона × 1,1) = " + strips +
      " шт.; высота полосы = H + 0,1 м + раппор = " + fmt(drop, 2) +
      " м; полос в рулоне = floor(длина рулона ÷ высота полосы) = " + stripsPerRoll +
      "; рулоны = округление вверх(полосы ÷ полос в рулоне) = " + rolls +
      ". Допущения: запас 10% на подгонку и косяки; припуск на подрезку 10 см.</p>";
  });

  // Предзаполнение из URL (помощник по помещению): после подстановки считаем сразу.
  if (CalcCore.prefill({ "wp-length": "L", "wp-width": "W", "wp-height": "H", "wp-roll-width": "RW", "wp-roll-length": "RL", "wp-repeat": "REP" })) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();