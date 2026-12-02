import test from 'node:test';
import assert from 'node:assert/strict';
import { SessionClock } from '../web/app/session-clock.js';

test('session time excludes multiple pauses without losing fractions or counting delayed interval ticks', () => {
  let time=1000;
  const clock=new SessionClock({now:()=>time});
  time+=1234;clock.setPaused(true);assert.equal(clock.elapsed(),1234);
  time+=60000;clock.setPaused(true);assert.equal(clock.elapsed(),1234);
  clock.setPaused(false);time+=876;assert.equal(clock.elapsed(),2110);
  clock.setPaused(true);time+=120000;assert.equal(clock.elapsed(),2110);
  clock.setPaused(false);time+=2500;assert.equal(clock.elapsed(),4610);
  clock.setPaused(false);time+=2400;assert.equal(clock.elapsed(),7010);
  clock.setPaused(true);time+=5000;assert.equal(clock.elapsed(),7010);
});
test('joining a running class can retain its existing elapsed time and a paused clock does not start itself', () => {
  let time=100;
  const clock=new SessionClock({elapsed:45000,paused:true,now:()=>time});
  time+=30000;assert.equal(clock.elapsed(),45000);
  clock.setPaused(false);time+=1500;assert.equal(clock.elapsed(),46500);
  clock.setPaused(true);time+=50000;assert.equal(clock.elapsed(),46500);
});
