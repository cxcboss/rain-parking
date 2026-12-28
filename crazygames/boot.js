// Resolve the platform locale before constructing static labels or textures.
// Keep the game playable even if a content blocker prevents SDK startup.
const portal=globalThis.parkingHost={
  locale:'en', device:null, active:false, sdk:null, sent:false,
  directStart:true, muted:false, loaded:false, loading:false,
  platformMuted:false, videoPlaying:false, busy:false, adsDisabled:false,
  ready(){
    this.loaded=true;
    if(this.loading){
      this.loading=false;
      try{this.sdk.game.loadingStop?.()}catch{}
    }
  },
  settingsChanged(settings){
    portal.platformMuted=!!settings?.muteAudio;
    portal.syncMute();
  },
  syncMute(){
    this.muted=this.platformMuted||this.videoPlaying;
    this.onMute?.(this.muted);
  },
  progress(percent){
    if(percent===this.reported||!this.sdk)return;
    try{
      this.sdk.game.reportGameCompletedPercentage?.(percent);
      this.reported=percent;
    }catch{}
  },
  playing(active){
    this.active=active;
    if(!this.sdk||this.sent===active)return;
    try{
      if(active)this.sdk.game.gameplayStart();
      else this.sdk.game.gameplayStop();
      this.sent=active;
    }catch{ /* A disconnected host must not interrupt driving. */ }
  },
  // The score is already banked, gameplay is stopped and the results dialog
  // is still modal. Keep it that way until the SDK hands control back.
  video(kind,panel,waiting){
    return new Promise(resolve=>{
      if(this.busy||this.adsDisabled||!this.sdk?.ad?.requestAd){resolve('unavailable');return}
      this.busy=true;
      panel.inert=true;
      panel.dataset.wait=waiting;
      let settled=false;
      const finish=status=>{
        if(settled)return;
        settled=true;
        clearTimeout(timeout);
        if(['adsDisabled','adsDisabledBasicLaunch','adblock'].includes(status))this.adsDisabled=true;
        panel.inert=false;
        delete panel.dataset.wait;
        this.busy=false;
        if(this.videoPlaying){this.videoPlaying=false;this.syncMute()}
        resolve(status);
      };
      // Recover if a blocked SDK never responds to the auction. Once a
      // video starts, only its terminal callback may release the controls.
      const timeout=setTimeout(()=>finish('timeout'),20000);
      const callbacks={
        adStarted:()=>{
          if(settled)return;
          clearTimeout(timeout);
          this.videoPlaying=true;
          this.syncMute();
        },
        adFinished:()=>finish('finished'),
        adError:error=>finish(['adblock','adsDisabled','adsDisabledBasicLaunch'].includes(error?.code)?error.code:'unavailable')
      };
      try{this.sdk.ad.requestAd(kind,callbacks)?.catch?.(callbacks.adError)}
      catch(error){callbacks.adError(error)}
    });
  },
  bindResults({panel,button,icon,say}){
    let offer,breakEligible=false,nextOffer=0,nextBreak=0;
    const waiting=say('正在加载广告…','Loading ad…');
    const bonus=button('actions','videoBonus','','','primary',async()=>{
      if(!offer||this.busy||!panel.open)return;
      const award=offer;offer=null;
      const status=await this.video('rewarded',panel,waiting);
      bonus.hidden=true;
      const paid=status==='finished'&&award.collectBonus();
      const message=paid?say('额外金币 +','Bonus coins +')+award.earned:
        status==='adblock'?say('广告已被拦截，原奖励已保留','Ad blocked. You kept your coins.'):
        say('广告暂不可用，原奖励已保留','No ad available. You kept your coins.');
      document.getElementById('reward').textContent+=' · '+message;
      nextBreak=performance.now()+90000;
      document.getElementById('next').focus({preventScroll:true});
    });
    bonus.hidden=true;
    return {
      prepare:(game,award,following)=>{
        bonus.hidden=true;offer=null;breakEligible=false;
        if(following<0||game.trial||game.index===0||this.adsDisabled||
          !this.sdk?.ad?.requestAd||this.sdk.game.isOfflineMode)return;
        const now=performance.now();
        if(now<nextBreak)return;
        if(award?.earned>0&&now>=nextOffer){
          nextOffer=now+90000;
          offer=award;
          const label=say('看广告 +','Watch ad +')+award.earned+say(' 金币',' coins');
          bonus.innerHTML=icon('play')+label;
          bonus.setAttribute('aria-label',label);
          bonus.hidden=false;
        }else breakEligible=true;
      },
      advance:async proceed=>{
        if(this.busy||!panel.open)return;
        if(breakEligible){
          breakEligible=false;
          if(await this.video('midgame',panel,waiting)==='finished')nextBreak=performance.now()+90000;
        }
        proceed();
      }
    };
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
      portal.settingsChanged(sdk.game.settings);
      sdk.game.addSettingsChangeListener?.(portal.settingsChanged);
      portal.playing(portal.active);
      resolve(sdk.user?.systemInfo);
    }catch{}finally{resolve()}
  };
  document.head.append(script);
});
const info=await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,3500))]);
portal.locale=info?.locale||'en';
portal.device=info?.device?.type?.toLowerCase();
