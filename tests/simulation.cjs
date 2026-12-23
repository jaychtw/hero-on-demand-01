// Run with node --test tests/simulation.cjs. No DOM or external modules needed.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = ['levels','k','game'].map(name =>
  readFileSync(join(__dirname, '..', 'src', name + '.js'), 'utf8')
).join('\n');

// Only the sound output is stubbed. Use the real campaign, time step and input
// semantics, including jump edge detection. Never edit positions or grant powers.
function cabinet(arcade = false) {
  const effects = [], scenes = [];
  const Sound = {fx:name=>effects.push(name), scene:(name,n)=>scenes.push([name,n])};
  const {Run, STEP, ROUNDS, K_FRAMES} = runInNewContext(
    source + '\n;({Run, STEP, ROUNDS, K_FRAMES})', {Sound});
  const run = new Run(arcade);
  let held = false;
  function tick(keys = {}) {
    run.step(STEP, {...keys, jumpPressed:!!keys.jump && !held});
    held = !!keys.jump;
    const p = run.hero;
    assert.ok(Number.isFinite(p.x+p.y+p.vx+p.vy+run.cam+run.viewY+run.points));
    assert.ok(K_FRAMES[p.pose], 'unmapped pose ' + p.pose);
  }
  return {run, tick, effects, scenes, STEP, ROUNDS};
}

// Aim at the boss from disc range. Otherwise run right, jump before each
// gap and hold Up when in reach of a rope at a tall wall.
function pilot(run, jumpHeld) {
  const p = run.hero;
  const floor = run.level.shelves.find(([l,r,y]) =>
    p.x >= l-12 && p.x <= r+12 && p.y === y);
  const up = !!p.climb || !!run.level.ropes?.some(([x,top,bottom]) =>
    Math.abs(p.x-x) < 64 && p.y > top && p.y <= bottom+12);
  const jump = !up && (p.ground ?
    !!floor && floor[1] < run.end && floor[1] - p.x < 95 : jumpHeld);
  if (run.arena) {
    const dx = run.boss.x - p.x;
    return {attack:true, right:dx>333 || (dx>0 && p.dir<0),
      left:dx< -333 || (dx<0 && p.dir>0)};
  }
  return {right:true, attack:true, jump, up};
}

for (const arcade of [false,true]) {
  test((arcade ? 'Arcade Mode' : 'Casual') + ' • clear five rounds, climb every rope, defeat both bosses', t => {
    const {run:r, tick, STEP, ROUNDS, scenes} = cabinet(arcade);
    assert.equal(ROUNDS.length, 5);
    for (let round=1; round<=ROUNDS.length; round++) {
      if (round > 1) r.load(round); // Only after winning the preceding round.
      const ropes = new Set(), before = r.deaths, start = r.points;
      let keys = {};
      for (let i=0; i<180/STEP; i++) {
        if (r.state === 'credit') {
          assert.ok(!arcade || round<5);
          r.resumeCredit();
        }
        if (r.state !== 'run') break;
        keys = pilot(r, !!keys.jump);
        tick(keys);
        if (r.hero.climb) ropes.add(r.hero.climb[0]);
      }
      const report = r.level.name[0] + ' • ' + r.time.toFixed(1) + ' s, ' +
        (r.deaths-before) + ' deaths, ' + r.points + ' pts, x=' + Math.round(r.hero.x);
      t.diagnostic(report);
      assert.equal(r.state, 'clear', report);
      assert.ok(r.points > start || r.continues > 0);
      assert.equal(ropes.size, r.level.ropes?.length ?? 0);
      if (r.level.boss) {
        assert.ok(r.arena && r.boss.dead && r.boss.hp <= 0);
        assert.ok(scenes.some(([cue,n]) => cue==='boss' && n===round));
      }
    }
    assert.ok(r.kills > 0 && r.research > 0);
    assert.equal(scenes.filter(([cue]) => cue==='boss').length, 2);
    t.diagnostic(r.kills + ' enemies, ' + r.research + ' artifacts, ' + r.continues + ' continues');
  });
}

test('disc extends, spins, returns, breaks a shrine and grants reach', () => {
  const {run:r, tick, effects, STEP} = cabinet();
  tick({attack:true});
  const first = r.disc, size = first.r;
  let dwell = 0, peak = 0;
  for (let i=0; i<1/STEP && r.disc; i++) {
    const x = r.disc.x;
    peak = Math.max(peak, r.disc.r);
    tick();
    if (r.disc?.x === x) dwell++;
  }
  assert.ok(dwell > 1 && first.turned && peak > size);
  assert.equal(r.disc, null);
  assert.ok(effects.includes('throw') && effects.includes('return') && effects.includes('stone'));
  for (let i=0; i<1/STEP && !r.powers[0]; i++) tick({right:true});
  assert.ok(r.powers[0]);
  for (let i=0; i<1/STEP && !r.disc; i++) tick({attack:true,down:true});
  assert.ok(r.disc.low && r.disc.reach > first.reach);
});

test('short tap and held jump have distinct apexes, overhead attack arcs', () => {
  const heights = [false,true].map(hold => {
    const {run:r, tick, STEP} = cabinet();
    const floor = r.hero.y;
    let peak=0;
    for (let i=0; i<1.4/STEP; i++) {
      tick({jump:i===0 || hold});
      peak=Math.max(peak, floor-r.hero.y);
    }
    assert.ok(r.hero.ground);
    tick({up:true,attack:true});
    assert.ok(r.disc.up);
    const y = r.disc.y;
    for (let i=0; i<.15/STEP; i++) tick();
    assert.ok(r.disc.y < y-150);
    return peak;
  });
  assert.ok(heights[1] > heights[0]+20);
});

test('pit death drops powers, consumes a life and checkpoints before the gap', () => {
  const {run:r, tick, STEP} = cabinet();
  const lives = r.lives;
  let acquired=false;
  for (let i=0; i<4/STEP && !r.dying; i++) {
    tick({right:true,attack:true});
    if (r.powers[0]) acquired=true;
  }
  assert.ok(acquired && r.dying && !r.powers.some(Boolean));
  assert.equal(r.lives, lives-1);
  for (let i=0; i<2/STEP && r.dying; i++) tick();
  assert.ok(r.hero.ground && r.hero.safe > 0 && r.hero.x < r.level.shelves[0][1]);
});

test('timeout summons the Wraith and a respawn restores time', () => {
  const {run:r, tick, STEP} = cabinet();
  const limit = r.left;
  for (let i=0; i<(limit+1)/STEP && !r.wraith; i++) tick();
  assert.ok(r.wraith && r.left<=0);
  for (let i=0; i<8/STEP && r.wraith; i++) tick();
  assert.equal(r.deaths,1);
  assert.ok(!r.wraith && r.left>0 && r.hero.safe>0);
});
