/* Mobil alsó sáv: a hero után megjelenik, a kalkulátornál eltűnik. */
(function () {
  'use strict';
  var dock = document.querySelector('.dock');
  var hero = document.querySelector('.hero, .b-hero');
  var planner = document.getElementById('tervezo');
  if (!dock || !hero || !planner || !('IntersectionObserver' in window)) return;
  var heroOut = false, plannerIn = false;
  function upd() { dock.classList.toggle('on', heroOut && !plannerIn); }
  new IntersectionObserver(function (e) { heroOut = !e[0].isIntersecting; upd(); }).observe(hero);
  new IntersectionObserver(function (e) { plannerIn = e[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(planner);
})();
