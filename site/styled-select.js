/* BeBrand custom select enhancement. Load after the native selects exist. */
(() => {
  'use strict';

  const ROOT_SELECTOR = ':is(main, dialog[open])';
  const SELECT_SELECTOR = 'select#rc-type, select#rc-classes, select#rc-extra, select#rc-speed, select#rc-cert';
  const instances = new WeakMap();
  let sequence = 0;
  let active = null;

  function init() {
    document.querySelectorAll(`${ROOT_SELECTOR} ${SELECT_SELECTOR}`).forEach((select) => {
      if (!instances.has(select) && !select.disabled) instances.set(select, new CustomSelect(select));
    });
  }

  class CustomSelect {
    constructor(select) {
      this.select = select;
      this.id = `bb-select-${++sequence}`;
      this.labelId = `${this.id}-label`;
      this.listId = `${this.id}-listbox`;
      this.opened = false;
      this.typeBuffer = '';
      this.typeTimer = 0;
      this.originalTabindex = select.getAttribute('tabindex');
      select.classList.add('bb-select-native');
      select.setAttribute('aria-hidden', 'true');
      select.tabIndex = -1;

      this.button = document.createElement('button');
      this.button.type = 'button';
      this.button.className = 'bb-select';
      this.button.id = this.id;
      this.button.setAttribute('role', 'combobox');
      this.button.setAttribute('aria-haspopup', 'listbox');
      this.button.setAttribute('aria-expanded', 'false');
      this.button.setAttribute('aria-controls', this.listId);
      this.button.disabled = select.disabled;
      this.button.innerHTML = '<span class="bb-select__value"></span><span class="bb-select__chevron" aria-hidden="true"></span>';
      this.value = this.button.querySelector('.bb-select__value');

      const label = Array.from(select.labels || []).find((item) => item.textContent.trim());
      if (label) {
        label.id ||= this.labelId;
        this.button.setAttribute('aria-labelledby', label.id);
      } else if (select.getAttribute('aria-label')) {
        this.button.setAttribute('aria-label', select.getAttribute('aria-label'));
      } else if (select.title) {
        this.button.setAttribute('aria-label', select.title);
      }

      this.list = document.createElement('div');
      this.list.className = 'bb-select__popup';
      this.list.id = this.listId;
      this.list.setAttribute('role', 'listbox');
      this.list.setAttribute('aria-labelledby', label?.id || this.id);
      this.list.hidden = true;
      this.button.addEventListener('click', () => this.opened ? this.close() : this.open());
      this.button.addEventListener('keydown', (event) => this.onKeydown(event));
      this.select.addEventListener('change', () => this.sync());
      this.select.addEventListener('input', () => this.sync());
      this.renderOptions();
      select.insertAdjacentElement('afterend', this.button);
      this.sync();
    }

    renderOptions() {
      this.list.replaceChildren();
      Array.from(this.select.options).forEach((option, index) => {
        const row = document.createElement('div');
        row.className = 'bb-select__option';
        row.id = `${this.id}-option-${index}`;
        row.setAttribute('role', 'option');
        row.dataset.index = String(index);
        row.textContent = option.textContent.trim();
        row.setAttribute('aria-selected', option.selected ? 'true' : 'false');
        if (option.disabled) row.setAttribute('aria-disabled', 'true');
        row.addEventListener('pointerdown', (event) => event.preventDefault());
        row.addEventListener('click', () => {
          if (option.disabled) return;
          this.select.selectedIndex = index;
          this.select.dispatchEvent(new Event('input', { bubbles: true }));
          this.select.dispatchEvent(new Event('change', { bubbles: true }));
          this.sync();
          this.close();
          this.button.focus({ preventScroll: true });
        });
        this.list.append(row);
      });
    }

    sync() {
      if (!this.value) return;
      const selected = this.select.options[this.select.selectedIndex];
      this.value.textContent = selected?.textContent.trim() || '';
      this.button.disabled = this.select.disabled;
      this.list.querySelectorAll('[role="option"]').forEach((row) => {
        const selectedNow = Number(row.dataset.index) === this.select.selectedIndex;
        row.setAttribute('aria-selected', selectedNow ? 'true' : 'false');
        if (selectedNow && this.opened) this.button.setAttribute('aria-activedescendant', row.id);
      });
      if (this.opened) this.position();
    }

    open() {
      if (this.select.disabled || this.opened) return;
      if (active && active !== this) active.close();
      active = this;
      this.opened = true;
      this.button.setAttribute('aria-expanded', 'true');
      const dialog = this.select.closest('dialog[open]');
      (dialog || document.body).append(this.list);
      this.list.hidden = false;
      this.sync();
      const current = this.select.selectedIndex >= 0 ? this.select.selectedIndex : this.firstEnabled();
      this.activate(current);
      this.position();
      document.addEventListener('pointerdown', this.onOutside, true);
      document.addEventListener('keydown', this.onDocumentKey, true);
      window.addEventListener('resize', this.onViewport, { passive: true });
      window.addEventListener('scroll', this.onViewport, { passive: true, capture: true });
      window.visualViewport?.addEventListener('resize', this.onViewport, { passive: true });
      window.visualViewport?.addEventListener('scroll', this.onViewport, { passive: true });
    }

    close() {
      if (!this.opened) return;
      this.opened = false;
      this.button.setAttribute('aria-expanded', 'false');
      this.button.removeAttribute('aria-activedescendant');
      this.list.hidden = true;
      this.list.remove();
      document.removeEventListener('pointerdown', this.onOutside, true);
      document.removeEventListener('keydown', this.onDocumentKey, true);
      window.removeEventListener('resize', this.onViewport);
      window.removeEventListener('scroll', this.onViewport, true);
      window.visualViewport?.removeEventListener('resize', this.onViewport);
      window.visualViewport?.removeEventListener('scroll', this.onViewport);
      if (active === this) active = null;
    }

    position() {
      if (!this.opened) return;
      const rect = this.button.getBoundingClientRect();
      const vv = window.visualViewport;
      const topEdge = vv?.offsetTop || 0;
      const bottomEdge = topEdge + (vv?.height || window.innerHeight);
      const gap = 8;
      const below = bottomEdge - rect.bottom - gap;
      const above = rect.top - topEdge - gap;
      const up = below < Math.min(220, this.list.scrollHeight) && above > below;
      const room = Math.max(100, up ? above : below);
      const width = Math.min(rect.width, (vv?.width || window.innerWidth) - 24);
      this.list.style.position = 'fixed';
      this.list.style.left = `${Math.max(12, Math.min(rect.left, (vv?.width || window.innerWidth) - width - 12))}px`;
      this.list.style.width = `${width}px`;
      this.list.style.maxHeight = `${Math.min(320, room)}px`;
      this.list.style.top = up ? 'auto' : `${rect.bottom + gap}px`;
      this.list.style.bottom = up ? `${Math.max(0, (vv?.height || window.innerHeight) - rect.top + gap)}px` : 'auto';
    }

    onKeydown(event) {
      const enabled = this.enabledIndices();
      const current = Number(this.button.getAttribute('aria-activedescendant')?.split('-').pop());
      const currentIndex = Number.isFinite(current) ? current : this.select.selectedIndex;
      let next = currentIndex;
      if (event.key === 'ArrowDown') next = enabled.find((i) => i > currentIndex) ?? enabled[0];
      else if (event.key === 'ArrowUp') next = [...enabled].reverse().find((i) => i < currentIndex) ?? enabled.at(-1);
      else if (event.key === 'Home') next = enabled[0];
      else if (event.key === 'End') next = enabled.at(-1);
      else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!this.opened) this.open();
        else this.chooseActive();
        return;
      } else if (event.key === 'Escape') {
        if (this.opened) { event.preventDefault(); this.close(); }
        return;
      } else if (event.key === 'Tab') { this.close(); return; }
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        this.typeAhead(event.key);
        return;
      } else return;
      event.preventDefault();
      if (!this.opened) this.open();
      this.activate(next);
    }

    onDocumentKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); this.close(); this.button.focus({ preventScroll: true }); }
      else if (event.key === 'Tab') this.close();
    };
    onOutside = (event) => { if (!this.button.contains(event.target) && !this.list.contains(event.target)) this.close(); };
    onViewport = () => {
      if (!this.button.isConnected) this.close();
      else this.position();
    };

    enabledIndices() { return Array.from(this.select.options, (option, i) => option.disabled ? -1 : i).filter((i) => i >= 0); }
    firstEnabled() { return this.enabledIndices()[0] ?? 0; }
    activate(index) {
      if (index == null || this.select.options[index]?.disabled) return;
      const row = this.list.querySelector(`[data-index="${index}"]`);
      if (!row) return;
      this.button.setAttribute('aria-activedescendant', row.id);
      row.scrollIntoView({ block: 'nearest' });
    }
    chooseActive() {
      const id = this.button.getAttribute('aria-activedescendant');
      const index = Number(id?.slice(id.lastIndexOf('-') + 1));
      if (Number.isInteger(index) && !this.select.options[index]?.disabled) {
        this.select.selectedIndex = index;
        this.select.dispatchEvent(new Event('input', { bubbles: true }));
        this.select.dispatchEvent(new Event('change', { bubbles: true }));
        this.sync();
      }
      this.close();
    }
    typeAhead(char) {
      clearTimeout(this.typeTimer);
      this.typeBuffer += char.toLocaleLowerCase();
      this.typeTimer = window.setTimeout(() => { this.typeBuffer = ''; }, 700);
      const options = Array.from(this.select.options);
      const start = Math.max(0, options.findIndex((_, i) => i === this.select.selectedIndex) + 1);
      const ordered = options.map((_, i) => (start + i) % options.length);
      const match = ordered.find((i) => !options[i].disabled && options[i].textContent.trim().toLocaleLowerCase().startsWith(this.typeBuffer));
      if (match == null) return;
      if (!this.opened) this.open();
      this.activate(match);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  // Also catch a calculator dialog opened/inserted after initial page setup.
  const observer = new MutationObserver(init);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
