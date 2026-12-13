// The theme toggle, dropdowns, show-password buttons and the off-canvas
// sidebar come from megh-ui-future.js. This file adds what the kit doesn't.
(function () {
  // <form data-confirm="Delete Ada?">: ask before submitting. The message is
  // read from an attribute, never written into a script, so names can't break it.
  document.addEventListener("submit", (e) => {
    const message = e.target.dataset.confirm;
    if (message && !confirm(message)) e.preventDefault();
  });
})();
