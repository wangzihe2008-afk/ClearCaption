import { escapeHTML as esc } from '../shared/icons.js';
import { limitTitle, validEditedTitle } from '../shared/session-title.js';
export function editableTitleMarkup(title, label) {
  return `<h1 class="session-title-field"><button class="session-title-display" type="button" aria-label="${esc(label)}: ${esc(title)}"><span class="session-title-text">${esc(title)}</span></button><input id="session-title" class="session-title-input" type="text" value="${esc(title)}" aria-label="${esc(label)}" autocomplete="off" spellcheck="false" hidden></h1>`;
}
export function mountTitleEditor(root, { label, onCommit, onInvalid }) {
  if (!root) return null;
  const display=root.querySelector('.session-title-display'), text=root.querySelector('.session-title-text'), input=root.querySelector('.session-title-input');
  let title=text.textContent, editing=false, composing=false, typed=false, initialValue='';
  const updateSize=()=>{
    if(!root.isConnected)return;
    const stats=root.closest('.review-heading')?.querySelector('.stats-row');
    if(stats){
      const gap=parseFloat(getComputedStyle(stats).columnGap)||20;
      const end=Math.max(...[...stats.children].map(el=>el.getBoundingClientRect().right));
      const available=root.parentElement.clientWidth;
      const width=Math.min(available,Math.max(120,end+gap+96-root.getBoundingClientRect().left));
      root.style.width=width+'px';
    }
    if(editing)return;
    const overflow=Math.max(0,text.scrollWidth-display.clientWidth);
    root.classList.toggle('is-overflow',overflow>1);
    root.style.setProperty('--title-distance',`${(getComputedStyle(root).direction==='rtl'?1:-1)*overflow}px`);
    root.style.setProperty('--title-scroll-duration',`${Math.max(.7,overflow/32)}s`);
  };
  const updateDisplay=()=>{
    text.textContent=title;input.value=title;display.setAttribute('aria-label',`${label}: ${title}`);updateSize();
  };
  const constrain=()=>{
    if(composing)return;
    const limited=limitTitle(input.value);
    if(input.value!==limited){const caret=input.selectionStart;input.value=limited;input.setSelectionRange(Math.min(caret,input.value.length),Math.min(caret,input.value.length));}
  };
  const begin=()=>{
    if(editing)return;
    editing=true;typed=false;initialValue=limitTitle(title);input.value=initialValue;
    root.classList.add('is-editing');display.hidden=true;input.hidden=false;input.focus();input.select();
  };
  const finish=(cancel=false)=>{
    if(!editing)return;
    constrain();
    const candidate=input.value;
    editing=false;root.classList.remove('is-editing');input.hidden=true;display.hidden=false;
    if(!cancel && typed && candidate!==title){
      if(validEditedTitle(candidate)){title=candidate;onCommit(candidate);}
      else onInvalid?.();
    }
    updateDisplay();
  };
  display.addEventListener('click',begin);
  input.addEventListener('compositionstart',()=>{composing=true;});
  input.addEventListener('compositionend',()=>{composing=false;typed=true;constrain();});
  input.addEventListener('input',()=>{typed=true;constrain();});
  input.addEventListener('blur',()=>finish());
  input.addEventListener('keydown',event=>{
    if(event.isComposing || composing || event.keyCode===229)return;
    if(event.key==='Enter'){event.preventDefault();event.stopPropagation();finish();display.focus({preventScroll:true});}
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();finish(true);display.focus({preventScroll:true});}
  });
  let observer;
  if(typeof ResizeObserver==='function'){
    observer=new ResizeObserver(updateSize);observer.observe(root.parentElement);const stats=root.parentElement.querySelector('.stats-row');if(stats)observer.observe(stats);
  }
  const frame=requestAnimationFrame(updateSize);
  window.addEventListener('resize',updateSize);
  return { get dirty(){return editing&&typed&&input.value!==initialValue;},destroy(){finish();cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',updateSize);} };
}
