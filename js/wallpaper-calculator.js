/* Wall wallpaper: room dimensions → strips → shopping list. */
(function () {
  "use strict";
  var form = document.getElementById("wallpaper-form");
  if (!form) return;
  var out = document.getElementById("wallpaper-result");
  var next = document.getElementById("wallpaper-next");
  var plan = document.getElementById("wallpaper-plan");
  var rows = document.getElementById("wallpaper-plan-rows");
  var initial = out.textContent.trim();
  var map = { "wp-length": "L", "wp-width": "W", "wp-height": "H", "wp-roll-width": "RW",
    "wp-roll-length": "RL", "wp-repeat": "REP", "wp-trim": "TRIM", "wp-reserve": "RES" };
  var fmt = CalcCore.fmt;
  CalcCore.actions(document.getElementById("wallpaper-calc"), form, out, "wallpaper");

  function clear() {
    next.hidden = true;
    next.removeAttribute("href");
    out.textContent = initial;
    plan.hidden = true;
    rows.replaceChildren();
  }
  function renderPlan(p, r) {
    var total = Math.round(p.RL * 100);
    rows.innerHTML = WallpaperMath.cuttingPlan(p, r).map(function (row) {
      var name = row.first === row.last ? "Рулон " + row.first : "Рулоны " + row.first + "–" + row.last;
      function segment(type, cm) {
        return cm ? '<span class="wp-segment-' + type + '" style="flex-grow:' + cm + '"></span>' : "";
      }
      return '<li><strong>' + name + '</strong>' +
        '<div class="wp-ribbon" aria-hidden="true">' + segment("wall", row.wallCm) +
        segment("spare", row.spareCm) + segment("left", row.leftCm) + '</div>' +
        '<span class="wp-row-info">' + (row.first !== row.last ? "В каждом: " : "") +
        "на стены — " + row.wall + " шт. · в запас — " + row.spare +
        " шт. · остаток — " + fmt(row.leftCm / 100, 2) + " м из " + fmt(total / 100, 2) + " м</span></li>";
    }).join("");
    plan.hidden = false;
  }

  function render() {
    clear();
    var params = new URLSearchParams();
    Object.keys(map).forEach(function (id) { params.set(map[id], document.getElementById(id).value); });
    var p = WallpaperMath.fromQuery(params);
    var r = WallpaperMath.calculate(p);
    if (r.error) {
      var error = document.createElement("p");
      error.className = "calc-error";
      error.textContent = r.error;
      out.replaceChildren(error);
      return;
    }
    out.innerHTML = '<p class="wallpaper-total"><strong>' + r.rolls + ' рул.</strong> обоев к покупке</p>' +
      "<p>Периметр: " + fmt(r.perimeter, 2) + " м · Полосы: " + r.strips + " без запаса, " +
      r.withReserve + " с запасом · Из рулона: " + r.perRoll + " шт.</p>" +
      '<p class="calc-formula">Высота с подрезкой: ' + fmt(r.blank, 2) +
      " м. Шаг раскроя с учётом прямой стыковки: " + fmt(r.drop, 2) +
      " м. Делим " + r.withReserve + " на " + r.perRoll + " и округляем вверх.</p>";
    params.set("WP", "1");
    params.set("WALLS", "wallpaper");
    ["FLOOR", "CEIL", "OPEN", "DOORS"].forEach(function (key) {
      var v = new URLSearchParams(window.location.search).get(key);
      if (v !== null) params.set(key, v);
    });
    next.href = "/tools/spisok-pokupok-po-komnate/?" + params;
    next.hidden = false;
    renderPlan(p, r);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  form.addEventListener("input", clear);
  form.addEventListener("reset", clear);
  document.querySelectorAll("[data-wp-width]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.getElementById("wp-roll-width").value = button.dataset.wpWidth;
      document.getElementById("wp-roll-length").value = "10.05";
      clear();
    });
  });
  document.getElementById("wp-example").addEventListener("click", function () {
    var example = ["4", "3.5", "2.6", "0.53", "10.05", "0", "10", "0"];
    Object.keys(map).forEach(function (id, i) { document.getElementById(id).value = example[i]; });
    form.requestSubmit();
  });
  if (CalcCore.prefill(map)) {
    // Roll dimensions may not be known yet when arriving from the room assistant.
    if (form.checkValidity()) form.requestSubmit();
  }
})();
