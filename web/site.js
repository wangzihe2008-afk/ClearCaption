import { mountLanguagePickers } from './shared/language-picker.js';
import { languages, isRtlLocale } from './shared/language-catalog.js';
import { options } from './shared/i18n.js';
import { getLocale, setLocale, translateDOM, t } from './shared/i18n.js';
import { siteStrings } from './site-translations.js';
const locale = document.getElementById('locale');
locale.innerHTML = options(getLocale());
const initial = localStorage.getItem('cc-site-locale') || getLocale();
locale.value = [...locale.options].some(option => option.value === initial) ? initial : 'en';
function translateSite() {
  setLocale(locale.value);
  translateDOM();
  if (siteStrings[locale.value]) {
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = siteStrings[locale.value][el.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', siteStrings[locale.value][el.dataset.i18nLabel]); });
  }
  document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : locale.value;
  document.documentElement.dir = isRtlLocale(locale.value) ? 'rtl' : 'ltr';
  document.title = `ClearCaption — ${siteStrings[locale.value]?.tagline || t('tagline')}`;
  localStorage.setItem('cc-site-locale', locale.value);
  mountLanguagePickers();
}
translateSite();
locale.addEventListener('change', translateSite);
let releases = {};
try { releases = await fetch('/releases.json').then(r => r.json()); } catch {}
document.querySelectorAll('[data-release]').forEach(button => button.addEventListener('click', () => {
  const link = releases[button.dataset.release];
  if (link && link.startsWith('https://')) window.open(link, '_blank', 'noopener,noreferrer');
  else { const toast = document.getElementById('toast'); toast.textContent = siteStrings[locale.value]?.preparing || t('preparing'); toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 6000); }
}));
