(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hair-canvas');
  const img = document.querySelector('.hero-art img');
  const button = document.querySelector('.motion-toggle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const narrow = matchMedia('(max-width: 760px)');
  const mobile = () => !fine.matches || narrow.matches;
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, powerPreference:'low-power'});
  if (!gl) { button.hidden = true; return; }
  const vert = 'attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const frag = `precision mediump float;
  varying vec2 uv; uniform sampler2D photo; uniform vec2 crop; uniform vec2 wind; uniform float time;
  void main(){
    vec2 q=vec2(uv.x,1.-uv.y); q=(q-.5)*crop+.5;
    vec2 aim=wind; // Smoothed pointer direction, normalized to -1..1.
    vec2 center=vec2(.51,.52);
    vec2 local=q-center;
    float head=1.-smoothstep(.76,1.12,length(local/vec2(.285,.48)));
    float neck=1.-smoothstep(.76,.94,q.y);
    // Small depth-weighted perspective shift, anchored at the neck.
    float depth=max(0.,1.-dot(local/vec2(.29,.48),local/vec2(.29,.48)));
    vec2 turn=vec2(aim.x*.010*depth,aim.y*.004*depth)*neck;
    float angle=aim.x*.012*head*neck;
    vec2 tilt=vec2(-local.y,local.x)*angle;
    vec2 faceUV=q-turn-tilt;
    // Localized gaze displacement; eyelids stay anchored outside the iris region.
    float leftEye=1.-smoothstep(.30,1.,length((faceUV-vec2(.402,.408))/vec2(.044,.023)));
    float rightEye=1.-smoothstep(.30,1.,length((faceUV-vec2(.583,.407))/vec2(.044,.023)));
    vec2 gaze=vec2(aim.x*.0032,aim.y*.0017)*max(leftEye,rightEye);
    vec2 sampleUV=faceUV-gaze;
    float face=length((q-vec2(.51,.55))/vec2(.245,.43));
    float tips=smoothstep(1.05,1.85,face);
    float edge=smoothstep(0.,.09,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
    vec3 base=texture2D(photo,q).rgb;
    float hairColor=smoothstep(.22,.48,base.g/max(base.r,.01))*smoothstep(.10,.30,base.r);
    // Only the cursor-facing side receives the slow breeze, directed away from it.
    float side=smoothstep(-.04,.18,(q.x-.51)*sign(aim.x));
    float strength=smoothstep(.04,.65,abs(aim.x));
    float strand=q.x*62.+sin(q.y*3.8)*4.;
    float phase=sin(strand)*2.1;
    float sway=sin(time*.55+phase)*.20+sin(time*.83+phase*1.7)*.07;
    float gust=.78+sin(time*.29)*.14;
    vec2 drift=vec2(-sign(aim.x)*.012,-.003+aim.y*.002)*(gust+sway);
    drift*=tips*edge*hairColor*side*strength;
    gl_FragColor=texture2D(photo,clamp(sampleUV-drift,vec2(.001),vec2(.999)));

  }`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader compilation failed');return s;}
  let program;
  try { program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed'); }
  catch { button.hidden=true;return; }
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const crop=gl.getUniformLocation(program,'crop'),wind=gl.getUniformLocation(program,'wind'),time=gl.getUniformLocation(program,'time');
  let enabled=true,visible=true,ready=false,frame=0,last=0,x=0,y=0,tx=0,ty=0,touchUntil=0;
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio,mobile()?1:1.5);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);gl.viewport(0,0,canvas.width,canvas.height);const ratio=r.width/r.height,source=img.naturalWidth/img.naturalHeight;gl.uniform2f(crop,ratio<source?ratio/source:1,ratio>source?source/ratio:1);}
  function allowed(){return ready&&enabled&&!reduce.matches&&visible&&!document.hidden;}
  function draw(ms){frame=0;if(!allowed())return;if(mobile()&&ms-last<1000/30){frame=requestAnimationFrame(draw);return;}if(mobile()&&ms>touchUntil){tx=Math.sin(ms*.00022)*.65;ty=Math.sin(ms*.00016)*.2;}const dt=Math.min((ms-last)/1000,.05);last=ms;const ease=1-Math.exp(-dt*2.8);x+=(tx-x)*ease;y+=(ty-y)*ease;gl.uniform2f(wind,x,y);gl.uniform1f(time,ms/1000);gl.drawArrays(gl.TRIANGLES,0,6);canvas.classList.add('ready');frame=requestAnimationFrame(draw);}
  function sync(){cancelAnimationFrame(frame);frame=0;canvas.classList.remove('ready');if(allowed()){resize();last=performance.now();frame=requestAnimationFrame(draw);}}
  function load(){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);ready=true;sync();}
  if(img.complete&&img.naturalWidth)load();else img.addEventListener('load',load,{once:true});
  function point(e){const r=hero.getBoundingClientRect();tx=(e.clientX-r.left-r.width/2)/r.width*2;ty=(e.clientY-r.top-r.height/2)/r.height*2;touchUntil=performance.now()+2400;}
  hero.addEventListener('pointermove',point,{passive:true});
  hero.addEventListener('pointerdown',point,{passive:true});
  hero.addEventListener('pointerleave',()=>{tx=ty=0;});
  button.addEventListener('click',()=>{enabled=!enabled;button.textContent=enabled?'Анимация: вкл.':'Анимация: выкл.';button.setAttribute('aria-pressed',String(enabled));sync();});
  reduce.addEventListener('change',sync);fine.addEventListener('change',sync);narrow.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  new ResizeObserver(()=>{if(ready)resize();}).observe(hero);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}).observe(hero);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;sync();button.hidden=true;});
})();
