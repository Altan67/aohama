import { common, skyFragment, terrain, seaVertex, seaFragment } from './atmosphere.js';
import { groveMap } from './grove.js';
import * as T from './three.js';
import { random } from './geometry.js';
import { carPitch, doorCentres, routeLength } from './walk.js';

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

// Project a ray onto the actual sequence of door leaves and three-window
// bays on either car. Both the passenger skin and the car use this mask.
export const glazingLight = `
  float windowOpening(vec2 zy){
    float z=mod(trainZ-zy.x,${carPitch});
    vec3 door=abs(z-vec3(${doorCentres}));
    float edge=min(door.x,min(door.y,door.z));
    float frame=abs(mod(edge-.731,1.60167)-.80083);
    float gap=edge<.731?abs(edge-.346)-.228:frame-.693;
    float jamb=smoothstep(-.037,.048,-gap);
    float sill=1.-smoothstep(.428,.516,abs(zy.y-1.752));
    return jamb*sill;
  }
  float sunlightThroughWindow(vec3 w){
    vec3 pane=w+sun*((-3.074-w.x)/sun.x);
    return windowOpening(pane.zy);
  }
  // Match the service lamps and the green markers on every fourth rib.
  // Both tunnel segments use the same distance from the entrance.
  vec3 tunnelLight(vec3 w){
    float z=mod(w.z,${routeLength}.0)-189.42;
    float rib=floor(z/6.85+.5);
    float along=max(0.,abs(z-rib*6.85)-.755);
    vec3 tint=mod(rib,4.)<.5?vec3(.39,.91,1.):vec3(1.,.543,.178);
    float dy=w.y-2.82;
    float intensity=1./(1.+along*along*1.73+dy*dy*.68);
    return tint*intensity;
  }`;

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

// Reflection and transmission must see the same drops, including on the
// moving door leaves. Positions are in metres in the pane's local frame.
const condensation = `
  vec3 droplets(vec2 p,float t){
    vec2 q=p*vec2(48.,30.);
    q.y+=fract(floor(q.x)*.618034)*3.;
    q.y+=t*.365;
    vec2 cell=floor(q);
    vec3 seed=textureLod(noiseMap,(cell+.5)/512.,0.).rgb;
    vec2 center=fract(seed.gb*vec2(38.27,56.67)+seed.r*vec2(7.87,19.37));
    vec2 v=fract(q)-mix(vec2(.209),vec2(.791),center);
    v.y*=1.06+.29*center.x;
    v.x*=1.+v.y*1.17;
    float rsq=dot(v,v);
    float mask=1.-smoothstep(.001,.006+.033*seed.r*seed.r,rsq);
    mask*=smoothstep(.416,.76,seed.r);
    return vec3(v*mask*7.,mask);
  }
  vec3 runoff(vec2 st){
    // Narrow streams collect beads at different speeds, with intermittent
    // pauses from surface tension. Side windows trail towards the tail.
    float lane=floor(st.x*11.);
    vec3 seed=textureLod(noiseMap,vec2(lane+.5,113.5)/512.,0.).rgb;
    float cycle=time*(.096+seed.g*.128)+seed.r*9.;
    float age=fract(cycle);
    float y=(age+.077*sin(cycle*11.)) * 1.68;
    float tail=st.y-2.481+y;
    float turn=.014*sin(st.y*13.+seed.b*45.)+.004*sin(st.y*32.+seed.g*67.);
    float dx=fract(st.x*11.)-.5+(seed.b-.5)*.51+turn*11.;
    float head=length(vec2(dx,tail*6.));
    float drop=1.-smoothstep(.024,.131,head);
    float trail=(1.-smoothstep(.009,.051,abs(dx)))*smoothstep(0.,.04,tail)*(1.-smoothstep(.04,.51,tail));
    vec3 stream=vec3(dx*(drop*7.+trail*12.),tail*drop*45.,drop+.42*trail);
    return stream*smoothstep(.22,.74,seed.r);
  }
  vec3 glassDrops(vec2 st,float dist){
    vec3 bead=droplets(st,0.)+.85*droplets(st*.627,time*.613);
    float lean=abs(norm.x)*speed*.37;
    vec2 slant=vec2(st.x-(st.y-1.6)*lean,st.y);
    vec3 stream=runoff(slant);
    bead=bead*(1.-.73*stream.z)+stream;
    bead.y-=stream.x*lean;
    // The swept arc shares its angle with the actual wiper linkage.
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
    return bead*(1.-smoothstep(3.,13.,dist))*rain;
  }`;

const refractionFragment = `
  varying vec3 world,norm,local;
  uniform sampler2D noiseMap,opaqueDepth;
  uniform float speed,rain,time,sweep;
  ${condensation}
  void main(){
    vec2 uv=gl_FragCoord.xy/vec2(textureSize(opaqueDepth,0));
    if(gl_FragCoord.z>texture2D(opaqueDepth,uv).r)discard;
    float dist=length(world-cameraPosition);
    if(dist>13.)discard;
    vec2 st=vec2(abs(norm.z)>.66?local.x:local.z,local.y);
    vec3 bead=glassDrops(st,dist);
    vec3 tangent=abs(norm.z)>.66?vec3(1.,0.,0.):vec3(0.,0.,1.);
    vec2 slope=(mat3(viewMatrix)*(tangent*bead.x+vec3(0.,bead.y,0.))).xy;
    gl_FragColor=vec4(.5+.5*slope,clamp(bead.z,0.,1.),1./(13.*gl_FragCoord.w));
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
  ${glazingLight}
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
  // In the reflection direction, find the nearest point of the fluorescent
  // tube. Its projected width varies with roughness and viewing distance.
  float strip(vec3 r,float x,float y,float rough,bool platform){
    float h=y-world.y;
    if(r.y<.017 || h<=0.)return 0.;
    float t=h/r.y;
    vec2 hit=world.xz+t*r.xz;
    float end=platform?max(0.,abs(repeatZ(hit.y-2.,6.))-1.194):
      max(0.,abs(repeatZ(hit.y-trainZ+8.24,16.862))-7.685);
    float width=.064+rough*t;
    vec2 delta=vec2(hit.x-x,end)/width;
    float visible=platform?1.-smoothstep(25.5,28.,abs(hit.y)):
      1.-smoothstep(16.1,16.68,abs(hit.y-trainZ+16.67));
    return visible*exp(-dot(delta,delta))*.096/width;
  }
  vec3 brushed(vec3 n,vec2 slope){
    return normalize(n+(abs(n.y)>.65 ? vec3(slope.x,0.,slope.y) :
                      abs(n.z)>.65 ? vec3(slope,0.) : vec3(0.,slope.y,slope.x)));
  }
  // The G channel stores the diffuse value. R and B encode two components
  // of the normal, keeping the surface detail in a single texture fetch.
  vec2 tangent(vec3 texel){return (texel.rb-vec2(.502))*2.;}
  ${condensation}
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
    }else if(m==31){
      vec2 grain=texture2D(noiseMap,st*vec2(.31,2.1)).gb-.5;
      n=brushed(n,grain*.062);
      base*=.61+.28*grain.x+grime*.36;
      spec=.91;gloss=191.;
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
      #ifdef TRAIN
        visible=occlusion();
      #else
        bool town=world.x< -4.9 || world.x>6.04 || abs(world.z)>39.;
        visible=town ? daylight(world,n) : occlusion();
      #endif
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
      float z=max(0.,abs(repeatZ(world.z-2.,6.))-1.194);
      lamps+=lamp(vec3(world.x-2.56,world.y-3.747,z))*2.45;
      lamps+=lamp(vec3(world.x-1.32,world.y-3.747,z))*2.1;
      lamps+=lamp(vec3(world.x-4.7,world.y-3.747,z))*1.56;
      float vending=min(abs(world.z-1.3),min(abs(world.z+10.),abs(world.z-14.)));
      lamps+=lamp(vec3(world.x-3.42,world.y-1.19,vending)*1.55)*1.82;
      lamps+=lamp(vec3(world.x-2.4,world.y-3.,world.z-2.32))*.83;
      lamps+=lamp(vec3(world.x,world.y-1.,world.z-trainZ))*.64;
    }
    lamps*=smoothstep(-3.9,.87,world.x)*(1.-smoothstep(4.4,6.,world.x))*(1.-smoothstep(26.,29.,abs(world.z)));
    vec3 pool=vec3(1.,.794,.564)*min(1.21,lamps)*(.076+.844*night+.192*rain*(1.-night));
    float canopy=smoothstep(-.4,2.,world.x)*(1.-smoothstep(4.6,6.,world.x))*(1.-smoothstep(23.,28.,abs(world.z)))*(1.-smoothstep(3.96,4.2,world.y));
    ambient*=1.-canopy*(.364-.051*night);
    if(world.x>-.7 && world.x<6. && abs(world.z)<27.){
      float vending=min(abs(world.z-1.3),min(abs(world.z+10.),abs(world.z-14.)));
      vec3 offset=vec3(3.54-world.x,1.21-world.y,vending);
      float spill=lamp(offset*1.35)*(.12+.77*night+.13*rain);
      pool+=mix(vec3(.33,.86,1.),vec3(1.,.27,.063),step(0.,world.z))*spill*(.69+.31*n.x);
      // The unlit backs of the roof beams receive only reflected light.
      pool*=1.-.55*smoothstep(3.3,4.,world.y);
    }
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
    bool saloon=abs(world.x+1.67)<1.36 && world.y>.055 && world.y<2.343 && local.z<-.21 && local.z>-trainLength+.21;
    if(saloon){
      float lateral=abs(world.x+1.67);
      float lampEdge=abs(lateral-.73);
      float shade=1.-smoothstep(.02,.58,lampEdge);
      float ceiling=smoothstep(1.55,2.34,world.y);
      pool*=.31;
      pool+=vec3(.794,.803,.744)*(.39+.28*night)*(.77+.21*n.y+.32*ceiling);
      pool+=ceiling*shade*vec3(.287,.209,.139);
      float bounce=smoothstep(.2,1.23,lateral)*(1.-smoothstep(.91,1.71,world.y));
      pool+=vec3(.018,.138,.109)*bounce;
      ao*=1.-.38*ceiling*smoothstep(.81,1.345,lateral);
      if(m==19){
        float edge=abs(repeatZ(local.z+.822, .552));
        ao*=.79+.21*smoothstep(.001,.036,edge);
        base+=vec3(.014,.064,.057)*pow(facing,2.);
      }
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
      if(saloon) {
        float shaft=sunlightThroughWindow(world);
        direct*=.08+.96*shaft;
        pool+=vec3(.312,.163,.068)*shaft*sunlit;
        ao*=.76+.24*smoothstep(.145,.639,world.y);
        pool+=bore*vec3(.057,.086,.093);
      }
    #endif
    if(abs(mirrorSign)>.5)pool+=vec3(.48,.525,.531);
    if(bore>.001){
      float wall=smoothstep(1.37,2.88,abs(world.x+1.67));
      pool+=tunnelLight(world)*bore*mix(.527,1.987,wall);
    }
    ambient*=1.-bore*.875;
    vec3 rgb=base*((ambient+pool)*ao+direct);
    float specular=spec*(1.+facing*facing*2.)*pow(sat(dot(normalize(sun-ray),n)),gloss);
    rgb+=vec3(1.,.79,.477)*sunlit*specular;
    #ifdef TRAIN
      if(saloon && (m==31 || m==6 || m==20)){
        float rough=m==31?.035:m==6?.085:.173;
        float tube=strip(r,-.94,2.302,rough,false)+strip(r,-2.4,2.302,rough,false);
        if(m==31){
          float side=sign(r.x);
          float t=(1.404-side*(world.x+1.67))/max(.001,abs(r.x));
          float open=windowOpening(world.zy+t*r.zy);
          float skyLight=(1.-night)*(1.-rain*.37)*(1.-bore);
          vec3 cabin=mix(vec3(.037,.081,.083),vec3(.541,.501,.412),smoothstep(.2,2.1,world.y+t*r.y));
          vec3 pane=mix(vec3(.074,.131,.183),vec3(.94,.639,.378),skyLight);
          cabin=mix(cabin,pane,open);
          rgb=mix(rgb,cabin,.69);
          rgb+=vec3(.79,.927,1.)*pow(facing,4.)*.38;
        }
        rgb+=vec3(1.,.865,.627)*tube*(m==31?1.54:m==6?.615:.394);
      }
    #endif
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
      if(world.x>-.53 && world.x<5.47 && dist<24. && abs(world.z)<29.){
        float rough=m==13?.091:.051;
        float tube=strip(r,1.32,3.747,rough,true)+strip(r,2.56,3.747,rough,true);
        rgb+=vec3(1.,.881,.699)*tube*(.14+.7*night+.33*rain);
      }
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
        if(rain>.001&&m==11&&dist<13.){
          bead=glassDrops(st,dist);
          uv+=bead.xy*.074;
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
        float glint=smoothstep(.24,.57,-bead.y+.36*bead.x);
        rgb+=vec3(.807,.884,.978)*(bead.z*.116+.204*bead.y+.887*glint);
        if(inside>.5){
          rgb*=1.+bore*.314;
          alpha=clamp(.071+night*.113+facing*facing*.507+bore*.438+bead.z*.31,.05,.739);
        }
      }else rgb=mix(rgb,reflection,.51+.37*fresnel);
      rgb+=glare(r)*.75*(1.-inside)*(1.-bore);
    }
    if(selfLight>0.){
      vec3 lit=base*mix(.947,atlas.x>=0.?.926:1.074,night);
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
        float roughness=(.032-.027*min(wet,1.))*(.46+.54*fade);
        vec2 axis=vec2(.0016,roughness);
        mirror=mirror*.34+.237*(texture2D(wetImage,center+axis).rgb+texture2D(wetImage,center-axis).rgb)
                            +.093*(texture2D(wetImage,center+2.42*axis).rgb+texture2D(wetImage,center-2.42*axis).rgb);
        float fresnel=pow(facing,2.1);
        vec3 shine=max(vec3(0.),mirror-.64);
        rgb=mix(rgb,mirror,wet*(.267+.56*fresnel));
        rgb+=shine*wet*mix(.63,1.21,night);
        float rough=mix(.147,.033,min(1.,wet));
        float tube=strip(r,1.32,3.747,rough,true)+strip(r,2.56,3.747,rough,true)+strip(r,4.7,3.747,rough,true);
        rgb+=vec3(1.,.795,.617)*tube*wet*(.32+.94*night);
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
    refraction: shader(solidVertex, refractionFragment, { side: T.DoubleSide }),
  };
}
