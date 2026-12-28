import * as T from './three.js';

// Render into a multisampled colour/depth pair. A quarter-size light buffer
// spreads the highlights without blurring the typography of the actual signs.
export function optics(renderer, camera, mobile, shared) {
  const full = new T.WebGLRenderTarget(1, 1, {
    samples: mobile ? 0 : Math.min(4, renderer.capabilities.maxSamples),
  });
  full.depthTexture = new T.DepthTexture(1, 1);
  full.depthTexture.minFilter = full.depthTexture.magFilter = T.NearestFilter;
  const lights = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  // Keep the depth of each sample alongside the occlusion estimate so
  // the reconstruction does not bleed over rails, wires and window frames.
  const indirect = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    indirect: { value: indirect.texture },
    rain: shared.rain,
    screen: { value: full.texture },
    zBuffer: { value: full.depthTexture },
    glow: { value: lights.texture },
    texel: { value: new T.Vector3() },
    projection: { value: new T.Vector3() },
    night: shared.night,
    clock: shared.time,
    harbour: shared.harbour,
    sunUV: { value: new T.Vector3() },
    clips: { value: new T.Vector3(camera.near, camera.far, 0) },
  };
  function pass(frag) {
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      defines: mobile ? { MOBILE: 1 } : {},
      vertexShader: `varying vec2 coord;
        void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:
        `varying vec2 coord;
        uniform sampler2D screen, zBuffer, glow, indirect;
        uniform vec3 texel, projection, clips, sunUV;
        uniform float night,rain,clock,harbour;
        ` + frag,
    });
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    m.frustumCulled = false;
    const scene = new T.Scene();
    scene.add(m);
    return scene;
  }
  const highlights = pass(`
    void main(){
      vec3 bright=vec3(0.);
      for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
        vec3 c=texture2D(screen,coord+vec2(float(x),float(y))*1.56*texel.xy).rgb;
        bright+=c*pow(smoothstep(.64,1.,dot(c,vec3(.27,.64,.09))),1.45);
      }
      float visible=step(.99998,texture2D(zBuffer,coord).r);
      gl_FragColor=vec4(bright/9.,visible);
    }`);
  const ambient = pass(`
    vec3 viewPoint(vec2 uv) {
      float z=texture2D(zBuffer,uv).x;
      float depth=clips.x*clips.y/(clips.y-z*(clips.y-clips.x));
      return vec3((2.*uv-1.)*projection.xy,-1.)*depth;
    }
    float interleavedNoise(){
      return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    }
    // Analytic single scattering in the rotating lighthouse beam. Find
    // the closest points of the eye ray and the beam axis, then truncate
    // the light column at the first opaque surface in the depth buffer.
    float beacon(vec3 p){
      if(harbour>.5 || night+.48*rain<.003)return 0.;
      vec3 origin=vec3(-53.,10.53,24.)-cameraPosition;
      if(dot(origin,origin)>25600.)return 0.;
      vec3 ray=normalize(p)*mat3(viewMatrix);
      float az=clock*.487-1.159;
      vec3 axis=normalize(vec3(cos(az),-.077,sin(az)));
      float dotRD=dot(ray,axis);
      float along=dot(origin,ray);
      float t=(dotRD*along-dot(origin,axis))/max(.001,1.-dotRD*dotRD);
      float s=along+t*dotRD;
      if(t<0. || t>96. || s<0. || s>length(p)+.661)return 0.;
      float width=.59+.045*t;
      float radius=length(s*ray-origin-t*axis)/width;
      float aerial=exp(-2.39*radius*radius)*(1.-smoothstep(4.,95.,t));
      return aerial*(.234+.36*rain)*(.68+.74*pow(max(0.,-dotRD),4.))*(night+.39*rain*(1.-night));
    }
    float contact(vec3 p,float seed){
      vec3 N=normalize(cross(dFdx(p),dFdy(p)));
      float jump=max(abs(dFdx(p.z)),abs(dFdy(p.z)));
      if(p.z < -38. || jump>-.087*p.z)return 0.;
      float reach=clamp(-p.z*.054,.128,.75);
      float radius=clamp(reach*projection.z/(-p.z),3.,64.);
      float phi=seed*6.2831853;
      vec2 v=vec2(cos(phi),sin(phi));
      float ao=0.;
      #ifdef MOBILE
        const int steps=7;
      #else
        const int steps=13;
      #endif
      for(int i=0;i<steps;i++){
        float f=(float(i)+.5)/float(steps);
        float scale=1.+f*f*radius;
        vec2 st=coord+floor(v*scale+.5)*texel.xy;
        vec3 delta=viewPoint(st)-p;
        float d2=dot(delta,delta);
        float fade=max(0.,1.-d2/(reach*reach));
        ao+=max(0.,dot(delta,N)*inversesqrt(d2+.000023)-.091)*fade;
        v=mat2(-.73737,.67549,-.67549,-.73737)*v;
      }
      return min(.47,ao*2.11/float(steps))*(1.-smoothstep(19.,38.,-p.z));
    }
    void main(){
      vec3 p=viewPoint(coord);
      float ao=contact(p,interleavedNoise());
      float beams=0.;
      if(sunUV.z>0. && rain<.995 && night<.995){
        vec2 toward=(sunUV.xy-coord);
        float distance=length(toward*vec2(texel.z,1.));
        if(distance<.72){
          // Radial integration through the canopy. Only visible sky
          // contributes, so the sun disappears behind an opaque post.
          float start=interleavedNoise();
          for(int i=0;i<13;i++){
            float f=(float(i)+start)*.069;
            vec2 uv=coord+toward*f;
            vec4 mask=texture2D(glow,uv);
            beams+=mask.a*mask.r*(.43+.64*f);
          }
          beams*=.119*(1.-smoothstep(.0,.72,distance));
        }
      }
      gl_FragColor=vec4(ao,sqrt(min(-p.z/40.,1.)),beams,beacon(p));
    }`);
  const finish = pass(`
    float interleavedNoise(){
      return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    }
    void main(){
      float seed=interleavedNoise();
      float depth=texture2D(zBuffer,coord).r;
      float distance=clips.x*clips.y/(clips.y-depth*(clips.y-clips.x));
      float target=sqrt(min(distance/40.,1.));
      vec3 rgb=texture2D(screen,coord).rgb;
      float occlusion=0.,weights=.096,beams=0.,light=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 uv=coord+vec2(float(i),float(j))*texel.xy*1.471;
        vec4 tap=texture2D(indirect,uv);
        float delta=abs(tap.g-target);
        float weight=(1.-smoothstep(.007,.032,delta))*(i==0&&j==0?2.:1.);
        occlusion+=tap.r*weight;
        weights+=weight;
        beams+=tap.b; light+=tap.a*weight;
      }
      rgb*=1.-min(.47,occlusion/weights*1.354);
      rgb+=vec3(1.,.823,.568)*(light/weights);
      rgb+=vec3(.156,.084,.035)*(beams/9.)*(1.-night)*(1.-rain);
      vec3 halo=texture2D(glow,coord).rgb*.26;
      vec2 v=vec2(1.,0.);
      for(int i=0;i<8;i++){
        halo+=texture2D(glow,coord+v*texel.xy*6.).rgb*.056;
        halo+=texture2D(glow,coord+v*texel.xy*18.).rgb*.036;
        v=mat2(.7071,.7071,-.7071,.7071)*v;
      }
      rgb+=halo*mix(vec3(.189,.14,.121),vec3(.236,.209,.231),night);
      if(sunUV.z>0. && night<.995 && rain<.995){
        vec2 off=(coord-sunUV.xy)*vec2(texel.z,1.);
        float star=.06*pow(abs(cos(atan(off.y,off.x)*5.)),55.);
        float visibility=smoothstep(.94,.99,texture2D(glow,sunUV.xy).r);
        float t=length(off);
        rgb+=(1.-night)*(1.-rain)*vec3(1.,.76,.48)*visibility*(.073*exp(-t*4.)+star*exp(-t*8.));
        vec2 lens=(sunUV.xy-.5)*vec2(texel.z,1.);
        float ghost=length(off+lens*1.21);
        float artifact=.015*exp(-42.*ghost)+.011*exp(-220.*abs(ghost-.091));
        rgb+=vec3(.48,.91,.762)*artifact*(1.-night)*(1.-rain)*visibility;
      }
      // A restrained shoulder preserves the glow of the fluorescent tubes.
      rgb=max(rgb,vec3(0.));
      float luma=dot(rgb,vec3(.25,.68,.07));
      rgb=mix(vec3(luma),rgb,mix(.993,1.067,night));
      rgb=rgb*(1.126-.145*rgb)+.014;
      // Cooler sky fill in the shadows, with a warmer daylight shoulder.
      float toe=(1.-smoothstep(.085,.56,luma))*(1.-night);
      rgb+=vec3(-.019,-.002,.013)*toe;
      rgb+=vec3(.018,.006,-.013)*smoothstep(.36,.79,luma)*(1.-night)*(1.-rain);
      rgb+=(smoothstep(.17,.789,luma)-.45)*mix(.076,.03,night);
      rgb+=vec3(-.003,.009,.021)*night*(1.-smoothstep(.05,.46,luma));
      rgb=mix(rgb,1.-exp(-rgb*2.94),smoothstep(.85,1.3,rgb)*.75);
      vec2 corner=coord-.5;
      rgb*=1.-.33*dot(corner,corner);
      gl_FragColor=vec4(rgb+(seed-.5)*.01,1.);
    }`);
  return {
    resize(w, h) {
      full.setSize(w, h);
      const ratio = mobile ? 0.5 : 0.67;
      indirect.setSize(Math.ceil(w * ratio), Math.ceil(h * ratio));
      lights.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
      uniforms.texel.value.set(1 / w, 1 / h, w / h);
    },
    render(scene) {
      renderer.setRenderTarget(full);
      renderer.render(scene, camera);
      const mat = camera.projectionMatrix.elements;
      uniforms.projection.value.set(1 / mat[0], 1 / mat[5], 0.5 * full.height * mat[5]);
      const uv = uniforms.sunUV.value;
      uv.copy(shared.sun.value).multiplyScalar(180).add(camera.position).project(camera);
      uv.set(
        0.5 + 0.5 * uv.x,
        0.5 + 0.5 * uv.y,
        uv.z < 1 && Math.max(Math.abs(uv.x), Math.abs(uv.y)) < 1 ? 1 : -1,
      );
      renderer.setRenderTarget(lights);
      renderer.render(highlights, camera);
      renderer.setRenderTarget(indirect);
      renderer.render(ambient, camera);
      renderer.setRenderTarget(null);
      renderer.render(finish, camera);
    },
  };
}
