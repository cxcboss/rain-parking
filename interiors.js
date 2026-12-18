// Factory materials, illumination, instrument layout, rim, spokes, hub,
// switch position and passenger vent. Commercial cabs have independent dash finishes.
const designs={
  tractor:['#5b5651','#24292e','#51ebd8','four','round',4,'shield',82,'bolt'],
  boxtruck:['#455262','#24292d','#78ceff','twin','round',4,'square',79,'square'],
  bus:    ['#365452','#202629','#7cf4ca','wide','round',3,'circle',79,'slats'],
  trike:  ['#26584c','#252a2e','#ffd274','pod','round',2,'circle',86,'jet'],
  sedan: ['#948071','#212327','#9bd6ff','twin','round',3,'shield',82,'slats'],
  mini:  ['#ffc58b','#493c34','#ffe493','pod','round',2,'circle',92,'jet'],
  gt:    ['#985f41','#191f24','#ff9e53','strip','flat',3,'circle',81,'blade'],
  coupe: ['#642b31','#201d1f','#ff685a','five','round',3,'circle',88,'slats'],
  taxi:  ['#706e66','#313338','#ffa746','meter','round',4,'square',84,'square'],
  rally: ['#813b44','#191a1d','#ff4646','twin','flat',3,'shield',88,'square'],
  van:   ['#70777a','#353739','#ffbf72','arch','round',2,'square',86,'square'],
  wagon: ['#42332e','#221f1e','#b0deff','wide','flat',4,'shield',80,'blade'],
  suv:   ['#d5af87','#40342e','#bcebf3','panorama','squircle',2,'square',88,'blade'],
  trail: ['#75806b','#202a26','#c8e287','twin','round',4,'square',90,'bolt'],
  pickup:['#825133','#2a211c','#ffa450','four','squircle',4,'square',83,'bolt'],
  mpv:   ['#dcc5a6','#473f3b','#ffda8e','wide','round',3,'square',84,'slats'],
  modely:['#d5c7af','#202226','#dce8f3','center','flat',2,'square',85,'blade'],
  pseven:['#827d9d','#252637','#bda1ff','strip','squircle',2,'shield',91,'blade'],
  dolphin:['#79aaa9','#263942','#75f1e6','pod','flat',3,'circle',91,'jet'],
  pocket:['#f0d09f','#755443','#ffd294','arch','round',2,'circle',88,'jet'],
  cross: ['#698284','#252c31','#7ce6ce','wide','flat',3,'square',79,'slats'],
  sport: ['#aa693d','#2e2320','#ffb75d','three','round',3,'circle',79,'jet']
};
export function interior(id){
  const [trim,wheel,accent,cluster,shape,spokes,hub,y,vent]=designs[id]||designs.sedan;
  return {trim,wheel,accent,cluster,shape,spokes,hub,y,vent};
}
export const workTrim=Object.fromEntries(['tractor','boxtruck','bus','trike'].map(model=>{
  const {trim,wheel}=interior(model);
  return [model,{model,trim,wheel,wrap:0,light:0,charm:0,inlay:0}];
}));
const rims={
  round:'M90 14a76 76 0 1 1 0 152a76 76 0 1 1 0-152Z',
  flat:'M90 14a76 76 0 0 1 55 128Q134 155 120 155H60Q46 155 35 142A76 76 0 0 1 90 14Z',
  squircle:'M56 20H124Q165 20 165 68V104Q165 154 123 154H57Q15 154 15 104V68Q15 20 56 20Z'
};
const hubs={
  circle:'M90 62a28 28 0 1 1 0 56a28 28 0 1 1 0-56Z',
  shield:'M59 78Q59 64 75 64H105Q121 64 121 78V94Q108 120 90 120T59 94Z',
  square:'M67 65H113Q123 65 123 75V102Q123 114 111 114H69Q57 114 57 102V75Q57 65 67 65Z'
};
export function steeringWheel(config){
  const {shape,spokes,hub,y,accent}=interior(config.model),rim=rims[shape],grip=config.wrap;
  const stems=spokes===2?'':spokes===3?'M72 99H108L99 157H81Z':'M64 92L117 92L143 145L128 151L92 109L51 151L37 141Z';
  const finish=grip===3?config.trim:grip===1?'#ff574d':grip===2?'#b4b7c2':accent;
  return `<defs>
      <linearGradient id="alloy" x1="0" y1=".12" x2=".7" y2=".91">
        <stop stop-color="#758391"/><stop offset=".26" stop-color="#eef5ff"/><stop offset=".38" stop-color="#7d8992"/><stop offset=".65" stop-color="#39434b"/><stop offset=".93" stop-color="#c1c9ce"/>
      </linearGradient>
      <linearGradient id="facing" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#ecf4ff" stop-opacity=".32"/><stop offset=".17" stop-color="#eef3ff" stop-opacity=".09"/><stop offset=".57" stop-color="#06090b" stop-opacity=".18"/><stop offset="1" stop-color="#06080a" stop-opacity=".65"/>
      </linearGradient>
      <radialGradient id="gripShine">
        <stop offset=".82" stop-color="#000" stop-opacity=".64"/><stop offset=".9" stop-color="#11151c" stop-opacity=".18"/><stop offset=".95" stop-color="#cbd7db" stop-opacity=".22"/><stop offset="1" stop-color="#11161b" stop-opacity=".24"/>
      </radialGradient>
      <pattern id="hideGrain" width="4" height="4" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".7" fill="#04070a" stroke="none"/><circle cx="3" cy="3" r=".55" fill="#ede6d7" stroke="none"/>
      </pattern>
    </defs>
    <path d="${rim}" transform="translate(0 3)" stroke="#05090c" stroke-width="22"/>
    <path class="body" d="M14 ${y-14}Q65 ${y-7} 90 69Q125 ${y-6} 166 ${y-14}V${y+17}Q128 ${y+12} 90 114Q52 ${y+10} 14 ${y+17}Z${stems}"/>
    <path d="M14 ${y-14}Q65 ${y-7} 90 69Q125 ${y-6} 166 ${y-14}V${y+17}Q128 ${y+12} 90 114Q52 ${y+10} 14 ${y+17}Z${stems}" fill="url(#facing)" stroke="#0005"/>
    <path fill="url(#alloy)" stroke="none" d="M23 ${y+5}L90 94L157 ${y+5}v4L90 103L23 ${y+9}Z${spokes===3?'M83 110H97L94 150H86Z':spokes===4?'M50 142L74 101H81L55 145ZM130 142L106 101H99L125 145Z':''}"/>
    <path class="tire" d="${rim}"/><path class="leather" d="${rim}"/>
    <path d="${rim}" transform="translate(-7.2 -7.2) scale(1.08)" stroke="#ffffff55" stroke-width="1"/>
    <path d="${rim}" transform="translate(7.2 7.2) scale(.92)" stroke="${finish}" stroke-width="${grip===1?2:1}" stroke-dasharray="2 3"/>
    ${grip===2?'<path d="'+rim+'" stroke="#dce5f13b" stroke-width="13" stroke-dasharray=".5 1.8" stroke-linecap="butt"/>':''}
    ${grip===3?'<path d="'+rim+'" stroke="'+finish+'" stroke-width="15" pathLength="100" stroke-dasharray="12 26 24 26 12"/>':''}
    <path d="${rim}" stroke="url(#gripShine)" stroke-width="18"/>
    <path d="${rim}" stroke="url(#facing)" stroke-width="18"/>
    <path d="${rim}" stroke="url(#hideGrain)" stroke-width="13" opacity=".22"/>
    <path d="${rim}" stroke="#fff" stroke-opacity=".16" stroke-width="2.3" pathLength="100" stroke-dasharray="14 21 14 2 14 21 14"/>
    <path d="${rim}" stroke="#06080b" stroke-opacity=".55" stroke-width="17" stroke-linecap="butt" pathLength="100" stroke-dasharray=".3 19 .3 10 .3 40 .3 10 .3 20"/>
    <path d="${hubs[hub]}" transform="translate(0 4)" fill="#06090d" stroke="#11171c"/>
    <path class="hub" d="${hubs[hub]}"/>
    <path d="${hubs[hub]}" fill="url(#facing)" stroke="url(#alloy)" stroke-width="1.2"/>
    <path d="${hubs[hub]}" fill="url(#hideGrain)" opacity=".16" stroke="none"/>
<path class="logo" d="m80 91 6-7 4 5 4-5 6 7"/>
    <g class="switches"><rect x="33" y="${y-6}" width="21" height="12" rx="4"/><rect x="126" y="${y-6}" width="21" height="12" rx="4"/></g>
    <path d="M38 ${y}h4m-2-2v4m6-2h4m80 0h4m4 0h4" stroke="#e5edf2" stroke-width="1.6"/>
    <path d="M90 ${shape==='squircle'?14:8}v12" stroke="${finish}" stroke-width="4"/>`;
}
