const key='qiji:idle:sound';
const tracks = Object.fromEntries(['tap','slash','magic','reward','boss'].map(name=>[name,new Audio('/idle/'+name+'.wav')]));
export const soundOn=()=>localStorage.getItem(key)!=='off';
export function switchSound(){
  localStorage.setItem(key,soundOn()?'off':'on');
  if(!soundOn())Object.values(tracks).forEach(track=>track.pause());
}
export function sound(name,volume=.46){
  if(!soundOn()||document.hidden)return;
  const track=tracks[name];
  track.currentTime=0;
  track.volume=volume;
  track.play().catch(()=>{ /* 浏览器允许交互播放后，在下一次动作重试。 */ });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)Object.values(tracks).forEach(track=>track.pause());});

