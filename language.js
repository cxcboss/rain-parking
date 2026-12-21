import {translations} from './translations.js';
// Pick once per launch so controls, accessibility labels and generated textures agree.
export function languageFor(locale){
  const code=String(locale||'').toLowerCase().split(/[-_]/)[0];
  return code==='zh'?'zh-CN':code==='es'||code==='pt'?code:'en';
}
export const host=globalThis.parkingHost;
const locale=host?host.locale:typeof window==='undefined'?'zh':globalThis.navigator?.language||'en';
export const language=languageFor(locale);
export const latin=language!=='zh-CN';
const column=language==='es'?0:language==='pt'?1:-1;
function translate(en){
  return column<0?en:translations[en]?.[column]??en;
}
export const say=(zh,en)=>latin?translate(en):zh;
export const level=n=>latin?translate('Level ')+n:'第 '+n+' 关';
export function localizePage(){
  document.documentElement.lang=language;
  document.title=host?.title||say('泊车日常','Will It Park?');
  if(!latin)return;

  for(const el of document.querySelectorAll('[data-en-label]'))el.setAttribute('aria-label',translate(el.dataset.enLabel));
  for(const el of document.querySelectorAll('[data-en]'))el.textContent=translate(el.dataset.en);
  const logo=document.querySelector('.wordmark svg');
  logo.querySelector('g').remove();
  logo.querySelector('text').remove();
  for(const [word,x,y,w] of [['WILL IT',14,28,174],['PARK?',6,70,274]]){
    const text=document.createElementNS(logo.namespaceURI,'text');
    for(const [key,value] of Object.entries({x,y,textLength:w,lengthAdjust:'spacingAndGlyphs',fill:'currentColor'}))
      text.setAttribute(key,value);
    text.textContent=word;
    logo.append(text);
  }
}
