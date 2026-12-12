/*
 * Megh UI kit — Futuristic edition: optional behaviour. v0.3
 *
 * Zero dependencies. Everything is wired with event delegation on
 * document, so it keeps working when Inertia (or anything else) swaps
 * the page's markup: load it once, no init calls.
 *
 *   data-theme-toggle           button cycles System → Light → Dark, saved
 *                               to localStorage; [data-theme-label] inside
 *                               shows the current name
 *   data-open="dialog-id"       opens <dialog id="dialog-id"> as a modal
 *                               (the page stops scrolling while any modal
 *                               <dialog> is open; its body still scrolls)
 *   meghScrollLock(key, on)     lock page scroll for your own overlays
 *   data-close                  closes the dialog it's in (or a click on
 *                               the backdrop does)
 *   data-dropdown               on .m-dropdown: open on click, close on
 *                               outside click or Esc (instead of hover)
 *   data-dismiss                removes the closest .m-alert, .m-toast, .m-chip
 *                               or .m-banner
 *   [data-animate="up"]         plays when scrolled into view (up fade scale
 *                               left right blur); data-animate-delay="200"
 *   [data-count-to="1284"]      counts up from 0 when visible (data-decimals,
 *                               data-prefix, data-suffix, data-duration ms)
 *   meghAnimate(el, 'm-anim-pop') replays an animation class
 *   pre.m-code[data-lang="ts"]    highlights plain text: ts js html css json sh
 *                               diff console. data-lines numbers lines,
 *                               data-highlight="2,4-6" marks lines,
 *                               data-collapse="12" folds after 12 lines.
 *                               console: "$ cmd" lines are commands (copy
 *                               takes only those), the rest is output
 *   [data-code-file="1"]        in a .m-code-head: tab to pre[data-code-panel="1"]
 *   data-copy="text"            copies text; data-copy with no value
 *                               copies the closest .m-code-block's <pre>
 *   data-tabs                   on a .m-tabs nav of buttons with
 *                               aria-controls="panel-id": shows that panel
 *   data-toggle="id"            toggles .is-open on #id
 *                               (also opens an .m-app-aside on small screens)
 *   data-split-open             on an item in .m-split: shows the detail pane
 *                               on phones; data-split-back goes back to the list
 *   data-sidebar-collapse="id"  collapses the sidebar #id to an icon rail
 *                               (desktop); with data-remember on the
 *                               sidebar the choice survives reloads
 *   data-sidebar-toggle="id"    opens/closes a .m-sidebar-offcanvas on phones;
 *                               backdrop, Esc or a link click closes it
 *   .m-dropzone                   adds .is-dragover while a file is over it
 *   select[data-select]         searchable select, single or [multiple];
 *                               the real <select> stays in the form. Also
 *                               data-search="false", data-clearable,
 *                               data-placeholder, data-max="3", data-chips="3",
 *                               data-empty; per option data-hint, data-keywords
 *
 *   table[data-bulk="bar-id"]   header checkbox selects every row; shows
 *                               .m-bulk-bar #bar-id, [data-bulk-count] in it
 *                               gets the count
 *   form[data-dirty="bar-id"]   shows .m-save-bar #bar-id once a field
 *                               changes; reset or submit hides it
 *   .m-otp[data-otp]              one-time code boxes: auto-advance, paste,
 *                               Backspace; fills a hidden input inside and
 *                               fires "megh:otp" with detail.code
 *   dialog.m-command[data-command] command palette: filters .m-command-item
 *                               (and data-keywords), arrows, Enter clicks;
 *                               data-hotkey="k" opens it on Ctrl/⌘+K
 *   data-reveal                 on a button in .m-input-action: shows/hides
 *                               the password next to it
 *   input[data-strength="id"]   fills .m-strength#id (data-level 0-4) and a
 *                               [data-strength-text] inside its parent
 *   .m-req-list[data-rules-for="id"] ticks li[data-rule] live: length:8,
 *                               upper, lower, number, symbol, match:other-id
 *   data-press                  toggles aria-pressed; inside
 *                               [data-press-group] only one stays pressed
 *   .m-board[data-board]          drag & drop kanban: drag .m-board-card between
 *                               .m-board-col (data-column="id", data-limit="3"
 *                               for a WIP limit); keyboard: Space lifts, arrows
 *                               move, Space drops, Escape cancels. [data-count]
 *                               in a column head shows its count. Fires
 *                               megh:board-move { id, from, to, index, revert() }
 *                               on the board: preventDefault() rejects the move,
 *                               detail.revert() undoes it later (server said no)
 *   table[data-skeleton="5"]    shows 5 placeholder rows while its tbody
 *                               is empty (call meghTable.done() when filled)
 *   meghTable.skeleton(table, 5)  placeholder rows matching the columns
 *   meghTable.refresh(table, true, 'Updating…')  keep rows, dim, beam
 *   meghTable.row(tr, true) … meghTable.row(tr, false, 'ok' | 'error')
 *   meghTable.done(table)       clears skeleton / refresh and aria-busy
 *   [data-stepper]              − / + buttons (data-step) around a number
 *                               input; respects min, max and step
 *
 *   meghSelect(selectEl)        enhance one by hand; .refresh() after you
 *                               change its <option>s, .open(), .close()
 *   meghToast(message, { type: 'success' | 'danger' | 'warning', timeout,
 *     position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' |
 *     'bottom-center' | 'bottom-right' })   default bottom-right, or set
 *     <body data-toast-position="top-right"> / meghToast.position once
 *   data-toast="Saved"           a button that shows a toast on click, with
 *                               data-toast-type, data-toast-position
 *   meghTheme.set('light' | 'dark' | 'system'), meghTheme.get()
 *
 * The theme must also be applied before first paint, or the page flashes
 * dark: put the three-line snippet from the README in <head>.
 */
(() => {
  if (window.meghTheme) return; // loaded twice
  const KEY = 'megh-ui-future-theme';
  const root = document.documentElement;
  const NAMES = { system: 'System', light: 'Light', dark: 'Dark' };
  const ORDER = ['system', 'light', 'dark'];

  // ---------- theme ----------
  const theme = {
    get: () => root.getAttribute('data-theme') || 'system',
    set(value) {
      if (value === 'light' || value === 'dark') root.setAttribute('data-theme', value);
      else { root.removeAttribute('data-theme'); value = 'system'; }
      try { value === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, value); } catch {}
      document.querySelectorAll('[data-theme-label]').forEach((el) => { el.textContent = NAMES[value]; });
      document.dispatchEvent(new CustomEvent('megh:theme', { detail: { theme: value } }));
    },
    // What the page looks like now, resolving "system" to the OS setting.
    resolved() {
      const t = theme.get();
      if (t !== 'system') return t;
      return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    },
  };
  window.meghTheme = theme;

  // ---------- page scroll lock: while a modal <dialog> or the off-canvas sidebar is open ----------
  const locks = new Set();
  const meghScrollLock = (key, on) => {
    const root = document.documentElement;
    if (on && !locks.has(key)) {
      if (!locks.size) {
        // keep the scrollbar's width as padding so the page doesn't shift sideways
        root.style.setProperty('--scroll-lock-gap', Math.max(0, innerWidth - root.clientWidth) + 'px');
        root.classList.add('is-scroll-locked');
      }
      locks.add(key);
    } else if (!on && locks.delete(key) && !locks.size) {
      root.classList.remove('is-scroll-locked');
      root.style.removeProperty('--scroll-lock-gap');
    }
  };
  window.meghScrollLock = meghScrollLock;
  const isModal = (d) => { try { return d.matches(':modal'); } catch { return d.open && !d.classList.contains('is-inline'); } };
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'attributes' && m.target.tagName === 'DIALOG') meghScrollLock(m.target, m.target.open && isModal(m.target));
      else if (m.removedNodes.length) locks.forEach((k) => { if (k instanceof Element && !k.isConnected) meghScrollLock(k, false); });
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['open'], childList: true, subtree: true });

  const syncLabels = () => document.querySelectorAll('[data-theme-label]').forEach((el) => { el.textContent = NAMES[theme.get()]; });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncLabels); else syncLabels();

  // ---------- toasts ----------
  const ICONS = { success: 'i-check-circle', danger: 'i-alert', warning: 'i-alert', info: 'i-info' };
  const TOAST_POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  window.meghToast = (message, { type = 'info', timeout = 4000, position } = {}) => {
    let pos = position || document.body.dataset.toastPosition || window.meghToast.position || 'bottom-right';
    if (!TOAST_POSITIONS.includes(pos)) pos = 'bottom-right';
    let stack = document.querySelector(`.m-toast-stack[data-position="${pos}"]`) || (pos === 'bottom-right' ? document.querySelector('.m-toast-stack:not([data-position])') : null);
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'm-toast-stack m-toast-' + pos;
      stack.dataset.position = pos;
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'm-toast' + (type !== 'info' ? ' is-' + type : '');
    const icon = document.getElementById(ICONS[type] || ICONS.info)
      ? `<svg class="m-icon"><use href="#${ICONS[type] || ICONS.info}"/></svg>` : '';
    toast.innerHTML = `${icon}<span></span><button class="m-toast-close" data-dismiss aria-label="Close">&times;</button>`;
    toast.querySelector('span').textContent = message;
    if (pos.startsWith('top')) stack.prepend(toast); else stack.appendChild(toast);
    if (timeout) setTimeout(() => toast.remove(), timeout);
    return toast;
  };

  // ---------- clicks ----------
  const closeDropdowns = (except) => document.querySelectorAll('.m-dropdown[data-dropdown].is-open').forEach((d) => {
    if (d !== except) { d.classList.remove('is-open'); d.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false'); }
  });

  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;

    const toggle = t.closest('[data-theme-toggle]');
    if (toggle) theme.set(ORDER[(ORDER.indexOf(theme.get()) + 1) % ORDER.length]);

    const opener = t.closest('[data-open]');
    if (opener) {
      const dialog = document.getElementById(opener.getAttribute('data-open'));
      if (dialog?.showModal) { e.preventDefault(); dialog.showModal(); }
    }

    const closer = t.closest('[data-close]');
    if (closer) closer.closest('dialog')?.close(closer.getAttribute('data-close') || '');
    // A click on the backdrop lands on the <dialog> itself.
    if (t instanceof HTMLDialogElement && t.open) {
      const r = t.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close();
    }

    const dismiss = t.closest('[data-dismiss]');
    if (dismiss) dismiss.closest('.m-alert, .m-toast, .m-chip, .m-banner')?.remove();

    const dd = t.closest('.m-dropdown[data-dropdown]');
    if (dd && !t.closest('.m-dropdown-menu')) {
      const open = !dd.classList.contains('is-open');
      closeDropdowns(dd);
      dd.classList.toggle('is-open', open);
      dd.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', String(open));
    } else if (!dd || t.closest('.m-dropdown-menu a, .m-dropdown-menu button')) {
      closeDropdowns();
    }

    const copy = t.closest('[data-copy]');
    if (copy) {
      // a code block copies the visible file; a terminal copies its commands only
      const pre = copy.closest('.m-code-block')?.querySelector('pre:not([hidden])');
      const cmds = pre ? [...pre.querySelectorAll('.m-line.is-cmd')] : [];
      const text = copy.getAttribute('data-copy') || (cmds.length ? cmds.map((l) => l.textContent).join('\n') : pre?.innerText) || '';
      navigator.clipboard?.writeText(text).then(() => {
        copy.classList.add('is-copied');
        setTimeout(() => copy.classList.remove('is-copied'), 1200);
      });
    }

    const tab = t.closest('[data-tabs] [aria-controls]');
    if (tab) {
      e.preventDefault();
      tab.closest('[data-tabs]').querySelectorAll('[aria-controls]').forEach((b) => {
        const on = b === tab;
        b.setAttribute('aria-selected', String(on));
        b.classList.toggle('is-active', on);
        const panel = document.getElementById(b.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    }

    const toastBtn = t.closest('[data-toast]');
    if (toastBtn) meghToast(toastBtn.dataset.toast, { type: toastBtn.dataset.toastType || 'info', position: toastBtn.dataset.toastPosition });

    const splitOpen = t.closest('[data-split-open], [data-split-back]');
    if (splitOpen) {
      const split = splitOpen.closest('.m-split');
      const open = splitOpen.hasAttribute('data-split-open');
      if (split) {
        split.classList.toggle('is-detail', open);
        if (open) split.querySelectorAll('[data-split-open].is-active').forEach((n) => n.classList.remove('is-active'));
        if (open) splitOpen.classList.add('is-active');
        split.querySelector(open ? '.m-split-detail' : '.m-split-list')?.scrollTo?.(0, 0);
      }
    }

    const tog = t.closest('[data-toggle]');
    if (tog) {
      const el = document.getElementById(tog.getAttribute('data-toggle'));
      if (el) tog.setAttribute('aria-expanded', String(el.classList.toggle('is-open')));
    }
  });

  // ---------- sidebar ----------
  const SIDEBAR_KEY = 'megh-ui-future-sidebar';
  const setCollapsed = (sb, on, save) => {
    sb.classList.toggle('is-collapsed', on);
    document.querySelectorAll(`[data-sidebar-collapse="${sb.id}"]`).forEach((b) => {
      b.setAttribute('aria-expanded', String(!on));
      b.setAttribute('aria-label', on ? 'Expand sidebar' : 'Collapse sidebar');
    });
    if (save && sb.hasAttribute('data-remember')) { try { on ? localStorage.setItem(SIDEBAR_KEY, 'collapsed') : localStorage.removeItem(SIDEBAR_KEY); } catch {} }
  };
  const restoreSidebars = () => {
    let saved = null;
    try { saved = localStorage.getItem(SIDEBAR_KEY); } catch {}
    document.querySelectorAll('.m-sidebar[data-remember]').forEach((sb) => {
      if (saved !== 'collapsed' || sb.classList.contains('is-collapsed')) return;
      sb.classList.add('m-no-transition');
      setCollapsed(sb, true, false);
      requestAnimationFrame(() => requestAnimationFrame(() => sb.classList.remove('m-no-transition')));
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restoreSidebars); else restoreSidebars();

  let backdrop = null;
  const closeOffcanvas = () => {
    document.querySelectorAll('.m-sidebar-offcanvas.is-open').forEach((sb) => {
      sb.classList.remove('is-open');
      document.querySelectorAll(`[data-sidebar-toggle="${sb.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
    });
    backdrop?.remove(); backdrop = null;
    meghScrollLock('offcanvas', false);
  };
  const openOffcanvas = (sb) => {
    sb.classList.add('is-open');
    document.querySelectorAll(`[data-sidebar-toggle="${sb.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
    backdrop = document.createElement('div');
    backdrop.className = 'm-sidebar-backdrop';
    backdrop.addEventListener('click', closeOffcanvas);
    sb.before(backdrop);
    meghScrollLock('offcanvas', true);
    sb.querySelector('a, button, input, summary')?.focus();
  };

  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const col = t.closest('[data-sidebar-collapse]');
    if (col) {
      const sb = document.getElementById(col.getAttribute('data-sidebar-collapse'));
      if (sb) setCollapsed(sb, !sb.classList.contains('is-collapsed'), true);
      return;
    }
    const tog = t.closest('[data-sidebar-toggle]');
    if (tog) {
      const sb = document.getElementById(tog.getAttribute('data-sidebar-toggle'));
      if (sb) sb.classList.contains('is-open') ? closeOffcanvas() : openOffcanvas(sb);
      return;
    }
    // A group header in the collapsed rail expands the sidebar and opens the group.
    const sum = t.closest('.m-sidebar.is-collapsed .m-sidebar-group > summary');
    if (sum) {
      e.preventDefault();
      setCollapsed(sum.closest('.m-sidebar'), false, true);
      sum.parentElement.open = true;
      return;
    }
    if (t.closest('.m-sidebar-offcanvas.is-open a[href]')) closeOffcanvas();
  });

  // Names for the collapsed rail: a fixed tip, so the nav's overflow can't clip it.
  let tip = null;
  const hideTip = () => { tip?.remove(); tip = null; };
  const showTip = (link) => {
    hideTip();
    const name = link.querySelector('.m-sidebar-text')?.textContent.trim();
    if (!name) return;
    const r = link.getBoundingClientRect();
    tip = document.createElement('div');
    tip.className = 'm-tip-float';
    tip.textContent = name;
    tip.style.left = r.right + 10 + 'px';
    tip.style.top = r.top + r.height / 2 + 'px';
    document.body.appendChild(tip);
  };
  const railLink = (e) => e.target instanceof Element && e.target.closest('.m-sidebar.is-collapsed :is(.m-sidebar-link, .m-sidebar-account, .m-sidebar-collapse)');
  document.addEventListener('mouseover', (e) => { const l = railLink(e); if (l) showTip(l); else if (tip) hideTip(); });
  document.addEventListener('focusin', (e) => { const l = railLink(e); if (l) showTip(l); else hideTip(); });
  document.addEventListener('scroll', hideTip, true);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeDropdowns();
    hideTip();
    if (backdrop) closeOffcanvas();
  });

  // ---------- drop zones ----------
  const zone = (e) => e.target instanceof Element && e.target.closest('.m-dropzone');
  ['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => { const z = zone(e); if (z) { e.preventDefault(); z.classList.add('is-dragover'); } }));
  ['dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => {
    const z = zone(e);
    if (!z) return;
    z.classList.remove('is-dragover');
    if (ev === 'drop') {
      e.preventDefault();
      const input = z.querySelector('input[type="file"]');
      if (input && e.dataTransfer?.files.length) { input.files = e.dataTransfer.files; input.dispatchEvent(new Event('change', { bubbles: true })); }
    }
  }));
  // ---------- searchable select: <select data-select [multiple]> ----------
  // The native <select> stays inside .m-ms and holds the value, so form posts,
  // `required`, form reset and v-model / onChange keep working. In Vue or
  // React, wrap it yourself (<div class="m-ms"><select data-select>) so the
  // kit never moves a node the framework owns.
  const SVGNS = 'http://www.w3.org/2000/svg';
  const I_SEARCH = 'M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z';
  const I_X = 'M18 6 6 18M6 6l12 12';
  const I_CHECK = 'M20 6 9 17l-5-5';
  const svgIcon = (d, size) => {
    const svg = document.createElementNS(SVGNS, 'svg');
    const attrs = { class: 'm-icon', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
    for (const k in attrs) svg.setAttribute(k, attrs[k]);
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  };
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let msSeq = 0;
  let openSelect = null;

  function meghSelect(sel) {
    if (!(sel instanceof HTMLSelectElement)) return null;
    if (sel._ms) return sel._ms;
    const multi = sel.multiple;
    const id = 'ms' + ++msSeq;
    const max = Number(sel.dataset.max) || Infinity;
    const searchable = sel.dataset.search !== 'false';
    const blank = sel.querySelector('option[value=""]');
    const placeholder = sel.dataset.placeholder || blank?.textContent.trim() || 'Select…';

    let root = sel.parentElement;
    if (!root.classList.contains('m-ms')) { root = make('div', 'm-ms'); sel.before(root); root.append(sel); }
    root.classList.add(multi ? 'is-multiple' : 'is-single');
    if (sel.classList.contains('m-input-sm')) root.classList.add('m-ms-sm');
    sel.classList.add('m-ms-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    const trigger = make('div', 'm-ms-trigger');
    const tAttrs = { role: 'combobox', tabindex: '0', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': id + '-list' };
    for (const k in tAttrs) trigger.setAttribute(k, tAttrs[k]);
    const label = sel.id ? document.querySelector(`label[for="${CSS.escape(sel.id)}"]`) : null;
    if (label) {
      label.id ||= id + '-label';
      trigger.setAttribute('aria-labelledby', label.id);
      label.addEventListener('click', (e) => { e.preventDefault(); trigger.focus(); });
    } else if (sel.getAttribute('aria-label')) trigger.setAttribute('aria-label', sel.getAttribute('aria-label'));
    const value = make('span', 'm-ms-value');
    trigger.append(value);

    let clear = null;
    if (sel.hasAttribute('data-clearable')) {
      clear = make('button', 'm-ms-clear');
      clear.type = 'button';
      clear.setAttribute('aria-label', 'Clear selection');
      clear.append(svgIcon(I_X, 13));
    }

    const menu = make('div', 'm-ms-menu');
    let search = null;
    if (searchable) {
      const wrap = make('div', 'm-ms-search');
      search = make('input');
      search.type = 'text';
      search.placeholder = sel.dataset.searchPlaceholder || 'Search…';
      const sAttrs = { role: 'combobox', 'aria-label': 'Search options', 'aria-expanded': 'true', 'aria-autocomplete': 'list', 'aria-controls': id + '-list', autocomplete: 'off', spellcheck: 'false' };
      for (const k in sAttrs) search.setAttribute(k, sAttrs[k]);
      wrap.append(svgIcon(I_SEARCH, 14), search);
      menu.append(wrap);
    }
    const list = make('ul', 'm-ms-list');
    list.id = id + '-list';
    list.tabIndex = -1;
    list.setAttribute('role', 'listbox');
    if (multi) list.setAttribute('aria-multiselectable', 'true');
    if (label) list.setAttribute('aria-labelledby', label.id);
    const empty = make('div', 'm-ms-empty', sel.dataset.empty || 'No matches');
    menu.append(list, empty);
    let count = null;
    if (multi) {
      const foot = make('div', 'm-ms-foot');
      count = make('span', 'm-ms-count');
      count.setAttribute('aria-live', 'polite');
      const all = make('button', 'm-btn m-btn-ghost m-btn-sm', 'Select all');
      const none = make('button', 'm-btn m-btn-ghost m-btn-sm', 'Clear');
      all.type = none.type = 'button';
      all.addEventListener('click', () => {
        let n = selected().length;
        for (const it of items) {
          if (n >= max) break;
          if (!it.li.hidden && !it.opt.selected && !isOff(it.opt)) { it.opt.selected = true; n++; }
        }
        emit();
      });
      none.addEventListener('click', () => { items.forEach((it) => { if (!isOff(it.opt)) it.opt.selected = false; }); emit(); });
      foot.append(count, all, none);
      menu.append(foot);
    }
    root.append(trigger);
    if (clear) root.append(clear);
    root.append(menu);

    let items = [];
    let active = null;
    let query = '';
    const focusEl = () => search || list;
    const isOff = (opt) => opt.disabled || !!opt.parentElement?.disabled;
    const selected = () => items.filter((it) => it.opt.selected);
    const visible = () => items.filter((it) => !it.li.hidden && !it.li.classList.contains('is-disabled'));
    const emit = () => {
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const build = () => {
      list.textContent = '';
      items = [];
      const add = (opt, group) => {
        if (opt.value === '' || opt.hidden) return; // the placeholder option
        const li = make('li', 'm-ms-option');
        li.id = `${id}-o${items.length}`;
        li.setAttribute('role', 'option');
        if (multi) li.append(make('span', 'm-ms-box'));
        const text = make('span', 'm-ms-text');
        li.append(text);
        if (opt.dataset.hint) li.append(make('span', 'm-ms-hint', opt.dataset.hint));
        if (!multi) { const tick = svgIcon(I_CHECK, 14); tick.classList.add('m-ms-tick'); li.append(tick); }
        list.append(li);
        items.push({ opt, li, text, group, label: opt.textContent.trim(), keys: fold(`${opt.dataset.hint || ''} ${opt.dataset.keywords || ''}`) });
      };
      for (const child of sel.children) {
        if (child.tagName === 'OPTGROUP') {
          const g = make('li', 'm-ms-group', child.label);
          g.setAttribute('role', 'presentation');
          list.append(g);
          for (const o of child.children) add(o, g);
        } else if (child.tagName === 'OPTION') add(child, null);
      }
    };

    const render = () => {
      const on = selected();
      const full = multi && on.length >= max;
      const q = fold(query);
      for (const it of items) {
        const isOn = it.opt.selected;
        const off = isOff(it.opt) || (full && !isOn);
        it.li.classList.toggle('is-selected', isOn);
        it.li.classList.toggle('is-disabled', off);
        it.li.setAttribute('aria-selected', String(isOn));
        if (off) it.li.setAttribute('aria-disabled', 'true'); else it.li.removeAttribute('aria-disabled');
        const at = q ? fold(it.label).indexOf(q) : -1;
        it.text.textContent = '';
        if (at >= 0) it.text.append(it.label.slice(0, at), make('mark', null, it.label.slice(at, at + q.length)), it.label.slice(at + q.length));
        else it.text.textContent = it.label;
        it.li.hidden = !!q && at < 0 && !it.keys.includes(q);
      }
      list.querySelectorAll('.m-ms-group').forEach((g) => { g.hidden = !items.some((it) => it.group === g && !it.li.hidden); });
      empty.hidden = items.some((it) => !it.li.hidden);

      value.textContent = '';
      if (!on.length) value.append(make('span', 'm-ms-placeholder', placeholder));
      else if (!multi) value.append(make('span', null, on[0].label));
      else {
        const shown = Number(sel.dataset.chips) || 3;
        for (const it of on.slice(0, shown)) {
          const chip = make('span', 'm-chip', it.label);
          const x = make('span', 'm-chip-remove');
          x.dataset.msRemove = it.opt.value;
          x.title = 'Remove ' + it.label;
          x.append(svgIcon(I_X, 11));
          chip.append(x);
          value.append(chip);
        }
        if (on.length > shown) value.append(make('span', 'm-ms-more', `+${on.length - shown} more`));
      }
      if (clear) clear.hidden = !on.length || sel.disabled;
      if (count) count.textContent = max < Infinity ? `${on.length} of ${max} selected` : `${on.length} selected`;
      root.classList.toggle('has-value', on.length > 0);
      root.classList.toggle('is-disabled', sel.disabled);
      trigger.tabIndex = sel.disabled ? -1 : 0;
      trigger.setAttribute('aria-disabled', String(sel.disabled));
      if (sel.required) trigger.setAttribute('aria-required', 'true');
    };

    const setActive = (it, scroll = true) => {
      active?.li.classList.remove('is-active');
      active = it || null;
      if (!active) { focusEl().removeAttribute('aria-activedescendant'); return; }
      active.li.classList.add('is-active');
      focusEl().setAttribute('aria-activedescendant', active.li.id);
      if (scroll) {
        const { offsetTop: top, offsetHeight: h } = active.li;
        if (top < list.scrollTop) list.scrollTop = top - 4;
        else if (top + h > list.scrollTop + list.clientHeight) list.scrollTop = top + h - list.clientHeight + 4;
      }
    };
    const move = (d) => {
      const v = visible();
      if (!v.length) return;
      const i = v.indexOf(active);
      setActive(v[i < 0 ? (d > 0 ? 0 : v.length - 1) : Math.min(v.length - 1, Math.max(0, i + d))]);
    };
    const choose = (it) => {
      if (!it || it.li.classList.contains('is-disabled')) return;
      if (multi) { it.opt.selected = !it.opt.selected; emit(); setActive(it, false); }
      else { sel.value = it.opt.value; emit(); close(true); }
    };

    const open = () => {
      if (sel.disabled || root.classList.contains('is-open')) return;
      if (openSelect && openSelect !== api) openSelect.close();
      build();
      query = '';
      if (search) search.value = '';
      render();
      const r = trigger.getBoundingClientRect();
      root.classList.toggle('is-up', innerHeight - r.bottom < 340 && r.top > innerHeight - r.bottom);
      root.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      openSelect = api;
      focusEl().focus({ preventScroll: true });
      const first = selected().find((it) => !it.li.classList.contains('is-disabled'));
      setActive(first || visible()[0]);
    };
    const close = (refocus) => {
      if (!root.classList.contains('is-open')) return;
      root.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (openSelect === api) openSelect = null;
      query = '';
      setActive(null);
      render();
      if (refocus) trigger.focus();
    };

    trigger.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-ms-remove]');
      if (rm) {
        e.stopPropagation();
        const it = items.find((x) => x.opt.value === rm.dataset.msRemove);
        if (it && !isOff(it.opt)) { it.opt.selected = false; emit(); }
        return;
      }
      if (root.classList.contains('is-open')) close(true); else open();
    });
    trigger.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
      else if (e.key === 'Backspace' && multi) {
        const last = selected().filter((it) => !isOff(it.opt)).at(-1);
        if (last) { last.opt.selected = false; emit(); }
      } else if (search && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        open();
        search.value = query = e.key;
        render();
        setActive(visible()[0]);
      }
    });
    menu.addEventListener('keydown', (e) => {
      if (e.target.closest('.m-ms-foot') && e.key !== 'Escape' && e.key !== 'Tab') return;
      const inSearch = e.target === search;
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); move(1); break;
        case 'ArrowUp': e.preventDefault(); move(-1); break;
        case 'PageDown': e.preventDefault(); move(8); break;
        case 'PageUp': e.preventDefault(); move(-8); break;
        case 'Home': if (!inSearch) { e.preventDefault(); setActive(visible()[0]); } break;
        case 'End': if (!inSearch) { e.preventDefault(); setActive(visible().at(-1)); } break;
        case 'Enter': e.preventDefault(); choose(active); break;
        case ' ': if (!inSearch) { e.preventDefault(); choose(active); } break;
        case 'Escape': e.preventDefault(); e.stopPropagation(); close(true); break;
        case 'Tab': close(false); break;
      }
    });
    search?.addEventListener('input', () => { query = search.value.trim(); render(); setActive(visible()[0]); });
    list.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the search box
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.m-ms-option');
      if (li) choose(items.find((x) => x.li === li));
    });
    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('.m-ms-option:not(.is-disabled)');
      if (li && li !== active?.li) setActive(items.find((x) => x.li === li), false);
    });
    clear?.addEventListener('click', () => {
      items.forEach((it) => { if (!isOff(it.opt)) it.opt.selected = false; });
      if (!multi) sel.value = '';
      emit();
      trigger.focus();
    });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget) && e.relatedTarget) close(false); });
    sel.addEventListener('change', () => { render(); if (sel.validity.valid) root.classList.remove('is-danger'); });
    sel.addEventListener('invalid', () => root.classList.add('is-danger'));
    sel.form?.addEventListener('reset', () => setTimeout(render));

    const api = {
      root, select: sel, open, close,
      refresh() { build(); render(); },
      destroy() {
        close(false);
        trigger.remove(); clear?.remove(); menu.remove();
        sel.classList.remove('m-ms-native'); sel.removeAttribute('tabindex'); sel.removeAttribute('aria-hidden');
        delete sel._ms;
      },
    };
    sel._ms = api;
    build();
    render();
    return api;
  }
  window.meghSelect = meghSelect;
  document.addEventListener('click', (e) => { if (openSelect && !openSelect.root.contains(e.target)) openSelect.close(false); });
  const scanSelects = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches('select[data-select]')) meghSelect(node);
    else node.querySelectorAll('select[data-select]').forEach(meghSelect);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scanSelects(document.body));
  else scanSelects(document.body);
  new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach(scanSelects); })
    .observe(document.documentElement, { childList: true, subtree: true });
  // ---------- bulk selection: <table data-bulk="bar-id"> ----------
  const syncBulk = (table) => {
    const rows = [...table.querySelectorAll('tbody input[type="checkbox"]')];
    const on = rows.filter((c) => c.checked);
    rows.forEach((c) => c.closest('tr')?.classList.toggle('is-selected', c.checked));
    const all = table.querySelector('thead input[type="checkbox"]');
    if (all) { all.checked = on.length > 0 && on.length === rows.length; all.indeterminate = on.length > 0 && on.length < rows.length; }
    const bar = document.getElementById(table.dataset.bulk);
    if (bar) {
      bar.hidden = !on.length;
      bar.querySelectorAll('[data-bulk-count]').forEach((n) => { n.textContent = on.length; });
    }
  };
  document.addEventListener('change', (e) => {
    const t = e.target;
    const table = t instanceof HTMLInputElement && t.type === 'checkbox' && t.closest('table[data-bulk]');
    if (!table) return;
    if (t.closest('thead')) table.querySelectorAll('tbody input[type="checkbox"]:not(:disabled)').forEach((c) => { c.checked = t.checked; });
    syncBulk(table);
  });
  document.addEventListener('click', (e) => {
    const clear = e.target.closest('[data-bulk-clear]');
    if (!clear) return;
    const table = document.querySelector(`table[data-bulk="${CSS.escape(clear.closest('.m-bulk-bar')?.id || '')}"]`);
    if (!table) return;
    table.querySelectorAll('tbody input[type="checkbox"]').forEach((c) => { c.checked = false; });
    syncBulk(table);
  });

  // ---------- unsaved changes: <form data-dirty="bar-id"> ----------
  const dirtyBar = (form) => document.getElementById(form?.dataset.dirty || '');
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => {
    const form = e.target.closest?.('form[data-dirty]');
    const bar = dirtyBar(form);
    if (bar && !e.target.closest('.m-bulk-bar, .m-save-bar, .m-ms-search')) bar.hidden = false; // searching a select changes nothing
  }));
  document.addEventListener('reset', (e) => { const bar = dirtyBar(e.target); if (bar) bar.hidden = true; });
  document.addEventListener('submit', (e) => { const bar = dirtyBar(e.target); if (bar) bar.hidden = true; });

  // ---------- one-time code: <div class="m-otp" data-otp> ----------
  const otpBoxes = (wrap) => [...wrap.querySelectorAll('input:not([type="hidden"])')];
  const otpSync = (wrap) => {
    const code = otpBoxes(wrap).map((i) => i.value).join('');
    const hidden = wrap.querySelector('input[type="hidden"]');
    if (hidden) hidden.value = code;
    wrap.classList.remove('is-danger');
    if (code.length === otpBoxes(wrap).length) wrap.dispatchEvent(new CustomEvent('megh:otp', { bubbles: true, detail: { code } }));
  };
  const otpFill = (box, text) => {
    const wrap = box.closest('[data-otp]');
    const boxes = otpBoxes(wrap);
    const chars = text.replace(/\s+/g, '').split('');
    let i = boxes.indexOf(box);
    for (const ch of chars) { if (i >= boxes.length) break; boxes[i++].value = ch; }
    boxes[Math.min(i, boxes.length - 1)].focus();
    otpSync(wrap);
  };
  document.addEventListener('input', (e) => {
    const box = e.target.closest?.('[data-otp] input');
    if (!box || box.type === 'hidden') return;
    const v = box.value;
    if (v.length > 1) { box.value = ''; otpFill(box, v); return; } // autofill drops the whole code in one box
    if (v) { const next = otpBoxes(box.closest('[data-otp]'))[otpBoxes(box.closest('[data-otp]')).indexOf(box) + 1]; next?.focus(); next?.select(); }
    otpSync(box.closest('[data-otp]'));
  });
  document.addEventListener('paste', (e) => {
    const box = e.target.closest?.('[data-otp] input');
    if (!box) return;
    e.preventDefault();
    otpFill(box, e.clipboardData?.getData('text') || '');
  });
  document.addEventListener('keydown', (e) => {
    const box = e.target.closest?.('[data-otp] input');
    if (!box) return;
    const boxes = otpBoxes(box.closest('[data-otp]'));
    const i = boxes.indexOf(box);
    if (e.key === 'Backspace' && !box.value && i > 0) { e.preventDefault(); boxes[i - 1].value = ''; boxes[i - 1].focus(); otpSync(box.closest('[data-otp]')); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); boxes[i - 1].focus(); }
    else if (e.key === 'ArrowRight' && i < boxes.length - 1) { e.preventDefault(); boxes[i + 1].focus(); }
  });
  document.addEventListener('focusin', (e) => { if (e.target.closest?.('[data-otp] input')) e.target.select(); });

  // ---------- command palette: <dialog class="m-command" data-command> ----------
  const cmdItems = (dlg) => [...dlg.querySelectorAll('.m-command-item')];
  const cmdVisible = (dlg) => cmdItems(dlg).filter((i) => !i.hidden);
  const cmdActive = (dlg, item) => {
    cmdItems(dlg).forEach((i) => i.classList.toggle('is-active', i === item));
    const input = dlg.querySelector('.m-command-input input');
    if (item) { item.id ||= 'cmd-' + Math.random().toString(36).slice(2, 8); input?.setAttribute('aria-activedescendant', item.id); item.scrollIntoView({ block: 'nearest' }); }
    else input?.removeAttribute('aria-activedescendant');
  };
  const cmdFilter = (dlg) => {
    const q = fold(dlg.querySelector('.m-command-input input')?.value.trim() || '');
    for (const item of cmdItems(dlg)) item.hidden = !!q && !fold(item.textContent + ' ' + (item.dataset.keywords || '')).includes(q);
    dlg.querySelectorAll('.m-command-group').forEach((g) => {
      let n = g.nextElementSibling, any = false;
      while (n && !n.classList.contains('m-command-group')) { if (n.classList.contains('m-command-item') && !n.hidden) any = true; n = n.nextElementSibling; }
      g.hidden = !any;
    });
    const empty = dlg.querySelector('.m-command-empty');
    if (empty) empty.hidden = cmdVisible(dlg).length > 0;
    cmdActive(dlg, cmdVisible(dlg)[0]);
  };
  const cmdOpen = (dlg) => {
    if (!dlg.open) dlg.showModal();
    const input = dlg.querySelector('.m-command-input input');
    if (input) { input.value = ''; input.focus(); }
    cmdFilter(dlg);
  };
  window.meghCommand = { open: (d) => cmdOpen(typeof d === 'string' ? document.getElementById(d) : d) };
  document.addEventListener('input', (e) => { const dlg = e.target.closest?.('dialog[data-command]'); if (dlg && e.target.closest('.m-command-input')) cmdFilter(dlg); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.length === 1) {
      const dlg = document.querySelector(`dialog[data-command][data-hotkey="${CSS.escape(e.key.toLowerCase())}"]`);
      if (dlg) { e.preventDefault(); if (dlg.open) dlg.close(); else cmdOpen(dlg); return; }
    }
    const dlg = e.target.closest?.('dialog[data-command]');
    if (!dlg) return;
    const vis = cmdVisible(dlg);
    const cur = vis.indexOf(dlg.querySelector('.m-command-item.is-active'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      cmdActive(dlg, vis[(cur + d + vis.length) % vis.length]);
    } else if (e.key === 'Enter' && cur >= 0) {
      e.preventDefault();
      const item = vis[cur];
      (item.querySelector('a, button') || item).click();
      dlg.close();
    }
  });
  document.addEventListener('click', (e) => {
    const item = e.target.closest('dialog[data-command] .m-command-item');
    if (item) {
      const inner = item.querySelector('a, button');
      if (inner && !e.target.closest('a, button')) inner.click(); // a click on the row follows its link
      item.closest('dialog').close();
    }
    const opener = e.target.closest('[data-command-open]');
    if (opener) { const dlg = document.getElementById(opener.dataset.commandOpen); if (dlg) cmdOpen(dlg); }
  });
  document.addEventListener('mousemove', (e) => {
    const item = e.target.closest?.('dialog[data-command] .m-command-item');
    if (item && !item.classList.contains('is-active')) {
      const dlg = item.closest('dialog');
      cmdItems(dlg).forEach((i) => i.classList.toggle('is-active', i === item));
    }
  });
  // ---------- password: reveal, strength, rules ----------
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-reveal]');
    if (!btn) return;
    const input = btn.closest('.m-input-action')?.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
  const STRENGTH = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthOf = (v) => {
    if (!v) return 0;
    if (v.length < 8) return 1;
    const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length;
    return Math.max(1, Math.min(4, kinds - 1 + (v.length >= 12 ? 1 : 0)));
  };
  const RULES = {
    length: (v, n) => v.length >= Number(n || 8),
    upper: (v) => /[A-Z]/.test(v),
    lower: (v) => /[a-z]/.test(v),
    number: (v) => /\d/.test(v),
    symbol: (v) => /[^A-Za-z0-9]/.test(v),
    match: (v, id) => !!v && v === document.getElementById(id)?.value,
  };
  const checkPasswords = () => {
    document.querySelectorAll('input[data-strength]').forEach((input) => {
      const meter = document.getElementById(input.dataset.strength);
      if (!meter) return;
      const level = strengthOf(input.value);
      meter.dataset.level = level;
      meter.parentElement.querySelectorAll('[data-strength-text]').forEach((t) => { t.textContent = input.value ? STRENGTH[level] : ''; });
    });
    document.querySelectorAll('.m-req-list[data-rules-for]').forEach((list) => {
      const v = document.getElementById(list.dataset.rulesFor)?.value || '';
      list.querySelectorAll('li[data-rule]').forEach((li) => {
        const [name, arg] = li.dataset.rule.split(':');
        const met = !!RULES[name]?.(v, arg);
        li.classList.toggle('is-met', met);
        li.setAttribute('aria-label', `${li.textContent.trim()}: ${met ? 'done' : 'not yet'}`);
      });
    });
  };
  document.addEventListener('input', (e) => { if (e.target.matches?.('input[type="password"], .m-input-action input')) checkPasswords(); });

  // ---------- pressed toggles & steppers ----------
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-press]');
    if (btn) {
      e.preventDefault();
      const group = btn.closest('[data-press-group]');
      if (group) group.querySelectorAll('[data-press]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      else btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'));
      btn.dispatchEvent(new CustomEvent('megh:press', { bubbles: true, detail: { pressed: btn.getAttribute('aria-pressed') === 'true' } }));
    }
    const step = e.target.closest('[data-stepper] [data-step]');
    if (step) {
      e.preventDefault();
      const input = step.closest('[data-stepper]').querySelector('input');
      const by = Number(step.dataset.step) * (Number(input.step) || 1);
      const min = input.min === '' ? -Infinity : Number(input.min), max = input.max === '' ? Infinity : Number(input.max);
      input.value = Math.min(max, Math.max(min, (Number(input.value) || 0) + by));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  const syncStepper = (wrap) => {
    const input = wrap.querySelector('input');
    const v = Number(input.value);
    wrap.querySelectorAll('[data-step]').forEach((b) => {
      b.disabled = Number(b.dataset.step) < 0 ? input.min !== '' && v <= Number(input.min) : input.max !== '' && v >= Number(input.max);
    });
  };
  document.addEventListener('input', (e) => { const w = e.target.closest?.('[data-stepper]'); if (w) syncStepper(w); });
  const initForms = () => { document.querySelectorAll('[data-stepper]').forEach(syncStepper); checkPasswords(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initForms); else initForms();
  // ---------- table loading ----------
  const SKELETON_WIDTHS = [62, 78, 45, 70, 38, 56, 82, 50];
  const meghTable = {
    skeleton(table, rows = 5) {
      const tbody = table.tBodies[0] || table.createTBody();
      if (!tbody.classList.contains('is-skeleton')) {
        table._saved = document.createDocumentFragment();
        table._saved.append(...tbody.childNodes);
      }
      tbody.textContent = '';
      tbody.classList.add('is-skeleton');
      const heads = [...(table.tHead?.rows[0]?.cells || [])];
      const cols = heads.length || 4;
      for (let r = 0; r < rows; r++) {
        const tr = document.createElement('tr');
        tr.className = 'is-skeleton';
        tr.setAttribute('aria-hidden', 'true');
        tr.style.opacity = String(Math.max(.3, 1 - r * .13));
        for (let c = 0; c < cols; c++) {
          const td = document.createElement('td');
          const th = heads[c];
          if (th) for (const k of ['m-col-check', 'm-num', 'm-text-right']) if (th.classList.contains(k)) td.classList.add(k);
          const bar = document.createElement('span');
          bar.className = 'm-skeleton' + (th?.dataset.skeleton === 'pill' ? ' is-pill' : '');
          bar.style.setProperty('--w', (th?.dataset.skeleton === 'pill' ? 56 : SKELETON_WIDTHS[(r * 3 + c) % SKELETON_WIDTHS.length]) + '%');
          if (th?.dataset.skeleton === 'avatar') {
            const av = document.createElement('span');
            av.className = 'm-skeleton is-avatar';
            td.append(av);
            bar.style.setProperty('--w', '55%');
          }
          td.append(bar);
          tr.append(td);
        }
        tbody.append(tr);
      }
      busy(table, true);
    },
    refresh(table, on = true, label = 'Updating…') {
      const wrap = table.closest('.m-table-wrap');
      if (!wrap) return;
      let status = wrap.querySelector(':scope > .m-table-status');
      if (on && !status) {
        status = document.createElement('div');
        status.className = 'm-table-status';
        status.setAttribute('role', 'status');
        status.innerHTML = '<span class="m-spinner"></span><span></span>';
        wrap.append(status);
      }
      if (status) status.lastElementChild.textContent = on ? label : '';
      wrap.classList.toggle('is-refreshing', on);
      busy(table, on);
    },
    row(tr, on = true, result) {
      tr.classList.remove('is-flash', 'is-danger');
      tr.classList.toggle('is-loading', on);
      tr.setAttribute('aria-busy', String(on));
      if (!on && result) {
        void tr.offsetWidth; // restart the flash animation
        tr.classList.add('is-flash');
        if (result === 'error') tr.classList.add('is-danger');
        setTimeout(() => tr.classList.remove('is-flash', 'is-danger'), 1700);
      }
    },
    done(table) {
      const tbody = table.tBodies[0];
      if (tbody?.classList.contains('is-skeleton')) {
        tbody.classList.remove('is-skeleton');
        if (tbody.querySelector('tr.is-skeleton')) { tbody.textContent = ''; if (table._saved) tbody.append(table._saved); }
        table._saved = null;
      }
      meghTable.refresh(table, false);
      busy(table, false);
    },
  };
  const busy = (table, on) => {
    (table.closest('.m-table-wrap') || table).setAttribute('aria-busy', String(on));
  };
  window.meghTable = meghTable;
  const scanSkeletons = () => document.querySelectorAll('table[data-skeleton]').forEach((t) => {
    const tb = t.tBodies[0];
    if (!tb || !tb.rows.length) meghTable.skeleton(t, Number(t.dataset.skeleton) || 5);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scanSkeletons); else scanSkeletons();
  // ---------- kanban drag & drop ----------
  const BOARD_SKIP = 'button, a, input, select, textarea, label, summary, [contenteditable], [data-no-drag]';
  const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const listOf = (col) => col.querySelector(':scope > .m-board-list') || col;
  const cardsOf = (col) => [...listOf(col).children].filter((c) => c.classList.contains('m-board-card'));
  const colsOf = (board) => [...board.querySelectorAll('.m-board-col')].filter((c) => c.closest('[data-board]') === board);
  const colId = (col) => col.dataset.column || String(colsOf(col.closest('[data-board]')).indexOf(col));
  const colName = (col) => {
    const head = col.querySelector('.m-board-col-head');
    const text = head ? [...head.childNodes].filter((n) => n.nodeType === 3 || n.matches?.('.m-board-col-title')).map((n) => n.textContent).join(' ').trim() : '';
    return col.dataset.name || text || colId(col);
  };
  const cardName = (card) => card.dataset.name || card.querySelector('strong')?.textContent.trim() || 'card';
  const appendCard = (col, card) => {
    const cards = cardsOf(col).filter((c) => c !== card);
    if (cards.length) return cards[cards.length - 1].after(card);
    const list = listOf(col), head = list.querySelector(':scope > .m-board-col-head');
    head ? head.after(card) : list.prepend(card);
  };
  const placeAt = (col, card, index) => {
    const cards = cardsOf(col).filter((c) => c !== card);
    cards[index] ? cards[index].before(card) : appendCard(col, card);
  };
  const isFull = (col, card) => {
    const limit = Number(col.dataset.limit);
    return limit > 0 && cardsOf(col).filter((c) => c !== card).length >= limit;
  };
  const flip = (board, fn) => {
    const cards = [...board.querySelectorAll('.m-board-card')];
    const before = calmMotion() ? null : new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    fn();
    if (!before) return;
    const moved = [];
    for (const c of cards) {
      const a = before.get(c), b = c.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) moved.push([c, dx, dy]);
    }
    for (const [c, dx, dy] of moved) { c.style.transition = 'none'; c.style.transform = `translate(${dx}px, ${dy}px)`; }
    if (!moved.length) return;
    void board.offsetWidth;
    for (const [c] of moved) { c.style.transition = 'transform .2s cubic-bezier(.2, .7, .3, 1)'; c.style.transform = ''; }
    setTimeout(() => moved.forEach(([c]) => { c.style.transition = ''; }), 220);
  };
  const boardCounts = (board) => colsOf(board).forEach((col) => {
    const n = cardsOf(col).length, limit = Number(col.dataset.limit);
    const badge = col.querySelector('[data-count]');
    if (badge) badge.textContent = limit > 0 ? `${n} / ${limit}` : String(n);
    col.classList.toggle('is-full', limit > 0 && n >= limit);
    col.classList.toggle('is-over', limit > 0 && n > limit);
  });
  const announce = (board, text) => {
    let live = board._live;
    if (!live) {
      live = board._live = document.createElement('div');
      live.className = 'm-sr-only';
      live.setAttribute('aria-live', 'assertive');
      board.after(live);
    }
    live.textContent = text;
  };
  const pulse = (card, cls) => {
    card.classList.remove('is-dropped', 'is-reverted');
    void card.offsetWidth;
    card.classList.add(cls);
    setTimeout(() => card.classList.remove(cls), 900);
  };
  // After a card lands: counts, event, and a revert() for the app.
  const settle = (board, card, from) => {
    const to = card.closest('.m-board-col'), index = cardsOf(to).indexOf(card);
    boardCounts(board);
    if (to === from.col && index === from.index) { announce(board, `${cardName(card)} dropped where it was.`); return; }
    let reverted = false;
    const revert = () => {
      if (reverted || !card.isConnected) return;
      reverted = true;
      flip(board, () => placeAt(from.col, card, from.index));
      boardCounts(board);
      pulse(card, 'is-reverted');
      announce(board, `${cardName(card)} moved back to ${colName(from.col)}.`);
    };
    const ok = board.dispatchEvent(new CustomEvent('megh:board-move', { bubbles: true, cancelable: true,
      detail: { card, id: card.dataset.id, from: colId(from.col), to: colId(to), fromIndex: from.index, index, revert } }));
    if (!ok) return revert();
    pulse(card, 'is-dropped');
    announce(board, `${cardName(card)} dropped in ${colName(to)}, position ${index + 1} of ${cardsOf(to).length}.`);
  };

  let drag = null;
  const stopTouchScroll = (e) => { if (drag?.started) e.preventDefault(); };
  const startDrag = () => {
    const { card } = drag;
    const col = card.closest('.m-board-col');
    const r = card.getBoundingClientRect();
    drag.started = true;
    drag.dx = drag.x0 - r.left;
    drag.dy = drag.y0 - r.top;
    drag.from = { col, index: cardsOf(col).indexOf(card) };
    const ghost = card.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.classList.add('m-board-ghost');
    ghost.style.width = r.width + 'px';
    ghost.style.height = r.height + 'px';
    document.body.append(ghost);
    drag.ghost = ghost;
    card.classList.add('is-placeholder');
    document.documentElement.classList.add('is-dragging-card');
    document.addEventListener('touchmove', stopTouchScroll, { passive: false });
    if (drag.touch) navigator.vibrate?.(8);
    announce(drag.board, `Dragging ${cardName(card)}.`);
    moveGhost();
    drag.raf = requestAnimationFrame(edgeScroll);
  };
  const moveGhost = () => { drag.ghost.style.transform = `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px) rotate(2deg)`; };
  const markTarget = (col, refuse) => {
    colsOf(drag.board).forEach((c) => { c.classList.toggle('is-target', c === col && !refuse); c.classList.toggle('is-refusing', c === col && refuse); });
  };
  const retarget = () => {
    const under = document.elementFromPoint(drag.x, drag.y);
    const col = under?.closest('.m-board-col');
    if (!col || col.closest('[data-board]') !== drag.board) return;
    const { card } = drag;
    const refuse = col !== card.closest('.m-board-col') && isFull(col, card);
    markTarget(col, refuse);
    if (refuse || under.closest('.m-board-card') === card) return;
    const before = cardsOf(col).filter((c) => c !== card).find((c) => { const r = c.getBoundingClientRect(); return drag.y < r.top + r.height / 2; });
    if (before ? card.nextElementSibling === before : card.closest('.m-board-col') === col && cardsOf(col).at(-1) === card) return;
    flip(drag.board, () => (before ? before.before(card) : appendCard(col, card)));
  };
  const edgeScroll = () => {
    if (!drag?.started) return;
    const edge = 56, speed = (d) => Math.min(18, Math.ceil((edge - Math.max(d, 0)) / 3));
    const b = drag.board.getBoundingClientRect();
    let moved = false;
    if (drag.board.scrollWidth > drag.board.clientWidth) {
      const before = drag.board.scrollLeft;
      // behavior 'instant': a smooth scroll-behavior would lag a per-frame nudge
      if (drag.x < b.left + edge) drag.board.scrollBy({ left: -speed(drag.x - b.left), behavior: 'instant' });
      else if (drag.x > b.right - edge) drag.board.scrollBy({ left: speed(b.right - drag.x), behavior: 'instant' });
      moved = drag.board.scrollLeft !== before;
    }
    const y0 = scrollY;
    if (drag.y < edge) scrollBy({ top: -speed(drag.y), behavior: 'instant' });
    else if (drag.y > innerHeight - edge) scrollBy({ top: speed(innerHeight - drag.y), behavior: 'instant' });
    if (moved || scrollY !== y0) retarget();
    drag.raf = requestAnimationFrame(edgeScroll);
  };
  const endDrag = (commit) => {
    const d = drag;
    drag = null;
    clearTimeout(d.timer);
    if (!d.started) return;
    cancelAnimationFrame(d.raf);
    document.removeEventListener('touchmove', stopTouchScroll);
    document.documentElement.classList.remove('is-dragging-card');
    colsOf(d.board).forEach((c) => c.classList.remove('is-target', 'is-refusing'));
    if (!commit) flip(d.board, () => placeAt(d.from.col, d.card, d.from.index));
    const done = () => { d.ghost.remove(); d.card.classList.remove('is-placeholder'); };
    if (calmMotion()) done();
    else {
      const r = d.card.getBoundingClientRect();
      d.ghost.style.transition = 'transform .18s ease, box-shadow .18s';
      d.ghost.style.transform = `translate(${r.left}px, ${r.top}px)`;
      d.ghost.classList.add('is-landing');
      setTimeout(done, 180);
    }
    d.card.dataset.dragged = '1'; // swallow the click that follows a drag
    setTimeout(() => delete d.card.dataset.dragged, 0);
    if (commit) settle(d.board, d.card, d.from);
    else { boardCounts(d.board); announce(d.board, `Cancelled. ${cardName(d.card)} is back in ${colName(d.from.col)}.`); }
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || drag || kb) return;
    const card = e.target.closest('[data-board] .m-board-card');
    if (!card || card.hasAttribute('data-locked') || e.target.closest(BOARD_SKIP)) return;
    if (card.querySelector('[data-drag-handle]') && !e.target.closest('[data-drag-handle]')) return;
    drag = { card, board: card.closest('[data-board]'), id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', started: false };
    if (drag.touch) drag.timer = setTimeout(() => drag && !drag.started && startDrag(), 230);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (!drag.started) {
      const far = Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 6;
      if (drag.touch) { if (far) { clearTimeout(drag.timer); drag = null; } return; } // that was a scroll
      if (!far) return;
      startDrag();
    }
    e.preventDefault();
    moveGhost();
    retarget();
  });
  document.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) endDrag(true); });
  document.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) endDrag(false); });
  document.addEventListener('click', (e) => { if (e.target.closest?.('.m-board-card[data-dragged]')) { e.preventDefault(); e.stopPropagation(); } }, true);

  // keyboard: Space / Enter lifts, arrows move, Space / Enter drops, Escape cancels
  let kb = null;
  const kbEnd = (commit) => {
    const k = kb;
    kb = null;
    k.card.classList.remove('is-lifted');
    k.card.setAttribute('aria-pressed', 'false');
    if (commit) settle(k.board, k.card, k.from);
    else {
      flip(k.board, () => placeAt(k.from.col, k.card, k.from.index));
      boardCounts(k.board);
      announce(k.board, `Cancelled. ${cardName(k.card)} is back in ${colName(k.from.col)}.`);
    }
    k.card.focus();
  };
  document.addEventListener('keydown', (e) => {
    if (drag?.started && e.key === 'Escape') { e.preventDefault(); endDrag(false); return; }
    const card = e.target.closest?.('[data-board] .m-board-card');
    if (!card || e.target !== card) return;
    const board = card.closest('[data-board]');
    if (!kb) {
      if ((e.key === ' ' || e.key === 'Enter') && !card.hasAttribute('data-locked')) {
        e.preventDefault();
        const col = card.closest('.m-board-col');
        kb = { card, board, from: { col, index: cardsOf(col).indexOf(card) } };
        card.classList.add('is-lifted');
        card.setAttribute('aria-pressed', 'true');
        announce(board, `Picked up ${cardName(card)} in ${colName(col)}. Arrow keys move it, Space drops it, Escape cancels.`);
      }
      return;
    }
    if (kb.card !== card) return;
    const col = card.closest('.m-board-col'), cols = colsOf(board), here = cardsOf(col), i = here.indexOf(card);
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); kbEnd(true); return; }
    if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); kbEnd(false); return; }
    let target = null, index = i;
    if (e.key === 'ArrowUp' && i > 0) { target = col; index = i - 1; }
    else if (e.key === 'ArrowDown' && i < here.length - 1) { target = col; index = i + 1; }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const step = e.key === 'ArrowLeft' ? -1 : 1;
      for (let c = cols.indexOf(col) + step; c >= 0 && c < cols.length; c += step) {
        if (!isFull(cols[c], card)) { target = cols[c]; index = Math.min(i, cardsOf(cols[c]).length); break; }
        announce(board, `${colName(cols[c])} is full.`);
      }
    } else if (e.key === 'Home') { target = col; index = 0; }
    else if (e.key === 'End') { target = col; index = here.length - 1; }
    if (!e.key.startsWith('Arrow') && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (!target) return;
    flip(board, () => placeAt(target, card, index));
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    boardCounts(board);
    announce(board, `${colName(target)}, position ${cardsOf(target).indexOf(card) + 1} of ${cardsOf(target).length}.`);
  });

  const initBoard = (board) => {
    if (board._board) return;
    board._board = true;
    board.querySelectorAll('.m-board-card').forEach(initCard);
    boardCounts(board);
  };
  const initCard = (card) => {
    if (card.hasAttribute('tabindex')) return;
    card.tabIndex = 0;
    card.setAttribute('aria-roledescription', card.hasAttribute('data-locked') ? 'card' : 'draggable card');
    if (!card.hasAttribute('data-locked')) card.setAttribute('aria-pressed', 'false');
  };
  const scanBoards = (root) => {
    if (root.nodeType !== 1) return;
    if (root.matches('[data-board]')) initBoard(root);
    root.querySelectorAll('[data-board]').forEach(initBoard);
    if (root.matches('.m-board-card') && root.closest('[data-board]')) { initCard(root); boardCounts(root.closest('[data-board]')); }
  };
  window.meghBoard = { refresh: (board) => { board.querySelectorAll('.m-board-card').forEach(initCard); boardCounts(board); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scanBoards(document.body)); else scanBoards(document.body);
  new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach(scanBoards); }).observe(document.documentElement, { childList: true, subtree: true });
  // ---------- code blocks: highlight, lines, fold, file tabs ----------
  const KW = 'abstract|as|async|await|break|case|catch|class|const|continue|declare|default|delete|do|else|enum|export|extends|false|finally|for|from|function|get|if|implements|import|in|instanceof|interface|keyof|let|new|null|of|private|protected|public|readonly|return|satisfies|set|static|super|switch|this|throw|true|try|type|typeof|undefined|var|void|while|yield';
  const CODE_RULES = {
    js: [
      ['m-tok-c', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
      ['m-tok-s', /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/y],
      ['m-tok-f', /@[A-Za-z_]\w*/y],
      ['m-tok-k', new RegExp(`\\b(?:${KW})\\b`, 'y')],
      ['m-tok-a', /\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?n?\b/y],
      ['m-tok-t', /\b[A-Z][A-Za-z0-9_]*\b/y],
      ['m-tok-f', /\b[a-z_$][\w$]*(?=\s*\()/y],
    ],
    html: [
      ['m-tok-c', /<!--[\s\S]*?-->/y],
      ['tag', /<\/?[A-Za-z][\w:-]*(?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/y],
    ],
    css: [
      ['m-tok-c', /\/\*[\s\S]*?\*\//y],
      ['m-tok-s', /'[^'\n]*'|"[^"\n]*"/y],
      ['m-tok-k', /@[\w-]+/y],
      ['m-tok-t', /[\w-]+(?=\s*:(?!:))/y],
      ['m-tok-a', /#[0-9a-fA-F]{3,8}\b|-?\b\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b/y],
      ['m-tok-f', /\b[\w-]+(?=\()/y],
    ],
    json: [
      ['m-tok-t', /"(?:\\.|[^"\\])*"(?=\s*:)/y],
      ['m-tok-s', /"(?:\\.|[^"\\])*"/y],
      ['m-tok-a', /-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b(?:true|false|null)\b/y],
    ],
    sh: [
      ['m-tok-c', /(?:^|(?<=\s))#[^\n]*/y],
      ['m-tok-s', /'[^']*'|"(?:\\.|[^"\\])*"/y],
      ['m-tok-k', /\$\{?\w+\}?/y],
      ['m-tok-a', /(?<=\s)--?[\w-]+(?:=\S+)?/y],
      ['m-tok-t', /(?:^|(?<=[|&;]\s*))[\w./-]+/my],
    ],
  };
  CODE_RULES.ts = CODE_RULES.js;
  CODE_RULES.javascript = CODE_RULES.typescript = CODE_RULES.js;
  CODE_RULES.bash = CODE_RULES.shell = CODE_RULES.sh;
  const escCode = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // text → [[cls, text], …]; unknown runs stay plain
  const tokenize = (text, lang) => {
    const rules = CODE_RULES[lang];
    if (!rules) return [['', text]];
    const out = [];
    let i = 0, plain = '';
    while (i < text.length) {
      let hit = null;
      for (const [cls, re] of rules) {
        re.lastIndex = i;
        const m = re.exec(text);
        if (m && m[0]) { hit = [cls, m[0]]; break; }
      }
      if (!hit) { plain += text[i++]; continue; }
      if (plain) { out.push(['', plain]); plain = ''; }
      if (hit[0] === 'tag') {
        // split an HTML tag: name, attributes, values
        const t = hit[1];
        const m = /^(<\/?)([\w:-]+)([\s\S]*?)(\/?>)$/.exec(t);
        out.push(['m-tok-t', m[1] + m[2]]);
        const attrRe = /(\s+)([^\s=>/]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?/g;
        let a;
        while ((a = attrRe.exec(m[3]))) {
          out.push(['', a[1]], ['m-tok-a', a[2]]);
          if (a[3]) out.push(['', a[3]], ['m-tok-s', a[4]]);
        }
        out.push(['m-tok-t', m[4]]);
      } else out.push(hit);
      i += hit[1].length;
    }
    if (plain) out.push(['', plain]);
    return out;
  };
  const rangeSet = (spec) => {
    const set = new Set();
    for (const part of String(spec || '').split(',')) {
      const [a, b] = part.split('-').map(Number);
      if (!a) continue;
      for (let n = a; n <= (b || a); n++) set.add(n);
    }
    return set;
  };
  const enhanceCode = (pre) => {
    if (pre._code) return;
    pre._code = true;
    const lang = (pre.dataset.lang || '').toLowerCase();
    const code = pre.querySelector('code') || pre;
    const raw = code.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    const handWritten = code.children.length > 0; // spans already there: keep them
    const marked = rangeSet(pre.dataset.highlight);
    const wantLines = 'lines' in pre.dataset;
    const isDiff = lang === 'diff', isConsole = lang === 'console' || lang === 'terminal';
    const needLines = wantLines || marked.size || isDiff || isConsole || pre.dataset.collapse;
    if (!lang && !needLines) return;
    let lines;
    if (handWritten) {
      if (!needLines) return;
      lines = code.innerHTML.replace(/^\n/, '').replace(/\s+$/, '').split('\n'); // assumes spans don't cross lines
    } else if (isDiff || isConsole) {
      const inner = pre.dataset.base || (isConsole ? 'sh' : '');
      lines = raw.split('\n').map((l) => {
        if (isConsole) {
          if (/^\$ /.test(l)) return { cls: 'is-cmd', html: tokenize(l.slice(2), 'sh').map(([c, t]) => (c ? `<span class="${c}">${escCode(t)}</span>` : escCode(t))).join('') };
          const tone = /\b(error|failed|fail|✗|ERR!?)\b/i.test(l) ? 'm-tok-err' : /\b(done|ok|success|passed|ready|✓)\b/i.test(l) ? 'm-tok-ok' : '';
          return { cls: 'is-out', html: tone ? `<span class="${tone}">${escCode(l)}</span>` : escCode(l) };
        }
        const mark = l[0];
        const body = tokenize(l.slice(1), inner).map(([c, t]) => (c ? `<span class="${c}">${escCode(t)}</span>` : escCode(t))).join('');
        if (/^@@/.test(l)) return { cls: 'is-hunk', html: escCode(l) };
        if (mark === '+') return { cls: 'is-add', html: `<span class="m-tok-d">+</span>${body}` };
        if (mark === '-') return { cls: 'is-del', html: `<span class="m-tok-d">-</span>${body}` };
        return { cls: '', html: escCode(mark || '') + body };
      });
    } else {
      // tokens can span lines (block comments, template strings): split per line
      lines = [''];
      for (const [cls, text] of tokenize(raw, lang)) {
        text.split('\n').forEach((piece, k) => {
          if (k) lines.push('');
          if (piece) lines[lines.length - 1] += cls ? `<span class="${cls}">${escCode(piece)}</span>` : escCode(piece);
        });
      }
    }
    if (!needLines) { code.innerHTML = lines.join('\n'); return; }
    code.innerHTML = lines.map((l, i) => {
      const { cls = '', html = l } = typeof l === 'string' ? {} : l;
      return `<span class="m-line${cls ? ' ' + cls : ''}${marked.has(i + 1) ? ' is-marked' : ''}">${html || ' '}</span>`;
    }).join('');
    if (wantLines) pre.classList.add('has-lines');
    const fold = Number(pre.dataset.collapse);
    if (fold && lines.length > fold + 2) {
      pre.classList.add('is-collapsed');
      pre.style.setProperty('--fold', fold);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm-code-fold';
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = `Show all ${lines.length} lines`;
      btn.addEventListener('click', () => {
        const open = pre.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', String(!open));
        btn.textContent = open ? `Show all ${lines.length} lines` : 'Show less';
        if (open) pre.scrollIntoView({ block: 'nearest' });
      });
      pre.after(btn);
    }
  };
  const scanCode = (root) => {
    if (root.nodeType !== 1) return;
    (root.matches('pre.m-code') ? [root] : root.querySelectorAll('pre.m-code')).forEach(enhanceCode);
  };
  document.addEventListener('click', (e) => {
    const tab = e.target.closest?.('[data-code-file]');
    if (!tab) return;
    const block = tab.closest('.m-code-block');
    block.querySelectorAll('[data-code-file]').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
    block.querySelectorAll('pre[data-code-panel]').forEach((p) => { p.hidden = p.dataset.codePanel !== tab.dataset.codeFile; });
    const lang = block.querySelector(`pre[data-code-panel="${CSS.escape(tab.dataset.codeFile)}"]`)?.dataset.lang;
    const label = block.querySelector('.m-code-head .m-code-lang');
    if (label && lang) label.textContent = lang;
  });
  document.addEventListener('keydown', (e) => {
    const tab = e.target.closest?.('[data-code-file]');
    if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const tabs = [...tab.parentElement.querySelectorAll('[data-code-file]')];
    const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
  window.meghHighlight = (text, lang) => tokenize(text, lang).map(([c, t]) => (c ? `<span class="${c}">${escCode(t)}</span>` : escCode(t))).join('');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scanCode(document.body)); else scanCode(document.body);
  new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach(scanCode); }).observe(document.documentElement, { childList: true, subtree: true });
  // ---------- motion: scroll reveal, count-up, replay ----------
  document.documentElement.classList.add('m-megh-motion'); // [data-animate] hides only when this script runs
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const countUp = (el) => {
    const to = Number(el.dataset.countTo), dec = Number(el.dataset.decimals || 0);
    const fmt = (v) => (el.dataset.prefix || '') + v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || '');
    if (still()) { el.textContent = fmt(to); return; }
    const dur = Number(el.dataset.duration || 1200), t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(to * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { el.textContent = fmt(to); }, dur + 80); // land exactly, even in a background tab
  };
  const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target;
      seen.unobserve(el);
      if (el.dataset.animateDelay) el.style.setProperty('--anim-delay', Number(el.dataset.animateDelay) / 1000 + 's');
      if (el.hasAttribute('data-animate')) el.classList.add('is-in');
      if (el.hasAttribute('data-count-to')) countUp(el);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }) : null;
  const scanMotion = (root) => {
    if (root.nodeType !== 1) return;
    const list = [...(root.matches('[data-animate], [data-count-to]') ? [root] : []), ...root.querySelectorAll('[data-animate], [data-count-to]')];
    list.forEach((el) => {
      if (el._motion) return;
      el._motion = true;
      if (seen) seen.observe(el);
      else { el.classList.add('is-in'); if (el.hasAttribute('data-count-to')) countUp(el); }
    });
  };
  window.meghAnimate = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth; // restart the animation
    el.classList.add(cls);
  };
  window.meghReveal = (el) => { // replay a [data-animate] or [data-count-to]
    el.classList.remove('is-in');
    el._motion = false;
    void el.offsetWidth;
    scanMotion(el);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scanMotion(document.body)); else scanMotion(document.body);
  new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach(scanMotion); }).observe(document.documentElement, { childList: true, subtree: true });
})();
