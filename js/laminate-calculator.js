/* Калькулятор расхода ламината и подложки. Без зависимостей. */
(function () {
  "use strict";
  var wrap = document.getElementById("laminate-calc");
  if (!wrap) return;
  var form = wrap.querySelector("form") || wrap;
  CalcCore.actions(wrap, form, document.getElementById("laminate-result"), "laminate");

  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }

  function fmt(n, digits) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: digits === undefined ? 1 : digits });
  }

  function calc() {
    var out = document.getElementById("laminate-result");
    var length = num("calc-length");
    var width = num("calc-width");
    var plankL = num("calc-plank-length");
    var plankW = num("calc-plank-width");
    var perPack = num("calc-per-pack");
    var waste = num("calc-waste");
    var rollL = num("calc-roll-length");
    var rollW = num("calc-roll-width");

    var errors = [];
    var checks = [
      ["Длина комнаты", length, 0.5, 100],
      ["Ширина комнаты", width, 0.5, 100],
      ["Длина планки", plankL, 100, 3000],
      ["Ширина планки", plankW, 80, 500],
      ["Планок в упаковке", perPack, 1, 50]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": допустимо от " + c[2] + " до " + c[3]);
    });
    if (waste === null || waste < 0 || waste > 30) errors.push("Запас: укажите число от 0 до 30 (%)");

    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      return;
    }

    var area = length * width;
    var plankArea = (plankL / 1000) * (plankW / 1000);
    var planksNeed = Math.ceil((area / plankArea) * (1 + waste / 100));
    var packs = Math.ceil(planksNeed / perPack);
    var packArea = packs * perPack * plankArea;

    var html = '<p><strong>Площадь комнаты:</strong> ' + fmt(area) + " м²</p>" +
      '<p><strong>Планок с запасом ' + fmt(waste, 0) + "%:</strong> " + planksNeed.toLocaleString("ru-RU") + " шт.</p>" +
      '<p><strong>Упаковок ламината:</strong> ' + packs.toLocaleString("ru-RU") +
      " (покроет " + fmt(packArea) + " м², остаток на подрезку и ремонт)</p>";

    var hasRoll = rollL !== null && rollW !== null && rollL > 0 && rollW > 0;
    if (hasRoll) {
      var underlayArea = area * 1.05; // нахлёст 5 см
      var rollArea = rollL * rollW;
      var rolls = Math.ceil(underlayArea / rollArea);
      html += "<p><strong>Подложка:</strong> " + fmt(underlayArea) + " м² с нахлёстом — " +
        rolls.toLocaleString("ru-RU") + " рул. (" + fmt(rollArea) + " м²/рулон)</p>";
    } else if (rollL !== null || rollW !== null) {
      html += '<p class="calc-error">Для расчёта подложки укажите и длину, и ширину рулона — либо оставьте оба поля пустыми.</p>';
    }
    html += '<p class="calc-formula">Формула: S = L×W = ' + fmt(area) +
      " м²; планок = округление вверх(S ÷ площадь планки × (1 + запас%)) = " + planksNeed.toLocaleString("ru-RU") +
      " шт.; упаковки = округление вверх(планок ÷ планок в упак.) = " + packs.toLocaleString("ru-RU") +
      ". Допущения: запас задаёте вы; подложка считается с нахлёстом 5 см.</p>";
    out.innerHTML = html;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    calc();
  });

  // Предзаполнение из URL (помощник по помещению): после подстановки считаем сразу.
  if (CalcCore.prefill({ "calc-length": "L", "calc-width": "W", "calc-plank-length": "PW", "calc-plank-width": "PH", "calc-per-pack": "PACK", "calc-waste": "WASTE" })) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();