import { api } from './api.js';
import { button, confirmDelete, dataTable, el, emptyState, openDialog, rowActions, toast } from './ui.js';

const capital = (word) => word[0].toUpperCase() + word.slice(1);

// The list page shared by Websites and Ads: search, table, add, edit and delete.
export async function listPage({ path, noun, hint, headings, cells, fields, toBody, searchText, nameOf, reload }) {
  const [items, sites] = await Promise.all([api(path), path === 'sites' ? null : api('sites')]);
  const allSites = sites ?? items;

  const edit = (item) => openDialog(`${item ? 'Edit' : 'Add'} ${noun}`, fields(item, allSites), item ? 'Save changes' : `Add ${noun}`,
    async (form) => {
      await api(item ? `${path}/${item.id}` : path, item ? 'PUT' : 'POST', toBody(form));
      toast(item ? 'Changes saved' : `${capital(noun)} added`);
      reload();
    });
  const remove = (item) => confirmDelete(noun, nameOf(item), async () => {
    await api(`${path}/${item.id}`, 'DELETE');
    toast(`${capital(noun)} deleted`);
    reload();
  });

  const add = () => edit(null);
  if (!items.length) return { content: [emptyState(`No ${noun}s yet`, hint, button(`Add ${noun}`, add, 'primary'))] };

  const table = dataTable([...headings, ''], items.map((item) => [...cells(item, allSites),
    rowActions(button('Edit', () => edit(item), 'small'), button('Delete', () => remove(item), 'small danger'))]));
  const rows = [...table.tBodies[0].rows];
  const noMatch = el('p', { className: 'empty muted', textContent: 'Nothing matches your search.', hidden: true });
  const search = el('input', { type: 'search', placeholder: `Search ${noun}s`, ariaLabel: `Search ${noun}s` });
  search.oninput = () => {
    const query = search.value.trim().toLowerCase();
    rows.forEach((row, i) => { row.hidden = !searchText(items[i], allSites).toLowerCase().includes(query); });
    noMatch.hidden = rows.some((row) => !row.hidden);
  };

  return {
    actions: [search, button(`+ Add ${noun}`, add, 'primary')],
    content: [el('div', { className: 'card table' }, table, noMatch)],
  };
}
