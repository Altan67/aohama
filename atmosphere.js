// The same sky colours and line of sight drive the sky, distant ridges,
// glass, wet metal, water and the view in the planar reflections.
export const common = `
  uniform float night, time, rain, harbour;
  uniform sampler2D noiseMap, panorama;
  uniform vec3 sun, resolution;
  const vec3 moon = vec3(-.754, .336, -.565);
  float sat(float x){return clamp(x,0.,1.);}
  float grain(vec2 p){return texture2D(noiseMap,p).b;}
  float clouds(vec2 p){return texture2D(noiseMap,p).g;}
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
    vec3 zenith=mix(vec3(.96,.57,.404),vec3(.159,.406,.687),dusk);
    vec3 sky=photo*mix(vec3(1.107,.712,.601),vec3(.468,.746,1.121),dusk);
    sky=mix(sky,zenith,.29)+vec3(.155,.077,.03)*align;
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
    float haze=1.-exp(-dist*density*(1.-high*.61));
    vec3 tint=mix(vec3(.417,.552,.728),vec3(.97,.609,.43),sunward*.792);
    tint=mix(tint,vec3(.118,.18,.319)+vec3(.091,.059,.053)*low,night);
    tint=mix(tint,horizon(ray),max(rain,low*.393));
    float layer=smoothstep(46.,181.,dist);
    float mist=low*layer*(.023+.271*clouds(w.xz*.0033+vec2(time*.00039,w.y*.014)));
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
    vec3 shade=mix(vec3(.384,.381,.489),vec3(.231,.334,.526),blue);
    vec3 peach=mix(vec3(1.07,.609,.449),vec3(.912,.741,.775),blue);
    vec3 cloud=mix(shade,peach,lit);
    cloud+=vec3(.376,.171,.061)*warmth+.18*warmth*rim;
    cloud=mix(cloud,vec3(.072,.138,.26)*(.74+lit),night);
    cloud=mix(cloud,mix(vec3(.294,.39,.455),vec3(.045,.079,.12),night)*(.57+.86*lit),rain);
    float alpha=mass*smoothstep(.011,.146,ray.y)*(.63+.221*rain);
    vec3 sky=mix(base,cloud,alpha);
    float haze=exp(-abs(ray.y-.117)*7.87);
    sky+=vec3(.154,.093,.041)*haze*(1.-night)*(1.-rain);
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
  void main(){
    vec3 ray=normalize(direction);
    vec3 color=atmosphere(ray,env(ray,0.));
    vec2 stars=ray.xz/(ray.y+1.15)*1.5;
    float mask=texture2D(noiseMap,stars,-2.).r;
    float clear=1.-rain;
    color+=night*clear*vec3(.8,.96,1.)*pow(mask,28.)*smoothstep(.06,.45,ray.y);
    float ds=length(ray-sun),dm=length(ray-moon);
    vec3 halo=vec3(1.,.571,.187)*(.43*exp(-10.*ds)+.562*exp(-32.*ds));
    float disk=1.-smoothstep(.011,.0127,ds);
    color+=glare(ray)*.73+(1.-night)*clear*(halo+vec3(1.2,1.1,.94)*disk);
    float craters=clouds((ray.xy-moon.xy)*18.84);
    color+=night*clear*vec3(.61,.781,1.)*(.173*exp(-6.*dm)+.29*exp(-22.*dm)+(.69+.582*craters)*(1.-smoothstep(.016,.0178,dm)));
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
      float frost=w.y+(n.y-.73)*17.-gully*24.+(scrub-.5)*24.+(soil-.5)*14.;
      snow=smoothstep(41.,51.,frost);
      float blue=sat(.36+ridges*.32+(valley-.43)*.74);
      vec3 stone=mix(vec3(.139,.176,.261),vec3(.288,.273,.349),blue);
      float shade=sat(.43-.637*n.z-.184*gully+.72*(valley-.5));
      float spur=clouds(line+vec2(.0031,-.002)+soil*.024+scrub*.018)-valley;
      shade=sat(.204+shade*.696+spur*1.39+(flutes-.5)*1.047+(scrub-.5)*1.23);
      vec3 ice=mix(vec3(.552,.686,.864),vec3(1.,.959,.954),shade);
      ice=mix(ice,vec3(1.47,1.048,.932),smoothstep(.58,1.,shade)*.856);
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
    float ribbon=1.-smoothstep(.4,14.,abs(w.y-23.));
    ribbon+=.57*(1.-smoothstep(1.,5.,abs(w.y-38.)));
    float mist=smoothstep(88.,212.,dist)*ribbon*smoothstep(.62,1.01,vapor);
    return mix(rgb,horizon(ray)+vec3(.184,.072,.076)*(1.-night),mist*.493);
  }`;

// Vertices cluster around the rail corridor, where the pitch of a wave is
// visible against a hull. The normals below use the very same swell phases.
const swell = `
  uniform vec3 launch;
  const vec2 a=vec2(.638,.232), b=vec2(-.298,.768), c=vec2(.286,-.125);
  vec3 swell(vec2 p,float t){
    return vec3(dot(p,a)+2.064*t,dot(p,b)-2.397*t,dot(p,c)+1.437*t);
  }
  const vec3 size=vec3(.057,.034,.049);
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
  uniform vec3 flash;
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
    vec2 slopes=waves*.376+wind*.318+near*(chop*.306+ripple*.247);
    float bubbles=grain(p*.092+slopes*.144+drift*.59);
    vec2 trail=wake(p,bubbles);
    vec2 shore=vec2(.5,.5)+p/vec2(288.,-648.);
    float shallows=land(shore,5.57);
    float breakwater=land(shore+slopes*.012,2.4);
    float curl=land(shore+slopes*.014,3.97);
    slopes+=(vec2(sin(u.y*6.417+time*3.93+waves.x*26.),sin(u.x*4.272-time*2.7+wind.y*17.))*.012)*near;
    if(rain>.001)slopes+=rain*(texture2D(noiseMap,u*.146+time*vec2(.039,-.118)).gb-.5)*.443;
    slopes+=vec2(trail.y*.096,trail.y*.052);
    vec2 wave=(slopes-slope)*(.774+.214*near+.48*rain);
    vec3 normal=normalize(vec3(wave.x,1.,wave.y));
    vec3 r=reflect(ray,normal);
    vec2 uv=gl_FragCoord.xy/resolution.xy;
    uv.y=1.-uv.y;
    float warp=.74+.26*near;
    // Near the edge, draw the reflected scene a little more smoothly, so
    // distorted samples cannot smear the last row of pixels across the surf.
    vec2 fade=smoothstep(vec2(0.),vec2(.047),min(uv,1.-uv));
    vec2 shift=vec2(dot(wave,vec2(-ray.z,ray.x)),dot(wave,ray.xz));
    uv+=shift*vec2(.082,.478)*warp*fade;
    vec3 reflected=texture2D(reflection,clamp(uv,vec2(.001),vec2(.999))).rgb;
    float depth=sat(shallows*(1.53+waves.y*1.6)+curl*.317+.075*wind.x);
    float fresnel=pow(sat(1.+dot(ray,normal)),4.27);
    float subsurface=sat(.461+(.7*waves.y+chop.y)*2.65+world.y+4.6);
    vec3 deep=mix(vec3(.021,.162,.232),vec3(.008,.326,.352),depth);
    deep*=.81+subsurface*.419;
    deep=mix(deep,vec3(.007,.042,.084)+.054*depth,night);
    vec3 water=mix(deep,reflected,.239+.632*fresnel-.121*depth);
    water+=max(reflected-.467,vec3(0.))*(.419+night*.97);
    float visible=step((terrainVP*vec4(world,1.)).z*.5+.498,texture2D(terrainDepth,(terrainVP*vec4(world,1.)).xy*.5+.5).r);
    // Specular highlights consist of a broad reflection and crisp glints
    // on the wind-facing facets. Mask by the headlands and the sea gate.
    float ds=sat(dot(sun,r)), dm=sat(dot(moon,r));
    float glint=pow(ds,3285.)*2.156+pow(ds,484.)*.244;
    vec3 gold=vec3(1.743,.927,.377)*glint*(.194+.806*visible);
    vec3 silver=vec3(.354,.631,.924)*(pow(dm,974.)+pow(dm,281.)*.215);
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
    float phase=sin(time*2.3+waves.x*7.+curl*16.);
    float lace=smoothstep(.013,.43,breakwater+.38*curl+.072*phase+.61*(bubbles-.51));
    float foam=sat(lace*(.266+.336*phase+.41*bubbles)+trail.x*1.31);
    float air=smoothstep(.539-foam*.246,.869-foam*.246,bubbles);
    vec3 froth=mix(vec3(.828,.91,.909),vec3(.136,.22,.306),night);
    water=mix(water,froth,sat(foam*(.21+air*.959)));
    water+=mix(vec3(.016,.052,.045),vec3(.006,.026,.031),night)*min(1.,curl+trail.x);
    float haze=smoothstep(24.,156.,dist)*(.276+.421*rain);
    gl_FragColor=vec4(mix(water,horizon(ray),haze)+.63*glare(ray),1.);
  }`;
