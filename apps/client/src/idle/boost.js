// 将确认时看到的价格和时长一起提交，避免跨端刷新后按新档位直接扣款。
const quoteKey = offer => [offer.multiplier,offer.cost,offer.durationMs].join(':');
const duration = offer => (offer.durationMs / 60000)+' 分钟';
const rules = `<div class="boost-rules">
  <p>在线、离线均生效。收益待领取时暂停计时，领取后继续。不同档位倍率相加，分别倒计时。同档不能重复开启，四档合计最高 37 倍。</p>
  <p><b>在线加速期间</b>，每 25 件新掉落仅保留战力最高的一件，其余按系统价回收。背包满时按满包规则回收蓝紫装。</p>
</div>`;

export function boostPanel({s,btn,amount,dialog,popup,send,timer,toast}) {
  const offers=s.boostOffers||[];
  const active=s.boost?.layers??(s.boost?[s.boost]:[]);
  const current=offer=>active.find(b=>b.multiplier===offer.multiplier);
  const canBuy=offer=>!s.pending && !current(offer) && s.dia>=offer.cost;
  const version=JSON.stringify([s.boost?.multiplier,s.pending?.id,s.dia,offers]);

  function open(){
    const state=s.boost
      ? `${s.boost.multiplier} 倍加速 · ${s.pending?'暂停':'剩余'} ${timer()}`
      : s.pending?'请先领取挂机收益':'选择加速倍率';
    const choices=offers.map(offer=>{
      const label=offer.multiplier+' 倍加速';
      const disabled=!canBuy(offer);
      const note=current(offer)?timer(current(offer)):s.pending?'':disabled?'<small class="red">余额不足</small>':'';
      const body=`<b>${label}</b><span>${duration(offer)}</span>${amount(14,offer.cost)}${note}`;
      return btn('chooseBoost',body,'boost-choice',quoteKey(offer),disabled,label);
    }).join('');
    dialog('挂机加速',`<div class="boost-balance row"><b>${state}</b>
      <span>流通钻石余额 ${amount(14,s.dia)}</span></div>
      <div class="boost-choices">${choices||'暂无可选档位'}</div>${rules}`,
      btn('offline',s.pending?'领取收益':'查看收益','cta white')+btn('close','返回游戏'),'boost-dialog');
    popup.dataset.quoteVersion=version;
  }

  function choose(key,confirm=false){
    const offer=offers.find(o=>quoteKey(o)===key);
    if(!offer || !canBuy(offer)){
      open();
      toast(!offer?'档位已变更，请重新选择':s.pending?'请先领取挂机收益':current(offer)?'同档已生效':'流通钻石不足');
      return;
    }
    const {multiplier,cost,durationMs}=offer;
    if(confirm)return send({type:'boost',multiplier,cost,durationMs});
    dialog('确认购买',`<div class="boost-bill">
      <h3>${multiplier} 倍挂机加速 · ${duration(offer)}</h3>
      ${s.boost?'<p>叠加后 '+(s.boost.multiplier+multiplier)+' 倍 · 到期自动减去对应倍率</p>':''}
      <p>立即生效，一次扣除 ${amount(14,cost)} 流通钻石</p>
      <p>流通钻石余额 ${amount(14,s.dia)} → ${amount(14,s.dia-cost)}</p>
    </div>${rules}`,btn('boosts','重新选择','cta white')+btn('buyBoost','确认购买','cta',key),'boost-dialog');
    popup.dataset.quoteVersion=version;
    popup.querySelector('[data-action="boosts"]').focus({preventScroll:true});
  }

  function refresh(){
    if(popup.dataset.quoteVersion!==version)open();
  }
  return {open,choose,refresh};
}
