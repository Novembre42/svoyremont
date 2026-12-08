/* Мелкая интерактивность: карусель и закрытие мобильного меню. Без зависимостей. */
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

  // Мобильное меню: клик по ссылке закрывает выезжающую панель.
  var toggle = document.getElementById("nav-toggle");
  if (toggle) {
    var links = document.querySelectorAll(".sidebar .nav a");
    for (var j = 0; j < links.length; j++) {
      links[j].addEventListener("click", function () { toggle.checked = false; });
    }
  }

  // Сворачиваемая боковая панель на десктопе (состояние помним в localStorage).
  var body = document.body;
  var savedNav = null;
  try { savedNav = localStorage.getItem("navCollapsed"); } catch (e) {}
  if (savedNav === "1" && window.matchMedia("(min-width: 901px)").matches) {
    body.classList.add("nav-collapsed");
  }
  var collapseBtn = document.getElementById("collapse-sidebar");
  if (collapseBtn) {
    collapseBtn.addEventListener("click", function () {
      body.classList.add("nav-collapsed");
      try { localStorage.setItem("navCollapsed", "1"); } catch (e) {}
    });
  }
  var openBtn = document.getElementById("open-sidebar");
  if (openBtn) {
    openBtn.addEventListener("click", function () {
      body.classList.remove("nav-collapsed");
      try { localStorage.setItem("navCollapsed", "0"); } catch (e) {}
    });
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