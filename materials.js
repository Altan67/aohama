import { common, skyFragment, terrain, seaVertex, seaFragment } from './atmosphere.js';
import { groveMap } from './grove.js';
import * as T from './three.js';
import { random } from './geometry.js';

// The red channel is white noise. G and B store seamless filtered turbulence,
// so the mobile shaders only have to look it up, even for the clouds.
function noiseMap() {
  const rng = random(33),
    n = 512,
    pixels = new Uint8Array(n * n * 4);
  const fields = [8, 16, 32, 64, 128, 256, 512].map((size) => {
    const v = Float32Array.from({ length: size * size }, rng);
    const get = (x, y) => v[(y % size) * size + (x % size)];
    const s = (t) => t * t * (3 - 2 * t);
    return (u, w) => {
      const x = Math.floor((u *= size)),
        y = Math.floor((w *= size)),
        a = s(u - x),
        b = s(w - y);
      return (
        (get(x, y) * (1 - a) + get(x + 1, y) * a) * (1 - b) +
        (get(x, y + 1) * (1 - a) + get(x + 1, y + 1) * a) * b
      );
    };
  });
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let f = 0,
        h = 0;
      for (let i = 0; i < fields.length; i++) {
        const v = fields[i](x / n, y / n);
        f += v * 0.49 * Math.pow(0.52, i);
        h += v * (0.07 + 0.024 * i);
      }
      const idx = 4 * (y * n + x);
      pixels[idx] = rng() * 255;
      pixels[idx + 1] = f * 255;
      pixels[idx + 2] = h * 255;
      pixels[idx + 3] = 255;
    }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

// A cluster of twigs is drawn once at startup. The cutouts overlap in
// different planes, so that each tree has a different silhouette as we walk.
function foliageMap() {
  const rng = random(33);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d', { willReadFrequently: true });
  function leaf(x, y, angle, reach) {
    g.beginPath();
    g.ellipse(x, y, reach, reach * (0.32 + rng() * 0.26), angle, 0, Math.PI * 2);
    const value = Math.round(64 + rng() * 134 + (1 - y / 512) * 57);
    g.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
    g.fill();
  }
  function twig(x, y, angle, len, level) {
    const u = x + len * Math.sin(angle),
      v = y - len * Math.cos(angle);
    g.strokeStyle = '#4b4336';
    g.lineWidth = 0.6 + level * 0.93;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
    if (level > 0)
      for (let k = -1; k <= 1; k++) {
        twig(
          u,
          v,
          angle + k * (0.46 + rng() * 0.62) + (rng() - 0.5) * 0.51,
          len * (0.64 + rng() * 0.18),
          level - 1,
        );
      }
    if (level <= 2)
      for (let i = 0; i < 14; i++) {
        const delta = (rng() - 0.5) * 50;
        const t = rng() * 1.34;
        leaf(
          x + (u - x) * t + delta,
          y + (v - y) * t + (rng() - 0.5) * 38,
          angle + Math.sign(delta) * rng() * 1.16,
          4 + rng() * 9,
        );
      }
  }
  for (const a of [-0.79, 0.02, 0.72]) twig(256, 502, a, a === 0.02 ? 126 : 96, 4);
  const map = new T.DataTexture(g.getImageData(0, 0, 512, 512).data, 512, 512);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

// The same direction drives the image of the sky, specular highlights,
// directional depth pass and glare in the lens.
export const sunDirection = new T.Vector3(-0.603, 0.235, -0.762).normalize();

const solidVertex = `
  attribute vec3 paint;
  attribute vec2 finish;
  uniform float swing, time;
  varying vec3 world, norm, tint, local;
  varying vec2 kind, atlas;
  void main(){
    vec4 vertex=vec4(position,1.);
    #ifdef USE_INSTANCING
      vertex=instanceMatrix*vertex;
    #endif
    if(finish.x==24.){
      // A hanging grip turns about its clamp, not its bounding centre.
      float h=2.103-vertex.y;
      vertex.z-=sin(swing)*h;
      vertex.y+=h*(1.-cos(swing));
    }
    vec4 p=modelMatrix*vertex;
    if(finish.x==27. || finish.x==7.) {
      float tip=finish.x==27.?float((gl_VertexID/2)%2):1.-uv.y;
      float breeze=sin(time*1.894+.372*p.z+.6*p.x)+.33*sin(time*3.1+p.y);
      p.x+=.057*breeze*tip;
      p.z+=.043*breeze*tip;
    }
    world=p.xyz;
    local=position;
    norm=mat3(modelMatrix)*normal;
    tint=paint;kind=finish;atlas=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;

const solidFragment =
  common +
  `
  varying vec3 world, norm, tint, local;
  varying vec2 kind, atlas;
  uniform sampler2D signs, shade, pavers, ballast, timber, wear, foliage;
  uniform sampler2D platformImage, windshieldImage, wetImage;
  uniform mat4 lightVP;
  uniform float trainZ, trainLength, mapPixel, sweep, slide, bore, inside, speed, mirrorSign;
  uniform sampler2D carSigns,adverts;
  ${terrain}
  float occlusion(){
    vec3 p=(lightVP*vec4(world+norm*.017,1.)).xyz*.5+.5;
    if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 1.;
    vec2 cell=p.xy/mapPixel-.5;
    vec2 t=fract(cell),q=(floor(cell)+.5)*mapPixel;
    vec2 stepX=vec2(mapPixel,0.),stepY=stepX.yx;
    float h=p.z-.00029;
    return mix(mix(step(h,texture2D(shade,q).r),step(h,texture2D(shade,q+stepX).r),t.x),
               mix(step(h,texture2D(shade,q+stepY).r),step(h,texture2D(shade,q+stepX+stepY).r),t.x),t.y);
  }
  float lamp(vec3 delta){return 1./(1.+dot(delta,delta));}
  float repeatZ(float z,float spacing){return mod(z+.5*spacing,spacing)-.5*spacing;}
  vec3 brushed(vec3 n,vec2 slope){
    return normalize(n+(abs(n.y)>.65 ? vec3(slope.x,0.,slope.y) :
                      abs(n.z)>.65 ? vec3(slope,0.) : vec3(0.,slope.y,slope.x)));
  }
  // The G channel stores the diffuse value. R and B encode two components
  // of the normal, keeping the surface detail in a single texture fetch.
  vec2 tangent(vec3 texel){return (texel.rb-vec2(.502))*2.;}
  // Each pair of rings propagates from a fixed impact in world space.
  // Their phase is independent of the camera and of the frame rate.
  vec2 impact(vec2 p,float tick) {
    vec2 grid=floor(p);
    vec3 drop=texture2D(noiseMap,(grid+.5)/512.,-8.).rgb;
    float age=fract(tick+drop.r);
    vec2 offset=fract(p)-clamp(drop.gb,vec2(.36),vec2(.64));
    float d=length(offset);
    float wave=d-.34*age;
    float envelope=exp(-abs(wave)*35.)*(1.-age);
    return offset*inversesqrt(dot(offset,offset)+.002)*sin(wave*145.)*envelope;
  }
  // Condensation beads and rivulets in the material's own coordinates.
  vec3 droplets(vec2 p,float t){
    vec2 q=p*vec2(48.,30.);
    float drift=t*.365;
    q.y+=drift;
    vec2 cell=floor(q);
    vec3 seed=texture2D(noiseMap,(cell+.5)/512.,-8.).rgb;
    vec2 v=fract(q)-clamp(seed.gb,vec2(.24),vec2(.76));
    v.y*=1.24;
    float rsq=dot(v,v);
    float mask=1.-smoothstep(.007,.03,rsq);
    mask*=smoothstep(.26,.65,seed.r);
    return vec3(v*mask*7.,mask);
  }
  float hand(vec2 pos,float a,float reach,float width){
    vec2 dir=vec2(sin(a),cos(a));
    float d=length(pos-dir*clamp(dot(pos,dir),-14.,reach));
    return 1.-smoothstep(width-1.,width+1.,d);
  }
  void main(){
    // Measure the texture footprint before any discard or material branch.
    // Implicit gradients can flicker at the thin edges of a lit sign.
    vec2 atlasDx=dFdx(atlas),atlasDy=dFdy(atlas);
    if(seaMirror>.5 && world.y< -4.64)discard;
    if(mirrorSign*(local.x+1.67)>1.315)discard;
    #ifdef MIRROR_FLOOR
      if(world.y<.025)discard;
    #endif
    vec3 d=world-cameraPosition;
    float dist=length(d);
    vec3 ray=normalize(d);
    vec3 n=normalize(norm);
    int m=int(kind.x+.5);
    if(m==27){gl_FragColor=vec4(vegetation(world,ray,dist),1.);return;}
    if(m==8 || m==25 || m==26){gl_FragColor=vec4(geology(m,world,n,ray,dist),1.);return;}
    float selfLight=kind.y;
    vec3 base=tint;
    vec2 st=abs(n.y)>.65?local.xz:vec2(abs(n.z)>.66?local.x:local.z,local.y);
    vec3 ageing=texture2D(wear,st*vec2(.334,.33)).rgb;
    float grime=ageing.g-.343;
    float spec=.021, gloss=48., ao=1., wet=0.;
    float fade=1.-smoothstep(8.,27.,dist);
    float isFloor=step(.93,n.y)*(1.-step(.019,abs(world.y)));
    float edgeDist=min(min(world.x-.79,5.48-world.x),min(25.-world.z,world.z+27.));
    float exposed=1.-smoothstep(-.1,1.396,edgeDist);
    if(m==7){
      vec4 leaves=texture2D(foliage,atlas,-.28);
      if(leaves.a<.42) discard;
      base*=leaves.r*1.637;
      n=normalize(vec3(n.x,.57,n.z));
    }else if(atlas.x>=0.){
      vec2 uv=atlas;
      // Two departure boards share the same face and follow the time switch.
      if(m==15 && night>.5){
        vec2 pixel=vec2(uv.x,1.-uv.y)*vec2(2048.,3072.);
        vec2 scale=vec2(792./1008.,390./371.);
        vec2 alt=vec2(0.,488.)+(pixel-vec2(1036.,2048.))*scale;
        atlasDx*=scale;
        atlasDy*=scale;
        uv=vec2(alt.x/2048.,1.-alt.y/3072.);
      }
      #ifdef TRAIN
        if(m==23)base*=textureGrad(carSigns,uv,atlasDx,atlasDy).rgb;
        else base*=textureGrad(adverts,uv,atlasDx,atlasDy).rgb;
      #else
        base*=textureGrad(signs,uv,atlasDx,atlasDy).rgb;
      #endif
      if(m==16){
        vec2 p=uv*vec2(2048.,3072.)-vec2(1796.,2389.);
        float minutes=mix(402.,495.,night);
        float mask=max(hand(p,minutes*.104719755,146.,5.),hand(p,minutes*.008726646,91.,7.));
        base=mix(base,vec3(.09,.105,.112),mask);
        if(length(p)<11.)base=vec3(.73,.137,.04);
      }
      if(isFloor>.5){
        float scuff=smoothstep(.135,.314,ageing.g);
        base*=.69+.38*scuff;
        if(ageing.g<.144)discard;
      }else{
        base*=1.+grime*.36;
        spec=.13;
      }
    }else if(m==1 || m==2 || m==10){
      vec3 slab=texture2D(pavers,(st-vec2(1.16,0.))*.318).rgb;
      vec2 slope=tangent(slab);
      vec2 uv=st/(m==1?.525:m==2?.3:.5);
      if(m==1)uv.x-=1.16/.525;
      if(m==2)uv.x-=.495/.3;
      vec2 edge=min(fract(uv),1.-fract(uv));
      float joint=min(edge.x,edge.y);
      if(m==1 && isFloor>.5){
        float variety=texture2D(noiseMap,(floor(uv)+.5)/512.,-9.).r;
        base*=clamp(slab.g*2.35,.24,1.53)*(.947+.107*variety);
        base*=1.+grime*.924;
        float pix=max(fwidth(uv.x),fwidth(uv.y));
        float width=clamp(pix*.39,.002,.038);
        float nearTile=1.-smoothstep(.013,.083,pix);
        float bevel=smoothstep(.001,.009,joint)*(1.-smoothstep(.009,.021+width,joint));
        float seam=1.-smoothstep(.0,.009+width,joint);
        base*=1.-.46*fade*seam*(.31+.69*nearTile);
        slope+=sign(.5-fract(uv))*step(edge,vec2(joint+.0001))*.28*bevel*fade*nearTile;
        // A damp strip reaches in from each open edge of the canopy.
        float puddle=texture2D(noiseMap,st*vec2(.085,.061)).g+.246*grime;
        float runoff=texture2D(noiseMap,st.yx*vec2(.179,.067)).b-.5;
        float level=puddle+.282*runoff+.05*variety+.146*exposed;
        float fill=smoothstep(.59,.626,level+rain*.131);
        wet=.069+fill*.463+smoothstep(.412,.611,level)*.119+rain*(.204+.117*exposed);
        wet*=1.-.42*seam;
        base*=1.-.203*wet;
        vec2 perturbation=slope*(.61-.37*fill);
        if(rain>.001 && exposed>.03 && dist<14.){
          vec2 ripple=impact(st*2.76,time*1.72)+impact(st.yx*4.29,time*2.59).yx;
          perturbation+=rain*exposed*fade*ripple*.72;
        }
        n=brushed(n,perturbation);
        spec=.33+wet*.93;
        gloss=41.+175.*wet;
      }else if(m==2){
        // A short parallax offset reveals the raised edge of each stud
        // from the side. Fade the pattern before it becomes sub-pixel.
        vec2 v=uv*5.;
        float spread=clamp(max(fwidth(v.x),fwidth(v.y)),.009,.35);
        float apparent=1.-smoothstep(.113,.348,spread);
        vec2 disk=fract(v)-.5;
        vec2 shift=ray.xz/max(.39,-ray.y)*.083;
        vec2 upper=disk-shift;
        float cap=1.-smoothstep(.141-spread*.45,.174+spread*.45,length(upper));
        float profile=length(disk-shift*cap*.63);
        float rim=smoothstep(.096,.179,profile)*(1.-smoothstep(.187,.252,profile));
        n=brushed(n,disk*rim*3.1*apparent+tangent(ageing)*.55);
        base*=.853+grime*1.25;
        float shadow=1.-smoothstep(.14,.253,length(disk+sun.xz*.115));
        base*=1.-.23*fade*(1.-smoothstep(.004,.027,joint))+apparent*(cap*.127-.167*rim-.39*shadow*(1.-cap));
        spec=.52+rain*.324;gloss=78.;wet=.087+.312*rain;
        base*=1.-.195*rain;
      }else{
        base*=.93+grime*1.23;
        n=brushed(n,tangent(ageing)*.71);
        base*=1.-fade*.36*(1.-smoothstep(.001,.009,joint));
      }
    }else if(m==3){
      vec3 stones=texture2D(ballast,st*.329).rgb;
      base*=clamp(stones.g*3.28,.19,1.9);
      n=brushed(n,tangent(stones)*1.34);
      base*=1.-rain*.31;spec=.229+.413*rain;
      ao*=.53+.47*smoothstep(.01,.29,abs(repeatZ(world.z,.695)));
      ao*=.68+.32*smoothstep(.05,.4,min(abs(world.x+1.05),abs(world.x+2.29)));
    }else if(m==4){
      vec3 wood=texture2D(timber,world.y<0.?st*vec2(.32,.68):vec2(local.z,(n.y>.5?local.x:local.y)*.87)*.736).rgb;
      base*=.288+wood.g*1.742;
      n=brushed(n,tangent(wood)*.81);
      spec=.16;
    }else if(m==6 || m==13 || m==14){
      n=brushed(n,tangent(ageing)*(m==13?.08:.235));
      base*=1.+grime*(m==13?.35:.89);
      float streak=texture2D(noiseMap,st*vec2(.747,.048)).b-.5;
      float deposits=1.-smoothstep(.02,.381,world.y);
      base*=1.-deposits*.233+streak*(.253+.196*deposits);
      base*=1.-.15*rain;
      spec=m==14?1.32:.47;
      gloss=m==14?267.:135.;
    }else if(m==22){
      // Teal for a still leaf, amber while the doors are in motion.
      if(slide>.001 && slide<.999){
        float pulse=smoothstep(-.4,.15,cos(time*11.4));
        base=vec3(1.,.352,.027)*(.391+.609*pulse);
        selfLight=1.239;
      }
    }else if(m==21){
      float stripe=world.z*30.;
      float pixel=max(.01,fwidth(stripe));
      float slot=smoothstep(.202-.4*pixel,.239+.4*pixel,abs(fract(stripe)-.5));
      float grate=mix(slot,.43,smoothstep(.4,1.3,pixel));
      float rim=1.-smoothstep(.019,.032,abs(world.x-1.206));
      base*=mix(1.,.112+.81*grate,rim);
      spec=.425;gloss=171.;
    }else if(m==20){
      float dots=texture2D(ballast,st*vec2(.795,1.024)).g;
      base*=.871+dots*.424;
      base*=.63+.37*smoothstep(.57,1.11,1.4-abs(local.x+1.67));
      spec=.16;
    }else if(m==19){
      float pattern=grain(st*vec2(1.17,1.82));
      base*=.691+pattern*.63;
      spec=.025;
    }else if(m==28){
      float tide=smoothstep(-4.4,-3.15,world.y+grime*1.4);
      vec2 p=st*vec2(.79,1.51);
      p.x+=floor(p.y)*.5;
      vec2 tile=fract(p);
      vec2 seam=min(tile,1.-tile);
      float joint=1.-smoothstep(.0,.052,min(seam.x,seam.y));
      float shape=texture2D(noiseMap,(floor(p)+.5)/512.,-8.).r;
      base*=mix(vec3(.244,.312,.234),vec3(.784,.769,.731),tide)*(.77+.379*shape-.37*joint+grime*1.04);
      n=brushed(n,tangent(ageing)*1.44);
    }else if(m==29){
      vec2 q=st*vec2(4.2,3.8);
      vec2 seam=abs(fract(q)-.5);
      float bar=smoothstep(.417,.49,seam.x)+smoothstep(.448,.494,seam.y)*.476;
      float lamp=texture2D(noiseMap,(floor(q*vec2(.47,.25))+.5)/512.,-7.).r;
      base*=mix(1.-bar*.727,.816,smoothstep(.31,.9,fwidth(q.x)))*(.694+lamp*.465);
      selfLight*=.369+.879*night;
    }else if(m==30){
      vec2 tiles=st*vec2(4.68,3.33);
      float bead=sin(tiles.x*6.283);
      float detail=1.-smoothstep(.214,.72,fwidth(tiles.y));
      base*=1.-detail*(.186*bead+.33*step(.91,fract(tiles.y)))+grime;
      n=brushed(n,vec2(cos(tiles.x*6.283),.0)*detail*.376);
      spec=.242;
    }else if(m==9){
      vec3 crag=texture2D(ballast,(world.xz+world.y)*.188).rgb;
      base*=.307+crag.g*2.236;
      base*=.75+.426*texture2D(noiseMap,world.xz*.033).g;
      base*=.62+.38*smoothstep(-4.6,-3.96,world.y);
      n=brushed(n,tangent(crag)*.6);
    }else{
      base*=1.+grime*.72;
      spec=.053;
    }

    float visible=1.;
    float diffuse=max(0.,dot(n,sun));
    if(m==7)diffuse=.15+.53*abs(dot(n,sun));
    if(diffuse>.0 && night<.995 && rain<.995){
      bool town=world.x< -4.9 || world.x>6.04 || abs(world.z)>39.;
      visible=town ? daylight(world,n) : occlusion();
    }
    float sunlit=visible*(1.-night)*(1.-rain)*(1.-bore);
    float facing=sat(1.-abs(dot(n,ray)));
    vec3 r=reflect(ray,n);
    // Ambient sky, warm ground bounce and a grazing key light.
    vec3 sky=mix(vec3(.34,.303,.271),vec3(.69,.722,.766),sat(n.y*.52+.48));
    vec3 ambient=mix(sky,vec3(.161,.221,.319)*(.89+.22*n.y),night);
    ambient=mix(ambient,ambient*vec3(.676,.823,.964),rain);
    vec3 direct=vec3(1.29,.862,.478)*diffuse*sunlit*(1.+.451*max(n.y,0.));
    float lamps=0.;
    if(world.x>-4. && world.x<8. && abs(world.z)<30.){
      float z=repeatZ(world.z-2.,6.);
      lamps+=lamp(vec3(world.x-2.17,world.y-3.62,z*.74))*3.9;
      lamps+=lamp(vec3(world.x-1.,world.y-3.55,z*.66))*1.6;
      float vending=min(abs(world.z-1.3),min(abs(world.z+10.),abs(world.z-14.)));
      lamps+=lamp(vec3(world.x-3.42,world.y-1.19,vending)*1.55)*1.82;
      lamps+=lamp(vec3(world.x-2.4,world.y-3.,world.z-2.32))*.83;
      lamps+=lamp(vec3(world.x,world.y-1.,world.z-trainZ))*.64;
    }
    lamps*=smoothstep(-3.9,.87,world.x)*(1.-smoothstep(4.4,6.,world.x))*(1.-smoothstep(26.,29.,abs(world.z)));
    vec3 pool=vec3(1.,.794,.564)*min(1.21,lamps)*(.076+.857*night+.164*rain*(1.-night));
    float canopy=smoothstep(-.4,2.,world.x)*(1.-smoothstep(4.6,6.,world.x))*(1.-smoothstep(23.,28.,abs(world.z)))*(1.-smoothstep(3.96,4.2,world.y));
    ambient*=1.-canopy*(.364-.051*night);
    if(world.y<.022){
      if(world.x>=0.){
        ao*=.68+.32*smoothstep(.0,.54,abs(world.x-5.22));
        float z=repeatZ(world.z+1.,6.);
        ao*=.39+.61*smoothstep(.18,.73,length(vec2(world.x-3.57,z)));
        ao*=.57+.43*smoothstep(.0,.72,length(max(vec2(0.),abs(vec2(world.x-3.5,repeatZ(world.z+4.,12.)))-vec2(.36,1.34))));
        ao*=.33+.67*smoothstep(.0,.61,length(max(vec2(0.),abs(vec2(world.x-4.,min(abs(world.z-1.3),min(abs(world.z+10.),abs(world.z-14.)))))-vec2(.49,1.1))));
      }else if(world.x>-3.99){
        ao*=.48+.52*smoothstep(-.5,1.1,max(world.z-trainZ,trainZ-trainLength-world.z));
      }
    }
    #ifdef TRAIN
    if(abs(world.x+1.67)<1.342 && world.y>.055 && world.y<2.343 && local.z<-.21 && local.z>-trainLength+.21){
      pool+=vec3(.684,.734,.723)*(.51+.24*night)*(.72+.28*smoothstep(.2,2.1,world.y));
    }
    #endif
    // Light spilling out of the carriage and two forward-facing headlamps.
    if(isFloor>.5){
      float along=smoothstep(-1.,1.,trainZ-world.z)*(1.-smoothstep(trainLength-1.,trainLength+1.,trainZ-world.z));
      float windows=.5+.5*cos((world.z-trainZ)*4.);
      pool+=vec3(.98,.57,.27)*night*along*exp(-world.x*.74)*(.37+.17*windows);
    }
    if(world.y<.55 && world.x<1.6){
      float dZ=world.z-trainZ;
      float beam=max(0.,1.-abs(abs(world.x+1.67)-1.05)/(1.11+.17*abs(dZ)));
      pool+=vec3(1.,.699,.39)*smoothstep(.19,1.7,dZ)*exp(-.118*max(0.,dZ))*beam*(night+.27);
    }
    #ifdef TRAIN
      // Inside the saloon the low sun is sliced up by window mullions.
      // Ceiling tubes still light the car underneath the headland.
      if(abs(world.x+1.67)<1.36&&world.y>.093&&local.z<-.21&&local.z>-trainLength+.21) {
        float bar=abs(repeatZ(local.z-(world.x+3.06)*sun.z/sun.x,1.61));
        float shaft=smoothstep(.058,.16,bar)*(1.-smoothstep(1.81,2.38,world.y));
        direct*=.176+.692*shaft;
        if(world.y<.56)pool+=vec3(.113,.087,.072)*shaft*sunlit;
        ao*=.76+.24*smoothstep(.145,.639,world.y);
        pool+=bore*vec3(.057,.086,.093);
      }
    #endif
    if(abs(mirrorSign)>.5)pool+=vec3(.48,.525,.531);
    ambient*=1.-bore*.875;
    vec3 rgb=base*((ambient+pool)*ao+direct);
    float specular=spec*(1.+facing*facing*2.)*pow(sat(dot(normalize(sun-ray),n)),gloss);
    rgb+=vec3(1.,.79,.477)*sunlit*specular;
    if(m==6 || m==14 || m==13){
      float refl=(m==14?.403:.081)+.214*pow(facing,3.)+rain*.093;

      float sheen=texture2D(noiseMap,st*vec2(.039,.924)).b;
      if(m==14)refl*=.657+sheen*.687;
      vec3 environment=env(r,3.)*(.29+.71*smoothstep(-.22,.39,r.y));
      #ifdef TRAIN
        if(abs(norm.x)>.899&&local.x>-.42&&inside<.5){
          vec2 uv=gl_FragCoord.xy/resolution.xy;
          environment=texture2D(platformImage,vec2(1.-uv.x,uv.y)+tangent(ageing)*.024).rgb;
          refl+=.067;
        }
      #endif
      rgb=mix(rgb,environment,refl*(.52+.48*visible)*(1.-bore*.94));
      if(m==14 && n.y>.93 && world.x>.0 && world.x<.34){
        float specLine=exp(-abs(world.z-trainZ)*.471);
        rgb+=vec3(.764,.579,.321)*(.129+.32*night)*specLine;
      }
    }
    float alpha=1.;
    if(m==18){
      rgb=env(r,0.)*vec3(.69,.85,.96)+glare(r);
      rgb*=.52+.48*smoothstep(-.05,.34,r.y);
      alpha=.063+.36*pow(facing,2.);
    }
    if(m==5||m==11){
      vec3 bead=vec3(0.);
      vec3 reflection=env(r,1.)*(.25+.75*smoothstep(-.16,.39,r.y));
      #ifdef TRAIN
        vec2 uv=gl_FragCoord.xy/resolution.xy;
        uv.x=1.-uv.x;
        uv+=.0015*tangent(ageing);
        if(rain>.001&&m==11&&dist<15.){
          float fadeDrops=(1.-smoothstep(4.,15.,dist))*rain;
          vec2 slip=st+vec2(.0,.071*time);
          bead=droplets(st,0.)+.8*droplets(st*.51,time*.613);
          float drift=texture2D(noiseMap,slip*vec2(2.27,.064)).b-.46;
          bead.xy+=vec2(drift,.01)*.36;
          // Each pass pushes beads towards the outer edge of the wiped fan.
          if(norm.z>.85 && local.z>0. && abs(local.x+1.67)>.42){
            float dx=local.x+1.67-sign(local.x+1.67)*.878;
            vec2 arm=vec2(dx,local.y-1.336);
            float a=atan(-arm.x,arm.y);
            float radius=length(arm);
            float edge=smoothstep(.182,.196,radius)*(1.-smoothstep(.819,.853,radius));
            float zone=(1.-smoothstep(.386,.401,abs(a)))*edge;
            float fresh=1.-smoothstep(.0,.71,abs(sweep-a));
            bead*=1.-zone*(.591+.409*fresh);
            bead.z+=edge*.37*exp(-abs(abs(a)-.407)*247.);
          }
          bead*=fadeDrops;
          uv+=bead.xy*.052;
        }
        if(inside>.5 && m==11 && abs(norm.x)>.86){
          reflection=local.x>-1.67?texture2D(platformImage,uv).rgb:texture2D(windshieldImage,uv).rgb;
        }else if(abs(norm.x)>.86 && local.x>-1.67){
          reflection=texture2D(platformImage,uv).rgb;
        }else if(abs(norm.z)>.86){
          float offset=world.z-cameraPosition.z;
          vec3 front=texture2D(windshieldImage,uv).rgb;
          reflection=mix(front,reflection,smoothstep(16.,25.,abs(offset)));
        }
      #endif
      float fresnel=.14+.74*pow(facing,3.);
      if(m==11){
        rgb=reflection*vec3(.78,.93,.97)+vec3(.006,.017,.024);
        alpha=clamp(.193+fresnel+grime*.21+bead.z*.364,.231,.956);
        rgb+=vec3(.807,.884,.978)*(bead.z*.29+.276*bead.y);
        if(inside>.5)alpha=clamp(.071+night*.113+facing*facing*.507+bore*.29+bead.z*.54,.05,.641);
      }else rgb=mix(rgb,reflection,.51+.37*fresnel);
      rgb+=glare(r)*.75*(1.-inside)*(1.-bore);
    }
    if(selfLight>0.){
      vec3 lit=base*mix(.947,1.136,night);
      if(m==17)lit*=1.124;
      if(m==16||m==15)lit*=.984;
      rgb=mix(rgb,lit,min(1.,selfLight*(.56+.44*night)))+base*max(0.,selfLight-1.);
    }
    #ifdef PAVEMENT
      if(wet>.01){
        vec2 uv=gl_FragCoord.xy/resolution.xy;
        uv.y=1.-uv.y;
        vec2 offset=vec2(n.x,n.z)*vec2(.047,.171);
        vec2 center=clamp(uv+offset,vec2(.005),vec2(.995));
        vec3 mirror=texture2D(wetImage,center).rgb;
        float roughness=(.021-.018*min(wet,1.))*(.46+.54*fade);
        vec2 axis=vec2(.0022,roughness);
        mirror=mirror*.48+.26*(texture2D(wetImage,center+axis).rgb+texture2D(wetImage,center-axis).rgb);
        float fresnel=pow(facing,2.1);
        vec3 shine=max(vec3(0.),mirror-.64);
        rgb=mix(rgb,mirror,wet*(.21+.53*fresnel));
        rgb+=shine*wet*mix(.52,.97,night);
      }
    #endif
    rgb=aerial(rgb,world,ray,dist,1.-bore);
    // Keep individual window and quay lights visible through the salt air.
    if(selfLight>.231 && dist>34.)rgb+=base*night*min(selfLight,1.791)*smoothstep(34.,82.,dist)*.486*(1.-rain*.79);
    gl_FragColor=vec4(rgb,alpha);
  }`;
export function materials(textures, shadow) {
  const u = {
    ...Object.fromEntries(Object.entries(textures).map(([name, value]) => [name, { value }])),
    sun: { value: sunDirection },
    platformImage: { value: null },
    windshieldImage: { value: null },
    wetImage: { value: null },
    noiseMap: { value: noiseMap() },
    foliage: { value: foliageMap() },
    grove: { value: groveMap() },
    seaMirror: { value: 0 },
    harbour: { value: 0 },
    terrainDepth: { value: null },
    terrainVP: { value: new T.Matrix4() },
    launch: { value: new T.Vector3() },
    shoreMask: { value: null },
    time: { value: 0 },
    night: { value: 0 },
    rain: { value: 0 },
    sweep: { value: 0 },
    slide: { value: 0 },
    lightVP: { value: new T.Matrix4() },
    shade: { value: shadow.depthTexture },
    swing: { value: 0 },
    mirrorSign: { value: 0 },
    adverts: { value: textures.signs },
    carSigns: { value: textures.signs },
    speed: { value: 0 },
    inside: { value: 0 },
    bore: { value: 0 },
    trainZ: { value: 0 },
    mapPixel: { value: 1 / shadow.width },
    flash: { value: new T.Vector3() },
  };
  const shader = (vertexShader, fragmentShader, opts = {}) =>
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      ...opts,
    });
  const sky = shader(
    `
    varying vec3 direction;
    void main(){
      direction=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    skyFragment,
    { depthWrite: false },
  );
  const sea = shader(seaVertex, seaFragment);
  const surface = (defines = {}, glass = false) =>
    shader(solidVertex, solidFragment, {
      side: T.DoubleSide,
      defines,
      transparent: glass,
      depthWrite: !glass,
    });
  return {
    u,
    sky,
    sea,
    solid: surface(),
    stationSurface: surface({ PAVEMENT: 1 }),
    reflectedSurface: surface({ MIRROR_FLOOR: 1 }),
    body: surface({ TRAIN: 1 }),
    glass: surface({ TRAIN: 1 }, true),
  };
}
