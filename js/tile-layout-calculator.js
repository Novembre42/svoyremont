/* Калькулятор раскладки плитки: количество с учётом рисунка + схема раскладки.
   Без зависимостей. Требует calc-core.js (CalcCore.actions/fmt). */
(function () {
  "use strict";
  var form = document.getElementById("tile-layout-form");
  if (!form) return;
  CalcCore.actions(document.getElementById("tile-layout-calc"), form, document.getElementById("tile-layout-result"), "tile");

  function num(id) {
    var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
    return isNaN(v) ? null : v;
  }
  function fmt(n, d) {
    return n.toLocaleString("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d });
  }
  function ceil(n) { return Math.ceil(n - 1e-9); }

  var WASTE = { straight: 0.05, half: 0.07, third: 0.10, diagonal: 0.15 };
  var WASTE_LABEL = { straight: "5%", half: "7%", third: "10%", diagonal: "15%" };

  /* Сетка плиток с учётом рисунка. Возвращает список плиток в метрах:
     { x, y, w, h, cut } — cut: плитка выходит за границу зоны (подрезка). */
  function buildGrid(L, H, tw, th, stepX, stepY, pattern) {
    var tiles = [];
    var cols = ceil(L / stepX);
    var rows = ceil(H / stepY);
    if (cols * rows > 4000) return { tiles: null, cols: cols, rows: rows };
    for (var r = 0; r < rows; r++) {
      var off = 0;
      if (pattern === "half") off = (r % 2) * (stepX / 2);
      else if (pattern === "third") off = (r % 3) * (stepX / 3);
      for (var c = 0; c < cols; c++) {
        var x = c * stepX + off;
        var y = r * stepY;
        var cut = (x + tw > L + 1e-6) || (y + th > H + 1e-6);
        tiles.push({ x: x, y: y, w: tw, h: th, cut: cut });
      }
    }
    return { tiles: tiles, cols: cols, rows: rows };
  }

  /* Диагональная схема: сетка повёрнута на 45° вокруг центра зоны. */
  function buildDiagonalGrid(L, H, tw, th, stepX, stepY) {
    var span = Math.sqrt(L * L + H * H);
    var need = ceil(span / Math.min(stepX, stepY)) + 2;
    var tiles = [];
    var cx = L / 2, cy = H / 2;
    var count = 0;
    for (var i = -need; i <= need; i++) {
      for (var j = -need; j <= need; j++) {
        var x = cx + i * stepX - tw / 2;
        var y = cy + j * stepY - th / 2;
        tiles.push({ x: x, y: y, w: tw, h: th, cut: false });
        if (++count > 4000) return { tiles: null };
      }
    }
    return { tiles: tiles, rotate: 45, cx: cx, cy: cy };
  }

  function renderPreview(L, H, tw, th, stepX, stepY, pattern, grid) {
    if (!grid || !grid.tiles) {
      return '<p class="calc-formula">Слишком много плиток для наглядной схемы (сетка крупнее 4000 элементов) — схема пропущена, расчёт ниже корректен.</p>';
    }
    var s = 320 / L;
    if (H * s > 240) s = 240 / H;
    var W = L * s, Hp = H * s;
    var rects = [];
    var g = grid.tiles;
    for (var i = 0; i < g.length; i++) {
      var t = g[i];
      var rx = t.x * s, ry = t.y * s, rw = t.w * s, rh = t.h * s;
      if (rx > W || ry > Hp || rx + rw < 0 || ry + rh < 0) continue; // вне видимой области
      rects.push('<rect x="' + rx.toFixed(2) + '" y="' + ry.toFixed(2) + '" width="' + rw.toFixed(2) + '" height="' + rh.toFixed(2) +
        '" fill="' + (t.cut ? "rgba(232,89,12,0.20)" : "var(--card)") + '" stroke="var(--line)" stroke-width="1"/>');
    }
    var transform = pattern === "diagonal" ?
      ' transform="rotate(45 ' + (grid.cx * s).toFixed(2) + ' ' + (grid.cy * s).toFixed(2) + ')"' : "";
    return '<svg viewBox="0 0 ' + W.toFixed(2) + ' ' + Hp.toFixed(2) + '" role="img" aria-label="Схема раскладки плитки: ' + fmt(L, 2) + ' на ' + fmt(H, 2) + ' метров" style="width:100%;height:auto;display:block;">' +
      '<defs><clipPath id="tl-clip"><rect x="0" y="0" width="' + W.toFixed(2) + '" height="' + Hp.toFixed(2) + '"/></clipPath></defs>' +
      '<g clip-path="url(#tl-clip)"><g' + transform + '>' + rects.join("") + '</g></g>' +
      '<rect x="0.5" y="0.5" width="' + (W - 1).toFixed(2) + '" height="' + (Hp - 1).toFixed(2) + '" fill="none" stroke="var(--blue)" stroke-width="1.5"/>' +
      '</svg>' +
      '<p class="calc-formula">Схема: плитка ' + fmt(tw * 1000, 0) + "×" + fmt(th * 1000, 0) + " мм, шов " + fmt(stepX * 0 + (stepX - tw) * 1000, 1) + " мм. Оранжевым — краевые подрезки. Схема упрощённая: смещение и диагональ показаны приблизительно.</p>";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("tile-layout-result");
    var preview = document.getElementById("tile-layout-preview");

    var L = num("tl-length");
    var H = num("tl-height");
    var TW = num("tl-tile-w");
    var TH = num("tl-tile-h");
    var G = num("tl-grout");
    var pattern = document.getElementById("tl-pattern").value;

    var errors = [];
    var checks = [
      ["Длина зоны", L, 0.3, 30],
      ["Высота зоны", H, 0.3, 30],
      ["Ширина плитки", TW, 50, 1200],
      ["Высота плитки", TH, 50, 1200],
      ["Ширина шва", G, 0, 20]
    ];
    checks.forEach(function (c) {
      if (c[1] === null) errors.push("Укажите: " + c[0]);
      else if (c[1] < c[2] || c[1] > c[3]) errors.push(c[0] + ": от " + c[2] + " до " + c[3]);
    });
    if (errors.length) {
      out.innerHTML = '<p class="calc-error">Проверьте ввод: ' + errors.join("; ") + ".</p>";
      if (preview) { preview.innerHTML = ""; preview.hidden = true; }
      return;
    }

    var area = L * H;
    var tw = TW / 1000, th = TH / 1000;
    var stepX = tw + G / 1000, stepY = th + G / 1000;
    var waste = WASTE[pattern];
    var total, gridHtml, formula;

    if (pattern === "diagonal") {
      var base = ceil(area / (tw * th));
      total = ceil(base * (1 + waste));
      var grid = buildDiagonalGrid(L, H, tw, th, stepX, stepY);
      gridHtml = renderPreview(L, H, tw, th, stepX, stepY, pattern, grid);
      formula = "Формула (диагональ): базовое количество = площадь ÷ площадь плитки = " + fmt(area, 2) + " ÷ " + fmt(tw * th, 3) +
        " = " + base + "; с запасом " + WASTE_LABEL.diagonal + " = " + total + " плиток.";
    } else {
      var grid2 = buildGrid(L, H, tw, th, stepX, stepY, pattern);
      if (!grid2.tiles) {
        out.innerHTML = '<p class="calc-error">Сетка слишком большая для расчёта по рядам — уменьшите зону или выберите плитку крупнее.</p>';
        if (preview) { preview.innerHTML = ""; preview.hidden = true; }
        return;
      }
      total = ceil(grid2.cols * grid2.rows * (1 + waste));
      gridHtml = renderPreview(L, H, tw, th, stepX, stepY, pattern, grid2);
      formula = "Формула: ряды = округление вверх(H ÷ (высота плитки + шв)) = " + grid2.rows +
        "; колонки = округление вверх(L ÷ (ширина плитки + шв)) = " + grid2.cols +
        "; всего = ряды × колонки × (1 + запас " + WASTE_LABEL[pattern] + ") = " + total + " плиток.";
    }

    out.innerHTML =
      "<p><strong>Площадь зоны:</strong> " + fmt(area, 2) + " м²</p>" +
      "<p><strong>Плитки с запасом (" + WASTE_LABEL[pattern] + "):</strong> " + total.toLocaleString("ru-RU") + " шт.</p>" +
      '<p class="calc-formula">' + formula +
      " Допущения: шов учтён в шаге сетки; запас покрывает средний бой и краевую подрезку; схема — упрощённая.</p>";
    if (preview) {
      preview.innerHTML = gridHtml;
      preview.hidden = false;
    }
  });

  // Предзаполнение из URL (помощник по помещению): после подстановки считаем сразу.
  if (CalcCore.prefill({ "tl-length": "L", "tl-height": "H", "tl-tile-w": "TW", "tl-tile-h": "TH", "tl-grout": "G", "tl-pattern": "PAT" })) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();