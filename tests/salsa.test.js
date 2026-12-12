import assert from 'node:assert/strict';
import test from 'node:test';
import { skeleton, origins, strikes, footCue } from '../src/components/salsa/motion.js';
import sequence from '../src/components/salsa/sequence.json' with { type: 'json' };

test('each figure has six alternating landings, eight hand cues and both chants', () => {
  assert.equal(sequence.length, 19);
  for (const [i, figure] of sequence.entries()) {
    assert.equal(figure.steps.length, 6);
    assert.equal(figure.hands.length, 8);
    for (const lang of ['en', 'es']) {
      assert.equal(figure[lang].chant.split(' ').length, 6);
      for (let beat = 0; beat < 8; beat++) {
        assert.equal(Boolean(footCue(i, beat, lang === 'es')), strikes.includes(beat));
      }
    }
    for (const [index, beat] of strikes.entries()) {
      const pose = skeleton(8 * i + beat);
      assert.ok(pose.feet[index % 2].f[1] < 0.01);
      assert.equal(Math.round(pose.load), index % 2);
    }
  }
});

test('count 3 returns the left to center and carries its weight through 4', () => {
  const onOne = skeleton(0);
  const onThree = skeleton(2);
  assert.ok(onOne.feet[0].f[2] > 0);
  assert.deepEqual(onThree.feet[0].f, [-11, 0, 0]);
  assert.equal(onThree.feet[0].f[2], onThree.feet[1].f[2]);
  assert.equal(skeleton(3).load, 0);
  assert.equal(footCue(0, 2, false), 'In place');
  assert.equal(footCue(0, 2, true), 'En tu sitio');
});

test('the cross opens left and the hammerlock exit opens right on 3', () => {
  assert.ok(skeleton(8 + 2).yaw < origins[1]);
  assert.ok(skeleton(11 * 8 + 2).yaw > origins[11]);
});

test('hands clear the head throughout turns and combs', () => {
  for (let frame = 0; frame < 152 * 20; frame++) {
    const pose = skeleton(frame / 20);
    for (const { hand } of pose.sides) {
      const distance = Math.hypot(...hand.map((n, i) => n - pose.head[i]));
      assert.ok(distance >= 18.99);
    }
  }
});

test('three right turns have different entries and finish facing the partner', () => {
  const facing = (i, b) => skeleton(8 * i + b).yaw - origins[i];
  assert.ok(facing(6, 0) > facing(10, 0));
  assert.ok(facing(10, 0) > facing(13, 0));
  for (const i of [6, 10, 13]) assert.equal(facing(i, 4), 360);
  assert.equal(facing(15, 4), 180);
  assert.equal(footCue(15, 4, false), 'in place');
  assert.equal(footCue(15, 4, true), 'en tu sitio');
});

test('leader prompts distinguish repeated figures in both languages', () => {
  for (const lang of ['en', 'es']) {
    const prompts = sequence.map((move) => move[lang].prompt);
    assert.ok(prompts.every((cue) => cue?.trim().length > 0));
    assert.equal(new Set(prompts).size, sequence.length);
  }
});
