// All positions are in the original 1920 × 1080 camera, even after a resize.
const YunduoMotion = (() => {
  const reveal = 7.13, duration = 1.30;
  const clamp = x => Math.min(1, Math.max(0, x));
  function ease(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function opacity(age, level) {
    return .93 - .50 * ease(.02, 1.4, age) - (.43 - level) * ease(1.4, 3.04, age);
  }
  function eyelid(age) {
    const pulse = (start, length) => {
      const phase = (age % 12 - start) / length;
      return ease(0, .33, phase) * ease(1, .44, phase);
    };
    return Math.round(14 * (pulse(2.06, .355) + pulse(6.55, .39) + pulse(10.04, .315)));
  }
  function camera(w, h, age) {
    const scale = Math.min(w / 1920, h / 1080);
    const x = (w - 1920 * scale) / 2, y = (h - 1080 * scale) / 2;
    const cx = x + 1572 * scale, cy = y + 790 * scale;
    const u = clamp(age / duration);
    const r = (Math.hypot(cx, cy) + 120 * scale) * (.63 * u + .37 * u * u);
    return { scale, x, y, cx, cy, r };
  }

  // Evaluate the wind field once, on the same 16-pixel grid as the original.
  // The GPU only animates the free strands. Pin the face, earring and hair knot.
  function wind(x, y) {
    const gaussian = a => Math.exp(-a * a);
    const loose = ease(492,348,x) * ease(58,178,y);
    const ends = ease(315,560,y) * ease(819,660,x) * ease(365,487,x);
    const side = gaussian((x - (540 + .37 * (y - 263))) / 73) * ease(224,485,y);
    const fringe = ease(815,891,x) * ease(128,211,y) * ease(307,225,y);
    const temple = gaussian((x - (710 - .42 * y)) / 34) * ease(30,190,y) * ease(275,205,y);
    const lock = 298 + .50 * (x - 615) - .00076 * (x - 665) ** 2;
    const cheek = gaussian((y - lock) / 23) * ease(620,696,x) * ease(829,767,x);
    const pin = 1 - ease(66,13,Math.abs(x - 537)) * ease(436,370,y);
    const face = 1 - ease(635,681,x) * ease(965,923,x) * ease(120,166,y) * ease(306,258,y);
    const free = ease(206,320,x) * ease(1000,955,x) * ease(0,57,y) * face * pin;
    return [
      free * (loose*16 + ends*10 + side*4 + fringe*4.5 + temple*3.5 + cheek*2.4),
      free * (loose*7 + ends*2.3 + side*2.7 + cheek*3.4 + temple*1.3) * ease(559,508,y),
      1.6 * y / 562 + .47 * Math.sin(.024*x + .012*y) + .48 * loose,
      free * (loose*2.8 + ends*2.7 + fringe*1.35 + temple*1.15 + side*1.3)
    ];
  }
  return { reveal, duration, clamp, ease, opacity, eyelid, camera, wind };
})();
