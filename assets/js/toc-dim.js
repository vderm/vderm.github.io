// Fades the "On this page" TOC while a block wider than the prose (see --wide
// in main.css) passes behind it. Checks real overlap with the TOC's box, so a
// wide block elsewhere on the screen leaves it alone. No-ops below 900px,
// where the TOC is hidden.
(function () {
  var toc = document.querySelector('.post-gutter-right');
  var body = document.querySelector('.post-body');
  if (!toc || !body) return;
  var blocks = body.querySelectorAll('table, figure, img, iframe, pre');
  if (!blocks.length) return;

  var queued = false;

  function overlaps(a, b) {
    return a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
  }

  function update() {
    queued = false;
    var t = toc.getBoundingClientRect();
    var dim = false;
    if (t.width) {
      for (var i = 0; i < blocks.length && !dim; i++) {
        // Content of a closed <details> (a folded callout) keeps a layout box
        // in Chrome (content-visibility: hidden), so skip it explicitly.
        if (blocks[i].closest('details:not([open])')) continue;
        var r = blocks[i].getBoundingClientRect();
        if (r.width && overlaps(r, t)) dim = true;
      }
    }
    toc.classList.toggle('is-dimmed', dim);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);          // images change the layout as they arrive
  document.addEventListener('toggle', queue, true); // a callout opened or closed (doesn't bubble)
  queue();
})();
