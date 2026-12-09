/* F-12: try one row, then use two rows if it overflows. */
(() => {
  'use strict';
  const head = document.querySelector('.stage-sketch-head');
  if (!head) return;
  let scheduled = 0;
  function fit() {
    scheduled = 0;
    if (document.documentElement.matches('.stage-pwa-tablet,.stage-phone-viewer')) {
      head.classList.remove('gamma-header-fitted','gamma-header-two-rows');
      return;
    }
    head.classList.add('gamma-header-fitted');
    head.classList.remove('gamma-header-two-rows');
    if (head.scrollWidth > head.clientWidth + 1) head.classList.add('gamma-header-two-rows');
  }
  function queue() { if (!scheduled) scheduled = requestAnimationFrame(fit); }
  new ResizeObserver(queue).observe(head);
  new MutationObserver(queue).observe(head, {
    childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','hidden'],
  });
  new MutationObserver(records => {
    if (records.some(({attributeName}) => attributeName === 'lang' || attributeName === 'class' || attributeName.startsWith('data-contract-'))) queue();
  }).observe(document.documentElement, {attributes:true});
  addEventListener('resize', queue);
  document.fonts?.ready.then(queue);
  fit();
})();
