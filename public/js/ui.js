export const $ = (selector) => document.querySelector(selector);

// Builds elements with textContent only, so stored values are never parsed as HTML.
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child !== null && child !== false && child !== undefined));
  return node;
}

let toastTimer;
export function toast(message, isError = false) {
  const box = $('#toast');
  box.textContent = message;
  box.className = `show${isError ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = ''; }, 3500);
}
export const report = (error) => toast(error.message, true);

export const number = (value) => value.toLocaleString('en-IN');
export const dateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export const button = (label, onclick, style = '') =>
  el('button', { type: 'button', className: `btn ${style}`, textContent: label, onclick });
export const badge = (text, style = '') => el('span', { className: `badge ${style}`, textContent: text });
export const status = (active) => (active ? badge('Active', 'good') : badge('Paused'));
export const muted = (text) => el('span', { className: 'muted', textContent: text });
export const titled = (title, sub) => el('div', { className: 'primary-cell' }, title, el('span', { className: 'sub', textContent: sub }));
export const chips = (...items) => el('div', { className: 'chips' }, ...items);
export const rowActions = (...items) => el('div', { className: 'row-actions' }, ...items);
export const externalLink = (url) => el('a', { className: 'url', href: url, target: '_blank', rel: 'noopener', textContent: url });

export function copyButton(value, label = 'Copy') {
  // The clipboard API only exists on HTTPS and localhost; elsewhere the text is shown for manual copy.
  return button(label, async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast('Copied');
    } catch {
      window.prompt('Copy this text:', value);
    }
  }, 'small');
}

export const field = (label, control, hint) => el('label', { className: 'field' },
  el('span', { textContent: label }), control, hint ? el('small', { textContent: hint }) : null);
export const input = (name, props = {}) => el('input', { name, required: true, ...props });
export const checkbox = (name, label, checked, value = 'on') => el('label', { className: 'check' },
  el('input', { type: 'checkbox', name, value, defaultChecked: checked }), label);

export function select(name, options, value = '') {
  const node = el('select', { name }, ...options.map(([v, label]) => el('option', { value: v, textContent: label })));
  node.value = String(value);
  return node;
}

export function segmented(label, options, selected, onSelect) {
  return el('div', { className: 'segmented', role: 'group', ariaLabel: label },
    ...options.map(([value, text]) => el('button', {
      type: 'button', textContent: text, ariaPressed: String(value === selected), onclick: () => onSelect(value),
    })));
}

export const closeDialog = () => { if ($('#dialog').open) $('#dialog').close(); };

export function openDialog(title, content, submitLabel, onSubmit, style = 'primary') {
  const dialog = $('#dialog');
  const error = el('p', { className: 'form-error', role: 'alert' });
  const submit = el('button', { className: `btn ${style}`, textContent: submitLabel });
  const form = el('form', { className: 'dialog-body' }, el('h2', { textContent: title }), ...content, error,
    el('div', { className: 'dialog-actions' }, button('Cancel', () => dialog.close()), submit));
  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    error.textContent = '';
    try {
      await onSubmit(new FormData(form));
      dialog.close();
    } catch (failure) {
      error.textContent = failure.message;
      submit.disabled = false;
    }
  };
  dialog.replaceChildren(form);
  dialog.showModal();
}

export const confirmDelete = (noun, name, onConfirm) => openDialog(`Delete ${noun}?`,
  [el('p', { textContent: `"${name}" will be removed. This cannot be undone.` })], 'Delete', onConfirm, 'danger');

export const emptyState = (title, hint, action) => el('div', { className: 'card empty' },
  el('h2', { textContent: title }), muted(hint), action);

// A table that turns into stacked cards on small screens (see style.css).
export function dataTable(headings, rows) {
  return el('table', {},
    el('thead', {}, el('tr', {}, ...headings.map((h) => el('th', { textContent: h })))),
    el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((cell, i) => {
      const td = el('td', {}, cell);
      td.dataset.label = headings[i];
      return td;
    })))));
}

export const tile = (label, value) => el('div', { className: 'card tile' }, muted(label), el('strong', { textContent: number(value) }));

export function barPanel(title, rows, emptyText = 'No data in this period yet.') {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return el('section', { className: 'card panel' }, el('h2', { textContent: title }),
    ...(rows.length ? rows.map((row) => {
      const fill = el('div', { className: 'fill' });
      fill.style.width = `${(row.value / max) * 100}%`;
      const detail = row.detail ?? number(row.value);
      return el('div', { className: 'bar-row', title: `${row.label}: ${detail}` },
        el('div', { className: 'bar-label' }, el('span', { textContent: row.label }), el('span', { textContent: detail })),
        el('div', { className: 'track' }, fill));
    }) : [muted(emptyText)]));
}

export const SOURCE_NAMES = {
  direct: 'Direct', referral: 'Referral', facebook: 'Facebook / Instagram', google_ads: 'Google Ads', other_ads: 'Other ads',
};
