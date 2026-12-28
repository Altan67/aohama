// Surf, rustling air, rail noise and the motor are synthesised locally. The
// audio graph is only created on demand, in response to a user gesture.
import { shelter } from './weather.js';
import { phase, chainage, trainLength } from './walk.js';
export function ambience() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function channel(hz, q = 0, output = master) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(output);
    if (q) {
      const noise = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      noise.buffer = buffer;
      noise.loop = true;
      filter.type = 'bandpass';
      filter.frequency.value = hz;
      filter.Q.value = q;
      noise.connect(filter).connect(gain);
      noise.start(0, Math.random() * 5);
      return gain.gain;
    }
    const tone = ctx.createOscillator();
    tone.frequency.value = hz;
    tone.connect(gain);
    tone.start();
    return { gain: gain.gain, hz: tone.frequency };
  }
  const sea = channel(740, 1.08),
    air = channel(3200, 0.9),
    rail = channel(155, 0.69),
    wheels = channel(1378, 3.8),
    latch = channel(2050, 0.84);
  const motor = channel(50);
  // Saloon ventilation and wheel impacts from the two axles of a bogie.
  const aircon = channel(291, 1.49),
    floor = channel(76, 2.38),
    knock = channel(413, 1.21),
    echo = channel(573, 0.76),
    signal = channel(879);
  let previousT,
    lastJoint = 0;
  const canopy = channel(469, 1.8),
    water = channel(4200, 0.67),
    heel = channel(173, 1.57),
    sole = channel(1380, 0.92),
    splash = channel(4854, 1.02),
    drip = channel(2490, 4.7);
  // Four alternating voices let nearby heels overlap. Trigger them only
  // on a new foot contact and pan each sound from the listener's heading.
  const shoes = Array.from({ length: 4 }, (_, i) => {
    const pan = ctx.createStereoPanner();
    pan.connect(master);
    return { pan, heel: channel(194 + 27 * i, 1.51, pan), scuff: channel(1120 + i * 243, 0.85, pan) };
  });
  const previous = new Map();
  let nextFoot = 0;
  function platforms(steps, view) {
    for (const { x, z, step, id } of steps) {
      const last = previous.get(id);
      previous.set(id, step);
      if (step !== last + 1) continue;
      const dx = x - view.x,
        dz = z - view.z,
        d = Math.hypot(dx, dz);
      if (d > 6.8) continue;
      const right = dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw);
      const shoe = shoes[nextFoot++ % shoes.length];
      shoe.pan.pan.setValueAtTime((0.86 * right) / Math.max(0.7, d), ctx.currentTime);
      const volume = (x < 0 ? 0.097 : 0.217) / (1 + d * d * 0.58);
      hit(shoe.heel, volume, 0.144);
      hit(shoe.scuff, volume * 0.195, 0.132, 0.026);
    }
  }
  let nextDrop = 0;
  // A soft heel strike followed by a shorter, higher scuff. Separate
  // envelopes let shoes and rain coexist without restarting any source.
  function hit(param, level, duration, delay = 0) {
    const t = ctx.currentTime + delay;
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.00001, t);
    param.linearRampToValueAtTime(level, t + 0.006);
    param.exponentialRampToValueAtTime(0.00001, t + duration);
  }
  let on = false;
  function mix(signal, value, speed = 0.08) {
    signal.setTargetAtTime(value, ctx.currentTime, speed);
  }
  return {
    active(enabled) {
      if (on === enabled) return;
      on = enabled;
      previous.clear();
      previousT = undefined;
      if (on) ctx.resume().catch(() => {});
      mix(master.gain, on ? 0.52 : 0, 0.055);
    },
    step(speed, rain, x) {
      if (!on) return;
      const weight = (speed > 4 ? 0.94 : speed < 2 ? 0.37 : 0.69) * (0.94 + Math.random() * 0.12);
      if (x < -0.17) {
        hit(floor, weight * 0.62, 0.131);
        hit(sole, weight * 0.085, 0.126, 0.041);
        return;
      }
      hit(heel, weight * 0.76, 0.178);
      hit(sole, weight * (x < 1.17 ? 0.184 : 0.106), 0.19, 0.042);
      if (rain > 0.01) hit(splash, weight * rain * 0.164, 0.237, 0.018);
    },
    update(t, night, train, view, rain) {
      if (!on) return;
      platforms(train.footsteps, view);
      const listener = view.z;
      const cover = shelter(view.x, view.z);
      const inside = train.aboard ? 1 : 0;
      const seal = inside * (1 - 0.63 * train.slide);
      const bore = train.bore || 0;
      rain *= 1 - seal * 0.75 - bore * 0.239;
      const instant = phase(t),
        rolling = train.speed / 15;
      const joint = Math.floor((chainage(t) + 1.2) / 12.5);
      if (previousT !== undefined && t >= previousT && t - previousT < 0.3) {
        if (joint > lastJoint && inside && rolling > 0.12) {
          const weight = rolling * (0.42 + 0.23 * bore);
          hit(floor, weight, 0.22);
          hit(knock, weight * 0.44, 0.114, 0.009);
          hit(knock, weight * 0.32, 0.128, 2.13 / train.speed);
        }
        // Door warning buzzer at both stations. A short electronic pulse,
        // spatially independent of the listener's walking rhythm.
        for (const at of [0.704, 14.18, 14.56, 14.94]) {
          if (phase(previousT) < at && instant >= at && listener < 6 && listener > -39)
            hit(signal.gain, 0.068, 0.229);
        }
      }
      lastJoint = joint;
      previousT = t;
      mix(aircon, 0.074 * inside);
      mix(echo, 0.397 * bore * rolling);

      mix(canopy, rain * (0.066 + 0.147 * cover) * (0.94 + 0.09 * Math.sin(t * 0.719)));
      mix(water, rain * (0.161 - 0.106 * cover) * (0.98 + 0.066 * Math.sin(t * 0.547)));
      if (rain > 0.08 && ctx.currentTime > nextDrop) {
        hit(drip, rain * (0.023 + 0.099 * Math.random()), 0.057 + 0.15 * Math.random());
        nextDrop = ctx.currentTime + 0.073 + Math.random() * 0.431;
      }
      const wave = (1 + Math.sin(t * 1.107 + 0.7 * Math.sin(t * 0.579))) * 0.5;
      const proximity = Math.min(1, 9 / (8 + Math.max(0, listener - train.z, train.z - trainLength - listener)));
      const speed = train.speed / 15;
      mix(sea, (0.115 + 0.139 * wave) * (1 - 0.89 * seal) * (1 - bore));
      mix(air, (0.018 + 0.022 * wave + 0.013 * night) * (1 - 0.82 * seal));
      mix(rail, proximity * (0.09 + 0.68 * speed) * (1 - 0.47 * inside + 0.37 * bore));
      mix(
        wheels,
        proximity *
          speed *
          (1 - 0.64 * inside + 0.32 * bore) *
          (0.078 + 0.19 * Math.pow(Math.sin(train.z * 1.21), 10)),
        0.022,
      );
      mix(latch, proximity * 0.26 * Math.sin(Math.PI * train.slide));
      mix(motor.hz, 53 + 107 * speed);
      mix(motor.gain, proximity * (0.012 + 0.033 * speed) * (1 - 0.31 * inside));
    },
  };
}
