/* Language selector: a button with a globe and the current language code, and a list with all the languages */
import { lang, languages, setLang, t } from './i18n.js';
import { $ } from './util.js';

const button = () => $('btn-lang');
const menu = () => $('lang-menu');

/* Keeps the code, the tooltip and the checked item in line with the current language */
export function updateLangSelect() {
  const code = lang.toUpperCase();
  button().lastElementChild.textContent = code;
  button().title = t('langTooltip');
  // the accessible name must contain the visible text (WCAG 2.5.3)
  button().setAttribute('aria-label', `${code} – ${t('langTooltip')}`);
  for (const item of menu().children) {
    if (item.dataset.lang === lang) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  }
}

/* Builds the selector inside #lang-select; onChange runs after the language has changed */
export function setupLangSelect(onChange) {
  const box = $('lang-select');
  const btn = document.createElement('button');
  btn.id = 'btn-lang';
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><ellipse cx="12" cy="12" rx="4.2" ry="9.2"/><path d="M3 12h18"/></svg><span></span>';
  const list = document.createElement('div');
  list.id = 'lang-menu';
  list.hidden = true;
  for (const { code, name } of languages) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = name;
    item.lang = code;
    item.dataset.lang = code;
    list.appendChild(item);
  }
  box.append(btn, list);
  const show = open => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => show(list.hidden));
  list.addEventListener('click', e => {
    const item = e.target.closest('button[data-lang]');
    if (!item) return;
    show(false);
    btn.focus();
    if (item.dataset.lang !== lang) {
      setLang(item.dataset.lang);
      onChange();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (!list.hidden && !box.contains(e.target)) show(false);
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !list.hidden) {
      show(false);
      btn.focus();
    }
  });
}
