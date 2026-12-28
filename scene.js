import * as T from './three.js';
import { Batch, random } from './geometry.js';
import { highlands, cuttings, datum } from './landscape.js';
import { inlet, course, fishingBoat } from './inlet.js';
import { crowd } from './passengers.js';
import { downpour } from './weather.js';
import { optics } from './optics.js';
import { waterline } from './atmosphere.js';
import { materials, sunDirection } from './materials.js';
import { seaside, sailboats } from './seaside.js';
import { station } from './station.js';
import { train, wiperRig, wipe } from './train.js';
import { timetable, opening, trainLength, inTrain, phase, routeLength } from './walk.js';
import { connectingLine, harbour, wheel, portStation } from './line.js';
import { floorHeight, tunnel, strap, lookout } from './journey.js';

function lights(uniforms, fireworks = false) {
  const pos = [],
    rgb = [],
    params = [],
    velocity = [];
  function add(x, y, z, r, color, brightness, offset = 0, vel = [0, 0, 0], tail = 0) {
    pos.push(x, y, z);
    rgb.push(...color);
    params.push(r, brightness, offset, tail);
    velocity.push(...vel);
  }
  function finish() {
    const geo = new T.BufferGeometry();
    for (const [name, v, n] of [
      ['position', pos, 3],
      ['paint', rgb, 3],
      ['sizes', params, 4],
      ['velocity', velocity, 3],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(v, n));
    }
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      defines: fireworks ? { FESTIVAL: 1 } : {},
      vertexShader: `
        uniform float time,night,height;
        attribute vec3 paint,velocity;
        attribute vec4 sizes;
        varying vec3 tint;
        #ifdef FESTIVAL
          varying vec4 trail;
        #endif
        void main(){
          vec3 center=position;
          float size=sizes.x;
          tint=paint*sizes.y;
          #ifdef FESTIVAL
            float t=mod(time+sizes.z,5.7)-sizes.w;
            float age=clamp(t,0.,4.);
            float scale=(1.-exp(-1.6*age))*.83;
            center+=velocity*scale;
            center.y-=age*age*1.77;
            center.x+=.487*age*age;
            float fade=smoothstep(.0,.08,t)*(1.-smoothstep(1.05,2.7,t));
            if(size>4.){
              // The smoke drifts on the crosswind after the sparks fall.
              center=position+vec3(.817,.48,-.193)*age;
              size*=.4+.84*scale+.079*age;
              tint*=night*(fade+.227*exp(-age*.91));
              trail=vec4(0.,0.,age,-1.);
            }else{
              vec3 tangent=velocity*(1.328*exp(-1.6*age))+vec3(.974*age,-3.54*age,0.);
              vec2 v=(mat3(viewMatrix)*tangent).xy*vec2(1.,-1.);
              float speed=length(v);
              float flicker=.84+.16*cos(47.*age+velocity.x*7.9);
              tint*=night*fade*mix(1.,flicker,smoothstep(.31,1.3,age));
              tint=mix(tint,tint*vec3(1.14,.781,.478),smoothstep(.668,2.1,age));
              size=size*(1.-.42*scale)+speed*.031;
              trail=vec4(v/max(.001,speed),age,min(2.8,.21*speed));
            }
          #else
            tint*=.24+.76*night;
          #endif
          vec4 mv=modelViewMatrix*vec4(center,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(size*height*projectionMatrix[1][1]*.5/(-mv.z),1.,380.);
        }`,
      fragmentShader: `
        varying vec3 tint;
        #ifdef FESTIVAL
          uniform sampler2D noiseMap;
          varying vec4 trail;
        #endif
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          #ifdef FESTIVAL
            if(trail.w<0.){
              float age=trail.z;
              vec2 st=uv*vec2(.157,.213)+age*vec2(.039,.017)+tint.xy*.31;
              float smoke=texture2D(noiseMap,st).g+.377*texture2D(noiseMap,st*3.).b;
              float cloud=smoothstep(.514,.89,smoke)*(1.-smoothstep(.1,.98,length(uv)));
              float flare=exp(-dot(uv,uv)*11.)*exp(-age*1.61);
              gl_FragColor=vec4(tint*(.531*cloud+1.79*flare),1.);
              return;
            }
            vec2 dir=trail.xy;
            vec2 streak=vec2(dot(dir,uv),dot(vec2(-dir.y,dir.x),uv));
            if(dot(dir,dir)>.5)uv=streak*vec2(.72,1.29+trail.w*.57);
          #endif
          float v=max(0.,1.-length(uv));
          gl_FragColor=vec4(tint*(v*v*v+.23*pow(v,15.)),1.);
        }`,
    });
    const object = new T.Points(geo, mat);
    object.frustumCulled = false;
    return object;
  }
  return { add, finish };
}

function festival(u) {
  const rockets = lights(u, true),
    rand = random(402);
  const bursts = [
    [-51, 18, -52, 12, [1, 0.27, 0.11], 0.69],
    [-61, 15, -23, 11, [1, 0.66, 0.29], 0.96],
    [-47, 21, -9, 11, [0.27, 0.77, 1], 1.61],
    [-48, 8, -64, 6, [0.2, 0.96, 0.78], 3.9],
    [-60, 12, 17, 10, [1, 0.23, 0.35], 2.1],
    [-52, 8, -30, 6, [1, 0.7, 0.33], 4.65],
  ];
  for (const [x, y, z, scale, c, offset] of bursts) {
    for (let i = 0; i < 176; i++) {
      const a = rand() * Math.PI * 2,
        dy = rand() * 2 - 1;
      const speed = (0.91 + rand() * 0.16) * (i < 28 ? 0.55 : 1) * scale;
      const r = Math.sqrt(1 - dy * dy) * speed;
      const velocity = [Math.cos(a) * r, dy * speed, Math.sin(a) * r];
      const color = i % 11 === 0 ? [1, 0.92, 0.72] : c;
      for (let j = 0; j < 7; j++) {
        rockets.add(
          x,
          y,
          z,
          j === 0 ? 0.752 : 0.49,
          color,
          j === 0 ? 2.84 : 1.14 - j * 0.151,
          offset,
          velocity,
          j * 0.041,
        );
      }
    }
    rockets.add(x, y, z, scale * 3, c, 0.31, offset);
  }
  const mesh = rockets.finish();
  return {
    mesh,
    update(time, night) {
      mesh.visible = night > 0.001;
      const flash = u.flash.value.set(0, 0, 0);
      if (mesh.visible)
        for (const [, , , , color, offset] of bursts) {
          const f = night * 0.51 * Math.exp(-2.19 * ((time + offset) % 5.7));
          flash.x += f * color[0];
          flash.y += f * color[1];
          flash.z += f * color[2];
        }
    },
  };
}

// The gulls bank as they circle the headland. Their wing tips have a
// separate beat, so that each bird can alternate between gliding and flapping.
function gulls(scene, solid) {
  const birds = [];
  const wing = new Batch();
  wing.face(
    [
      [0, 0, 0.071],
      [0.32, 0.132, 0.06],
      [0.35, 0.122, -0.077],
      [0, 0, -0.097],
    ],
    0xece7dd,
  );
  wing.face(
    [
      [0.32, 0.132, 0.06],
      [0.77, -0.03, -0.078],
      [0.35, 0.122, -0.077],
    ],
    0x625e61,
  );
  const piece = wing.mesh(solid);
  for (let i = 0; i < 5; i++) {
    const body = new Batch();
    body.rod([0, 0, -0.25], [0, 0, 0.18], 0.036, 0xe3dbd1, 5, 0, 0.067);
    body.rod([0, 0, 0.18], [0, 0, 0.3], 0.038, 0xd99051, 5, 0, 0.006);
    const bird = body.mesh(solid);
    const left = piece.clone(),
      right = piece.clone();
    left.scale.x = -1;
    bird.add(left, right);
    scene.add(bird);
    birds.push({ bird, left, right });
  }
  return (time) => {
    birds.forEach(({ bird, left, right }, i) => {
      const t = time * 0.129 + i * 0.092 - 0.31;
      bird.position.set(
        -29 + Math.sin(t) * 14,
        9.74 + Math.sin(t * 2.7 + i * 2.7) * 1.47,
        -5 - Math.cos(t) * 18 + i * 0.9,
      );
      bird.rotation.y = Math.PI / 2 - t;
      bird.rotation.z = Math.sin(t) * 0.24;
      const beat = 0.42 * Math.sin(time * 7 + i) * Math.max(0, Math.sin(time * 1.6 + i * 0.54));
      left.rotation.z = beat;
      right.rotation.z = -beat;
    });
  };
}
// Fixed scenery is unchanged until the train reaches the next station.
// Render its sun visibility and waterline once, independently of the moving
// rail shadow and the reflected scene. Mip levels measure distance to land.
function coastMaps(renderer, u, geometry, tower, pier, mobile) {
  const scene = new T.Scene();
  const headland = tower.clone(),
    port = pier.clone();
  scene.add(...geometry.map((mesh) => mesh.clone()), headland, port);
  const shore = new T.WebGLRenderTarget(mobile ? 512 : 1024, mobile ? 1024 : 2048, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const plan = new T.OrthographicCamera(-144, 144, 324, -324, 1, 160);
  plan.position.set(0, 123, 0);
  plan.up.set(0, 0, -1);
  plan.lookAt(0, 0, 0);
  const size = mobile ? 1024 : 2048;
  const sunMap = new T.WebGLRenderTarget(size, size);
  sunMap.depthTexture = new T.DepthTexture(size, size);
  sunMap.depthTexture.minFilter = sunMap.depthTexture.magFilter = T.NearestFilter;
  const light = new T.OrthographicCamera(-236, 236, 136, -103, 1, 937);
  light.position.copy(sunDirection).multiplyScalar(448);
  light.lookAt(0, 0, 0);
  light.updateMatrixWorld();
  u.terrainVP.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse);
  u.terrainDepth.value = sunMap.depthTexture;
  u.shoreMask.value = shore.texture;
  const relief = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { tide: { value: 0 } },
    vertexShader: `
      attribute vec2 finish;
      varying float level;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        level=p.y;
        gl_Position=projectionMatrix*viewMatrix*p;
        if(finish.x==27. || finish.x==7.)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying float level;
      uniform float tide;
      void main(){
        if(tide>.5 && level> -4.46)discard;
        gl_FragColor=vec4(1.,0.,0.,1.);
      }`,
  });
  scene.overrideMaterial = relief;
  return () => {
    headland.visible = tower.visible;
    port.visible = pier.visible;
    relief.uniforms.tide.value = 1;
    renderer.setRenderTarget(shore);
    renderer.render(scene, plan);
    relief.uniforms.tide.value = 0;
    renderer.setRenderTarget(sunMap);
    renderer.render(scene, light);
    renderer.setRenderTarget(null);
  };
}

export async function makeScene(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const camera = new T.PerspectiveCamera(62, 1, 0.045, 545);
  const scene = new T.Scene();
  const mobile = matchMedia('(pointer:coarse)').matches;
  const size = mobile ? 1536 : 3072;
  const shadow = new T.WebGLRenderTarget(size, size);
  shadow.depthTexture = new T.DepthTexture(size, size);
  shadow.depthTexture.magFilter = shadow.depthTexture.minFilter = T.NearestFilter;
  const loader = new T.TextureLoader();
  const maps = ['panorama', 'pavers', 'wear', 'timber', 'ballast', 'signs', 'minami'];
  const textures = Object.fromEntries(
    await Promise.all(
      maps.map(async (name) => {
        const texture = await loader.loadAsync('./' + (name === 'panorama' ? 'sky' : name) + '.webp');
        texture.anisotropy = Math.min(mobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
        if (name !== 'signs' && name !== 'minami') texture.wrapS = texture.wrapT = T.RepeatWrapping;
        return [name, texture];
      }),
    ),
  );
  const { u, solid, sky, sea, stationSurface, reflectedSurface, body, glass, refraction } = materials(
    textures,
    shadow,
  );
  const lens = optics(renderer, camera, mobile, u, refraction);
  u.height = { value: 1 };
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), sky);
  bg.frustumCulled = false;
  bg.renderOrder = 8;
  scene.add(bg);
  const water = new T.Mesh(new T.PlaneGeometry(746, 746, mobile ? 76 : 137, mobile ? 88 : 149), sea);
  water.rotation.x = -Math.PI * 0.5;
  water.position.y = datum;
  water.renderOrder = 1;
  scene.add(water);
  const lightCamera = new T.OrthographicCamera(-28, 28, 12, -12, 1, 170);
  lightCamera.position.copy(sunDirection).multiplyScalar(82);
  lightCamera.position.y += 1;
  lightCamera.lookAt(0, 1, 0);
  const lightOrigin = lightCamera.position.z;
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
  const casters = new T.Scene();
  const lamps = lights(u);
  function build(create, group, sector) {
    const part = new Batch();
    create(part, group.add);
    const mesh = sector ? part.sectors(solid, ...sector) : part.mesh(solid);
    scene.add(mesh);
    return mesh;
  }
  const foliage = new Batch();
  const hills = build((b) => highlands(b, foliage, mobile), lamps, [155, 135]);
  hills.renderOrder = 5;
  const shore = build((b, g) => inlet(b, foliage, g), lamps, [97, 86]);
  shore.renderOrder = 2;
  const forestCut = new Batch();
  const ridge = build((b) => cuttings(b, forestCut), lamps);
  ridge.add(forestCut.mesh(solid));
  const otherRidge = ridge.clone();
  otherRidge.position.z = -routeLength;
  scene.add(otherRidge);
  const forest = foliage.sectors(solid, 126, 91);
  forest.renderOrder = 3;
  scene.add(forest);
  const beacon = new Batch(),
    flash = lights(u);
  const coast = build((b, g) => seaside(b, g, beacon, flash.add), lamps, [63, 47]);
  const tower = beacon.mesh(solid),
    lantern = flash.finish();
  scene.add(tower, lantern);
  const pierGlow = lights(u);
  const pier = build(harbour, pierGlow),
    arcade = build(portStation, lamps);
  const pierLights = pierGlow.finish();
  scene.add(pierLights);
  const ferris = wheel(solid);
  scene.add(ferris.mesh);
  const route = build(connectingLine, lamps, [71, 113]);
  const previous = route.clone();
  previous.position.z = -routeLength;
  scene.add(previous);
  const gates = [new Batch(), new Batch()],
    displayGlass = new Batch();
  const quay = build((b, g) => station(b, g, gates, displayGlass), lamps),
    headlights = lights(u);
  quay.material = stationSurface;
  scene.add(displayGlass.mesh(glass));
  const windows = new Batch(),
    shell = new Batch();
  const leaves = [-1, 1].map((dir) => ({ dir, solid: new Batch(), glass: new Batch() }));
  train(shell, headlights.add, windows, leaves);
  const cars = shell.mesh(body);
  const glazing = windows.mesh(glass);
  glazing.layers.enable(1);
  cars.add(glazing);
  const blades = wiperRig(body);
  cars.add(...blades);
  scene.add(cars);
  const beams = headlights.finish();
  cars.add(beams);
  const silhouette = new T.Mesh(cars.geometry, depth);
  casters.add(new T.Mesh(quay.geometry, depth), silhouette);
  const fly = gulls(scene, solid);
  const sparks = festival(u);
  const gleams = lamps.finish();
  scene.add(gleams, sparks.mesh);
  // Mirror the shores, boats and skyline about the mean waterline. The
  // submerged parts of the meshes are clipped only in this reflection.
  const mirror = new T.PerspectiveCamera();
  const reflected = new T.Scene();
  const reflectedFestival = sparks.mesh.clone();
  const mirrorLights = pierLights.clone();
  reflected.add(mirrorLights);
  const mirrorLantern = lantern.clone(),
    mirrorPier = pier.clone(),
    mirrorBeacon = tower.clone();
  reflected.add(bg.clone(), coast.clone(), reflectedFestival, mirrorPier, mirrorBeacon, ferris.mirror);
  const banks = [hills, shore, forest];
  const sides = [ridge, otherRidge];
  const reflectedRidges = sides.map((part) => part.clone());
  const reflectedRoad = [route.clone(), previous.clone()];
  reflected.add(
    ...banks.map((part) => part.clone()),
    ...reflectedRidges,
    ...reflectedRoad,
    gleams.clone(),
    mirrorLantern,
  );
  const shadowPort = new T.Mesh(arcade.geometry, depth);
  casters.add(shadowPort);
  function floatBoat(mesh, copy, x, z, yaw, halfLength, halfBeam, time, trim = 0) {
    const { height, pitch, roll } = waterline(x, z, yaw, halfLength, halfBeam, time);
    mesh.position.set(x, datum + height, z);
    mesh.rotation.set(trim + pitch, yaw, roll, 'YXZ');
    copy.position.copy(mesh.position);
    copy.quaternion.copy(mesh.quaternion);
  }
  const moorings = new T.Matrix4();
  u.moorings = { value: moorings };
  const boats = sailboats().map(({ x, z, heading, geometry, scale }, i) => {
    const mesh = geometry.mesh(solid),
      copy = mesh.clone();
    scene.add(mesh);
    reflected.add(copy);
    const column = i * 4;
    moorings.elements[column] = x;
    moorings.elements[column + 1] = z;
    moorings.elements[column + 3] = scale;
    return (time) => {
      const phase = time * 1.35 + 0.32 * x + 0.62 * z;
      const yaw = heading + 0.033 * Math.sin(0.28 * phase);
      moorings.elements[column + 2] = yaw;
      floatBoat(mesh, copy, x, z, yaw, scale * 2.39, scale * 0.59, time);
    };
  });
  const trawler = build(fishingBoat, lamps);
  const double = trawler.clone();
  reflected.add(double);
  boats.push((time) => {
    const { x, z, angle, yaw } = course(time);
    u.launch.value.set(x, z, angle);
    floatBoat(trawler, double, x, z, yaw, 2.93, 0.882, time, -0.024);
  });
  const target = new T.WebGLRenderTarget(1, 1);
  u.reflection = { value: target.texture };
  u.resolution = { value: new T.Vector3() };
  // The train sees the platform in its side windows and the opposite end
  // of the line in the windscreen. The paving reflects the canopy and train.
  const sideCamera = new T.PerspectiveCamera(),
    noseCamera = new T.PerspectiveCamera();
  const platform = new T.Scene();
  const glassPort = arcade.clone(),
    wetPort = new T.Mesh(arcade.geometry, reflectedSurface);
  platform.add(bg.clone(), coast.clone(), new T.Mesh(quay.geometry, solid), glassPort);
  const standing = new T.Scene();
  const reflectedCars = new T.Mesh(cars.geometry, reflectedSurface);
  // Clip everything below the tiles, including the underside of the embankment.
  // Otherwise the camera in the ground would see concrete in every puddle.
  const wetCoast = coast.clone();
  for (const part of wetCoast.children) part.material = reflectedSurface;
  standing.add(bg.clone(), wetCoast, new T.Mesh(quay.geometry, reflectedSurface), reflectedCars, wetPort);
  reflectedCars.add(new T.Mesh(glazing.geometry, reflectedSurface));
  const sliders = leaves.map(({ dir, solid, glass: panes }) => {
    const mesh = solid.mesh(body),
      caster = new T.Mesh(mesh.geometry, depth),
      copy = new T.Mesh(mesh.geometry, reflectedSurface);
    const pane = panes.mesh(glass);
    pane.layers.enable(1);
    mesh.add(pane);
    copy.add(new T.Mesh(pane.geometry, reflectedSurface));
    cars.add(mesh);
    silhouette.add(caster);
    reflectedCars.add(copy);
    return { dir, parts: [mesh, caster, copy] };
  });
  const movingGates = gates.map((b, i) => {
    const gate = b.mesh(solid),
      caster = new T.Mesh(gate.geometry, depth);
    scene.add(gate);
    casters.add(caster);
    const copy = new T.Mesh(gate.geometry, reflectedSurface);
    standing.add(copy);
    const mirror = gate.clone();
    platform.add(mirror);
    return { dir: i === 0 ? -1 : 1, parts: [gate, caster, copy, mirror] };
  });
  const street = new T.WebGLRenderTarget(1, 1),
    puddle = new T.WebGLRenderTarget(1, 1);
  const forward = new T.WebGLRenderTarget(1, 1);
  u.windshieldImage.value = forward.texture;
  u.platformImage.value = street.texture;
  u.wetImage.value = puddle.texture;
  u.trainLength = { value: trainLength };
  // Two light-weight mirror views face back into the saloon. Reuse the
  // exterior glass targets: the visitor can only be on one side at a time.
  const saloon = new T.Scene(),
    lining = new T.Mesh(cars.geometry, solid);
  saloon.add(lining);
  const people = crowd(u, scene, casters, standing, platform, saloon);
  const drops = downpour(u, mobile);
  scene.add(drops);
  let oldShadow, oldReflection, oldWater, oldAboard;
  let oldZ = null,
    oldSlide = null;
  let previousPose = [],
    previousSky,
    previousTrain,
    previousOpening,
    previousWave;
  const ratioMirror = mobile ? 0.26 : 0.4;
  function resize(scale = 1) {
    previousPose = [];
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const pixels = mobile ? 1250000 : 2500000;
    const ratio = Math.min(devicePixelRatio, 1.8, Math.sqrt(pixels / width / height)) * scale;
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    camera.aspect = width / height;
    u.height.value = canvas.height;
    u.resolution.value.set(canvas.width, canvas.height, 0);
    target.setSize(Math.ceil(canvas.width * 0.45), Math.ceil(canvas.height * 0.45));
    puddle.setSize(Math.ceil(canvas.width * ratioMirror), Math.ceil(canvas.height * ratioMirror));
    lens.resize(canvas.width, canvas.height);
  }
  resize();
  const home = [tower, lantern, mirrorBeacon, mirrorLantern],
    port = [
      pier,
      pierLights,
      mirrorLights,
      arcade,
      mirrorPier,
      ferris.mesh,
      ferris.mirror,
      shadowPort,
      glassPort,
      wetPort,
    ];
  const bake = coastMaps(
    renderer,
    u,
    [coast, hills, shore, ridge, otherRidge, route, previous],
    tower,
    pier,
    mobile,
  );
  let stationIndex = -1;
  function draw(view, time, night, bob = 0, rain = 0, still = false) {
    const { z, speed } = timetable(time);
    const aboard = inTrain(view),
      local = view.station || 0;
    if (local !== stationIndex) {
      stationIndex = local;
      for (const mesh of home) mesh.visible = local === 0;
      for (const mesh of port) mesh.visible = local === 1;
      bake();
      u.signs.value = local ? textures.minami : textures.signs;
      previousPose = [];
      oldShadow = undefined;
    }
    const turn = phase(time);
    const origin = turn < 2.1 || turn >= 41 ? 1 - local : local;
    u.carSigns.value = origin ? textures.minami : textures.signs;
    const changeMirrors = !previousPose.length || Boolean(u.inside.value) !== aboard;
    u.inside.value = aboard ? 1 : 0;
    u.speed.value = speed / 15;
    u.swing.value = still ? 0 : strap(time);
    const bore = (u.bore.value = aboard ? tunnel(time, view.z) : 0);
    const roll = aboard && !still ? speed / 15 : 0;
    const lateral = 0.015 * Math.sin(2.23 * time) + 0.0041 * Math.sin(time * 8.859);
    const eye = lookout(view, time);
    camera.position.set(
      eye.x + roll * lateral,
      eye.height + floorHeight(view.x) + bob + roll * 0.005 * Math.cos(time * 7.9),
      eye.z,
    );
    camera.rotation.set(view.pitch, view.yaw, roll * 0.0031 * Math.sin(time * 2.23), 'YXZ');
    const lift = floorHeight(view.x) / 0.14;
    const regular = view.fov + (75 - view.fov) * 0.54 * lift;
    const close = Math.max(26, regular * 0.568);
    const focus = aboard ? view.focus || 0 : 0;
    camera.fov = Math.min(
      96,
      regular + (close - regular) * focus + Math.max(0, 1.16 - camera.aspect) * (37 - 14 * focus),
    );
    water.position.z = view.z;
    route.visible = view.z > -36;
    previous.visible = view.z < 36;
    for (const [i, part] of sides.entries()) {
      const shown = i === 0 ? view.z > -49 : view.z < 49;
      part.visible = reflectedRidges[i].visible = shown;
      reflectedRoad[i].visible = i === 0 ? view.z > 37 : view.z < -37;
    }
    if (local) ferris.rotate(time);
    camera.updateProjectionMatrix();
    u.trainZ.value = cars.position.z = silhouette.position.z = z;
    u.time.value = time;
    u.harbour.value = local;
    u.night.value = night;
    u.rain.value = rain;
    u.sweep.value = wipe(time, rain);
    for (const blade of blades) blade.rotation.z = u.sweep.value;
    drops.visible = rain > 0.002 && bore < 0.996;
    const footsteps = people.update(time, view);
    fly(time);
    for (const rock of boats) rock(time);
    sparks.update(time, night * (1 - rain));
    const slide = opening(time);
    u.slide.value = slide;
    for (const { dir, parts } of movingGates) for (const obj of parts) obj.position.z = dir * 0.867 * slide;
    for (const { dir, parts } of sliders)
      for (const obj of parts) {
        obj.position.z = dir * 0.685 * slide;
        obj.position.x = 0.102 * Math.min(1, slide * 9);
      }
    const motion = Math.floor(time * (mobile ? 14 : 24));
    if (
      bore < 0.995 &&
      night < 0.995 &&
      rain < 0.995 &&
      (oldZ !== z || oldSlide !== slide || oldShadow !== motion || oldAboard !== aboard)
    ) {
      oldShadow = motion;
      oldAboard = aboard;
      oldSlide = slide;
      // Move the shadow frustum with the carriage, not with the head of
      // the visitor. The projected texels stay fixed on moving handrails.
      lightCamera.position.z = lightOrigin + (aboard ? z - trainLength * 0.5 : 0);
      lightCamera.updateMatrixWorld();
      u.lightVP.value.multiplyMatrices(lightCamera.projectionMatrix, lightCamera.matrixWorldInverse);
      renderer.setRenderTarget(shadow);
      renderer.render(casters, lightCamera);
      renderer.setRenderTarget(null);
      oldZ = z;
    }
    // The water shader still animates its surface every frame.
    const pose = [eye.x, eye.z, camera.position.y, view.pitch, view.yaw, camera.fov, night, rain, aboard];
    const moved = pose.some((v, i) => v !== previousPose[i]);
    previousPose = pose;
    const drift = Math.floor(time);
    const skyChanged = previousSky !== drift;
    previousSky = drift;
    const changed = moved || skyChanged;
    const platformChanged =
      changed || slide !== previousOpening || z !== previousTrain || motion !== oldReflection;
    oldReflection = motion;
    previousOpening = slide;
    previousTrain = z;
    // Ripples diffuse the reflection. The boats' gentle roll needs only
    // twelve updates a second in this low-resolution buffer.
    const wave = Math.floor(time * 12);
    const refreshWater =
      bore < 0.99 && (changed || wave !== previousWave || (night > 0.001 && motion !== oldWater));
    previousWave = wave;
    if (platformChanged || refreshWater) {
      mirror.copy(camera);
      mirror.rotation.set(-view.pitch, view.yaw, 0, 'YXZ');
    }
    if (refreshWater) {
      mirror.position.y = 2 * datum - camera.position.y;
      reflectedFestival.visible = sparks.mesh.visible;
      u.height.value = target.height;
      renderer.setRenderTarget(target);
      oldWater = motion;
      u.seaMirror.value = 1;
      renderer.render(reflected, mirror);
      u.seaMirror.value = 0;
      u.height.value = canvas.height;
    }
    // Static frames reuse the glazing and wet-pavement buffers. The buffers
    // are invalidated together as a passing train moves the shadows.
    // No floor can be seen through the closed, sea-facing side of the car.
    const facingSea = aboard && eye.focus > 0.5 && Math.sin(view.yaw) > 0.84 && camera.aspect < 1.98;
    // At the window the reflected interior can fill the whole viewport.
    // Reuse the two side targets instead of allocating more full-size ones.
    if (changeMirrors) {
      const scale = aboard ? (mobile ? 0.47 : 0.74) : ratioMirror;
      street.setSize(Math.ceil(canvas.width * scale), Math.ceil(canvas.height * scale));
      const frontScale = aboard ? scale : scale * 0.79;
      forward.setSize(Math.ceil(canvas.width * frontScale), Math.ceil(canvas.height * frontScale));
    }
    if (platformChanged && !facingSea && Math.abs(view.z) < 79) {
      mirror.position.y = -camera.position.y;
      reflectedCars.position.z = z;
      renderer.setRenderTarget(puddle);
      renderer.render(standing, mirror);
      if (!aboard && z > -84 && z < 84 + trainLength) {
        sideCamera.copy(camera);
        sideCamera.position.x = -0.431 - camera.position.x;
        sideCamera.rotation.set(view.pitch, -view.yaw, 0, 'YXZ');
        renderer.setRenderTarget(street);
        renderer.render(platform, sideCamera);
        // The cab and rear windscreens are perpendicular to the side windows.
        // A single extra mirror suffices because only one end can face us.
        const end = view.z > z ? z + 0.154 : view.z < z - trainLength ? z - trainLength - 0.154 : null;
        if (end !== null && Math.abs(end - view.z) < 26) {
          noseCamera.copy(camera);
          noseCamera.position.z = 2 * end - view.z;
          noseCamera.rotation.set(view.pitch, Math.PI - view.yaw, 0, 'YXZ');
          renderer.setRenderTarget(forward);
          renderer.render(platform, noseCamera);
        }
      }
    }
    if (aboard && platformChanged) {
      lining.position.z = z;
      const side = -Math.sin(view.yaw);
      // The near leaf and wall are clipped at the plane of the glazing.
      // No transparent meshes are present in this pass.
      for (const k of [-1, 1]) {
        if (side * k < -0.89) continue;
        u.mirrorSign.value = k;
        sideCamera.copy(camera);
        const plane = -1.67 + k * 1.404;
        sideCamera.position.x = 2 * plane - camera.position.x;
        sideCamera.rotation.set(view.pitch, -view.yaw, -camera.rotation.z, 'YXZ');
        renderer.setRenderTarget(k > 0 ? street : forward);
        renderer.render(saloon, sideCamera);
      }
      u.mirrorSign.value = 0;
    }
    lens.render(scene);
    return { speed, z, slide, footsteps, aboard, bore };
  }
  return {
    resize,
    draw,
    neighbours: people.neighbours,
    get lastTrain() {
      return u.trainZ.value;
    },
  };
}
