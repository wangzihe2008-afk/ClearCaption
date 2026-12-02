import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeCaptionStyle, readCaptionStyle, readRecentColors, rememberColor, applyCaptionStyle, hexToHsv, hsvToHex } from '../web/shared/caption-style.js';
import { floatingStrings } from '../web/shared/floating-strings.js';
import { languages } from '../web/shared/language-catalog.js';

const storage = () => { const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))}; };
test('caption preferences reject invalid colors and keep the six most recent distinct colors across reads', () => {
  const local=storage();
  assert.deepEqual(readCaptionStyle(local),{color:null,highlight:'transparent'});
  local.setItem('cc-caption-style','{broken');assert.deepEqual(readCaptionStyle(local),{color:null,highlight:'transparent'});
  assert.deepEqual(normalizeCaptionStyle({color:'url(secret)',highlight:'red;position:fixed'}),{color:null,highlight:'transparent'});
  for(const color of ['#111111','#222222','#333333','#444444','#555555','#666666','#777777','#333333','transparent'])rememberColor(local,color);
  assert.deepEqual(readRecentColors(local),['#333333','#777777','#666666','#555555','#444444','#222222']);
  local.setItem('cc-caption-style',JSON.stringify({color:'#ABCDEF',highlight:'#123456'}));
  assert.deepEqual(readCaptionStyle(local),{color:'#abcdef',highlight:'#123456'});
});
test('caption size reaches fourteen and shadows depend only on a transparent highlight', () => {
  const values=new Map(),root={style:{setProperty:(key,value)=>values.set(key,value)}};
  applyCaptionStyle(root,{size:14,color:'#123456',highlight:'transparent'});
  assert.equal(values.get('--floating-size'),'14px');assert.notEqual(values.get('--floating-shadow'),'none');
  const shadow=values.get('--floating-shadow');applyCaptionStyle(root,{size:2,color:'#eeeeee',highlight:'transparent'});
  assert.equal(values.get('--floating-size'),'14px');assert.equal(values.get('--floating-shadow'),shadow);
  applyCaptionStyle(root,{size:54,color:'#123456',highlight:'#ffcc00'});
  assert.equal(values.get('--floating-shadow'),'none');assert.equal(values.get('--floating-color'),'#123456');
  for(const hex of ['#ffffff','#000000','#ff0000','#00ff00','#0000ff','#7253b5','#abcdef']){
    const hsv=hexToHsv(hex);assert.equal(hsvToHex(hsv.h,hsv.s,hsv.v),hex);
  }
});
test('desktop caption updates retain dragged positions at screen edges and on a second monitor', async () => {
  const source=readFileSync(new URL('../desktop/main.cjs',import.meta.url),'utf8');
  const showOverlay=source.slice(source.indexOf('async function showOverlay('),source.indexOf('app.whenReady()'));
  const delivered=[];let moved=false;
  const overlayWindow={isDestroyed:()=>false,getSize:()=>[900,154],getBounds:()=>({x:-1700,y:980,width:900,height:154}),setBounds:()=>{moved=true;},webContents:{send:(_,data)=>delivered.push(data)},showInactive(){}};
  const context=vm.createContext({overlayWindow,screen:{getDisplayMatching:()=>({bounds:{x:-1920,y:0,width:1920,height:1080}})},lastCaption:{}});
  vm.runInContext(showOverlay,context);await context.showOverlay({visible:true,text:'Text',translation:'',size:14,color:'#ffcc00',highlight:'#302b3c'});
  assert.equal(moved,false);assert.equal(delivered[0].size,14);assert.equal(delivered[0].highlight,'#302b3c');
});
test('new caption color controls have labels in all fifty interface languages', () => {
  assert.deepEqual(Object.keys(languages).filter(locale=>!floatingStrings[locale]),[]);
  for(const locale of Object.keys(languages))for(const key of ['chooseColor','highlightColor','captionColor','customColor','recentColors','transparent','presetColors','brightness'])assert.ok(floatingStrings[locale][key]?.trim(),locale+' '+key);
});
