// 进程内同步与 HTTP 回环基准共用相同的四人存档、对照玩家及市场订单。
import { randomUUID } from 'node:crypto';
import { initDb } from '../apps/server/src/db/index.js';
import { account, itemView, drop } from '../apps/server/src/game/idle.js';
import { fixture } from './bench-idle.mjs';
import * as repo from '../apps/server/src/db/repos/idleRepo.js';

export const start = Date.UTC(2026, 11, 1, 1);
export const at = (values, p) => values.slice().sort((a,b) => a-b)[Math.ceil(values.length * p) - 1];
export const fixed = value => Number(value.toFixed(3));
export function seed(size) {
  const db = initDb(':memory:');
  const user = db.prepare('INSERT INTO users(username,password_hash,display_name) VALUES(?,?,?)');
  const state = fixture(4, 8);
  state.last = start;
  state.bag.length = 48;
  const equipped = state.bag.filter(x => x.owner === 0);
  repo.transaction(() => {
    for (let id=1; id<=size; id++) {
      user.run('traveler'+id, '-', '旅人'+id);
      const own = id === 1 ? state : { ...state, bag:equipped.map(x => ({ ...x,id:randomUUID() })),
        heroes:[{job:'剑士',lv:id%200+1,exp:0}] };
      repo.create(id,0,own,{job:'剑士',level:own.heroes[0].lv,power:account(own).power,
        equipment:own.bag.filter(x=>x.owner===0).map(itemView),unlocked:own.unlocked},start);
      if (id>1) repo.list(id,drop(own,'idle',()=>0.45),id+100,'gold');
    }
  });
  return state;
}
