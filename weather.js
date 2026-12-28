import * as T from './three.js';
import { random } from './geometry.js';
import { clamp } from './walk.js';

// The gutters follow the outer lips of the steel canopy. Both the sound
// model and the rain geometry use these same world-space boundaries.
const roof = { left: 0.68, right: 5.48, near: 25, far: -27, top: 4.24 };
export function shelter(x, z) {
  const edge = Math.min(x - roof.left, roof.right - x, z - roof.far, roof.near - z);
  const a = clamp((edge + 0.42) / 1.13, 0, 1);
  return a * a * (3 - 2 * a);
}

export function downpour(uniforms, mobile) {
  const rand = random(225),
    points = [],
    uv = [],
    indices = [];
  const total = mobile ? 6100 : 13500,
    drip = mobile ? 250 : 560;
  for (let i = 0; i < total + drip; i++) {
    const isDrip = i >= total;
    const a = rand(),
      b = rand(),
      c = rand();
    // The four vertices share a starting point and a random terminal speed.
    for (let k = 0; k < 4; k++) {
      points.push(a, b, isDrip ? -1 - c : c);
      uv.push(k < 2 ? -1 : 1, k % 2);
    }
    const start = i * 4;
    indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
    uniform float time,rain,trainZ,trainLength,bore,night;
    uniform vec3 resolution;
    varying vec2 edge;
    varying float alpha;
    varying float lit;
    void main(){
      lit=0.;
      bool eaves=position.z<0.;
      float seed=eaves?-position.z-1.:position.z;
      float v=5.8+seed*3.35;
      vec2 wind=vec2(1.043+.219*sin(time*.78),-.55);
      float y,base=-4.6;
      vec2 xz;
      if(eaves){
        // Drips accelerate as they fall from the gutter.
        float age=fract(position.x+time*(.8+seed*.47));
        xz=vec2(${roof.left}-.044+.14*age*age,${roof.far.toFixed(1)}+position.y*52.);
        y=4.09-4.1*age*age;
        v=8.*age;
        wind*=.15;
        base=.012;
      }else{
        float travel=position.y*18.-time*v;
        y=mod(travel,18.)-4.6;
        xz=vec2(position.x*37.,seed*59.)+wind*(12.-y)/v;
        xz.y=mod(xz.y-cameraPosition.z+29.5,59.)+cameraPosition.z-29.5;
        xz.x=xz.x-25.;
        if(xz.x>0. && xz.x<5.3 && xz.y>-35.8 && xz.y<29.)base=.012;
        if(xz.x<=0. && xz.x>-4.5)base=-1.16;
        vec2 impact=xz-wind*(${roof.top}-y)/v;
        if(impact.x>${roof.left}&&impact.x<${roof.right}&&impact.y>${roof.far.toFixed(1)}&&impact.y<${roof.near.toFixed(1)})base=${roof.top};
        if(xz.x>-.267 && xz.x<.34 && y<1.09)base=1.09;
        if(xz.x<-.247&&xz.x>-3.09&&xz.y<trainZ+.13&&xz.y>trainZ-trainLength-.13)base=2.91;
      }
      vec3 p=vec3(xz.x,y,xz.y);
      float d=distance(p,cameraPosition);
      if(y<base || d>29. || d<.4 || fract(seed*177.37)>rain){
        gl_Position=vec4(3.,3.,3.,1.);
        alpha=0.;edge=uv;
        return;
      }
      float speed=.014+.01*fract(seed*865.3);
      float rim=1.-smoothstep(12.,29.,d);
      float variation=.4+.6*fract(position.y*134.19);
      float ahead=xz.y-trainZ-.202;
      vec2 axis=vec2(abs(xz.x+1.67)-1.04,y-.698+ahead*.042);
      float width=.174+.121*max(ahead,0.);
      float beam=exp(-dot(axis,axis)/(width*width))*smoothstep(.0,.63,ahead)*(1.-smoothstep(3.,16.,ahead));
      float lamp=1./(1.+abs(ahead)*.62+abs(xz.x+1.67));
      lit=clamp(beam+night*(eaves?.26:.48*lamp),0.,1.);
      alpha=rain*(1.-bore)*rim*variation*(eaves?.447:.31+lamp*.28+.73*beam)*smoothstep(.41,2.,d);
      vec3 delta=vec3(-wind.x,v,-wind.y)*speed;
      vec4 mv=viewMatrix*vec4(p+delta*uv.y,1.);
      edge=uv;
      gl_Position=projectionMatrix*mv;
      gl_Position.x+=uv.x*(1.46/resolution.x*gl_Position.w+.0011);
    }`,
    fragmentShader: `
      uniform float night;
      varying vec2 edge;
      varying float alpha;
      varying float lit;
      void main(){
        float opacity=(1.-abs(edge.x))*(1.-edge.y*.824);
        vec3 base=mix(vec3(.864,.933,.969),vec3(.596,.762,.94),night);
        gl_FragColor=vec4(mix(base,vec3(1.61,1.16,.684),lit),opacity*alpha);
      }`,
  });
  const drops = new T.Mesh(geo, mat);
  drops.frustumCulled = false;
  drops.renderOrder = 5;
  return drops;
}
