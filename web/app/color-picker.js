import { t } from '../shared/i18n.js';
import { DEFAULT_CAPTION_COLOR, isCaptionColor, readRecentColors, rememberColor, hexToHsv, hsvToHex } from '../shared/caption-style.js';

const PRESETS = ['#ffffff','#e9d8ff','#e7e5ea','#a6a1ad','#514b5c','#292530','#fff3b0','#ffd19b','#ffb8bd','#f5b6df','#d8b8ff','#b7c9ff','#a8dcf0','#b1e6ce','#d3e8a6','#f4d350','#f18c63','#db6e8e','#9567cb','#6485ce','#3b9ea6','#4e9977','#7859b6','#302b3c'];
let active;
export function closeColorPicker(restoreFocus = false) {
  if(!active)return;
  const previous=active; active=null;
  previous.popup.remove(); previous.trigger.setAttribute('aria-expanded','false');
  window.removeEventListener('resize',previous.place);
  window.removeEventListener('scroll',previous.place,true);
  if(restoreFocus && previous.trigger.isConnected)previous.trigger.focus();
}
export function colorButtonMarkup(kind, value) {
  const color=value || DEFAULT_CAPTION_COLOR;
  return `<button class="button color-choose" type="button" data-caption-color="${kind}" aria-haspopup="dialog" aria-expanded="false"><span class="color-swatch ${color==='transparent'?'is-transparent':''}" style="--swatch:${color}" aria-hidden="true"></span><span>${t('chooseColor')}</span></button>`;
}
export function mountColorPickers({ getValue, onChange, storage=localStorage }) {
  document.querySelectorAll('[data-caption-color]').forEach(trigger => {
    trigger.addEventListener('click',() => {
      if(active?.trigger===trigger){closeColorPicker(true);return;}
      closeColorPicker();
      const kind=trigger.dataset.captionColor, current=getValue(kind) || DEFAULT_CAPTION_COLOR;
      const popup=document.createElement('section');popup.className='color-popup';popup.role='dialog';popup.setAttribute('aria-label',t(kind==='highlight'?'highlightColor':'captionColor'));
      const heading=document.createElement('h3');heading.textContent=t(kind==='highlight'?'highlightColor':'captionColor');popup.append(heading);
      const commit=color=>{
        if(color!=='transparent' && !isCaptionColor(color))return;
        rememberColor(storage,color);onChange(kind,color);
        const swatch=trigger.querySelector('.color-swatch');swatch.style.setProperty('--swatch',color);swatch.classList.toggle('is-transparent',color==='transparent');
        closeColorPicker(true);
      };
      const makeSwatch=color=>{
        const button=document.createElement('button');button.type='button';button.className='color-swatch color-option';button.style.setProperty('--swatch',color);button.setAttribute('aria-label',color);button.title=color;button.setAttribute('aria-pressed',String(current===color));button.addEventListener('click',()=>commit(color));return button;
      };
      if(kind==='highlight'){
        const button=document.createElement('button');button.type='button';button.className='color-transparent';button.innerHTML='<span class="color-swatch is-transparent" aria-hidden="true"></span>';
        button.append(document.createTextNode(t('transparent')));button.setAttribute('aria-pressed',String(current==='transparent'));button.addEventListener('click',()=>commit('transparent'));popup.append(button);
      }
      const presetLabel=document.createElement('p');presetLabel.className='color-section-label';presetLabel.textContent=t('presetColors');popup.append(presetLabel);
      const presets=document.createElement('div');presets.className='color-grid';PRESETS.forEach(color=>presets.append(makeSwatch(color)));popup.append(presets);
      const recent=readRecentColors(storage);
      if(recent.length){const label=document.createElement('p');label.className='color-section-label';label.textContent=t('recentColors');const grid=document.createElement('div');grid.className='color-grid color-recent';recent.forEach(color=>grid.append(makeSwatch(color)));popup.append(label,grid);}
      const custom=document.createElement('button');custom.type='button';custom.className='color-custom-toggle';custom.textContent=t('customColor');custom.setAttribute('aria-expanded','false');popup.append(custom);
      const editor=document.createElement('div');editor.className='color-custom-editor';editor.hidden=true;
      const wheel=document.createElement('canvas');wheel.width=200;wheel.height=200;wheel.className='color-wheel';wheel.tabIndex=0;wheel.role='slider';wheel.setAttribute('aria-label',t('colorWheel'));wheel.setAttribute('aria-valuemin','0');wheel.setAttribute('aria-valuemax','360');wheel.setAttribute('aria-description',t('colorWheelHelp'));
      const brightnessLabel=document.createElement('label');brightnessLabel.className='color-brightness';brightnessLabel.textContent=t('brightness');
      const brightness=document.createElement('input');brightness.type='range';brightness.min=0;brightness.max=100;brightness.step=1;brightnessLabel.append(brightness);
      const footer=document.createElement('div');footer.className='color-custom-footer';
      const preview=document.createElement('span');preview.className='color-swatch';preview.setAttribute('aria-hidden','true');
      const hex=document.createElement('input');hex.type='text';hex.maxLength=7;hex.spellcheck=false;hex.setAttribute('aria-label',t('hexColor'));hex.placeholder='#7253b5';
      const apply=document.createElement('button');apply.type='button';apply.className='button small tint';apply.textContent=t('apply');
      footer.append(preview,hex,apply);editor.append(wheel,brightnessLabel,footer);popup.append(editor);document.body.append(popup);
      let hsv=hexToHsv(current==='transparent'? '#7253b5':current), draft=current==='transparent'?'#7253b5':current;
      const context=wheel.getContext('2d');
      function drawWheel(){
        const pixels=context.createImageData(200,200);
        for(let y=0;y<200;y++)for(let x=0;x<200;x++){
          const dx=x-100,dy=y-100,s=Math.hypot(dx,dy)/98;if(s>1)continue;
          const h=(Math.atan2(dy,dx)*180/Math.PI+360)%360,c=hsvToHex(h,s,hsv.v),offset=(y*200+x)*4;
          pixels.data[offset]=parseInt(c.slice(1,3),16);pixels.data[offset+1]=parseInt(c.slice(3,5),16);pixels.data[offset+2]=parseInt(c.slice(5,7),16);pixels.data[offset+3]=255;
        }
        context.putImageData(pixels,0,0);const angle=hsv.h*Math.PI/180;
        context.beginPath();context.arc(100+Math.cos(angle)*hsv.s*98,100+Math.sin(angle)*hsv.s*98,5,0,2*Math.PI);context.strokeStyle='#302b3c';context.lineWidth=3;context.stroke();context.strokeStyle='#faf9fc';context.lineWidth=1.5;context.stroke();
        wheel.setAttribute('aria-valuenow',String(Math.round(hsv.h)));wheel.setAttribute('aria-valuetext',draft);
      }
      function update(){draft=hsvToHex(hsv.h,hsv.s,hsv.v);hex.value=draft;hex.setAttribute('aria-invalid','false');apply.disabled=false;preview.style.setProperty('--swatch',draft);brightness.value=Math.round(hsv.v*100);drawWheel();}
      const choosePoint=event=>{const box=wheel.getBoundingClientRect(),dx=(event.clientX-box.left)*200/box.width-100,dy=(event.clientY-box.top)*200/box.height-100;hsv.h=(Math.atan2(dy,dx)*180/Math.PI+360)%360;hsv.s=Math.min(1,Math.hypot(dx,dy)/98);update();};
      wheel.addEventListener('pointerdown',event=>{event.preventDefault();wheel.focus();wheel.setPointerCapture(event.pointerId);choosePoint(event);});
      wheel.addEventListener('pointermove',event=>{if(wheel.hasPointerCapture(event.pointerId))choosePoint(event);});
      wheel.addEventListener('pointerup',event=>{if(wheel.hasPointerCapture(event.pointerId))wheel.releasePointerCapture(event.pointerId);});
      wheel.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();if(event.key==='ArrowLeft'||event.key==='ArrowRight')hsv.h=(hsv.h+(event.key==='ArrowRight'?3:357))%360;else hsv.s=Math.max(0,Math.min(1,hsv.s+(event.key==='ArrowUp' ? .03 : -.03)));update();});
      brightness.addEventListener('input',()=>{hsv.v=Number(brightness.value)/100;update();});
      hex.addEventListener('input',()=>{const valid=isCaptionColor(hex.value);hex.setAttribute('aria-invalid',String(!valid));apply.disabled=!valid;if(valid){draft=hex.value.toLowerCase();hsv=hexToHsv(draft);brightness.value=Math.round(hsv.v*100);preview.style.setProperty('--swatch',draft);drawWheel();}});
      hex.addEventListener('keydown',event=>{if(event.key==='Enter'&&!apply.disabled){event.preventDefault();commit(draft);}});
      apply.addEventListener('click',()=>commit(draft));
      function place(){
        if(!trigger.isConnected){closeColorPicker();return;}
        const rect=trigger.getBoundingClientRect(),width=popup.offsetWidth,height=popup.offsetHeight;
        popup.style.left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8))+'px';
        const below=rect.bottom+8;popup.style.top=Math.max(8,Math.min(below+height<=innerHeight-8?below:rect.top-height-8,innerHeight-height-8))+'px';
      }
      active={trigger,popup,place};trigger.setAttribute('aria-expanded','true');window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
      custom.addEventListener('click',()=>{editor.hidden=!editor.hidden;custom.setAttribute('aria-expanded',String(!editor.hidden));if(!editor.hidden){update();place();wheel.focus();}else place();});
      place();popup.querySelector('button')?.focus();
    });
  });
}
document.addEventListener('pointerdown',event=>{if(active&&!active.popup.contains(event.target)&&!active.trigger.contains(event.target))closeColorPicker();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active){event.preventDefault();closeColorPicker(true);}});
