// The same sky colours and line of sight drive the sky, distant ridges,
// glass, wet metal, water and the view in the planar reflections.
export const common = `
  uniform float night, time, rain, harbour;
  uniform sampler2D noiseMap, panorama;
  uniform vec3 sun, resolution, flash;
  const vec3 moon = normalize(vec3(-.754, .336, -.565));
  float sat(float x){return clamp(x,0.,1.);}
  float grain(vec2 p){return texture2D(noiseMap,p).b;}
  float clouds(vec2 p){return texture2D(noiseMap,p).g;}
  // Two travelling rings per cell, shared by puddles and the sea.
  vec2 impact(vec2 p,float tick) {
    vec2 grid=floor(p);
    vec3 drop=textureLod(noiseMap,(grid+.5)/512.,0.).rgb;
    float age=fract(tick+drop.r);
    vec2 offset=fract(p)-clamp(drop.gb,vec2(.36),vec2(.64));
    float d=length(offset);
    float wave=d-.34*age;
    float envelope=exp(-abs(wave)*35.)*(1.-age);
    return offset*inversesqrt(dot(offset,offset)+.002)*sin(wave*145.)*envelope;
  }
  vec3 horizon(vec3 ray) {
    float a=pow(max(0.,dot(ray,sun)),3.);
    vec3 clear=mix(mix(vec3(.588,.715,.801),vec3(1.,.693,.474),a),
               vec3(.105,.169,.301)+vec3(.178,.057,.046)*a,night);
    vec3 storm=mix(vec3(.488,.605,.686)+vec3(.198,.132,.102)*a,vec3(.092,.149,.209),night);
    return mix(clear,storm,rain);
  }
  vec3 env(vec3 ray,float bias){
    float align=pow(max(0.,dot(sun,ray)),5.);
    float azimuth=atan(ray.x,-ray.z);
    vec2 uv=vec2(azimuth*.15915494+.681, .5+asin(clamp(ray.y,-.999,.999))*.31830989);
    uv.y-=.037*(1.-smoothstep(.2,.8,ray.y));
    uv.x+=.0015*sin(time*.049);
    vec3 photo=texture2D(panorama,uv,bias).rgb;
    float dusk=smoothstep(.04,.65,ray.y);
    vec3 zenith=mix(vec3(1.,.493,.316),vec3(.084,.282,.627),dusk);
    vec3 sky=photo*mix(vec3(1.136,.632,.519),vec3(.327,.644,1.107),dusk);
    sky=mix(sky,zenith,.32)+vec3(.131,.047,.012)*align;
    sky=mix(horizon(ray),sky,smoothstep(.0,.148,ray.y));
    vec3 dark=mix(horizon(ray),vec3(.011,.026,.097),smoothstep(.0,.611,ray.y));
    dark+=max(photo-.45,vec3(0.))*vec3(.091,.146,.207);
    vec3 color=mix(sky,dark,night);
    if(rain>.001){
      float overcast=dot(photo,vec3(.28,.65,.07));
      float vapor=texture2D(noiseMap,ray.xz/max(.112,ray.y+.56)*.31+time*vec2(.00067,.0029),bias).g;
      vec3 storm=mix(vec3(.28,.382,.461),vec3(.043,.079,.12),night);
      storm*=.34+overcast*.64+vapor*.601;
      storm=mix(horizon(ray),storm,smoothstep(.03,.46,ray.y));
      color=mix(color,storm,rain);
    }
    return color;
  }
  vec3 glare(vec3 rd){
    float s=max(0.,1.-dot(rd,sun));
    return vec3(1.,.576,.253)*(.019*exp(-s*5.)+.093*exp(-s*46.)+.305*exp(-s*470.))*(1.-night)*(1.-rain);
  }
  // Denser, cooler air collects under the ridgelines. Forward scattering
  // tints the haze peach near the sun without bleaching the snow and cliffs.
  vec3 aerial(vec3 rgb,vec3 w,vec3 ray,float dist,float lamp){
    float high=smoothstep(1.,54.,w.y);
    float low=1.-smoothstep(-2.,17.,w.y);
    float sunward=pow(sat(dot(ray,sun)),6.);
    float density=mix(.00596,.00424,night)+rain*.0148;
    float haze=1.-exp(-dist*density*(1.-high*.715));
    vec3 tint=mix(vec3(.417,.552,.728),vec3(.97,.609,.43),sunward*.792);
    tint=mix(tint,vec3(.118,.18,.319)+vec3(.091,.059,.053)*low,night);
    tint=mix(tint,horizon(ray),max(rain,low*.393));
    float layer=smoothstep(46.,181.,dist);
    float mist=low*layer*(.023+.271*clouds(w.xz*.0033+vec2(time*.00039,w.y*.014)));
    if(night>.001){
      vec3 delta=(w-vec3(-51.,13.,-18.))*vec3(.029,.044,.023);
      rgb+=flash*(.24+.17*low)*exp(-dot(delta,delta));
    }
    rgb=mix(rgb,tint,sat(haze*(.915-.084*rain)+mist*(1.-haze)));
    // Blue hour. Light from the waterfront scatters into the lowest mist.
    rgb+=vec3(.058,.034,.027)*low*night*layer*(1.-rain*.61);
    rgb=mix(rgb,horizon(ray),smoothstep(278.,496.,dist));
    return rgb+lamp*glare(ray)*(.163+.686*smoothstep(5.,68.,dist));
  }
`;

export const skyFragment =
  common +
  `
  varying vec3 direction;
  // Project wind-sheared cloud layers onto the hemisphere. A second lookup
  // towards the light gives the sun-facing edge a fine, luminous fringe.
  float cloudField(vec2 p){
    vec2 wind=vec2(.00064,-.000181)*time;
    vec2 warped=p+vec2(clouds(p*.82+wind),clouds(p*.56-.7*wind))*.046;
    float billow=clouds(warped+wind);
    float wisp=clouds(warped*vec2(2.824,5.646)+wind*1.6);
    return billow*.824+wisp*.296+grain(p*5.31+wind)*.18-.153;
  }
  vec3 atmosphere(vec3 ray,vec3 base){
    vec2 p=ray.xz/(max(.0,ray.y)+.132)*.154;
    float directional=sat(dot(ray,sun));
    float warmth=pow(directional,3.);
    float blue=smoothstep(.05,.67,ray.y);
    float f=cloudField(p);
    float shadow=clouds(p+time*vec2(.00064,-.000181)+sun.xz*.037);
    float mass=smoothstep(.368,.673,f+rain*.218);
    float rim=(1.-smoothstep(.50,.616,f))*smoothstep(.391,.543,f);
    float lit=sat(.49+2.42*(shadow-f)+rim*.384+.16*blue);
    vec3 shade=mix(vec3(.375,.322,.476),vec3(.179,.275,.492),blue);
    vec3 peach=mix(vec3(1.07,.609,.449),vec3(.912,.741,.775),blue);
    vec3 cloud=mix(shade,peach,lit);
    cloud+=vec3(.349,.116,.031)*warmth+vec3(.45,.288,.149)*warmth*rim;
    cloud=mix(cloud,vec3(.072,.138,.26)*(.74+lit),night);
    cloud=mix(cloud,mix(vec3(.294,.39,.455),vec3(.045,.079,.12),night)*(.57+.86*lit),rain);
    float alpha=mass*smoothstep(.011,.146,ray.y)*(.63+.221*rain);
    vec3 sky=mix(base,cloud,alpha);
    float haze=exp(-abs(ray.y-.117)*7.87);
    sky+=vec3(.154,.073,.018)*haze*(1.-night)*(1.-rain);
    // A lower bank of cumulus catches the last sunlight. The underbelly
    // and backlit boundary sample the same wind field at different heights.
    if(ray.y<.669 && night<.995 && rain<.995) {
      vec2 uv=ray.xz/(.41+max(.0,ray.y))*.353+vec2(.00062,-.00066)*time;
      vec2 curl=texture2D(noiseMap,uv*2.52).gb-.5;
      vec2 q=uv+.043*curl;
      float border=clouds(q)*.658+clouds(q*3.93)*.252+clouds(q*9.95)*.12;
      float shape=border-.444+.094*(1.-warmth)-.336*ray.y;
      float body=smoothstep(-.018,.046,shape);
      float shading=clouds(q+sun.xz*.023)*.667+clouds(3.93*q+sun.xz*.039)*.291;
      float silver=smoothstep(-.046,.009,shape)*(1.-smoothstep(.0,.051,shape));
      float side=sat((border-shading)*4.617+.314-.8*shape+.43*ray.y);
      vec3 violet=mix(vec3(.29,.326,.469),vec3(.739,.372,.315),warmth);
      vec3 rimLight=mix(vec3(.945,.61,.486),vec3(1.161,.829,.453),warmth);
      vec3 billows=mix(violet,rimLight,side);
      billows+=silver*vec3(.307,.228,.123)*(warmth+.214);
      float influence=smoothstep(.04,.184,ray.y)*(1.-smoothstep(.388,.669,ray.y));
      influence*=(1.-night)*(1.-rain)*(1.-smoothstep(.942,.999,directional));
      sky=mix(sky,billows,body*.819*influence);
    }
    return sky;
  }
  // Sub-pixel stars are integrated over the pixel footprint. The cloud
  // field occludes the stars as it sweeps across their fixed directions.
  vec3 starlight(vec2 p,float width){
    vec2 cell=floor(p);
    vec3 seed=textureLod(noiseMap,(cell+.5)/512.,0.).rgb;
    vec2 q=fract(p)-.5-(seed.gb-.5)*.81;
    float size=.009+.039*pow(seed.r,24.);
    float s2=size*size+.141*width*width;
    float flux=smoothstep(.71,.99,seed.r)*exp(-dot(q,q)/s2)*size*size/s2;
    return mix(vec3(.59,.79,1.),vec3(1.,.799,.639),smoothstep(.38,.72,seed.b))*flux;
  }
  void main(){
    vec3 ray=normalize(direction);
    vec3 color=atmosphere(ray,env(ray,0.));
    float clear=1.-rain;
    float ds=length(ray-sun),dm=length(ray-moon);
    float pixel=clamp(length(dFdx(ray)),.0003,.006);
    if(night>.001 && ray.y>0.){
      vec2 stars=ray.xz/(ray.y+1.)*76.;
      float veil=clouds(stars*.0045+time*vec2(.00064,-.000181));
      vec3 dots=starlight(stars,pixel*63.)+.618*starlight(stars*2.347,pixel*146.);
      color+=dots*night*clear*smoothstep(.03,.46,ray.y)*(1.-smoothstep(.4,.759,veil));
      vec2 lunar=vec2(dot(ray,normalize(vec3(-moon.z,0.,moon.x))),ray.y-moon.y)/.018;
      float relief=clouds(lunar*.194)+.39*grain(lunar*.341);
      float maria=smoothstep(.48,.837,relief);
      float limb=sqrt(sat(1.-dm*dm/.000324));
      vec3 albedo=mix(vec3(.411,.538,.697),vec3(1.12,1.16,1.21),maria)*(.653+.347*limb);
      float disk=1.-smoothstep(.018-pixel,.018+pixel,dm);
      color=mix(color,albedo,night*clear*disk);
      color+=vec3(.436,.647,1.)*night*clear*(.13*exp(-6.*dm)+.221*exp(-30.*dm));
    }
    vec3 halo=vec3(1.,.503,.146)*(.303*exp(-10.*ds)+.489*exp(-32.*ds));
    float disk=1.-smoothstep(.014-pixel,.014+pixel,ds);
    color+=glare(ray)*.54+(1.-night)*clear*(halo+vec3(2.94,1.916,1.41)*disk);
    gl_FragColor=vec4(color,1.);
  }`;

export const terrain = `
  uniform sampler2D grove, terrainDepth;
  uniform mat4 terrainVP;
  uniform float seaMirror;
  float daylight(vec3 w,vec3 n){
    vec3 uv=(terrainVP*vec4(w+n*.147,1.)).xyz*.5+.5;
    if(max(abs(uv.x-.5),abs(uv.y-.5))>.496) return 1.;
    return texture2D(terrainDepth,uv.xy).r+.00074>uv.z ? 1.:.172;
  }
  vec3 vegetation(vec3 w,vec3 ray,float distance){
    vec4 leaf=texture2D(grove,atlas,-.42);
    if(leaf.a<.32)discard;
    vec3 layers=leaf.rgb/max(leaf.a,.16);
    float cover=layers.r;
    vec3 base=mix(tint,vec3(.244,.182,.123),min(1.,layers.b));
    float light=daylight(w,vec3(0.,1.,0.));
    float facing=pow(sat(dot(ray,sun)),6.);
    vec3 key=vec3(1.,.782,.394)*(1.-rain)*(1.-night);
    vec3 sky=mix(vec3(.384,.492,.544),vec3(.104,.164,.257),night);
    float movement=clouds(w.xz*.014+time*.00024);
    vec3 rgb=base*sky*(.427+cover*1.237);
    rgb+=base*key*light*(.372+.9*movement)*(.092+.637*cover+facing*layers.g*.911);
    return aerial(rgb,w,ray,distance,1.);
  }
  vec3 geology(int m,vec3 w,vec3 n,vec3 ray,float dist){
    vec2 p=w.xz+vec2(.73,.38)*w.y;
    float soil=clouds(p*.027);
    float scrub=grain(p*.163);
    vec3 grit=texture2D(ballast,p*.073).rgb;
    float ridges=tint.r;
    vec3 albedo;
    float facing=pow(sat(dot(ray,sun)),4.);
    vec3 direct=mix(vec3(1.09,.61,.296),vec3(.132,.192,.318),night);
    float cover=1.-rain;
    float snow=0.;
    if(m==26){
      vec2 center=w.xz+vec2(225.,111.);
      float phi=atan(center.x,center.y)+.018*(soil-.5)+.011*(scrub-.5);
      // Narrow striations follow the fall line. Varying their width across
      // the slope keeps some runnels filled long after the ridges thaw.
      vec2 line=vec2(phi*1.84,w.y*.014);
      float valley=clouds(line+soil*.024+scrub*.018);
      float flutes=grain(line*vec2(1.54,.88)+ridges*.011);
      float gully=ridges*.55+(valley-.5)*1.61+(flutes-.5)*1.67;
      float scree=clouds(p*.054+grit.rb*.04)+.46*(scrub-.5);
      float frost=w.y+(n.y-.64)*29.-gully*30.+(scree-.5)*32.+(soil-.5)*18.;
      snow=smoothstep(41.,51.,frost);
      float blue=sat(.36+ridges*.32+(valley-.43)*.74);
      vec3 stone=mix(vec3(.139,.176,.261),vec3(.288,.273,.349),blue);
      float east=dot(normalize(center),vec2(.433,-.901));
      float shade=sat(.39-.476*n.z-.136*gully+.72*(valley-.5)+east*.49);
      float spur=clouds(line+vec2(.0031,-.002)+soil*.024+scrub*.018)-valley;
      shade=sat(.204+shade*.696+spur*1.39+(flutes-.5)*1.047+(scrub-.5)*1.23);
      vec3 ice=mix(vec3(.389,.518,.759),vec3(.959,.836,.817),shade);
      ice=mix(ice,vec3(1.58,1.025,.777),smoothstep(.38,.93,shade)*.95);
      ice*=.84+.32*scree;
      stone*=vec3(.69,.78,.85)+vec3(.91,.514,.369)*shade;
      stone+=vec3(.387,.236,.17)*pow(shade,3.);
      albedo=mix(stone*(.72+flutes*.6),ice,snow);
      n=normalize(n+vec3(grit.r-.5,.0,grit.b-.5)*.49);
      direct*=.79;
    }else{
      float ledge=smoothstep(.451,.633,n.y+(soil-.53)*.61+(scrub-.5)*.927)*smoothstep(-3.936,-1.62,w.y);
      float dry=sat(soil*.6+scrub*1.34-.50);
      vec3 lichen=mix(vec3(.055,.122,.113),vec3(.241,.286,.127),dry);
      vec3 rock=mix(vec3(.199,.201,.253),vec3(.441,.395,.326),sat(soil+.27*(ridges-.5)));
      float fault=clouds(vec2(w.x+w.z,w.y+.16*w.z)*vec2(.132,.352));
      rock*=(.373+grit.g*1.718)*(.626+.7*fault);
      if(m==8)lichen=mix(vec3(.127,.182,.224),vec3(.181,.251,.254),dry);
      albedo=mix(rock,lichen*(.356+1.23*scrub+.143*soil),ledge);
      albedo*=.61+.84*sat(ridges);
      albedo*=.511+.489*smoothstep(-4.63,-3.69,w.y);
      n=normalize(n+vec3(grit.r-.5,.0,grit.b-.5)*(.716-.24*ledge));
    }
    float light=daylight(w,n);
    float nd=sat(dot(n,sun)*.91+.119);
    float fill=.82+.181*n.y;
    vec3 diffuse=direct*mix(nd,nd*.79+.16,snow)*mix(.26,light,cover)*cover;
    vec3 sky=mix(vec3(.435,.531,.69),vec3(.111,.198,.338),night);
    sky+=vec3(.338,.283,.252)*snow*(1.-night);
    vec3 rgb=albedo*(sky*fill+diffuse);
    rgb+=snow*vec3(.106,.154,.242)*night;
    rgb+=vec3(.259,.122,.084)*snow*(1.-night)*(1.-rain)*smoothstep(.52,.98,nd+.21);
    rgb=aerial(rgb,w,ray,dist,1.);
    // A ribbon of mist blows across the foothills below the snowline.
    vec2 wind=vec2(dot(w.xz,vec2(.32,-.931))*.0038-time*.00091,w.y*.027);
    float vapor=clouds(wind+soil*.026)+.36*grain(wind*4.43)+.19*scrub;
    float bank=clouds(wind*vec2(.47,.23))-.5;
    float ribbon=1.-smoothstep(.4,13.,abs(w.y-23.+bank*26.));
    ribbon+=.64*(1.-smoothstep(.7,5.,abs(w.y-38.+bank*15.)));
    float mist=smoothstep(88.,212.,dist)*ribbon*smoothstep(.62,1.01,vapor);
    return mix(rgb,horizon(ray)+vec3(.191,.096,.088)*(1.-night),mist*.611);
  }`;

// Vertices cluster around the rail corridor, where the pitch of a wave is
// visible against a hull. The normals below use the very same swell phases.
const waves = [
  // wave vector (x, z), angular speed, amplitude in metres
  [0.638, 0.232, 2.064, 0.068],
  [-0.298, 0.768, -2.397, 0.041],
  [0.286, -0.125, 1.437, 0.056],
];
export function waveHeight(x, z, t) {
  let height = 0;
  for (const [kx, kz, omega, amplitude] of waves) {
    height += amplitude * Math.sin(x * kx + z * kz + t * omega);
  }
  return height;
}
// Fit the floating hull to four samples of the same surface the GPU draws.
// The sampling footprint grows with the actual dimensions of each boat.
export function waterline(x, z, yaw, halfLength, halfBeam, time) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  const bow = waveHeight(x + dx * halfLength, z + dz * halfLength, time);
  const stern = waveHeight(x - dx * halfLength, z - dz * halfLength, time);
  const port = waveHeight(x - dz * halfBeam, z + dx * halfBeam, time);
  const starboard = waveHeight(x + dz * halfBeam, z - dx * halfBeam, time);
  return {
    height: (bow + stern + port + starboard) * 0.25,
    pitch: Math.atan2(stern - bow, 2 * halfLength),
    roll: Math.atan2(starboard - port, 2 * halfBeam),
  };
}
const swell = `
  uniform vec3 launch;
  ${waves.map(([x, z], i) => `const vec2 ${'abc'[i]}=vec2(${x},${z});`).join('\n')}
  vec3 swell(vec2 p,float t){
    return vec3(dot(p,a),dot(p,b),dot(p,c))+vec3(${waves.map((w) => w[2])})*t;
  }
  const vec3 size=vec3(${waves.map((w) => w[3])});
`;
export const seaVertex =
  swell +
  `
  uniform float time;
  varying vec3 world;
  void main(){
    vec3 local=position;
    local.xy*=.163+.837*abs(position.xy)/373.;
    world=(modelMatrix*vec4(local,1.)).xyz;
    world.y+=dot(size,sin(swell(world.xz,time)));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

export const seaFragment =
  common +
  swell +
  `
  varying vec3 world;
  uniform mat4 moorings;
  uniform sampler2D reflection,shoreMask,terrainDepth;
  uniform mat4 terrainVP;
  // Angle behind the boat on its elliptical course, and distance on
  // either side of the wake. Bow waves turn into two trails of broken foam.
  vec2 wake(vec2 p,float foam){
    vec2 scaled=(p+vec2(20.2,-1.))/vec2(8.6,16.);
    float angle=atan(scaled.y,scaled.x);
    float arc=mod(launch.z-angle+.54,6.2831853)-.54;
    float trail=arc*length(vec2(-8.6*sin(angle),16.*cos(angle)));
    float across=abs(length(scaled)-1.)*length(vec2(8.6*cos(angle),16.*sin(angle)));
    float spread=max(.15,1.061+.248*trail);
    float crest=across-spread;
    float fade=smoothstep(-3.76,-1.67,trail)*(1.-smoothstep(2.,21.,trail));
    float spray=fade*(.537*exp(-abs(crest+.98*foam-.493)*3.42)+
                .648*smoothstep(1.13,3.54,trail)*(1.-smoothstep(.114,spread,across)));
    float wave=sin(crest*7.9+foam*6.)*fade*exp(-abs(crest)*1.25);
    return vec2(spray,wave);
  }
  float land(vec2 uv,float mip){
    return textureLod(shoreMask,uv,mip).r;
  }
  // Signed waterline distance. Narrow the hull towards the bow.
  float hull(vec2 p,vec2 forward,vec2 radius){
    vec2 local=vec2(dot(p,vec2(forward.y,-forward.x)),dot(p,forward))/radius;
    local.x/=clamp(1.-local.y*.31,.56,1.31);
    return (length(local)-1.)*radius.x;
  }
  // Shorter waves travel slower. Attenuate each band as it recedes below
  // the pixel footprint so that the sun path doesn't turn into white noise.
  vec2 facets(vec2 p,float footprint,vec2 warp){
    vec2 q=p+warp*.357;
    vec4 k=vec4(4.72,8.35,15.46,24.3);
    vec4 phase=k*(q.x+q.y*vec4(.38,-.178,.134,-.415))+time*vec4(6.82,9.12,12.37,15.6);
    vec4 v=cos(phase)*(1.+sin(phase)*.34)*(1.-smoothstep(.72,3.8,footprint*k));
    return vec2(dot(v,vec4(.026,.023,.019,.016)),dot(v,vec4(.011,-.005,.004,-.007)));
  }
  void main(){
    vec3 d=world-cameraPosition;
    vec3 ray=normalize(d);
    float dist=length(d);
    vec2 p=world.xz;
    float near=1.-smoothstep(27.,124.,dist);
    vec2 u=p*mat2(.606,-.795,.795,.606);
    vec3 gradient=size*cos(swell(p,time));
    vec2 slope=a*gradient.x+b*gradient.y+c*gradient.z;
    vec2 drift=time*vec2(.007,-.009);
    vec2 waves=texture2D(noiseMap,u*vec2(.018,.058)+drift).gb-.5;
    vec2 wind=texture2D(noiseMap,u.yx*vec2(.067,.029)+drift.yx*1.6).bg-.5;
    vec2 chop=texture2D(noiseMap,u*vec2(.097,.256)+waves*.081-drift*3.1).gb-.5;
    vec2 ripple=texture2D(noiseMap,u*vec2(.183,.501)+wind*.123+drift*4.86).bg-.5;
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    vec2 slopes=waves*.306+wind*.256+near*(chop*.206+ripple*.165);
    vec2 capillary=facets(p,footprint,waves+wind);
    slopes+=capillary*(.76+rain*.779+.41*waves.x);
    float bubbles=grain(p*.092+slopes*.144+drift*.59);
    vec2 trail=wake(p,bubbles);
    vec2 shore=vec2(.5,.5)+p/vec2(288.,-648.);
    float shallows=land(shore,5.57);
    float breakwater=land(shore+slopes*.008,2.4);
    float curl=land(shore+slopes*.014,3.97);
    vec2 heading=normalize(vec2(-8.6*sin(launch.z),16.*cos(launch.z)));
    float contact=hull(p-launch.xy,heading,vec2(.882,2.93));
    for(int i=0;i<4;i++){
      vec4 mooring=moorings[i];
      vec2 relative=p-mooring.xy;
      if(dot(relative,relative)<36.)
        contact=min(contact,hull(relative,vec2(sin(mooring.z),cos(mooring.z)),vec2(.59,2.39)*mooring.w));
    }
    slopes+=(vec2(sin(u.y*6.417+time*3.93+waves.x*26.),sin(u.x*4.272-time*2.7+wind.y*17.))*.012)*near;
    if(rain>.001){
      slopes+=rain*(texture2D(noiseMap,u*.146+time*vec2(.039,-.118)).gb-.5)*.443;
      if(dist<30.){
        vec2 ring=impact(p*1.94,time*2.17)+impact(p.yx*2.65,time*2.43).yx;
        slopes+=ring*rain*(1.-smoothstep(.028,.22,footprint))*.42;
      }
    }
    slopes+=vec2(trail.y*.096,trail.y*.052);
    vec2 wave=(slopes-slope)*(.817+.291*near+.37*rain);
    vec3 normal=normalize(vec3(wave.x,1.,wave.y));
    vec3 r=reflect(ray,normal);
    vec2 uv=gl_FragCoord.xy/resolution.xy;
    uv.y=1.-uv.y;
    float warp=.74+.26*near;
    // Near the edge, draw the reflected scene a little more smoothly, so
    // distorted samples cannot smear the last row of pixels across the surf.
    vec2 fade=smoothstep(vec2(0.),vec2(.047),min(uv,1.-uv));
    vec2 shift=vec2(dot(wave,vec2(-ray.z,ray.x)),dot(wave,ray.xz));
    uv+=shift*vec2(.116,.594)*warp*fade;
    vec3 reflected=texture2D(reflection,clamp(uv,vec2(.001),vec2(.999))).rgb;
    float depth=sat(shallows*(1.73+waves.y*1.6)+curl*.317+.13*wind.x);
    float fresnel=pow(sat(1.+dot(ray,normal)),4.27);
    float subsurface=sat(.461+(.7*waves.y+chop.y)*2.65+world.y+4.6);
    vec3 location=(terrainVP*vec4(world,1.)).xyz*.5+.5;
    float visible=step(location.z-.002,texture2D(terrainDepth,location.xy).r);
    float sunlit=visible*(1.-rain)*(1.-night);
    vec3 deep=mix(vec3(.013,.149,.213),vec3(.021,.439,.418),depth);
    deep*=.69+subsurface*.45;
    deep+=vec3(.016,.14,.12)*sunlit*subsurface;
    deep=mix(deep,vec3(.007,.049,.097)+vec3(.006,.078,.115)*depth,night);
    vec3 water=mix(deep,reflected,.131+.691*fresnel-.092*depth+.072*night);
    water+=max(reflected-.581,vec3(0.))*(.417+night*1.12);
    water*=1.-.73*(1.-smoothstep(-.381,.561,contact));
    // Specular highlights consist of a broad reflection and crisp glints
    // on the wind-facing facets. Mask by the headlands and the sea gate.
    float ds=sat(dot(sun,r)), dm=sat(dot(moon,r));
    float focus=mix(2114.,238.,smoothstep(.05,.81,footprint));
    float glint=pow(ds,focus)*(.367+.00086*focus)+pow(ds,142.)*.206;
    vec3 gold=vec3(1.743,.927,.377)*glint*(.194+.806*visible);
    vec3 silver=vec3(.482,.728,1.183)*(pow(dm,focus*.62)+pow(dm,164.)*.243);
    water+=mix(gold,silver,night)*(1.-rain);
    water+=flash*(.128+.259*subsurface);
    // Warm lamps at the shrine and pier survive even when they are
    // smaller than a texel in the reflected scene.
    if(night>.001){
      float split=smoothstep(.454,.894,bubbles+wind.x*.16);
      vec3 light=mix(vec3(-53.,10.53,24.),vec3(-46.,1.4,6.),harbour);
      vec3 l=normalize(light-world);
      float beam=pow(sat(dot(normalize(l.xz),normalize(ray.xz))),418.);
      float trail=beam*split*smoothstep(.024,.257,r.y)*(1.-smoothstep(.651,.999,r.y));
      water+=vec3(.729,.371,.126)*trail*night;
    }
    // Swash runs up the actual shoreline. A second finer band breaks the
    // foam into islands and leaves a thin turbulent seam at the waterline.
    float phase=sin(time*2.3+waves.x*7.-curl*16.);
    float lace=smoothstep(.021,.42,breakwater+.38*curl+.068*phase+.52*(bubbles-.51));
    float seam=exp(-abs(contact-.086+.107*phase)*6.);
    float foam=sat(lace*(.277+.251*phase+.32*bubbles)+trail.x*1.16+.63*seam);
    float cells=clouds(p*vec2(.293,.471)+slopes*.069-drift*2.14);
    float air=smoothstep(.58-foam*.38,.841-foam*.38,bubbles*.54+cells*.46);
    vec3 froth=mix(vec3(.648,.828,.871)+sunlit*vec3(.408,.183,.081),vec3(.112,.233,.362),night);
    water=mix(water,froth,sat(foam*(.147+air*.82)));
    water+=mix(vec3(.016,.052,.045),vec3(.006,.026,.031),night)*min(1.,curl+trail.x);
    float haze=smoothstep(24.,156.,dist)*(.276+.421*rain);
    gl_FragColor=vec4(mix(water,horizon(ray),haze)+.44*glare(ray),1.);
  }`;
