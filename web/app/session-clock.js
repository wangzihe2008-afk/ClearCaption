// Measure active session time independently of interval throttling and wall-clock changes.
export class SessionClock {
  constructor({ elapsed=0, paused=false, now=()=>performance.now() }={}) {
    this.now=now;
    this.total=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    this.since=paused?null:this.now();
  }
  elapsed() { return this.total+(this.since===null?0:Math.max(0,this.now()-this.since)); }
  setPaused(paused) {
    if(paused && this.since!==null){this.total=this.elapsed();this.since=null;}
    else if(!paused && this.since===null)this.since=this.now();
  }
}
