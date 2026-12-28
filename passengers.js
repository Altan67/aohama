import * as T from './three.js';
import { travellers, crowdAt } from './commute.js';
import { costume, equipment } from './tailor.js';
import { clamp } from './walk.js';
import { glazingLight } from './materials.js';

const { cos, sin, PI, hypot } = Math;
const rotation = new T.Matrix4(),
  point = new T.Vector3();
const translate = (m, x, y, z) => m.multiply(rotation.makeTranslation(x, y, z));
const rx = (m, x) => m.multiply(rotation.makeRotationX(x));
const ry = (m, y) => m.multiply(rotation.makeRotationY(y));
const rz = (m, z) => m.multiply(rotation.makeRotationZ(z));

export function skeleton() {
  return Array.from({ length: 15 }, () => new T.Matrix4());
}
// Joint indices match the two weights sewn into the mesh in tailor.js.
// A planted foot uses the same world coordinates until toe-off. Solve each
// leg backwards from that ankle, including the raised step into the train.
export function animate(bones, person, p, time, gear = equipment(person.style)) {
  const { size, seed } = person;
  const walk = p.weight,
    phase = p.phase * PI;
  const breath = sin((2.02 + 0.26 * sin(seed)) * time + seed);
  const shift = sin(time * (0.89 + 0.312 * cos(seed)) + seed);
  const sitting = p.seat > 0;
  const lean = (p.rock || 0) + walk * 0.015 * cos(phase) + (1 - walk) * (shift * 0.012 + 0.016 * sin(seed));
  const y = sitting ? (p.seat - p.y) / size + 0.095 : 0.932 - walk * (0.019 - 0.018 * cos(phase * 2));
  const feet = [];
  let pelvis = y;
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1;
    const foot = p.feet?.[i];
    let x = 0.09 * s,
      z = s * 0.029,
      dy = 0,
      roll = 0,
      yaw = s * 0.088;
    if (sitting) {
      z = gear.uniform ? 0.373 : 0.457 + s * 0.047;
      x = s * 0.112;
      if (gear.uniform) dy = 0.263;
    } else if (foot) {
      const dx = (foot.x - p.x) / size,
        dz = (foot.z - p.z) / size;
      x = dx * cos(p.yaw) - dz * sin(p.yaw);
      z = dz * cos(p.yaw) + dx * sin(p.yaw);
      dy = (foot.y - p.y) / size;
      roll = foot.roll;
      yaw = foot.yaw - p.yaw + s * 0.069;
    }
    const ankle = 0.08 + dy;
    if (!sitting) {
      const limit = ankle + Math.sqrt(Math.max(0.23, 0.8585 ** 2 - z * z - (x - 0.09 * s - lean) ** 2));
      // Blend into full extension instead of snapping the knee straight.
      const k = Math.max(0, 0.026 - Math.abs(pelvis - limit));
      pelvis = Math.min(pelvis, limit) - (k * k) / 0.104;
    }
    feet.push({ x, y: ankle, z, roll, yaw });
  }
  const sway = -sin(phase) * walk;
  const hips = bones[0].makeTranslation(lean, pelvis, 0);
  ry(hips, sway * 0.068);
  rz(hips, -lean * 0.63);
  translate(hips, 0, -0.94, 0);
  const spine = bones[1].makeTranslation(lean, pelvis + 0.003 * breath, 0);
  ry(spine, -sway * 0.115 + 0.033 * shift);
  rz(spine, lean * 0.71 + 0.011 * shift);
  const reading = gear.phone ? (1 - walk) * (1 + (p.look || 0)) * (0.933 + 0.067 * cos(0.93 * time + seed)) : 0;
  const bend = sitting ? 0.115 + 0.038 * breath : walk * 0.079 + reading * 0.041 + 0.017;
  rx(spine, bend);
  translate(spine, 0, -0.94, 0);
  const head = bones[2].copy(spine);
  translate(head, 0, 1.52, 0.012);
  const glance = sin(time * 0.61 + seed) * 0.212 + sin(time * 1.43 + seed) * 0.074;
  ry(head, (p.look || 0) + glance * (1 - walk * 0.81) - 0.202 * reading + 0.078 * sway);
  rx(
    head,
    0.038 + 0.029 * breath + 0.17 * reading + 0.144 * reading * reading - 0.04 * walk - (gear.uniform ? 0.112 : 0),
  );
  rz(head, -0.029 * shift);
  translate(head, 0, -1.52, -0.012);

  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1,
      k = i * 3 + 3,
      hip = s * 0.09,
      foot = feet[i];
    point.set(hip, 0.94, 0).applyMatrix4(hips);
    const dx = foot.x - point.x,
      dy = point.y - foot.y,
      dz = foot.z - point.z;
    const length = hypot(dx, dy, dz);
    const flex = Math.acos(clamp(length / 0.86, 0.04, 1));
    const thighTilt = Math.atan2(-dz, hypot(dx, dy)) - flex;
    const thigh = bones[k].makeTranslation(point.x, point.y, point.z);
    rz(thigh, Math.atan2(dx, dy));
    rx(thigh, thighTilt);
    translate(thigh, -hip, -0.94, 0);
    const calf = bones[k + 1].copy(thigh);
    translate(calf, hip, 0.51, 0);
    rx(calf, 2 * flex);
    translate(calf, -hip, -0.51, 0);
    const shoe = bones[k + 2].makeTranslation(foot.x, foot.y, foot.z);
    ry(shoe, foot.yaw);
    rx(shoe, foot.roll);
    translate(shoe, -hip, -0.08, 0);

    const joint = i * 3 + 9;
    const phone = i === 0 && gear.phone,
      bag = i === 1 && gear.case;
    const arm = bones[joint].copy(spine);
    const swing = s * sin(phase) * walk;
    const shoulder = s * 0.194;
    translate(arm, shoulder, 1.422, 0);
    rz(arm, s * (bag ? 0.249 : phone ? 0.064 : sitting ? 0.128 : i && gear.purse ? 0.231 : 0.108));
    let up = 0.095 + swing * (bag ? 0.112 : 0.378) + shift * 0.017,
      elbow = -0.237 + 0.099 * swing;
    if (bag) {
      up = 0.021 + swing * 0.116;
      elbow = -0.086;
    }
    if (phone) {
      up -= 0.417 * reading;
      elbow -= 1.527 * reading;
    }
    if (sitting && !phone) {
      up = gear.uniform ? -0.514 : -0.53 + 0.037 * shift;
      elbow = gear.uniform ? -1.078 : -0.539;
    }
    rx(arm, up);
    translate(arm, -shoulder, -1.422, 0);
    const forearm = bones[joint + 1].copy(arm);
    translate(forearm, shoulder, 1.117, 0);
    ry(forearm, -s * (phone ? 0.39 * reading : sitting ? 0.515 : 0.161));
    rx(forearm, elbow);
    translate(forearm, -shoulder, -1.117, 0);
    const hand = bones[joint + 2].copy(forearm);
    translate(hand, shoulder, 0.85, 0);
    if (bag) {
      rx(hand, -bend - up - elbow + sin(time * 4 + seed) * 0.048 * walk);
      rz(hand, -0.24);
    } else if (phone) {
      rx(hand, -0.418 * reading);
      ry(hand, -0.21 * reading);
    } else rx(hand, sitting ? 0.078 : 0.034);
    translate(hand, -shoulder, -0.85, 0);
  }
  return feet;
}

const vertexShader = `
  attribute vec4 pigment;
  attribute vec3 joint;
  uniform mat4 pose[15];
  uniform float blink;
  varying vec4 tint;
  varying vec3 world,norm,rest;
  void main(){
    mat4 motion=pose[int(joint.x)]*(1.-joint.z)+pose[int(joint.y)]*joint.z;
    mat4 body=modelMatrix*motion;
    vec3 point=position;
    if(pigment.w>5.5)point.y=mix(point.y,1.6215,blink);
    world=(body*vec4(point,1.)).xyz;
    norm=mat3(body)*normal;
    tint=pigment;
    rest=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
const fragmentShader = `
  varying vec4 tint;
  varying vec3 world,norm,rest;
  uniform vec3 sun;
  uniform sampler2D shade,noiseMap;
  uniform float night,rain,mapPixel,bore,trainZ;
  ${glazingLight}
  uniform mat4 lightVP;
  float lamp(vec3 offset){return 1./(1.+dot(offset,offset));}
  float visibility(vec3 n){
    vec3 st=(lightVP*vec4(world+n*.014,1.)).xyz*.5+.5;
    if(max(abs(st.x-.5),abs(st.y-.5))>.498)return 1.;
    vec2 grid=st.xy/mapPixel-.5;
    vec2 uv=(floor(grid)+.5)*mapPixel,a=fract(grid);
    float h=st.z-.00029;
    vec2 dx=vec2(mapPixel,0.);
    return mix(mix(step(h,texture2D(shade,uv).r),step(h,texture2D(shade,uv+dx).r),a.x),
               mix(step(h,texture2D(shade,uv+dx.yx).r),step(h,texture2D(shade,uv+dx+dx.yx).r),a.x),a.y);
  }
  void main(){
    vec3 n=normalize(norm);
    if(!gl_FrontFacing)n=-n;
    vec3 ray=world-cameraPosition;
    float d=length(ray);
    ray/=max(d,.001);
    float sunlit=(1.-night)*(1.-rain)*(1.-bore);
    if(sunlit>.001)sunlit*=visibility(n);
    float inside=1.-smoothstep(-.69,.2,world.x);
    float dist=mod(world.z+1.,6.)-3.;
    float tubes=lamp(vec3(world.x-1.76,world.y-3.52,dist*.67))*5.;
    float vending=min(abs(world.z-1.3),min(abs(world.z+10.),abs(world.z-14.)));
    float neon=lamp(vec3((world.x-3.62)*2.1,world.y-1.29,vending*1.67));
    float diffuse=max(0.,dot(n,sun));
    float lightMask=mix(1.,.094+.91*sunlightThroughWindow(world),inside);
    sunlit*=lightMask;
    vec3 key=vec3(1.28,.738,.393)*diffuse*sunlit;
    vec3 sky=mix(vec3(.382,.406,.444),vec3(.132,.172,.252),night);
    vec3 fill=sky*(.968+.42*n.y)*(1.-rain*.149)*(1.-.78*bore);
    vec3 local=vec3(.998,.864,.68)*min(1.16,tubes)*(.19+.403*night+.11*rain);
    local+=neon*vec3(.53,.71,.887)*(.33+.56*night)*(.57+.43*n.x);
    float sideLight=(1.-night)*(1.-bore)*(.96-.72*rain);
    float windowFill=smoothstep(-.8,.9,-n.x)*sideLight;
    local=mix(local,vec3(.437,.497,.518)+vec3(.36,.148,.037)*windowFill,inside);
    vec3 light=fill+local*(.855+.42*n.y-.119*n.z)+key;
    if(bore>.001)light+=tunnelLight(world)*bore*(.18+.41*abs(n.x));
    light+=vec3(.11,.081,.064)*max(0.,-n.y);
    int m=int(tint.w+.5);
    float rim=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
    vec2 uv=rest.xy+rest.z*vec2(.7,.19);
    vec3 tex=texture2D(noiseMap,uv*vec2(.894,.821)).rgb;
    float hair=texture2D(noiseMap,uv*vec2(1.71,.095)).g;
    vec3 base=tint.rgb;
    if(m==0){
      base*=.926+.147*tex.b+.093*(tex.r-.5);
      base+=rim*.047;
    }else if(m==1){
      float scatter=max(0.,dot(n,sun)*.65+.35)-diffuse;
      light+=vec3(.47,.149,.061)*scatter*sunlit;
      light=mix(light,vec3(.84,.561,.432),.113);
      base*=.97+.052*tex.r;
    }else if(m==2){
      base*=.646+.79*hair;
      float strand=pow(max(0.,1.-abs(n.y-.38)),7.);
      base+=vec3(.065,.062,.06)*strand*(.604+hair);
    }else if(m==3||m==4){
      base+=vec3(.69,.718,.746)*pow(max(dot(n,normalize(sun-ray)),0.),27.)*(m==4?.71:.21);
    }else if(m==5)light=vec3(1.);
    vec3 rgb=base*light*(.67+.33*smoothstep(0.,.42,world.y));
    float edge=max(0.,dot(n,sun));
    vec3 rimLight=vec3(.023,.037,.059)+sunlit*vec3(.52,.318,.142)*edge;
    rimLight+=vec3(1.,.657,.351)*(.092*windowFill+.126*night*min(tubes,1.)*max(0.,n.y));
    rgb+=rim*rimLight*(m==2?1.39:1.);
    float haze=1.-exp(-d*(mix(.0092,.0057,night)+rain*.0152));
    vec3 fog=mix(vec3(.743,.737,.739),vec3(.136,.172,.287),night);
    rgb=mix(rgb,mix(fog,fog*.79,rain),haze*.924);
    gl_FragColor=vec4(rgb,1.);
  }`;

// Small soft occlusion directly below the feet survives diffuse light at
// night, complementing the real cast shadow of the articulated silhouette.
const contactShader = `
  varying vec2 uvGround;
  uniform vec3 soles[2];
  void main(){
    float opacity=.29*exp(-dot(uvGround*vec2(3.1,2.4),uvGround*vec2(3.1,2.4)));
    for(int i=0;i<2;i++){
      vec2 dist=(uvGround-soles[i].xy)*vec2(9.,5.3);
      opacity+=.54*exp(-dot(dist,dist))*soles[i].z;
    }
    gl_FragColor=vec4(.047,.031,.029,opacity);
  }`;
export function crowd(u, scene, casters, standing, platform, saloon) {
  const models = new Map();
  const floor = new T.PlaneGeometry(1.79, 1.79);
  const castShader = 'void main(){gl_FragColor=vec4(1.);}';
  const members = travellers.map((person) => {
    const bones = skeleton();
    const uniforms = { ...u, pose: { value: bones }, blink: { value: 0 } };
    const gear = equipment(person.style);
    if (!models.has(person.style)) models.set(person.style, costume(person.style));
    const geometry = models.get(person.style);
    const shade = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide });
    const depth = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: castShader, side: T.DoubleSide });
    const body = new T.Mesh(geometry, shade);
    const caster = new T.Mesh(geometry, depth);
    const water = body.clone(),
      glass = body.clone(),
      pane = body.clone();
    const soles = [new T.Vector3(), new T.Vector3()];
    const shadow = new T.Mesh(
      floor,
      new T.ShaderMaterial({
        uniforms: { soles: { value: soles } },
        vertexShader: `varying vec2 uvGround;
      void main(){
        uvGround=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader: contactShader,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -PI / 2;
    scene.add(body, shadow);
    casters.add(caster);
    standing.add(water);
    platform.add(glass);
    saloon.add(pane);
    body.scale.setScalar(person.size);
    for (const mesh of [caster, water, glass, pane]) {
      mesh.matrixAutoUpdate = false;
      mesh.matrix = body.matrix;
    }
    return { body, water, caster, glass, pane, shadow, person, bones, gear, soles };
  });
  const neighbours = [],
    footsteps = [];
  function update(time, view) {
    neighbours.length = footsteps.length = 0;
    const poses = crowdAt(time, view);
    for (let i = 0; i < members.length; i++) {
      const { body, caster, water, glass, pane, shadow, person, bones, gear, soles } = members[i];
      const p = poses[i];
      const near = p && Math.abs(view.z - p.z) < 49;
      body.visible = caster.visible = water.visible = glass.visible = shadow.visible = !!near;
      pane.visible = !!(near && p.train);
      if (!near) continue;
      neighbours.push(p);
      if (p.weight > 0 && Math.abs(view.z - p.z) < 8) {
        footsteps.push({ x: p.x, z: p.z, step: Math.floor(p.phase + 0.45), id: person.seed });
      }
      const distance = hypot(p.x - view.x, p.z - view.z);
      caster.visible = !p.train || (u.inside.value > .5 && distance > .23 && distance < 15);
      glass.visible = !p.train;
      water.visible = distance < 29;
      // A passer-by can cross the camera if the visitor stops in a doorway.
      body.visible = distance > 0.23;
      glass.visible = glass.visible && distance < 29;
      body.position.set(p.x, p.y, p.z);
      body.rotation.y = p.yaw;
      body.updateMatrix();
      const blinking = (time + person.seed) % (4.1 + 0.89 * sin(person.seed));
      body.material.uniforms.blink.value = 0.91 * Math.max(0, 1 - Math.abs(blinking - 0.087) / 0.086);

      if (p.train && !p.seat)
        p.rock = u.speed.value * 0.013 * Math.sin(2.23 * time + 0.14 * p.z - 0.14 * u.trainZ.value);
      const feet = animate(bones, person, p, time, gear);
      shadow.visible = distance < 21 && (!p.train || p.x < -0.36);
      if (shadow.visible) {
        shadow.position.set(p.x, p.train ? 0.146 : 0.0175, p.z);
        shadow.rotation.set(-PI / 2, p.yaw, 0, 'YXZ');
        for (let i = 0; i < 2; i++) {
          const f = feet[i];
          soles[i].set(f.x * person.size, (f.z + 0.041) * person.size, clamp(1 - (f.y - 0.08) * 6, 0, 1));
        }
      }
    }
    return footsteps;
  }
  return { update, neighbours };
}
