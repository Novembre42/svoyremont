/* Список покупок по комнате: материалы с количеством по выбранным покрытиям.
   Без зависимостей. Требует calc-core.js (CalcCore.actions). */
(function () {
  "use strict";
  var form = document.getElementById("shopping-form");
  if (!form) return;
  CalcCore.actions(document.getElementById("shopping-calc"), form, document.getElementById("shopping-result"), "shopping");

  var params = new URLSearchParams(window.location.search);
  var wallpaper = params.get("WP") === "1" ? WallpaperMath.fromQuery(params) : null;
  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }
  function fmt(n, d) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d });
  }
  function ceil(n) { return Math.ceil(n - 1e-9); }

  /* Расходные коэффициенты (паспортные типичные значения). */
  var RATE = {
    primer: 0.15,        // л/м², один слой
    puttyWall2: 1.2,     // кг/м², шпаклёвка под покраску (2 слоя)
    puttyWall1: 0.8,     // кг/м², под обои (1 слой)
    puttyFloor: 1.0,     // кг/м², выравнивание пола под ламинат
    paint: 0.2,          // л/м², 2 слоя
    plasterWall: 12.75,  // кг/м², слой 15 мм при 8,5 кг/м² на 10 мм
    plasterCeil: 8.5,    // кг/м², слой 10 мм
    glueTile: 4.0,       // кг/м², гребёнка 6 мм
    grout: 0.5,          // кг/м²
    rollArea: 10.05,     // м², рулон 1,06×10 м
    rollWaste: 1.1,      // запас на раппорт и подрезку
    tileWaste: 1.1,      // запас на плитку
    laminateWaste: 1.05, // запас на ламинат
    doorWidth: 0.9       // м, вычитается из плинтуса на каждую дверь
  };

  function list(items) {
    if (!items.length) return "";
    return "<ul>" + items.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul>";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("shopping-result");

    var L = num("sh-length");
    var W = num("sh-width");
    var H = num("sh-height");
    var openings = num("sh-openings");
    var doors = num("sh-doors");
    var walls = document.getElementById("sh-walls").value;
    var floor = document.getElementById("sh-floor").value;
    var ceiling = document.getElementById("sh-ceiling").value;

    var errors = [];
    var checks = [
      ["Длина комнаты", L, 0.5, 100],
      ["Ширина комнаты", W, 0.5, 100],
      ["Высота стен", H, 1, 10],
      ["Количество дверей", doors, 0, 10]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": от " + c[2] + " до " + c[3]);
    });
    if (openings === null) openings = 0;
    else if (openings < 0 || openings > 200) errors.push("Площади проёмов: от 0 до 200");
    if (walls === "none" && floor === "none" && ceiling === "none") {
      errors.push("выберите хотя бы одно покрытие");
    }
    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      return;
    }

    var perimeter = 2 * (L + W);
    var sWalls = perimeter * H - openings;
    var sFloor = L * W;
    var sCeil = L * W;
    if (sWalls <= 0) {
      out.innerHTML = '<p class="calc-error">Площадь стен получилась неположительной — проверьте размеры и проёмы.</p>';
      return;
    }

    var primerSurfaces = [];
    if (walls !== "none") primerSurfaces.push(sWalls);
    if (ceiling !== "none") primerSurfaces.push(sCeil);
    if (floor !== "none") primerSurfaces.push(sFloor);
    var primer = primerSurfaces.reduce(function (a, b) { return a + b; }, 0) * RATE.primer;

    var wallItems = [];
    var floorItems = [];
    var ceilItems = [];

    if (walls === "paint") {
      wallItems.push("Грунтовка: " + fmt(sWalls * RATE.primer) + " л");
      wallItems.push("Шпаклёвка (2 слоя): " + fmt(sWalls * RATE.puttyWall2, 0) + " кг");
      wallItems.push("Краска (2 слоя): " + fmt(sWalls * RATE.paint) + " л");
    } else if (walls === "wallpaper") {
      wallItems.push("Грунтовка: " + fmt(sWalls * RATE.primer) + " л");
      wallItems.push("Шпаклёвка (1 слой): " + fmt(sWalls * RATE.puttyWall1, 0) + " кг");
      var wp = wallpaper && [L, W, H].every(function (v, i) { return v === wallpaper[["L", "W", "H"][i]]; })
        ? WallpaperMath.calculate(wallpaper) : null;
      var back = new URLSearchParams({ L: L, W: W, H: H, FLOOR: floor, CEIL: ceiling, OPEN: openings, DOORS: doors });
      if (wallpaper) ["RW", "RL", "REP", "TRIM", "RES"].forEach(function (k) {
        if (Number.isFinite(wallpaper[k])) back.set(k, wallpaper[k]);
      });
      var link = '<a href="/tools/kalkulyator-rashoda-oboev/?' + back.toString().replace(/&/g, "&amp;") + '">';
      wallItems.push(wp && !wp.error
        ? "<strong>Обои: " + wp.rolls + " рул.</strong> (" + fmt(wallpaper.RW, 2) + " × " + fmt(wallpaper.RL, 2) +
          " м, запас " + wallpaper.RES + "%; проёмы не вычитались). " + link + "Проверить раскрой</a>"
        : link + "Рассчитать рулоны по размерам и раппорту</a>");
      wallItems.push("Клей для обоев: подберите по типу обоев и расходу на упаковке на " + fmt(sWalls) + " м².");
    } else if (walls === "tile") {
      wallItems.push("Грунтовка: " + fmt(sWalls * RATE.primer) + " л");
      wallItems.push("Плитка (с запасом 10%): " + fmt(sWalls * RATE.tileWaste) + " м²");
      wallItems.push("Клей для плитки (гребёнка 6 мм): " + fmt(sWalls * RATE.glueTile, 0) + " кг");
      wallItems.push("Затирка: " + fmt(sWalls * RATE.grout, 0) + " кг");
    } else if (walls === "plaster") {
      wallItems.push("Грунтовка: " + fmt(sWalls * RATE.primer) + " л");
      wallItems.push("Штукатурка (слой 15 мм): " + fmt(sWalls * RATE.plasterWall, 0) + " кг");
    }

    if (floor === "laminate") {
      floorItems.push("Грунтовка: " + fmt(sFloor * RATE.primer) + " л");
      floorItems.push("Шпаклёвка пола (выравнивающий слой): " + fmt(sFloor * RATE.puttyFloor, 0) + " кг");
      floorItems.push("Ламинат (с запасом 5%): " + fmt(sFloor * RATE.laminateWaste) + " м²");
      floorItems.push("Подложка: " + fmt(sFloor * RATE.laminateWaste) + " м²");
      var plinth = perimeter - doors * RATE.doorWidth;
      if (plinth > 0) floorItems.push("Плинтус (с запасом 5%): " + fmt(plinth * 1.05) + " м");
    } else if (floor === "tile") {
      floorItems.push("Грунтовка: " + fmt(sFloor * RATE.primer) + " л");
      floorItems.push("Плитка (с запасом 10%): " + fmt(sFloor * RATE.tileWaste) + " м²");
      floorItems.push("Клей для плитки: " + fmt(sFloor * RATE.glueTile, 0) + " кг");
      floorItems.push("Затирка: " + fmt(sFloor * RATE.grout, 0) + " кг");
    }

    if (ceiling === "paint") {
      ceilItems.push("Грунтовка: " + fmt(sCeil * RATE.primer) + " л");
      ceilItems.push("Шпаклёвка (2 слоя): " + fmt(sCeil * RATE.puttyWall2, 0) + " кг");
      ceilItems.push("Краска (2 слоя): " + fmt(sCeil * RATE.paint) + " л");
    } else if (ceiling === "wallpaper") {
      ceilItems.push("Грунтовка: " + fmt(sCeil * RATE.primer) + " л");
      ceilItems.push("Шпаклёвка (1 слой): " + fmt(sCeil * RATE.puttyWall1, 0) + " кг");
      ceilItems.push("Обои (рулон 1,06×10 м, +10%): " + ceil(sCeil * RATE.rollWaste / RATE.rollArea) + " рулонов");
    } else if (ceiling === "plaster") {
      ceilItems.push("Грунтовка: " + fmt(sCeil * RATE.primer) + " л");
      ceilItems.push("Штукатурка (слой 10 мм): " + fmt(sCeil * RATE.plasterCeil, 0) + " кг");
    }

    var html = "";
    if (walls !== "none") html += "<p><strong>Стены (" + fmt(sWalls) + " м²):</strong></p>" + list(wallItems);
    if (floor !== "none") html += "<p><strong>Пол (" + fmt(sFloor) + " м²):</strong></p>" + list(floorItems);
    if (ceiling !== "none") html += "<p><strong>Потолок (" + fmt(sCeil) + " м²):</strong></p>" + list(ceilItems);
    if (primer > 0) html += "<p><strong>Общий грунт по комнате:</strong> ≈ " + fmt(primer) + " л (учтён в позициях выше)</p>";

    html += '<p class="calc-formula">Формула: стены = 2×(L+W)×H − проёмы = ' + fmt(sWalls) + " м²; пол и потолок = L×W = " + fmt(sFloor) +
      " м². Расходы: грунт 0,15 л/м²; шпаклёвка 1,2/0,8 кг/м² (стены) и 1 кг/м² (пол); краска 0,2 л/м²; штукатурка 12,75/8,5 кг/м²; клей 4 кг/м²; затирка 0,5 кг/м²; обои на потолок — ориентир по площади, с запасом 10%; плинтус = периметр − 0,9 м на дверь. Допущения: типичные паспортные расходы; проверьте упаковки конкретных материалов и покупайте одной партией.</p>";

    out.innerHTML = html;
  });

  form.addEventListener("input", function () {
    document.getElementById("shopping-result").textContent = "Параметры изменились. Нажмите «Рассчитать».";
  });

  // Предзаполнение из URL (помощник по помещению): после подстановки считаем сразу.
  if (CalcCore.prefill({ "sh-length": "L", "sh-width": "W", "sh-height": "H", "sh-openings": "OPEN", "sh-doors": "DOORS", "sh-walls": "WALLS", "sh-floor": "FLOOR", "sh-ceiling": "CEIL" })) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();