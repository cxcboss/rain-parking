// Pick once per launch so controls, accessibility labels and generated textures agree.
export function languageFor(locale){
  return /^zh(?:[-_]|$)/i.test(locale||'')?'zh-CN':'en';
}
export const host=globalThis.parkingHost;
const locale=host?host.locale:typeof window==='undefined'?'zh':globalThis.navigator?.language||'en';
export const language=languageFor(locale);
export const english=language==='en';
export const say=(zh,en)=>english?en:zh;
export const level=n=>say('第 '+n+' 关','Level '+n);
export function localizePage(){
  document.documentElement.lang=language;
  document.title=say('泊车日常','Will It Park?');
  if(!english)return;

  for(const el of document.querySelectorAll('[data-en-label]'))el.setAttribute('aria-label',el.dataset.enLabel);
  for(const el of document.querySelectorAll('[data-en]'))el.textContent=el.dataset.en;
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
