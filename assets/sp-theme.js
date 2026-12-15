/* STUDIO PILATES — JS léger, sans dépendance. Chargé en defer. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Révélation au scroll (désactivée si reduced-motion) */
  const initReveal = (root = document) => {
    const els = root.querySelectorAll('.sp-reveal:not(.is-in)');
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }),
      { rootMargin: '0px 0px -10% 0px' }
    );
    els.forEach((el) => io.observe(el));
  };

  /* Sticky add-to-cart : délègue toujours au vrai formulaire produit Dawn
     (variantes, disponibilité, panier latéral restent natifs). */
  class SpStickyAtc extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.mainSection;
      this.mainButton = document.querySelector(`#ProductSubmitButton-${this.sectionId}`);
      this.priceTarget = this.querySelector('[data-sticky-price]');
      this.button = this.querySelector('button');
      if (!this.mainButton || !this.button) return;

      this.button.addEventListener('click', () => this.mainButton.click());
      this.sync();
      new MutationObserver(() => this.sync()).observe(this.mainButton, { attributes: true, childList: true, subtree: true });
      const priceSrc = document.querySelector(`#price-${this.sectionId}`);
      if (priceSrc) new MutationObserver(() => this.sync()).observe(priceSrc, { childList: true, subtree: true });

      const anchor = document.querySelector(`#ProductInfo-${this.sectionId} product-form`) || this.mainButton;
      new IntersectionObserver(([entry]) => {
        const passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        this.classList.toggle('is-visible', passed);
        this.toggleAttribute('inert', !passed);
        this.setAttribute('aria-hidden', String(!passed));
      }).observe(anchor);
    }
    sync() {
      const disabled = this.mainButton.hasAttribute('disabled');
      this.button.toggleAttribute('disabled', disabled);
      const label = this.mainButton.querySelector('span');
      if (label) this.button.querySelector('span').textContent = label.textContent.trim();
      const priceSrc = document.querySelector(`#price-${this.sectionId} .price-item--last, #price-${this.sectionId} .price-item--regular`);
      if (priceSrc && this.priceTarget) this.priceTarget.textContent = priceSrc.textContent.trim();
    }
  }
  if (!customElements.get('sp-sticky-atc')) customElements.define('sp-sticky-atc', SpStickyAtc);

  /* Recommandations complémentaires dans le panier latéral (jamais d'ajout automatique). */
  const loadCartRecos = async () => {
    const host = document.querySelector('[data-sp-cart-recos]');
    if (!host) return;
    const productId = host.dataset.productId;
    if (!productId) { host.innerHTML = ''; return; }
    try {
      const url = `${host.dataset.url}?product_id=${productId}&limit=3&intent=complementary&section_id=sp-cart-recommendations`;
      const html = await (await fetch(url)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const inner = doc.querySelector('[data-sp-cart-recos-inner]');
      host.innerHTML = inner && inner.children.length ? inner.innerHTML : '';
    } catch (e) { host.innerHTML = ''; }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    loadCartRecos();
    if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
      subscribe(PUB_SUB_EVENTS.cartUpdate, () => setTimeout(loadCartRecos, 50));
    }
  });
  document.addEventListener('shopify:section:load', (e) => initReveal(e.target));
})();
