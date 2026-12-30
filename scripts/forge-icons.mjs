// 原创矢量装备。13 种轮廓共用金属、折射面和成对雕花，按地区与锻造阶位改变几何和材质。
// 每个区域发布一个 13 × 6 图集，格子边长 128。SVG 按 256 像素输出，兼顾高清强化页。
import { mkdirSync, writeFileSync } from 'node:fs';
import { CATALOG, CATALOG_REGIONS } from '../packages/shared/src/idleCatalog.js';

const folder = new URL('../apps/client/public/assets/gear/', import.meta.url);
mkdirSync(folder,{recursive:true});
const line = '#132241';
const silk = '#fffade';
const round = n=>Math.round(n*10)/10;
const group = (tr,d) => '<g transform="'+tr+'">'+d+'</g>';
const mirror = data => data+group('translate(128 0) scale(-1 1)',data);
const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const grad = (id,stops,axis='x2="100%" y2="80%"') =>
  '<linearGradient id="'+id+'" '+axis+'>'+stops.map((c,i)=>'<stop offset="'+Math.round(100*i/(stops.length-1))+'%" stop-color="'+c+'"/>').join('')+'</linearGradient>';
const trim=['#5f3016','#e1963e','#fffccd','#f2b85d','#98602c','#fff3ba','#cc812c'];
const ice=['#16223a','#97b6d2','#fbffff','#8bafcc','#364375','#d6f0ff','#507798'];
const edge=['#10284a','#345476','#a8cfee','#40405d','#131935'];
const gemShape=[
  'M0-13Q18-5 0 15Q-18-5 0-13Z', // 叶
  'M0-15L5-7L12-6L8 0L12 6L5 7L0 15L-5 7L-12 6L-8 0L-12-6L-5-7Z',
  'M0-15Q-1-5 6-4L9-8Q16 8 0 14Q-18 3 0-15Z',
  'M0-15Q8-13 6-6Q19-7 9 4L0 14L-9 4Q-19-7-6-6Q-8-13 0-15Z',
  'M-10-10L0-14L10-10L12-1L7 4L6 12H-6L-7 4L-12-1Z',
  'M0-15C3-8 20 2 6 11Q0 15-6 11C-20 2-3-8 0-15Z',
  'M0-15L5-7L13-7L9 0L13 7L5 7L0 15L-5 7H-13L-9 0L-13-7H-5Z',
  'M0-16L4-5L15 0L4 5L0 16L-4 5L-15 0L-4-5Z',
  'M0-15L10-2L7 7L0 14L-7 7L-10-2Z',
  'M-6-12H6L12-6V6L6 12H-6L-12 6V-6Z',
  'M0-17L9-5L8 6L0 16L-8 6L-9-5Z',
  'M-6-12H6Q19 0 6 10L0 16L-6 10Q-19 0-6-12Z',
  'M0-15L12-5Q10 9 0 15Q-10 9-12-5Z',
  'M0-15L6-3L12-10L9 8L0 14L-9 8L-12-10L-6-3Z',
  'M0-16L4-6L14-9L8 0L14 8L4 6L0 16L-4 6L-14 8L-8 0L-14-9L-4-6Z'
];
function draw(item){
  const { icon, region:r, tier:t }=item;
  const a=(r*7)%11, b=(r*3)%7;
  const hue='url(#h'+t+')', dark='url(#d)', gold='url(#g)', metal='url(#m)';
  const trim=t<2?metal:gold;
  const p=(d,fill=metal,stroke=line,w=1.6)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const wire=(d,c=gold,w=2)=>p(d,'none',c,w);
  const oval=(x,y,rx,ry,fill,stroke=line,w=1.4)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const stone=(x,y,size)=>group('translate('+x+' '+y+') scale('+round(size)+')',
    p(gemShape[r],hue,trim,3)+p('M0-10L4-3L0 8L-4-3Z',silk,'none')+
    p('M0-9L4-3L0 7Z',hue,'none')+oval(-4,-4,1.7,2.1,'white','none'));
  const feather=(x,y,len,w,angle,c)=>group('translate('+x+' '+y+') rotate('+angle+')',
    p('M0 0Q-'+w+' -12 0 -'+len+'Q'+w+' -18 0 0Z',c,line,1.2)+
    wire('M0-2V-'+round(len*.89),silk,1));
  const plume=(x,y,n,len,angle)=>repeat(n,j=>feather(x,y,len-j*4,10+t,angle-j*15,j%2?trim:hue));
  const seal=(x,y,size)=>group('translate('+x+' '+y+') scale('+round(size)+')',
    oval(0,0,15,15,dark,trim,3)+repeat(t+1,j=>group('rotate('+round(360*j/(t+1))+')',p('M-2-15L0-21L2-15Z',gold,'none')))+stone(0,0,1));
  const clasp=mirror(plume(60,81,2+Math.floor(t/2),30+a+t*2,-54)+p('M64 75L33 66L44 83L64 90Z',trim));
  let shape='';
  if(icon===0||icon===10){
    const w=(icon===10?16:8)+t+a%4;
    const mid=38+b;
    shape=group('rotate(42 64 64)',
      p('M58 84H70V123L64 131L58 123Z',dark)+
      repeat(5,i=>wire('M58 '+(91+i*6)+'l12-4',trim,3))+
      mirror(p(`M64 -7L${64-w} ${mid-10}L${66-w} 59L${61-w} 54L${67-w} 80L64 85Z`,metal)
        +p(`M64 5L${69-w} ${mid-9}L${69-w} 53L64 77Z`,hue,'none')
        +wire('M64 2V72',silk,1.5))+
      repeat(t+1,j=>p('M64 '+(28+j*7)+'l-2 3 2 3 2-3Z',gold,'none'))+clasp+
      seal(64,81,.93)+stone(64,121,.57));
  }else if(icon===1||icon===11){
    const heavy=icon===11, pad=heavy?7:0;
    shape=mirror(plume(31,46,1+Math.floor(t/2),34+b,-23)
      +p(`M61 39Q33 ${5+a} 15 32L${9-pad} 56L32 47L64 63Z`,heavy?dark:hue)
      +p('M12 52L26 33L49 40L23 41Z',trim,line,1)
      +p('M64 22L42 14L29 47L41 78L32 103L64 115Z',dark)
      +repeat(3,j=>group('translate(0 '+(j*12)+')',p('M64 75L39 65L36 75L64 91Z',j===1?trim:metal)))
      +p(`M64 38L35 ${21+b}L${28-pad} 56Q36 73 64 80Z`,heavy?metal:hue)
      +p('M64 58L30 39Q35 56 64 70Z',trim,line,1)
      +wire('M64 44Q46 41 39 32',silk,2)
      +stone(24,39,.4+t*.05))+seal(64,54,.78+t*.055);
  }else if(icon===2){
    const count=5+t;
    shape=mirror(repeat(count,j=>{
      const tip=7+Math.round(38*j/count), y=13+Math.round(j*102/count);
      return p(`M64 71Q47 44 ${tip} ${y}Q${tip+b} ${y+24} 57 84Z`,j%3===1?metal:hue,trim,1.6)
        +wire(`M57 76Q39 53 ${tip+2} ${y+5}`,silk,1);
    })+p('M62 62Q17 48 15 30Q18 64 55 74L43 91L64 80Z',gold))+seal(64,71,1);
  }else if(icon===3){
    shape=mirror(plume(32,59,2+Math.floor(t/2),45+b,-23)
      +p(`M64 13Q${25-a} 18 28 58L19 85L45 80L41 101L64 115Z`,hue)
      +p('M64 17L50 49L24 41L41 61L64 70Z',trim)
      +p('M64 61L34 51L46 87L64 111Z',dark)
      +p('M59 64L39 59L50 67L59 68Z',silk,hue,1)
      +p('M64 66L52 80L64 111Z',metal)
      +stone(30,56,.55))+stone(64,41,1.1);
  }else if(icon===4){
    shape=group('rotate(30 64 64)',plume(43,46,2+Math.floor(t/2),30+b,-37)
      +p('M29 19L95 15L86 71L71 101L46 96Z',dark)
      +repeat(4,j=>group('translate('+(35+j*13)+' '+(j%2*4)+')',p('M0 66Q8 61 14 67L12 101L2 110L0 95Z',metal)+wire('M0 80L11 76M1 91L11 88',trim,4)))
      +p('M79 60Q109 71 96 94L79 84Z',trim)
      +p('M24 16L61 30L96 12L82 60L60 78L36 58Z',hue)
      +p('M24 16L61 30L96 12L86 34L62 41L30 32Z',trim)
      +seal(60,52,1+t*.07));
  }else if(icon===5){
    shape=plume(48,52,2+Math.floor(t/2),33+a,-40)
      +p(`M31 23L${89+b} 9L75 72Q82 92 107 91L119 106L86 113L44 102L40 108L19 103L26 72Z`,dark)
      +p('M31 28L85 17L71 69L45 90L26 74Z',hue)
      +p('M27 17L52 27L93 8L81 31L53 41L30 31Z',trim)
      +p('M51 82L74 66L103 89L67 97Z',metal)
      +p('M82 96L103 87L117 104L88 108Z',hue)
      +wire('M21 96L87 108L116 102',gold,5)+seal(57,50,.9+t*.05);
  }else if(icon===6){
    shape=group('rotate(25 64 64)',oval(64,71,34+a,40,'none',dark,20)+oval(64,71,34+a,40,'none',trim,15)
      +oval(64,71,34+a,40,'none',hue,6)+mirror(plume(48,43,2+Math.floor(t/2),32+b,-57)+stone(28,64,.48))
      +seal(64,32,1.4+t*.08));
  }else if(icon===7){
    shape=mirror(wire('M12 14Q18 68 64 71',dark,8)+wire('M12 14Q18 68 64 71',trim,5)
      +repeat(4,i=>stone(14+i*8,21+i*12,.4))+plume(60,78,2+Math.floor(t/2),32+b,-37))
      +stone(64,101,.96)+seal(64,73,1.37+t*.06);
  }else if(icon===8){
    shape=group('rotate(28 64 64)',wire('M45 2L24 64L45 126','#a56f32',2)
      +repeat(2,j=>group(j?'translate(0 128) scale(1 -1)':'translate(0 0)',
        p(`M43 2Q55 22 78 19L${102+a} 56L86 65L70 33Q41 21 43 2Z`,hue,trim,3)
        +plume(90,51,2+Math.floor(t/2),25+b,25)))
      +wire('M16 64H109',dark,4)+wire('M16 64H109',gold,2)
      +p('M100 53L122 64L100 75L105 64Z',metal)+stone(88,64,.8));
  }else if(icon===12){
    shape=mirror(p('M64 16L35 12L24 65L22 112L50 118L64 52Z',dark)
      +p('M61 32L33 22L27 54L52 77Z',metal)
      +repeat(3,j=>group('translate('+(-j*2)+' '+(j*13)+')',p('M28 51L52 66L51 80L26 65Z',j===1?trim:hue)))
      +p('M20 93L52 83L49 116L24 109Z',metal)+stone(36,98,.64)+plume(37,48,2+t%3,22+a,-21))
      +p('M34 10L64 17L94 10L96 29L64 39L32 29Z',trim)+seal(64,27,.92+t*.04);
  }else if(icon===9){
    shape=group('rotate(40 64 64)',p('M60 32H68L67 122L64 132L60 122Z',trim)
      +wire('M64 46V109',hue,3)
      +mirror(plume(64,41,2+Math.floor(t/2),37+a,-40)+p('M64 53Q28 48 36 4L49 30L64 38Z',trim))
      +seal(64,24,1.22+t*.085)+stone(64,122,.45));
  }
  return `<g id="gear-${item.catalogId}" transform="translate(${icon*128} ${t*128})" stroke-linejoin="round" stroke-linecap="round">${group('translate(5 5) scale(.92)',shape)}</g>`;
}
for (const [region, area] of CATALOG_REGIONS.entries()){
  const list=CATALOG.filter(i=>i.region===region);
  const colors=repeat(6,t=>{
    const {hue}=list[t*12];
    return grad('h'+t, [16,38,78,99,65,33,15,54].map(l=>'hsl('+hue+',90%,'+l+'%)'));
  });
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1664 768" width="3328" height="1536"><title>${area.set}套装</title><defs>${grad('g',trim)}${grad('m',ice)}${grad('d',edge)}${colors}</defs>\n${list.map(draw).join('\n')}\n</svg>`;
  writeFileSync(new URL('set-'+(region+1)+'.svg',folder),svg);
}
console.log('已生成 '+CATALOG_REGIONS.length+' 套区域图集，共 '+CATALOG.length+' 个装备图标。');

