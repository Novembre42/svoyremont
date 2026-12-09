/* Shared calculation for the wall calculator and shopping list. */
(function () {
  "use strict";
  function calculate(p) {
    var ranges = { L: [0.5, 100], W: [0.5, 100], H: [1, 10], RW: [0.1, 5],
      RL: [0.5, 100], REP: [0, 200], TRIM: [0, 30], RES: [0, 30] };
    var valid = Object.keys(ranges).every(function (key) {
      var v = p[key], r = ranges[key];
      return Number.isFinite(v) && v >= r[0] && v <= r[1] &&
        Math.abs(v * 100 - Math.round(v * 100)) < 1e-7 &&
        (["REP", "TRIM", "RES"].indexOf(key) < 0 || Number.isInteger(v));
    });
    if (!valid) return { error: "Проверьте размеры и допустимые значения в полях." };
    // Use integer centimetres to avoid off-by-one at exact boundaries.
    var perimeter = 2 * (Math.round(p.L * 100) + Math.round(p.W * 100));
    var blank = Math.round(p.H * 100) + p.TRIM;
    var drop = p.REP ? Math.ceil(blank / p.REP) * p.REP : blank;
    var perRoll = Math.floor(Math.round(p.RL * 100) / drop);
    if (!perRoll) return { error: "Рулон короче одной заготовки. Проверьте длину рулона, высоту стены и раппорт." };
    var strips = Math.ceil(perimeter / Math.round(p.RW * 100));
    var withReserve = Math.ceil(strips * (100 + p.RES) / 100);
    return { perimeter: perimeter / 100, blank: blank / 100, drop: drop / 100, strips: strips,
      withReserve: withReserve, perRoll: perRoll, rolls: Math.ceil(withReserve / perRoll) };
  }
  // Run-length groups keep the diagram compact even for thousands of rolls.
  function cuttingPlan(p, result) {
    if (!result || result.error) return [];
    var groups = [];
    var next = 1;
    var capacity = result.perRoll;
    var rollCm = Math.round(p.RL * 100);
    var stepCm = Math.round(result.drop * 100);
    function add(count, wall, spare) {
      if (!count) return;
      groups.push({ first: next, last: next + count - 1, wall: wall, spare: spare,
        wallCm: wall * stepCm, spareCm: spare * stepCm,
        leftCm: rollCm - (wall + spare) * stepCm });
      next += count;
    }
    var spare = result.withReserve - result.strips;
    var tail = result.strips % capacity;
    add(Math.floor(result.strips / capacity), capacity, 0);
    if (tail) {
      var withTail = Math.min(spare, capacity - tail);
      add(1, tail, withTail);
      spare -= withTail;
    }
    add(Math.floor(spare / capacity), 0, capacity);
    if (spare % capacity) add(1, 0, spare % capacity);
    return groups;
  }
  function fromQuery(q) {
    var values = {};
    ["L", "W", "H", "RW", "RL", "REP", "TRIM", "RES"].forEach(function (key) {
      var raw = q.get(key);
      values[key] = raw && /^\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : NaN;
    });
    return values;
  }
  var api = { calculate: calculate, cuttingPlan: cuttingPlan, fromQuery: fromQuery };
  if (typeof module === "object" && module.exports) module.exports = api;
  else window.WallpaperMath = api;
})();
