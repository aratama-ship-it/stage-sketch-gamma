/* 場の入り(fade/rise)と矢印キー送り。reduced-motion時はCSS側で無効 */
(function () {
  "use strict";
  const scenes = Array.from(document.querySelectorAll(".scene"));
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("on"); });
  }, { threshold: 0.4 });
  scenes.forEach((s) => io.observe(s));

  const deck = document.getElementById("deck");
  document.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowRight" && e.key !== "ArrowUp" && e.key !== "ArrowLeft") return;
    const dir = (e.key === "ArrowDown" || e.key === "ArrowRight") ? 1 : -1;
    const i = Math.round(deck.scrollTop / window.innerHeight) + dir;
    const target = document.querySelectorAll(".scene-wrap")[Math.max(0, Math.min(scenes.length - 1, i))];
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: "smooth" }); }
  });
})();
