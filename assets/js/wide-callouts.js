// Dim the sticky TOC while an open "> [!wide]" callout overlaps it.
//
// A wide callout (.callout-wide, see main.css) keeps the prose's left edge and overflows to the
// right across the TOC column, painting over it. Whenever an open one vertically overlaps the
// TOC, .wide-over-toc goes on .post-grid and the CSS fades the TOC, so the part still showing
// above or below the block recedes instead of competing with it. Loaded by single.html only on
// posts that contain a wide callout.
(function () {
  var grid = document.querySelector(".post-grid");
  var toc = document.querySelector(".post-gutter-right");
  var wides = document.querySelectorAll(".callout-wide");
  if (!grid || !toc || !wides.length) return;

  var pending = false;
  function update() {
    pending = false;
    var t = toc.getBoundingClientRect();
    var over = false;
    if (t.height > 0) { // the TOC is hidden (display: none) below 900px
      for (var i = 0; i < wides.length && !over; i++) {
        var w = wides[i];
        if (w.tagName === "DETAILS" && !w.open) continue; // a folded one is just its title line
        var r = w.getBoundingClientRect();
        over = r.top < t.bottom && r.bottom > t.top;
      }
    }
    grid.classList.toggle("wide-over-toc", over);
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  document.addEventListener("toggle", schedule, true); // <details> open/close (doesn't bubble)
  update();
})();
