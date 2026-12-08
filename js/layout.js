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
})();