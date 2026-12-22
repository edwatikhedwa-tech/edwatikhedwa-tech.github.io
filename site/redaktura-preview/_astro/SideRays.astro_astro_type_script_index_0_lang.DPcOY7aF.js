var e=Math.PI*2,t={"top-right":{flipX:0,flipY:0,side:0},"top-left":{flipX:1,flipY:0,side:0},"bottom-right":{flipX:0,flipY:1,side:0},"bottom-left":{flipX:1,flipY:1,side:0},right:{flipX:0,flipY:0,side:1},left:{flipX:1,flipY:0,side:1}},n=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,r=`#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uBlend;
uniform float uIntensity;
uniform float uSpread;
uniform float uDensity;
uniform float uSharpness;
uniform float uFalloff;
uniform float uGlow;
uniform float uSaturation;
uniform float uDust;
uniform float uOpacity;
uniform float uReveal;
uniform float uLight;
uniform vec3 uFrame;
uniform float uAim;
uniform vec3 uFocus;
uniform float uSway;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
}

float shafts(float u, float t, float seed, float aa) {
  float sway = (0.4 * sin(t * 0.31 + seed) + 0.24 * sin(t * 0.17 + seed * 2.3)) * uSway;
  float n = 0.7 * noise(vec2(u + sway + seed, t * 0.3)) + 0.3 * noise(vec2(u * 2.4 + sway * 1.5 + seed * 1.7, t * 0.45 + 3.0));
  float width = mix(0.5, 0.1, uSharpness);
  float s = mix(smoothstep(0.5 - width, 0.5 + width, n), 0.5, aa);
  return mix(0.05, 1.0, s);
}

float motes(vec2 p, float cell, float t, float seed) {
  p += vec2(t * 0.021, -t * 0.013) + seed * 7.31;
  vec2 grid = p / cell;
  vec2 id = floor(grid);
  vec2 f = grid - id;
  float h = hash(id + seed);
  if (h > 0.5) return 0.0;
  vec2 center = 0.25 + 0.5 * vec2(hash(id + 1.7 + seed), hash(id + 3.1 + seed));
  center += 0.1 * vec2(sin(t * 0.7 + h * 31.0), cos(t * 0.6 + h * 23.0));
  float size = mix(0.035, 0.09, hash(id + 5.3 + seed));
  float edge = length(fwidth(grid)) * 0.7;
  float twinkle = 0.55 + 0.45 * sin(t * 1.9 + h * 41.0);
  return (1.0 - smoothstep(size - edge, size + edge, length(f - center))) * twinkle;
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 q = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  if (uFrame.x > 0.5) q.x = -q.x;
  if (uFrame.y > 0.5) q.y = -q.y;
  vec2 source = uFrame.z > 0.5 ? vec2(aspect * 0.5 + 0.42, 0.3) : vec2(aspect * 0.5 + 0.1, 0.62);
  float heading = (uFrame.z > 0.5 ? 3.42 : -2.48) + uAim + 0.035 * sin(uTime * 0.21) * uSway;
  vec2 v = q - source;
  float r = length(v);
  float angle = mod(atan(v.y, v.x) - heading + 3.14159265, 6.28318531) - 3.14159265;
  float t = uTime;
  float u = angle * uDensity;
  float aa = smoothstep(0.12, 0.45, fwidth(u));
  float offset = uSpread * 0.22;
  float fanA = exp(-pow((angle + offset) / uSpread, 2.0) * 1.4);
  float fanB = exp(-pow((angle - offset) / (uSpread * 1.15), 2.0) * 1.4);
  float focus = 1.0 + uFocus.z * exp(-pow((angle - uFocus.x) / uFocus.y, 2.0));
  float lightA = fanA * shafts(u, t, 0.0, aa) * focus;
  float lightB = fanB * shafts(u * 0.83, t * 0.6, 17.0, aa) * focus;
  float reach = 1.0 / (1.0 + pow(r / 0.4, uFalloff));
  vec3 glowColor = mix(uColorA, uColorB, uBlend);
  vec3 light = (uColorA * lightA * (1.0 - uBlend) + uColorB * lightB * uBlend) * 2.0 * reach;
  light += glowColor * uGlow * exp(-pow(r / 0.4, 2.0));
  if (uDust > 0.0) {
    float sparkle = motes(q, 0.06, t, 0.0) + 0.7 * motes(q, 0.038, t * 0.8, 9.0);
    light += mix(glowColor, vec3(1.0), 0.6) * sparkle * (lightA + lightB) * reach * uDust * 2.5;
  }
  light *= uIntensity * (1.0 - smoothstep(uReveal * 2.6 - 0.45, uReveal * 2.6, r)) * smoothstep(0.0, 0.35, uReveal);
  float gray = dot(light, vec3(0.2126, 0.7152, 0.0722));
  light = max(mix(vec3(gray), light, uSaturation), 0.0);
  float peak = max(light.r, max(light.g, light.b));
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uLight > 0.5) {
    vec3 ink = pow(light / max(peak, 1e-4), vec3(2.0)) * 0.75;
    float alpha = clamp(pow(1.0 - exp(-peak * 2.6), 2.5) * 0.9 * uOpacity + grain, 0.0, 1.0);
    fragColor = vec4(pow(ink, vec3(1.0 / 2.2)) * alpha, alpha);
    return;
  }
  float mapped = 1.0 - exp(-peak);
  vec3 tone = light * (mapped / max(peak, 1e-4));
  tone = mix(tone, vec3(mapped), smoothstep(0.7, 1.0, mapped) * 0.55);
  vec3 shown = clamp(tone * uOpacity, 0.0, 1.0);
  float alpha = max(shown.r, max(shown.g, shown.b));
  vec3 color = clamp(shown * alpha + grain, 0.0, 1.0);
  fragColor = vec4(min(color, vec3(alpha)), alpha);
}`;function i(e){let t=String(e||``).replace(`#`,``).trim(),n=parseInt(t,16);return isNaN(n)?[1,1,1]:[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function a(e,t,n){return Math.min(Math.max(e,t),n)}function o(o){if(o.dataset.initialized)return;o.dataset.initialized=`true`;let s=o.querySelector(`canvas.side-rays__canvas`);if(!s)return;let c={};try{c=JSON.parse(o.getAttribute(`data-siderays`)||`{}`)}catch{c={}}let l=s.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:`high-performance`});if(!l)return;function u(e,t){if(!l)return null;let n=l.createShader(e);return n?(l.shaderSource(n,t),l.compileShader(n),l.getShaderParameter(n,l.COMPILE_STATUS)?n:(console.error(l.getShaderInfoLog(n)),l.deleteShader(n),null)):null}let d=u(l.VERTEX_SHADER,n),f=u(l.FRAGMENT_SHADER,r);if(!d||!f)return;let p=l.createProgram();if(!p)return;if(l.attachShader(p,d),l.attachShader(p,f),l.linkProgram(p),!l.getProgramParameter(p,l.LINK_STATUS)){console.error(l.getProgramInfoLog(p));return}let m={uResolution:l.getUniformLocation(p,`uResolution`),uTime:l.getUniformLocation(p,`uTime`),uColorA:l.getUniformLocation(p,`uColorA`),uColorB:l.getUniformLocation(p,`uColorB`),uBlend:l.getUniformLocation(p,`uBlend`),uIntensity:l.getUniformLocation(p,`uIntensity`),uSpread:l.getUniformLocation(p,`uSpread`),uDensity:l.getUniformLocation(p,`uDensity`),uSharpness:l.getUniformLocation(p,`uSharpness`),uFalloff:l.getUniformLocation(p,`uFalloff`),uGlow:l.getUniformLocation(p,`uGlow`),uSaturation:l.getUniformLocation(p,`uSaturation`),uDust:l.getUniformLocation(p,`uDust`),uOpacity:l.getUniformLocation(p,`uOpacity`),uReveal:l.getUniformLocation(p,`uReveal`),uLight:l.getUniformLocation(p,`uLight`),uFrame:l.getUniformLocation(p,`uFrame`),uAim:l.getUniformLocation(p,`uAim`),uFocus:l.getUniformLocation(p,`uFocus`),uSway:l.getUniformLocation(p,`uSway`)},h=l.createVertexArray(),g=c.origin||`top-right`,_={colorA:i(c.rayColor1||`#FFC46B`),colorB:i(c.rayColor2||`#96c8ff`),blend:a(c.blend??.88,0,1),frame:t[g]||t[`top-right`],speed:Math.max(0,c.speed??4.3)*.4,intensity:Math.max(0,c.intensity??2)*.75,spread:a(c.spread??2,.1,8)*.225,density:a(c.density??5,1,40),sharpness:a(c.sharpness??.5,0,1),tilt:a(c.tilt??0,-180,180)*Math.PI/180,falloff:a(c.falloff??1.6,.2,6),glow:Math.max(0,c.glow??1)*1.2,saturation:Math.max(0,c.saturation??1),dust:a(c.dust??0,0,1),followMouse:c.followMouse!==!1,mouseInfluence:a(c.mouseInfluence??.5,0,1),intro:c.intro!==!1,light:!!c.lightMode,opacity:a(c.opacity??1,0,1),maxRatio:a(c.maxDevicePixelRatio??2,.5,3)},v=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,y={x:0,y:0,inside:!1},b={value:0,velocity:0},x={angle:0,strength:0},S=Math.random()*100,C=_.intro&&!v?0:1,w=0,T=0,E=!0,D=document.visibilityState!==`hidden`;function O(){if(!s)return;let e=o.getBoundingClientRect(),t=Math.max(1,e.width),n=Math.max(1,e.height),r=Math.min(window.devicePixelRatio||1,_.maxRatio,Math.sqrt(24e5/(t*n))),i=Math.max(1,Math.round(t*r)),a=Math.max(1,Math.round(n*r));(s.width!==i||s.height!==a)&&(s.width=i,s.height=a)}function k(t){if(!l)return;let n=T?Math.min(.1,(t-T)/1e3):.016;T=t,v||(S+=n*_.speed),C=Math.min(1,C+n*1.6);let r=s.width/s.height,i=0,c=0,u=0;if(_.followMouse&&y.inside){let t=y.x/o.clientWidth*2-1,n=y.y/o.clientHeight*2-1,s=_.frame.flipX?-t*r*.5:t*r*.5,l=_.frame.flipY?n*.5:-n*.5,d=_.frame.side?r*.5+.42:r*.5+.1,f=_.frame.side?.3:.62,p=_.frame.side?3.42:-2.48,m=(Math.atan2(l-f,s-d)-p+Math.PI)%e-Math.PI;m<-Math.PI&&(m+=e),i=a(m*_.mouseInfluence,-.6,.6),c=m,u=1}let d=1-Math.exp(-n*9);x.angle+=(c-x.angle)*d,x.strength+=(u-x.strength)*d;let f=2*Math.sqrt(18);b.velocity+=((i-b.value)*18-b.velocity*f)*n,b.value+=b.velocity*n,l.viewport(0,0,s.width,s.height),l.useProgram(p),l.bindVertexArray(h),l.uniform2f(m.uResolution,s.width,s.height),l.uniform1f(m.uTime,S),l.uniform3f(m.uColorA,_.colorA[0],_.colorA[1],_.colorA[2]),l.uniform3f(m.uColorB,_.colorB[0],_.colorB[1],_.colorB[2]),l.uniform1f(m.uBlend,_.blend),l.uniform1f(m.uIntensity,_.intensity),l.uniform1f(m.uSpread,_.spread),l.uniform1f(m.uDensity,_.density),l.uniform1f(m.uSharpness,_.sharpness),l.uniform1f(m.uFalloff,_.falloff),l.uniform1f(m.uGlow,_.glow),l.uniform1f(m.uSaturation,_.saturation),l.uniform1f(m.uDust,_.dust),l.uniform1f(m.uOpacity,_.opacity),l.uniform1f(m.uReveal,1-(1-C)**3),l.uniform1f(m.uLight,+!!_.light),l.uniform3f(m.uFrame,_.frame.flipX,_.frame.flipY,_.frame.side),l.uniform1f(m.uAim,_.tilt+b.value),l.uniform3f(m.uFocus,x.angle,Math.max(.06,_.spread*.25),x.strength*1.4),l.uniform1f(m.uSway,+!v),l.drawArrays(l.TRIANGLES,0,3);let g=Math.abs(i-b.value)>1e-4||Math.abs(b.velocity)>1e-4||Math.abs(u-x.strength)>.001;(_.speed>0&&!v||C<1||g)&&E&&D&&(w=requestAnimationFrame(k))}function A(){!w&&E&&D&&(T=performance.now(),w=requestAnimationFrame(k))}function j(e){let t=o.getBoundingClientRect();y.x=e.clientX-t.left,y.y=e.clientY-t.top,y.inside=e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom,A()}function M(){y.inside=!1,A()}window.addEventListener(`pointermove`,j,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,M),new ResizeObserver(()=>{O(),A()}).observe(o),new IntersectionObserver(e=>{E=e.some(e=>e.isIntersecting),A()}).observe(o),document.addEventListener(`visibilitychange`,()=>{D=document.visibilityState!==`hidden`,A()}),O(),A()}function s(){document.querySelectorAll(`.side-rays-host`).forEach(o)}document.readyState===`loading`?document.addEventListener(`DOMContentLoaded`,s):s(),document.addEventListener(`astro:page-load`,s);