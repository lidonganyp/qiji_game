// 1536 × 1024 原画的像素坐标。以每个职业的身体中线为原点，依次定位额头、肩、腰、手和膝。
export const visibleSlots = ['武器','头盔','铠甲','翅膀','护手','裤子','战靴'];
const poses = {
  剑士:   [336, 64,154,449, 144,513, 70,696,1],
  弓箭手: [175,49,139,407, 136,492, 75,662,.94],
  魔法师: [1200,67,164,451, 134,516, 69,695,.93],
};

// 同一图集只下载一次。嵌套视口只显示当前部件，换装不改变角色本体。
function sprite(sheet, crop, x, y, w, h, rotate=0){
  const [left,top,width,height]=crop;
  return `<g transform="translate(${x} ${y}) rotate(${rotate})">
    <svg x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" viewBox="${left} ${top} ${width} ${height}" preserveAspectRatio="none" overflow="hidden">
      <image width="1536" height="1024" href="/assets/wardrobe/${sheet}.webp"/>
    </svg></g>`;
}
const pair = content=>content+'<g transform="scale(-1 1)">'+content+'</g>';
function weapon(item,x,y){
  const {icon}=item;
  const specs={
    0:[[37,0,303,1024],180,617,-33,111],
    10:[[380,0,356,1024],223,622,-34,118],
    8:[[798,0,271,1024],196,762,6,482],
    9:[[1095,0,425,1024],255,932,15,535],
  };
  const [crop,w,h,angle,handle]=specs[icon];
  const at=(512-handle)*h/1024;
  const light=(icon===0||icon===10)&&(item.lv>=4||item.add>0);
  let shape=sprite('arms',crop,icon===8?-19:0,at,w,h);
  if(light){
    const length=(1008-handle)*h/1024;
    const radius=icon===10?32:19;
    const blade=`M0 64 L${radius} 89 L${radius*.63} ${length-92} L0 ${length} L${-radius*.63} ${length-92} L${-radius} 89Z`;
    const grip=icon===10?174:169;
    const height=(grip+handle)*h/1024;
    shape=`<g class="lumen" style="--edge:${Math.min(.95,.46+item.lv*.025+item.add*.016)}">
      <path d="${blade}" fill="currentColor" opacity=".24" stroke="white" stroke-width="8"/>
      <path d="${blade}" fill="none" stroke="#dbfcff" stroke-width="3"/>
      <path d="M0 80 L7 184 L0 ${length} L-7 184Z" fill="white" opacity=".9"/>
      <path d="M0 100V${length}" stroke="white" stroke-width="6" class="sword-flow"/>
    </g>`+sprite('arms',[crop[0],0,crop[2],grip+handle],0,height/2-handle*h/1024,w,height);
  }
  return `<g transform="translate(${x} ${y}) rotate(${angle})">${shape}</g>`;
}
function outfit(slot,item,pose,dark){
  const [,head,shoulder,waist,hand,y,knee,shin,scale]=pose;
  const cut=(...args)=>sprite(dark?'abyss':'royal',...args);
  switch(slot){
    case '翅膀':return cut(dark?[855,458,681,566]:[890,452,646,572],0,387,1090+(item.tier??2)*14,752);
    case '武器':return weapon(item,hand,y);
    case '头盔':return cut([37,0,440,431],0,head-12,(dark?182:176)*scale,153*scale);
    case '铠甲':return cut([514,0,519,462],0,(shoulder+waist)/2+8,(item.icon===11?480:448)*scale,waist-shoulder+83);
    case '护手':return pair(cut(dark?[1174,0,215,455]:[1188,0,173,455],hand-1,y-73,93*scale,219,-2));
    case '裤子':return cut([39,474,425,550],0,(waist+shin)/2+16,scale<.9?257:274,shin-waist+95);
    case '战靴':return pair(cut(dark?[587,460,180,562]:[599,460,184,562],knee+9,(shin+987)/2,125,1050-shin,-4));
  }
}

// 光晕作用于透明轮廓。强化控制亮度，追加控制光色和流星数量。
function motes(slot,item,pose){
  const [,head,shoulder,waist,hand,y,knee,shin]=pose;
  const [x,cy,rx,ry]={
    翅膀:[0,360,460,294],头盔:[0,head,70,54],铠甲:[0,(shoulder+waist)/2,136,145],
    护手:[hand,y-70,34,86],裤子:[0,waist+120,97,112],战靴:[knee,shin+132,37,120],
    武器:item.icon===9?[hand+96,186,100,83]:item.icon===8?[hand,y,92,311]:[hand+159,y+220,97,172]
  }[slot];
  const count=item.add+(item.lv>=11?4:0);
  const stars=Array.from({length:count},(_,n)=>{
    const a=n*2.4+item.icon;
    return `<g transform="translate(${x+Math.sin(a)*rx} ${cy+Math.cos(a)*ry})"><path class="glint" d="M0-14L2-2L10 0L2 2L0 14L-2 2L-10 0L-2-2Z" fill="white" style="animation-delay:-${n*.47}s"/></g>`;
  }).join('');
  return slot==='战靴'||slot==='护手'?pair(stars):stars;
}
export function wardrobe(job,current,map,hue){
  const pose=poses[job];
  const body=job==='弓箭手'?'ranger':'body';
  const layer=slot=>{
    const item=current(slot);
    if(!item)return '';
    const dark=slot!=='武器' && (item.icon===11 || [2,4,8,10,13].includes(item.region));
    const h=hue(item)??(item.icon===10?15:item.icon===2?252:215);
    const shift=(h-(dark?353:218)+540)%360-180;
    const glow=Math.max(0,item.lv-3)+item.add*1.3;
    const tint=slot==='翅膀'||slot==='武器'?shift:shift*.42;
    return `<g data-part="${slot}" data-add="${item.add}" class="part ${glow?'lit':''} ${item.lv>=11?'brilliant':''}"
      style="color:hsl(190,100%,65%);--shine:hsl(${h+item.add*4},100%,68%);--radius:${glow*(slot==='头盔'?.24:.73)}px;--beat:${3.6-glow*.08}s">
      <g style="filter:hue-rotate(${tint}deg) saturate(${item.quality==='orange'?1.36:1})">${outfit(slot,item,pose,dark)}</g>
      ${motes(slot,item,pose)}</g>`;
  };
  const [, , , ,hand,y]=pose;
  const grasp=current('武器')&&!current('护手')
    ?sprite(body,[pose[0]+hand-23,y-18,46,31],hand,y-2.5,46,31)
    :'';
  return `<div class="wall dressing ${map}"><svg class="mannequin" viewBox="-700 -45 1400 1095" aria-label="${job}换装立绘">
    <ellipse cx="0" cy="984" rx="214" ry="27" fill="#071527aa"/>
    ${layer('翅膀')}
    <svg x="-190" width="380" height="1024" overflow="hidden"><image x="${190-pose[0]}" width="1536" height="1024" href="/assets/wardrobe/${body}.webp"/></svg>
    ${['裤子','战靴','铠甲'].map(layer).join('')}
    ${current('铠甲')?sprite(body,[pose[0]-25,pose[1]+13,50,61],0,pose[1]+43.5,50,61):''}
    ${['头盔','武器','护手'].map(layer).join('')}${grasp}
  </svg></div>`;
}
