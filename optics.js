import * as T from './three.js';

// Keep energy above display white until the final pass. Some WebGL2 devices
// support floating-point attachments only without MSAA: keep the wires smooth
// on those devices and use the same light pyramid with normalized colours.
export function optics(renderer, camera, mobile, shared, refraction) {
  const gl = renderer.getContext();
  const samples = mobile ? 0 : Math.min(4, renderer.capabilities.maxSamples);
  const hdr =
    !mobile &&
    renderer.extensions.has('EXT_color_buffer_float') &&
    gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES).includes(samples);
  // HalfFloatType isn't a named export of the vendored, tree-shaken build.
  const type = hdr ? 1016 : T.UnsignedByteType;
  const full = new T.WebGLRenderTarget(1, 1, {
    samples,
    type,
  });
  full.depthTexture = new T.DepthTexture(1, 1);
  full.depthTexture.minFilter = full.depthTexture.magFilter = T.NearestFilter;
  const glass = new T.WebGLRenderTarget(1, 1);
  refraction.uniforms = { ...shared, opaqueDepth: { value: full.depthTexture } };
  const pyramid = Array.from(
    { length: mobile ? 3 : 4 },
    () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type }),
  );
  const [lights] = pyramid;
  const diffusion = pyramid.slice(1).map(() => new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type }));
  // Keep the depth of each sample alongside the occlusion estimate so
  // the reconstruction does not bleed over rails, wires and window frames.
  const indirect = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    indirect: { value: indirect.texture },
    rain: shared.rain,
    screen: { value: full.texture },
    zBuffer: { value: full.depthTexture },
    glow: { value: lights.texture },
    bloom: { value: diffusion[0].texture },
    distortion: { value: null },
    refracting: { value: false },
    trainZ: shared.trainZ,
    inside: shared.inside,
    bore: shared.bore,
    shade: shared.shade,
    lightVP: shared.lightVP,
    sun: shared.sun,
    texel: { value: new T.Vector3() },
    projection: { value: new T.Vector3() },
    night: shared.night,
    clock: shared.time,
    harbour: shared.harbour,
    sunUV: { value: new T.Vector3() },
    clips: { value: new T.Vector3(camera.near, camera.far, 0) },
  };
  function pass(frag, extra) {
    const material = new T.ShaderMaterial({
      uniforms: extra ? { ...uniforms, ...extra } : uniforms,
      depthTest: false,
      depthWrite: false,
      defines: mobile ? { MOBILE: 1 } : {},
      vertexShader: `varying vec2 coord;
        void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:
        `varying vec2 coord;
        uniform sampler2D screen, zBuffer, glow, indirect, bloom;
        uniform vec3 texel, projection, clips, sunUV;
        uniform float night,rain,clock,harbour,trainZ;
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
        float peak=max(c.r,max(c.g,c.b));
        float intensity=mix(dot(c,vec3(.27,.64,.09)),peak,.34);
        float knee=smoothstep(.61,1.14,intensity);
        bright+=min(c,vec3(3.))*knee;
      }
      float visible=step(.99998,texture2D(zBuffer,coord).r);
      gl_FragColor=vec4(bright/9.,visible);
    }`);
  // Dual filter. Each octave doubles the radius. Keep the sky visibility
  // in the first level untouched for the sun shafts and flare occlusion.
  function scatter(src, near) {
    return pass(
      `
      uniform sampler2D src, fine;
      void main(){
        vec2 d=.5/vec2(textureSize(src,0));
        vec3 c=texture2D(src,coord+d).rgb+texture2D(src,coord-d).rgb+
               texture2D(src,coord+vec2(-d.x,d.y)).rgb+texture2D(src,coord+vec2(d.x,-d.y)).rgb;
        ${
          near
            ? `
          c*=2.;
          c+=texture2D(src,coord+vec2(d.x*2.,0.)).rgb+texture2D(src,coord-vec2(d.x*2.,0.)).rgb+
             texture2D(src,coord+vec2(0.,d.y*2.)).rgb+texture2D(src,coord-vec2(0.,d.y*2.)).rgb;
          c=mix(c/12.,texture2D(fine,coord).rgb,.39);
        `
            : 'c*=.25;'
        }
        gl_FragColor=vec4(c,1.);
      }`,
      { src: { value: src.texture }, fine: { value: near?.texture } },
    );
  }
  const down = pyramid.slice(1).map((_, i) => scatter(pyramid[i]));
  const up = diffusion.map((_, i) => scatter(diffusion[i + 1] ?? pyramid.at(-1), pyramid[i]));
  const ambient = pass(`
    uniform mat4 lightVP;
    uniform sampler2D shade;
    uniform float inside,bore;
    uniform vec3 sun;
    vec3 viewPoint(vec2 uv) {
      float z=texture2D(zBuffer,uv).x;
      float depth=clips.x*clips.y/(clips.y-z*(clips.y-clips.x));
      return vec3((2.*uv-1.)*projection.xy,-1.)*depth;
    }
    float interleavedNoise(){
      return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    }
    // Sample sun visibility in the air between the eye and the first
    // opaque surface. A single projection suffices for the entire ray
    // because the directional shadow camera is orthographic.
    float shafts(vec3 p,float seed){
      vec3 ray=normalize(p)*mat3(viewMatrix);
      float reach=min(length(p),mix(15.,6.,inside));
      float forward=max(0.,dot(ray,sun));
      float phase=.23+.61*pow(forward,3.)+.66*pow(forward,16.);
      vec3 from=(lightVP*vec4(cameraPosition,1.)).xyz*.5+.5;
      vec3 delta=(mat3(lightVP)*ray)*(.5*reach/12.);
      vec3 uv=from+delta*seed;
      float lit=0.;
      for(int i=0;i<12;i++){
        float visibility=step(uv.z-.00016,texture2D(shade,uv.xy).r);
        lit+=visibility*(1.-float(i)*.047);
        uv+=delta;
      }
      return lit*reach*phase*mix(.0039,.014,inside)*(1.-bore);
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
    // Closest point on the visible segment of the eye ray to the two
    // dipped headlights. End the volume at the railings or train body.
    float headlights(vec3 p){
      vec3 eye=cameraPosition-vec3(-1.67,.698,trainZ+.202);
      if(eye.z<0. || eye.z>65. || night+rain<.003)return 0.;
      vec3 ray=normalize(p)*mat3(viewMatrix);
      vec2 slope=ray.xy+vec2(0.,ray.z*.042);
      float sum=0.;
      for(int i=-1;i<=1;i+=2){
        vec2 offset=eye.xy+vec2(1.04*float(i),eye.z*.042);
        float t=clamp(-dot(offset,slope)/max(.0001,dot(slope,slope)),0.,length(p));
        float z=eye.z+t*ray.z;
        float width=.145+.109*max(z,0.);
        vec2 q=(offset+t*slope)/width;
        float power=exp(-dot(q,q)*1.62)*smoothstep(-.05,.26,z)*exp(-.158*max(z,0.));
        sum+=power*smoothstep(0.,.36,t);
      }
      return sum*(.176*night+.29*rain);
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
      #ifndef MOBILE
        if(rain<.995 && night<.995 && bore<.995) beams=shafts(p,interleavedNoise());
      #endif
      if(sunUV.z>0. && rain<.995 && night<.995){
        vec2 toward=(sunUV.xy-coord);
        float distance=length(toward*vec2(texel.z,1.));
        if(distance<.72){
          // Radial integration through the canopy. Only visible sky
          // contributes, so the sun disappears behind an opaque post.
          float start=interleavedNoise();
          float halo=0.;
          for(int i=0;i<9;i++){
            float f=(float(i)+start)*.101;
            vec2 uv=coord+toward*f;
            vec4 mask=texture2D(glow,uv);
            halo+=mask.a*min(1.4,mask.r)*(.43+.64*f);
          }
          beams+=halo*.124*(1.-smoothstep(.0,.72,distance))*(1.-bore);
        }
      }
      gl_FragColor=vec4(ao,sqrt(min(-p.z/40.,1.)),beams,beacon(p)+headlights(p));
    }`);
  const finish = pass(`
    uniform bool refracting;
    uniform sampler2D distortion;
    float interleavedNoise(){
      return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    }
    void main(){
      float seed=interleavedNoise();
      float depth=texture2D(zBuffer,coord).r;
      float distance=clips.x*clips.y/(clips.y-depth*(clips.y-clips.x));
      float target=sqrt(min(distance/40.,1.));
      vec3 rgb=texture2D(screen,coord).rgb;
      #ifndef MOBILE
      if(refracting){
        vec4 drop=texture2D(distortion,coord);
        if(drop.b>.019){
          vec2 offset=(drop.rg-.5)*vec2(1./texel.z,1.)*.043;
          vec2 behind=coord-offset;
          // Don't bend the window gasket or a passenger in front of it.
          float pane=texture2D(zBuffer,behind).r;
          float z=clips.x*clips.y/(clips.y-pane*(clips.y-clips.x));
          float fade=smoothstep(-.03,.06,z-13.*drop.a);
          rgb=mix(rgb,texture2D(screen,behind).rgb,fade*min(1.,drop.b*2.7));
        }
      }
      #endif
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
      vec3 halo=texture2D(bloom,coord).rgb;
      rgb+=halo*mix(vec3(.214,.142,.093),vec3(.365,.305,.278),night)*(1.+rain*.29);
      if(sunUV.z>0. && night<.995 && rain<.995){
        vec2 off=(coord-sunUV.xy)*vec2(texel.z,1.);
        float star=.06*pow(abs(cos(atan(off.y,off.x)*5.)),55.);
        vec4 sunSample=texture2D(glow,sunUV.xy);
        float visibility=sunSample.a*smoothstep(.69,.94,sunSample.r);
        float t=length(off);
        rgb+=(1.-night)*(1.-rain)*vec3(1.,.76,.48)*visibility*(.073*exp(-t*4.)+star*exp(-t*8.));
        vec2 lens=(sunUV.xy-.5)*vec2(texel.z,1.);
        float ghost=length(off+lens*1.21);
        float artifact=.015*exp(-42.*ghost)+.011*exp(-220.*abs(ghost-.091));
        rgb+=vec3(.48,.91,.762)*artifact*(1.-night)*(1.-rain)*visibility;
      }
      // Split tone below mid-grey, then compress the shoulder in the
      // scene's display-referred palette. Keep coloured light saturated.
      rgb=max(rgb,vec3(0.));
      float luma=dot(rgb,vec3(.25,.68,.07));
      rgb=mix(vec3(luma),rgb,mix(1.073,1.112,night));
      rgb=rgb*1.082+.009;
      // Cooler sky fill in the shadows, with a warmer daylight shoulder.
      float toe=(1.-smoothstep(.085,.56,luma))*(1.-night);
      rgb+=vec3(-.019,-.002,.013)*toe;
      rgb+=vec3(.018,.006,-.013)*smoothstep(.36,.79,luma)*(1.-night)*(1.-rain);
      rgb+=(smoothstep(.13,.74,luma)-.48)*mix(.094,.052,night);
      rgb+=vec3(-.003,.009,.021)*night*(1.-smoothstep(.05,.46,luma));
      vec3 excess=max(rgb-.735,vec3(0.));
      rgb=min(rgb,vec3(.735))+.272*(1.-exp(-excess*3.68));
      vec2 corner=coord-.5;
      rgb*=1.-.29*dot(corner,corner)*(1.-.56*smoothstep(.64,1.2,luma));
      gl_FragColor=vec4(rgb+(seed-.5)*.01,1.);
    }`);
  return {
    resize(w, h) {
      full.setSize(w, h);
      const ratio = mobile ? 0.5 : 0.67;
      indirect.setSize(Math.ceil(w * ratio), Math.ceil(h * ratio));
      pyramid.forEach((level, i) => {
        const scale = 4 << i;
        level.setSize(Math.ceil(w / scale), Math.ceil(h / scale));
        diffusion[i]?.setSize(level.width, level.height);
      });
      uniforms.texel.value.set(1 / w, 1 / h, w / h);
    },
    render(scene) {
      renderer.setRenderTarget(full);
      renderer.render(scene, camera);
      // Only the moving panes participate. No extra copy of the train or
      // the landscape. Allocate the buffer on the first rainy frame.
      const wet =
        !mobile &&
        shared.rain.value > 0.001 &&
        camera.position.z < shared.trainZ.value + 13 &&
        camera.position.z > shared.trainZ.value - shared.trainLength.value - 13;
      uniforms.refracting.value = wet;
      uniforms.distortion.value = wet ? glass.texture : null;
      if (wet) {
        glass.setSize(full.width, full.height);
        const layers = camera.layers.mask;
        camera.layers.set(1);
        scene.overrideMaterial = refraction;
        renderer.setRenderTarget(glass);
        renderer.render(scene, camera);
        scene.overrideMaterial = null;
        camera.layers.mask = layers;
      }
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
      for (let i = 0; i < down.length; i++) {
        renderer.setRenderTarget(pyramid[i + 1]);
        renderer.render(down[i], camera);
      }
      for (let i = up.length - 1; i >= 0; i--) {
        renderer.setRenderTarget(diffusion[i]);
        renderer.render(up[i], camera);
      }
      renderer.setRenderTarget(null);
      renderer.render(finish, camera);
    },
  };
}
