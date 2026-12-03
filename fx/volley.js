// Ordered beam assignments are not a set: T, T, U means two distinct hits on T.
export const beamCount = (A, value) => A?.volley ? Math.min(A.volley.max, Math.max(1, Math.round(Number(value)) || 1)) : undefined;
export const beamLabel = n => `${n} ${n === 1 ? 'луч' : 'луча'}`;
export function assignBeams(targets, n) {
  return targets.length ? Array.from({length:n}, (_, i) => targets[i % targets.length]) : [];
}

export function drawVolley(brush, C, targets, A, n, o, dpi) {
  const hits = {};
  if (!C) return hits;
  const shots = assignBeams(targets.filter(t => t.id !== C.id), beamCount(A, n));
  shots.forEach((t, i) => {
    const dx = t.x-C.x, dy = t.y-C.y, L = Math.hypot(dx,dy);
    const ux = L ? dx/L : 1, uy = L ? dy/L : 0;
    // Offset the wrists and endpoints a little; even several shots at one token read separately.
    const lane = [0,-.23,.23,-.12][i], side = i % 2 ? -1 : 1;
    const origin = {x:C.x+ux*C.r*.30-uy*C.r*lane, y:C.y+uy*C.r*.30+ux*C.r*lane};
    const along = o.miss ? .70*dpi : 0, across = o.miss ? side*(t.r + .77*dpi) : lane*t.r;
    const end = {x:t.x+ux*along-uy*across, y:t.y+uy*along+ux*across, r:t.r};
    const start = o.delay+i*A.volley.gap;
    const contact = start + brush.cast.beam(origin,end,o,start);
    brush.cast.shock(end,{...o,radius:o.miss?.39:.81,rings:1,width:.047,duration:o.miss?300:470},contact);
    if (!o.miss) {
      brush.cast.debris(end,{...o,radius:.83,size:.065,count:9,height:.32,duration:550},contact);
      brush.cast.burst(end,{...o,radius:.42,sparks:0,flash:.50,duration:290},contact);
    }
    hits[t.id] = contact;
  });
  return hits;
}
