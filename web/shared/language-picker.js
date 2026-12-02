import { t } from './i18n.js';
import { captionCatalog } from './language-catalog.js';
let active = null;
const mounted = new WeakMap();
const selectors = '#interface-language,#locale,#translation,#notes-language,select[name="language"],select[name="target"]';
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().trim();
export function closeLanguagePicker(restoreFocus = false) {
  if (!active) return;
  const previous = active; active = null;
  previous.popup.remove(); previous.trigger.setAttribute('aria-expanded','false');
  if (restoreFocus && previous.trigger.isConnected) previous.trigger.focus();
}
function openPicker(select, trigger) {
  if (active?.select === select) { closeLanguagePicker(true); return; }
  closeLanguagePicker();
  const popup = document.createElement('div'); popup.className = 'cc-language-popup';
  const search = document.createElement('input');search.type='search';search.autocomplete='off';
  search.className='cc-language-search';search.placeholder=t('searchLanguage');search.setAttribute('aria-label',t('searchLanguage'));
  search.setAttribute('role','combobox');search.setAttribute('aria-expanded','true');search.setAttribute('aria-autocomplete','list');
  const list=document.createElement('div');list.className='cc-language-list';list.setAttribute('role','listbox');
  list.id=trigger.id+'-options';list.setAttribute('aria-label',trigger.getAttribute('aria-label'));
  search.setAttribute('aria-controls',list.id);
  const empty=document.createElement('p');empty.className='cc-language-empty';empty.textContent=t('noLanguageMatches');empty.hidden=true;
  popup.append(search,list,empty);document.body.append(popup);
  active={select,trigger,popup};trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',list.id);
  let matches=[],index=0;
  function highlight(next) {
    if (!matches.length) { search.removeAttribute('aria-activedescendant'); return; }
    index=(next+matches.length)%matches.length;
    [...list.children].forEach((button,i)=>button.dataset.active=String(i===index));
    const button=list.children[index];search.setAttribute('aria-activedescendant',button.id);
    if(button.offsetTop<list.scrollTop)list.scrollTop=button.offsetTop;
    else if(button.offsetTop+button.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=button.offsetTop+button.offsetHeight-list.clientHeight;
  }
  function pick(option) {
    select.value=option.value;trigger.querySelector('.cc-language-value').textContent=option.text;
    closeLanguagePicker(true);select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function render() {
    const query=normalize(search.value);
    matches=[...select.options].filter(option=>!option.disabled && normalize(`${option.text} ${option.value} ${captionCatalog[option.value]?.name || ''}`).includes(query));
    list.replaceChildren();
    matches.forEach((option,i)=>{
      const button=document.createElement('button');button.type='button';button.className='cc-language-option';
      button.tabIndex=-1;button.id=trigger.id+'-option-'+i;button.setAttribute('role','option');
      button.setAttribute('aria-selected',String(option.value===select.value));button.textContent=option.text;button.title=option.text;
      button.addEventListener('pointermove',()=>highlight(i));button.addEventListener('click',()=>pick(option));list.append(button);
    });
    empty.hidden=matches.length>0;
    highlight(Math.max(0,matches.findIndex(option=>option.value===select.value)));
  }
  search.addEventListener('input',render);
  search.addEventListener('keydown',event=>{
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      if (['Home','End'].includes(event.key) && search.value) return;
      event.preventDefault();event.stopPropagation();
      highlight(event.key==='Home'?0:event.key==='End'?matches.length-1:index+(event.key==='ArrowDown'?1:-1));
    } else if(event.key==='Enter'){event.preventDefault();event.stopPropagation();if(matches[index])pick(matches[index]);}
    else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeLanguagePicker(true);}
    else if(event.key==='Tab'){closeLanguagePicker(true);}
  });
  const box=trigger.getBoundingClientRect();
  const width=Math.min(innerWidth-20,Math.max(138,box.width));
  popup.style.width=width+'px';
  popup.style.left=Math.max(10,Math.min(box.left,innerWidth-width-10))+'px';
  popup.style.top=(innerHeight-box.bottom>=250?box.bottom+4:Math.max(8,box.top-248))+'px';
  popup.dir=getComputedStyle(trigger).direction;
  render();search.focus({preventScroll:true});
}
export function mountLanguagePickers(root=document) {
  if(active && !active.select.isConnected)closeLanguagePicker();
  root.querySelectorAll(selectors).forEach(select=>{
    let trigger=mounted.get(select);
    if(!trigger){
      const wrapper=document.createElement('span');wrapper.className='cc-language-picker';
      if(select.id==='interface-language'||select.id==='locale')wrapper.classList.add('cc-language-inline');
      trigger=document.createElement('button');trigger.type='button';trigger.className='cc-language-trigger';
      trigger.id=(select.id||select.name)+'-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
      const value=document.createElement('span');value.className='cc-language-value';trigger.append(value);
      const chevron=document.createElementNS('http://www.w3.org/2000/svg','svg');chevron.setAttribute('viewBox','0 0 16 16');chevron.setAttribute('aria-hidden','true');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','m4 6 4 4 4-4');chevron.append(path);trigger.append(chevron);
      select.before(wrapper);wrapper.append(select,trigger);select.hidden=true;
      trigger.addEventListener('click',()=>openPicker(select,trigger));
      trigger.addEventListener('keydown',event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();openPicker(select,trigger);}});
      select.addEventListener('change',()=>{trigger.querySelector('.cc-language-value').textContent=select.selectedOptions[0]?.text || '';});
      mounted.set(select,trigger);
    }
    trigger.disabled=select.disabled;
    trigger.querySelector('.cc-language-value').textContent=select.selectedOptions[0]?.text||'';
    trigger.setAttribute('aria-label',select.getAttribute('aria-label') || select.labels?.[0]?.childNodes[0]?.textContent?.trim() || t('language'));
  });
}
document.addEventListener('pointerdown',event=>{if(active&&!active.popup.contains(event.target)&&!active.trigger.contains(event.target))closeLanguagePicker();},true);
window.addEventListener('resize',()=>closeLanguagePicker());
window.addEventListener('scroll',event=>{if(active&&!active.popup.contains(event.target))closeLanguagePicker();},true);
