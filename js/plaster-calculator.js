/* Калькулятор расхода штукатурной смеси. Без зависимостей. */
(function () {
  "use strict";
  var form = document.getElementById("plaster-form");
  if (!form) return;
  CalcCore.actions(document.getElementById("plaster-calc"), form, document.getElementById("plaster-result"), "plaster");

  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }
  function fmt(n, d) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("plaster-result");
    var length = num("pl-length");
    var width = num("pl-width");
    var height = num("pl-height");
    var openings = num("pl-openings");
    var thickness = num("pl-thickness");
    var rate = num("pl-rate");
    var bag = num("pl-bag");

    var errors = [];
    var checks = [
      ["Длина комнаты", length, 0.5, 100],
      ["Ширина комнаты", width, 0.5, 100],
      ["Высота стен", height, 1, 10],
      ["Толщина слоя", thickness, 1, 150],
      ["Расход на 10 мм", rate, 1, 30],
      ["Фасовка мешка", bag, 1, 60]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": от " + c[2] + " до " + c[3]);
    });
    if (openings === null) openings = 0;
    else if (openings < 0 || openings > 200) errors.push("Площади проёмов: от 0 до 200");

    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      return;
    }

    var area = (2 * (length + width) * height) - openings;
    if (area <= 0) {
      out.innerHTML = '<p class="calc-error">Площадь стен получилась неположительной — проверьте размеры и проёмы.</p>';
      return;
    }
    var mixture = area * (thickness / 10) * rate * 1.1; // +10% запас
    var bags = Math.ceil(mixture / bag);

    out.innerHTML =
      "<p><strong>Площадь стен:</strong> " + fmt(area) + " м²</p>" +
      "<p><strong>Смеси с запасом 10%:</strong> " + fmt(mixture, 0) + " кг</p>" +
      "<p><strong>Мешков по " + fmt(bag, 1) + " кг:</strong> " + bags.toLocaleString("ru-RU") + "</p>" +
      '<p class="calc-formula">Формула: S = 2×(L+W)×H − проёмы = ' + fmt(area) +
      " м²; смесь = S × (толщина ÷ 10) × расход × 1,1 = " + fmt(mixture, 0) +
      " кг; мешки = округление вверх(смесь ÷ фасовка) = " + bags +
      ". Допущения: запас 10% на потери при замесе; расход и фасовка берутся с упаковки смеси.</p>";
  });

  // Предзаполнение из URL (помощник по помещению): после подстановки считаем сразу.
  if (CalcCore.prefill({ "pl-length": "L", "pl-width": "W", "pl-height": "H", "pl-openings": "OPEN", "pl-thickness": "TH", "pl-rate": "RATE", "pl-bag": "BAG" })) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();