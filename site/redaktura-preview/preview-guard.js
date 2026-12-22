// Isolated approval copy. Runs before any page controllers.
(() => {
  'use strict';
  const prefix = '/redaktura-preview/';
  const localURL = value => {
    if (!value || /^(?:#|tel:|mailto:|data:|blob:)/i.test(value)) return value;
    try {
      const url = new URL(value, location.href);
      if (url.origin !== location.origin && !['be-brand-spb.ru', 'www.be-brand-spb.ru'].includes(url.hostname)) return value;
      if (!url.pathname.startsWith(prefix)) url.pathname = prefix + url.pathname.replace(/^\/+/, '');
      return url.pathname + url.search + url.hash;
    } catch { return value; }
  };
  const normalize = root => {
    const nodes = root instanceof Element ? [root, ...root.querySelectorAll('a[href],form[action]')] : [...root.querySelectorAll('a[href],form[action]')];
    nodes.forEach(node => {
      const attr = node.matches('a[href]') ? 'href' : node.matches('form[action]') ? 'action' : null;
      if (!attr) return;
      const old = node.getAttribute(attr), next = localURL(old);
      if (next !== old) node.setAttribute(attr, next);
    });
  };
  new MutationObserver(records => records.forEach(record => {
    if (record.type === 'attributes') normalize(record.target);
    else record.addedNodes.forEach(node => { if (node instanceof Element) normalize(node); });
  })).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['href','action']});
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link) normalize(link);
  }, true);
  // Belt and braces: controller validation is allowed, but never a native submission.
  window.addEventListener('submit', event => event.preventDefault(), true);
  document.addEventListener('DOMContentLoaded', () => normalize(document));
})();
