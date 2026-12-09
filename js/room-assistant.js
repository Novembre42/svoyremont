/* Помощник по помещению: профиль комнаты -> порядок работ + ссылки на калькуляторы
   с предзаполненными данными. Без зависимостей (CalcCore необязателен здесь). */
(function () {
  "use strict";
  var form = document.getElementById("ra-form");
  if (!form) return;

  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function qs(params) {
    var parts = [];
    for (var k in params) {
      if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
      var v = params[k];
      if (v === null || v === undefined || v === "") continue;
      parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    }
    return parts.length ? "?" + parts.join("&") : "";
  }

  var A = {
    plaster: "/articles/shtukaturka-sten-po-mayakam-poryadok-rabot-i-kontrol-ploskosti/",
    putty: "/articles/shpaklevka-sten-svoimi-rukami/",
    tile: "/articles/ukladka-plitki-poshagovo-rezka-kley-zatirka-i-tipichnye-oshibki/",
    paint: "/articles/kak-vybrat-krasku-dlya-sten-i-pokrasit-steny-tipy-raskhod-valik-i-kist/",
    floor: "/articles/vyrovnyat-pol/",
    laminate: "/articles/vybrat-laminate-dlya-kvartiry/",
    hydro: "/articles/gidroizolyatsiya-vannoy-komnaty-pered-plitkoy-chto-realno-nuzhno/",
    calcPlaster: "/tools/kalkulyator-rashoda-shtukaturki/",
    calcTileLayout: "/tools/kalkulyator-raskladki-plitki/",
    calcLaminate: "/tools/kalkulyator-rashoda-laminata/",
    calcWallpaper: "/tools/kalkulyator-rashoda-oboev/",
    calcShopping: "/tools/spisok-pokupok-po-komnate/"
  };

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("ra-result");

    var L = num("ra-length"), W = num("ra-width"), H = num("ra-height");
    var OPEN = num("ra-openings"), DOORS = num("ra-doors");
    var type = document.getElementById("ra-type").value;
    var walls = document.getElementById("ra-walls").value;
    var floor = document.getElementById("ra-floor").value;
    var ceiling = document.getElementById("ra-ceiling").value;

    var errors = [];
    var checks = [
      ["Длина", L, 0.5, 30],
      ["Ширина", W, 0.5, 30],
      ["Высота", H, 1, 6],
      ["Двери", DOORS, 0, 10]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": от " + c[2] + " до " + c[3]);
    });
    if (OPEN === null) OPEN = 0;
    else if (OPEN < 0 || OPEN > 200) errors.push("Проёмы: от 0 до 200");
    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      return;
    }

    var stages = [];
    var links = [];
    var hasTile = walls === "tile" || floor === "tile";
    var needsPlaster = walls === "plaster" || ceiling === "plaster";

    stages.push({
      t: "Подготовка и грунт",
      x: "Обеспылить, смыть побелку, расшить трещины и заполнить их с армирующей лентой на стыках. Обеспылить и загрунтовать грунтом глубокого проникновения.",
      l: [{ h: A.putty, s: "Шпаклёвка: подготовка и составы" }]
    });

    if (type === "bath" && hasTile) {
      stages.push({
        t: "Гидроизоляция (санузел)",
        x: "Обмазочная гидроизоляция по полу и стенам в мокрых зонах с лентой на стыках — до укладки плитки.",
        l: [{ h: A.hydro, s: "Гидроизоляция ванной" }]
      });
    }

    if (walls === "plaster") {
      stages.push({
        t: "Штукатурка стен по маякам",
        x: "Выравнивание стен по маякам; контроль плоскости правилом. Под краску и обои после штукатурки нужна шпаклёвка.",
        l: [{ h: A.plaster, s: "Штукатурка по маякам" },
            { h: A.calcPlaster + qs({ L: L, W: W, H: H, OPEN: OPEN, TH: 15 }), s: "Калькулятор смеси с вашими размерами" }]
      });
    }
    if (walls !== "none" && walls !== "plaster") {
      stages.push({
        t: "Шпаклёвка стен",
        x: walls === "tile" ? "Под плитку шпаклёвка не нужна — достаточно прочного основания; выравнивание штукатуркой или наливом." :
          walls === "wallpaper" ? "Один тонкий слой под обои, шлифовка и обеспыливание." :
          "Два тонких слоя под покраску с шлифовкой и боковым светом.",
        l: [{ h: A.putty, s: "Шпаклёвка стен" }]
      });
    }
    if (walls === "paint") {
      stages.push({ t: "Покраска стен", x: "Грунт, два слоя валиком мокрым по мокрому, второй слой перпендикулярно первому.", l: [{ h: A.paint, s: "Как выбрать и покрасить стены" }] });
    } else if (walls === "wallpaper") {
      stages.push({ t: "Поклейка обоев", x: "Клей на стену или полосы по инструкции, стыки резать по шаблону, разглаживать от центра.", l: [{ h: A.calcWallpaper + qs({ L: L, W: W, H: H, FLOOR: floor, CEIL: ceiling, OPEN: OPEN, DOORS: DOORS }), s: "Калькулятор обоев с вашими размерами" }] });
    } else if (walls === "tile") {
      stages.push({ t: "Укладка плитки на стены", x: "Разметка, клей на гребёнку, уровень и СВП, затирка после схватывания клея.", l: [{ h: A.tile, s: "Укладка плитки пошагово" }, { h: A.calcTileLayout, s: "Калькулятор раскладки" }] });
    }

    if (ceiling === "plaster") {
      stages.push({ t: "Штукатурка потолка", x: "По маякам или по установленным точкам; тоньше 5 мм за проход не наносят.", l: [{ h: A.plaster, s: "Штукатурка по маякам" }] });
    } else if (ceiling === "paint" || ceiling === "wallpaper") {
      stages.push({ t: "Шпаклёвка и финиш потолка", x: "Тонкие слои сшлифовкой и боковым светом; под краску — два слоя, под обои — один.", l: [{ h: A.putty, s: "Шпаклёвка стен и потолка" }] });
      if (ceiling === "paint") stages.push({ t: "Покраска потолка", x: "Матовая краска, валик от дальнего угла, мокрым по мокрому.", l: [{ h: A.paint, s: "Как выбрать и покрасить стены" }] });
    }

    if (floor === "laminate") {
      stages.push({ t: "Основание пола", x: "Выравнивание и шпаклёвка пола под ламинат, обеспыливание, грунт.", l: [{ h: A.floor, s: "Выравнивание пола" }] });
      stages.push({ t: "Укладка ламината", x: "Подложка, зазор 10 мм от стен, плавающий способ; плинтус в конце.", l: [{ h: A.calcLaminate + qs({ L: L, W: W }), s: "Калькулятор ламината с вашими размерами" }, { h: A.laminate, s: "Выбор ламината" }] });
    } else if (floor === "tile") {
      stages.push({ t: "Укладка плитки на пол", x: "Разметка от центра, клей, СВП, затирка; деформационный зазор по периметру.", l: [{ h: A.tile, s: "Укладка плитки пошагово" }, { h: A.calcTileLayout, s: "Калькулятор раскладки" }] });
    }

    if (hasTile) {
      stages.push({ t: "Затирка и уборка", x: "Затирка швов через 24 часа, мытьё поверхности без агрессивной химии и абразива.", l: [] });
    }
    if (floor === "laminate") {
      stages.push({ t: "Плинтус и уборка", x: "Плинтус на клей или саморезы, закрытие зазоров; финальная уборка.", l: [] });
    }

    // Кнопки-калькуляторы с предзаполненными данными
    links.push({ h: A.calcShopping + qs({ L: L, W: W, H: H, OPEN: OPEN, DOORS: DOORS, WALLS: walls, FLOOR: floor, CEIL: ceiling }), s: "Смета покупок по комнате", primary: true });
    if (needsPlaster) links.push({ h: A.calcPlaster + qs({ L: L, W: W, H: H, OPEN: OPEN, TH: 15 }), s: "Смесь для штукатурки" });
    if (floor === "laminate") links.push({ h: A.calcLaminate + qs({ L: L, W: W }), s: "Ламинат и подложка" });
    if (walls === "wallpaper") links.push({ h: A.calcWallpaper + qs({ L: L, W: W, H: H, FLOOR: floor, CEIL: ceiling, OPEN: OPEN, DOORS: DOORS }), s: "Обои" });
    if (hasTile) links.push({ h: A.calcTileLayout, s: "Раскладка плитки" });

    var html = '<ol class="ra-stages">' + stages.map(function (st) {
      var l = st.l.map(function (x) { return '<a href="' + esc(x.h) + '">' + esc(x.s) + "</a>"; }).join(" · ");
      return "<li><strong>" + esc(st.t) + "</strong> — " + esc(st.x) + (l ? " <span class=\"ra-links\">" + l + "</span>" : "") + "</li>";
    }).join("") + "</ol>";
    html += '<div class="ra-buttons">' + links.map(function (x) {
      return '<a class="btn ' + (x.primary ? "btn-primary" : "btn-ghost") + '" href="' + esc(x.h) + '">' + esc(x.s) + " →</a>";
    }).join("") + "</div>";
    html += '<p class="calc-formula">Этапы собраны из выбранных покрытий: ' + esc(wallsLabel(walls)) + ", " + esc(floorLabel(floor)) + ", " + esc(ceilLabel(ceiling)) +
      ". Ссылки калькуляторов несут ваши размеры в query-параметрах и считают результат сразу. Допущения: состав работ типов, для конкретного основания корректируйте по состоянию стен и пола.</p>";
    out.innerHTML = html;
    if (window.SRTrack) window.SRTrack("assistant_plan", { type: type });
  });

  function wallsLabel(w) { return { paint: "стены — краска", plaster: "стены — штукатурка", wallpaper: "стены — обои", tile: "стены — плитка", none: "стены — без покрытия" }[w]; }
  function floorLabel(w) { return { laminate: "пол — ламинат", tile: "пол — плитка", none: "пол — без покрытия" }[w]; }
  function ceilLabel(w) { return { paint: "потолок — краска", plaster: "потолок — штукатурка", wallpaper: "потолок — обои", none: "потолок — без покрытия" }[w]; }
})();