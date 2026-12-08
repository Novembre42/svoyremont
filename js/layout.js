/* Мелкая интерактивность: карусель, боковая панель (десктоп-сворачивание и
   мобильное выезжающее меню), cookie-уведомление. Без зависимостей. */
(function () {
  "use strict";

  // Карусель: кнопки прокручивают контейнер на ширину карточки.
  var car = document.querySelector(".carousel");
  if (car) {
    var btns = document.querySelectorAll(".car-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var dir = parseInt(this.getAttribute("data-car"), 10) || 1;
        var first = car.querySelector(".card");
        var step = first ? first.getBoundingClientRect().width + 16 : 320;
        car.scrollBy({ left: dir * step, behavior: "smooth" });
      });
    }
  }

  // ---------- боковая панель ----------
  // Два независимых режима:
  //  - десктоп (>900px): сворачивание за экран, состояние в localStorage;
  //  - мобильные (<=900px): выезжающее меню поверх контента (nav-open).
  var body = document.body;
  var sidebar = document.getElementById("site-sidebar");
  var overlay = document.getElementById("nav-overlay");
  var toggleBtn = document.getElementById("sidebar-toggle");   // возврат у левого края при свёрнутой панели
  var collapseBtn = document.getElementById("sidebar-collapse"); // сворачивание в шапке панели (десктоп)
  var navOpenBtn = document.getElementById("nav-open");   // бургер в топбаре (мобильные)
  var navCloseBtn = document.getElementById("nav-close"); // крестик в шапке панели (мобильные)
  var mqMobile = window.matchMedia("(max-width: 900px)");

  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  function setBtnAria(btn, collapsed, openLabel, closeLabel) {
    if (!btn) return;
    btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    var label = collapsed ? openLabel : closeLabel;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }

  function syncCollapseAria() {
    var collapsed = body.classList.contains("nav-collapsed");
    setBtnAria(toggleBtn, collapsed, "Показать боковую панель", "Скрыть боковую панель");
    setBtnAria(collapseBtn, collapsed, "Показать боковую панель", "Скрыть боковую панель");
    // Скрытая панель не должна попадать под фокус: visibility: hidden в CSS
    // уже исключает её из tab-порядка; подстрахуемся, если браузер старый.
    if (sidebar) {
      if (collapsed && !mqMobile.matches) sidebar.setAttribute("inert", "");
      else sidebar.removeAttribute("inert");
    }
  }

  function setCollapsed(collapsed, persist) {
    body.classList.toggle("nav-collapsed", collapsed);
    if (persist) store("navCollapsed", collapsed ? "1" : "0");
    syncCollapseAria();
  }

  // Одно состояние sidebarOpen для обеих кнопок: сворачивание — в шапке панели,
  // возврат — фиксированная кнопка у левого края. Фокус уходит на видимую кнопку.
  if (collapseBtn) {
    collapseBtn.addEventListener("click", function () {
      setCollapsed(true, true);
      if (toggleBtn) toggleBtn.focus();
    });
  }
  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      setCollapsed(false, true);
      if (collapseBtn) collapseBtn.focus();
    });
  }

  // Мобильное выезжающее меню.
  var lastMobileTrigger = null;

  function setMobileOpen(open, restoreFocus) {
    body.classList.toggle("nav-open", open);
    if (overlay) overlay.hidden = !open;
    if (navOpenBtn) navOpenBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (sidebar && mqMobile.matches) {
      if (open) sidebar.removeAttribute("inert");
      else sidebar.setAttribute("inert", "");
    }
    if (open && navCloseBtn) navCloseBtn.focus();
    else if (!open && restoreFocus && lastMobileTrigger) { lastMobileTrigger.focus(); lastMobileTrigger = null; }
  }

  if (navOpenBtn) {
    navOpenBtn.addEventListener("click", function () {
      lastMobileTrigger = navOpenBtn;
      setMobileOpen(true, false);
    });
  }
  if (navCloseBtn) {
    navCloseBtn.addEventListener("click", function () { setMobileOpen(false, true); });
  }
  if (overlay) {
    overlay.addEventListener("click", function () { setMobileOpen(false, true); });
  }
  // Клик по ссылке в меню закрывает выезжающую панель.
  var navLinks = document.querySelectorAll(".sidebar .nav a");
  for (var j = 0; j < navLinks.length; j++) {
    navLinks[j].addEventListener("click", function () {
      if (body.classList.contains("nav-open")) setMobileOpen(false, false);
    });
  }
  // Escape закрывает мобильное меню.
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Escape" || e.key === "Esc") && body.classList.contains("nav-open")) {
      setMobileOpen(false, true);
    }
  });

  // Смена брейкпоинта: мобильное меню не переносим в десктоп-состояние и
  // наоборот; синхронизируем aria/inert.
  function onBreakpoint() {
    if (mqMobile.matches) {
      body.classList.remove("nav-collapsed"); // состояние десктопа на мобильных не применяется
      setMobileOpen(false, false);
    } else {
      body.classList.remove("nav-open");
      if (overlay) overlay.hidden = true;
      if (navOpenBtn) navOpenBtn.setAttribute("aria-expanded", "false");
    }
    syncCollapseAria();
  }
  if (mqMobile.addEventListener) mqMobile.addEventListener("change", onBreakpoint);
  else if (mqMobile.addListener) mqMobile.addListener(onBreakpoint);

  // Начальное состояние: класс nav-collapsed уже выставлен инлайн-скриптом
  // в <body> до отрисовки (без скачка); синхронизируем aria/inert.
  syncCollapseAria();
  if (mqMobile.matches) {
    body.classList.remove("nav-collapsed");
    setMobileOpen(false, false);
  }

  // Уведомление о cookie (требование оферты РСЯ п. 3.7.11.2): показываем один раз.
  var bar = document.getElementById("cookie-bar");
  if (bar) {
    var cookieOk = null;
    try { cookieOk = localStorage.getItem("cookieOk"); } catch (e) {}
    if (!cookieOk) bar.hidden = false;
    var cookieBtn = document.getElementById("cookie-ok");
    if (cookieBtn) {
      cookieBtn.addEventListener("click", function () {
        bar.hidden = true;
        try { localStorage.setItem("cookieOk", "1"); } catch (e) {}
      });
    }
  }
})();