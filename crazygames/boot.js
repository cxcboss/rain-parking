// Resolve the platform locale before constructing static labels or textures.
// Keep the game playable even if a content blocker prevents SDK startup.
const portal=globalThis.parkingHost={
  locale:'en', device:null, active:false, sdk:null, sent:false,
  muted:false, loaded:false, loading:false,
  ready(){
    this.loaded=true;
    if(this.loading){
      this.loading=false;
      try{this.sdk.game.loadingStop?.()}catch{}
    }
  },
  settingsChanged(settings){
    portal.muted=!!settings?.muteAudio;
    portal.onMute?.(portal.muted);
  },
  playing(active){
    this.active=active;
    if(!this.sdk||this.sent===active)return;
    try{
      if(active)this.sdk.game.gameplayStart();
      else this.sdk.game.gameplayStop();
      this.sent=active;
    }catch{ /* A disconnected host must not interrupt driving. */ }
  }
};
const ready=new Promise(resolve=>{
  const script=document.createElement('script');
  script.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';
  script.onerror=()=>resolve();
  script.onload=async()=>{
    try{
      const sdk=window.CrazyGames.SDK;
      await sdk.init();
      if(sdk.environment==='disabled')return;
      portal.sdk=sdk;
      if(!portal.loaded&&sdk.game.loadingStart&&sdk.game.loadingStop){
        try{sdk.game.loadingStart();portal.loading=true}catch{}
      }
      const info=sdk.user.systemInfo;
      portal.settingsChanged(sdk.game.settings);
      sdk.game.addSettingsChangeListener?.(portal.settingsChanged);
      portal.playing(portal.active);
      resolve(info);
    }catch{}finally{resolve()}
  };
  document.head.append(script);
});
const info=await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,3500))]);
portal.locale=info?.locale||'en';
portal.device=info?.device?.type?.toLowerCase();
