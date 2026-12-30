import assert from 'node:assert/strict';
import { buildWildDeck, resolveWildTurn } from '../js/pet-world-core.js';
import { applySkillHit } from '../js/pet-pvp-core.js';

const vocab = [2,3,4,5].map(lv => ({ lv, q: 'level ' + lv, opts: ['a','b','c','d'], ans: 1 }));
for (const [zone, levels] of [['meadow',[2,3]],['forest',[4]],['storm',[5]]]) {
  const {deck} = buildWildDeck(zone, {testBank:{vocab}});
  assert.deepEqual(deck.map(q=>q.q).sort(), levels.map(l=>'level '+l));
}
assert.match(buildWildDeck('storm').note, /hỗn hợp/);
const fighter = () => ({ hp: 500, maxHp: 500, atk: 20, elem: 'fire', cooldowns: [0,0],
  skills: [{name:'Hit', power:1}, {name:'Flame', power:1, effect:'burn'}] });
const player = fighter(), enemy = fighter();
const hit = () => resolveWildTurn({player,enemy,skillIdx:1,correct:true});
const first = hit();
assert.equal(enemy.hp, 500 - first.dmg - 30);
assert.equal(player.cooldowns[1], 2);
assert.equal(hit().skill.name, 'Hit');
assert.equal(enemy.burnTurns, 0);
assert.equal(hit().skill.name, 'Hit');
assert.equal(hit().skill.name, 'Flame');
const cast = effect => applySkillHit(player,enemy,{effect},100,2000);
enemy.shieldOn = true;
assert.equal(cast('pierce').dmg, 100);
assert.equal(cast('shield').dmg, 65);
assert.ok(player.shieldOn);
player.hp = 300;
cast('heal');
assert.equal(player.hp,375);
assert.equal(cast('crit').dmg,130);
console.log('OK combat48');
