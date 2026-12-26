import { api, setUnauthorizedHandler } from './api.js';
import { account } from './pages/account.js';
import { ads } from './pages/ads.js';
import { analytics } from './pages/analytics.js';
import { domains } from './pages/domains.js';
import { links } from './pages/links.js';
import { overview } from './pages/overview.js';
import { websites } from './pages/websites.js';
import { $, closeDialog, report } from './ui.js';

const pages = { overview, websites, links, analytics, domains, ads, account };

let latest = 0;
// The address after # is "page" or "page/parameter".
async function render() {
  const [name, param] = location.hash.slice(1).split('/');
  const known = Object.hasOwn(pages, name) && (name !== 'analytics' || param);
  const page = pages[known ? name : 'overview'];
  const ticket = ++latest;

  const active = page.nav ?? (known ? name : 'overview');
  for (const tab of document.querySelectorAll('[data-tab]')) tab.ariaCurrent = tab.dataset.tab === active ? 'page' : null;
  if ($('#title').textContent !== page.title) {
    $('#actions').replaceChildren();
    $('#view').replaceChildren();
  }
  $('#title').textContent = page.title;
  $('#subtitle').textContent = page.subtitle;
  try {
    const { actions = [], content, subtitle } = await page.load(param, render);
    if (ticket !== latest) return; // another page was opened while loading
    if (subtitle) $('#subtitle').textContent = subtitle;
    $('#actions').replaceChildren(...actions);
    $('#view').replaceChildren(...content);
  } catch (error) {
    if (ticket === latest) report(error);
  }
}

let signedIn = false;
function showLogin() {
  signedIn = false;
  closeDialog();
  $('#app').hidden = true;
  $('#login').hidden = false;
}

function showApp(email) {
  signedIn = true;
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#who').textContent = email;
  render();
}

setUnauthorizedHandler(showLogin);
window.onhashchange = () => { if (signedIn) { closeDialog(); render(); } };
for (const tab of document.querySelectorAll('[data-tab]')) {
  tab.onclick = () => {
    if (location.hash === `#${tab.dataset.tab}`) render();
    else location.hash = tab.dataset.tab;
  };
}

let mode = 'login';
for (const tab of document.querySelectorAll('[data-mode]')) {
  tab.onclick = () => {
    mode = tab.dataset.mode;
    const register = mode === 'register';
    for (const other of document.querySelectorAll('[data-mode]')) other.ariaPressed = String(other === tab);
    $('#auth-title').textContent = register ? 'Create admin account' : 'Welcome back';
    $('#auth-hint').textContent = register ? 'You need the invite code to register.' : 'Log in to manage your websites.';
    $('#auth-submit').textContent = register ? 'Create account' : 'Login';
    $('#auth').password.autocomplete = register ? 'new-password' : 'current-password';
    $('#auth .form-error').textContent = '';
  };
}
$('#reveal').onchange = (event) => {
  for (const name of ['password', 'invite_code']) $('#auth')[name].type = event.target.checked ? 'text' : 'password';
};
$('#auth').onsubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  const error = $('#auth .form-error');
  error.textContent = '';
  $('#auth-submit').disabled = true;
  try {
    const body = { email: form.email.value, password: form.password.value, invite_code: form.invite_code.value };
    const { user } = await api(`auth/${mode}`, 'POST', body);
    form.reset();
    for (const name of ['password', 'invite_code']) form[name].type = 'password';
    showApp(user.email);
  } catch (failure) {
    error.textContent = failure.message;
  } finally {
    $('#auth-submit').disabled = false;
  }
};
$('#logout').onclick = () => api('auth/logout', 'POST').then(showLogin).catch(report);

api('auth/me').then((user) => showApp(user.email)).catch(showLogin);
