(() => {
  const root = document.documentElement;
  const toggle = document.querySelector(".switch");
  const photo = document.querySelector("figure img");

  function showLanguage(lang) {
    const en = lang === "en";
    root.lang = lang;
    toggle.textContent = en ? "繁中" : "EN";
    toggle.setAttribute("aria-label", en ? "切換至繁體中文" : "Switch to English");
    document.title = en ? "LINK | CMD Lab Annual Performance 2027" : "聲繫 LINK｜CMD Lab 年度演出 2027";
    photo.alt = en ? "CMD Lab members performing together on stage" : "CMD Lab 成員在舞台上合奏";
    for (const a of document.querySelectorAll("[data-venue]")) {
      a.href = a.href.replace(/\/(en|tc)\/stth\//, en ? "/en/stth/" : "/tc/stth/");
    }
  }

  showLanguage(root.lang);
  toggle.addEventListener("click", () => {
    showLanguage(root.lang === "en" ? "zh-Hant" : "en");
    try { localStorage.setItem("cmd-language", root.lang); } catch { /* Private browsing */ }
  });
  window.addEventListener("pageshow", () => {
    try { showLanguage(localStorage.getItem("cmd-language") === "en" ? "en" : "zh-Hant"); } catch {}
  });

  const art = document.querySelector(".art");
  const hero = document.getElementById("link-art");
  const group = document.getElementById("filaments");
  const main = document.querySelector("main");
  const programme = document.getElementById("programme");
  const visit = document.getElementById("visit");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const svg = (type, attrs = {}) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => v*v*(3-2*v);
  const mix = (a,b,t) => a+(b-a)*t;
  const point = (x,y) => x.toFixed(2)+" "+y.toFixed(2);
  const cubic = (a,b,c) => "C"+point(...a)+" "+point(...b)+" "+point(...c);
  // Each knot stores a position and one shared tangent for both sides.
  const out = ([x,y,u,v,,length=v]) => [x+u,y+length];
  const into = ([x,y,u,v]) => [x-u,y-v];
  const join = (a,b) => cubic(out(a),into(b),b);
  const lerp = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];

  // De Casteljau subdivision gives the exact visible arc and its moving tangent.
  function split(a,b,t) {
    const p = lerp(a,out(a),t), q = lerp(out(a),into(b),t), r = lerp(into(b),b,t);
    const h = lerp(p,q,t), end = lerp(h,lerp(q,r,t),t);
    return {p,h,end};
  }

  const count = 108;
  const strands = Array.from({length:count}, (_,i) => {
    const angle = 2*Math.PI*i/count;
    return {path:svg("path"), a:Math.cos(angle), b:Math.sin(angle), i};
  });
  group.replaceChildren(...strands.map(s=>s.path));
  let layout, frame = 0, x = 0, y = 0, goalX = 0, goalY = 0;
  const cues = svg("g");
  const tip = svg("circle",{class:"tip",r:4});
  const ink = svg("linearGradient",{id:"thread-ink",gradientUnits:"userSpaceOnUse"});

  function loop({a,b}, pull, project) {
    // Drawing out the ribbon stretches the same lower lobe that responds to the pointer.
    const tension = pull*(1-b)*.5;
    return [
      project(451+37*a+30*x,340+60*b+26*y+9*pull,157-68*b,-225+38*a+40*x),
      project(756+85*a,219+125*b+16*y,66-70*b+26*x,159-36*a),
      project(449-36*a-28*x,336-44*b-32*y,-212+36*b,-150+74*a-40*y),
      project(156+82*a+12*x+18*tension,467-100*b-16*y+22*tension,61+72*b-28*x+15*tension,190+43*a)
    ];
  }

  // The open filaments traverse the entire page. Only the leading, unfinished
  // cubic is cut. The growing bundle tapers into a single moving endpoint.
  function trace(path, route, progress, cut) {
    let d = path;
    for (let j=1; j<route.length; j++) {
      const a = route[j-1], b = route[j];
      if (progress <= a[4]) break;
      if (progress >= b[4]) {
        d += join(a,b);
      } else {
        const t = (progress-a[4])/(b[4]-a[4]);
        const arc = split(a,b,t);
        d += cubic(arc.p,lerp(arc.h,cut.h,t),cut.end);
        break;
      }
    }
    return d;
  }

  function paint() {
    const {maxScroll, first, project, route, phone, marks} = layout || {};
    const progress = !layout ? 0 : reduce.matches || maxScroll-window.scrollY<1 ? 1 : clamp(window.scrollY/maxScroll);
    const pull = layout ? smooth(clamp(progress/first)) : 0;
    const redrawLoop = !layout || x!==layout.x || y!==layout.y || pull!==layout.pull;
    let cut;
    if (layout) {
      const spine = route(0,progress);
      const j = spine.findIndex(k=>k[4]>progress);
      if (j>0 && progress>spine[j-1][4]) {
        const a = spine[j-1], b = spine[j];
        cut = split(a,b,(progress-a[4])/(b[4]-a[4]));
      }
      tip.style.visibility = cut ? "visible" : "hidden";
      if (cut) tip.setAttribute("transform","translate("+point(...cut.end)+")");
      for (const {mark,end} of marks) mark.style.visibility = progress>=end ? "visible" : "hidden";
    }
    for (const s of strands) {
      const offset = s.i-(phone ? 54 : 81);
      const open = layout && Math.abs(offset)<=8;
      if (!redrawLoop && !open) continue;
      const band = offset/8;
      if (redrawLoop) {
        const [a,b,c,d] = loop(s,pull,project || ((...args)=>args));
        const start = "M"+point(...a)+join(a,b)+join(b,c);
        if (!open) {
          s.path.setAttribute("d",start+join(c,d)+join(d,a)+"Z");
          continue;
        }
        // Leave the loop at its descending edge on phones, at its base on desktop.
        // Each strand keeps its own moving exit point, direction and colour.
        const arc = phone ? split(c,d,.80) : split(d,a,.14);
        s.prefix = start+(phone ? "" : join(c,d))+cubic(arc.p,arc.h,arc.end);
        const [ex,ey] = arc.end;
        const factor = phone ? .29 : 1.55-.20*band;
        s.handle = [ex+(ex-arc.h[0])*factor, ey+(ey-arc.h[1])*factor];
      }
      const knots = route(band,progress);
      const prefix = s.prefix+cubic(s.handle,into(knots[0]),knots[0]);
      s.path.setAttribute("d",trace(prefix,knots,progress,cut));
    }
    if (layout) Object.assign(layout,{x,y,pull});
  }

  // Pointer and scroll share a single animation clock. No idle animation.
  function queue() {
    if (frame) return;
    frame = requestAnimationFrame(()=>{
      frame = 0;
      x += (goalX-x)*.14;
      y += (goalY-y)*.14;
      if (Math.abs(goalX-x)+Math.abs(goalY-y)<.004) {
        x = goalX;
        y = goalY;
      } else queue();
      paint();
    });
  }
  function move(u,v) {
    if (goalX===u && goalY===v) return;
    goalX = u;
    goalY = v;
    queue();
  }
  // Let the pointer follow the emerging curve beyond the artwork's box.
  // Attenuate the response near the first cue instead of snapping at the edge.
  const surface = main || art;
  surface.addEventListener("pointermove", e=>{
    if (!pointer.matches) return;
    const r = art.getBoundingClientRect();
    const tail = layout ? layout.firstCue-window.scrollY-r.bottom : 0;
    const below = Math.max(0,e.clientY-r.bottom);
    const outside = Math.max(0,r.left-e.clientX,e.clientX-r.right,r.top-e.clientY);
    const gain = smooth(clamp(1-outside/64))*smooth(clamp(1-below/Math.max(64,tail)));
    move(gain*(2*clamp((e.clientX-r.left)/r.width)-1),gain*(2*clamp((e.clientY-r.top)/r.height)-1));
  });
  surface.addEventListener("pointerleave",()=>move(0,0));
  pointer.addEventListener("change",()=>{
    cancelAnimationFrame(frame);
    frame = x = y = goalX = goalY = 0;
    paint();
  });
  paint();
  if (!main || !("ResizeObserver" in window)) return;
  const sheet = svg("svg",{class:"sound-thread","aria-hidden":"true",focusable:"false"});
  main.append(sheet);
  root.classList.add("with-thread");
  if (getComputedStyle(sheet).position!=="absolute") {
    sheet.remove();
    root.classList.remove("with-thread");
    return;
  }
  // Keep the original viewport as a responsive size reference. All visible
  // curves now live in one coordinate system on one pointer-transparent SVG.
  const defs = svg("defs");
  defs.append(ink);
  sheet.append(defs,group,cues,tip);
  group.setAttribute("fill","none");
  group.setAttribute("stroke","url(#thread-ink)");
  group.setAttribute("stroke-linecap","round");

  function measure() {
    const base = main.getBoundingClientRect(), matrix = hero.getScreenCTM();
    if (!matrix || !matrix.a || !base.width) return;
    const scale = matrix.a, left = matrix.e-base.left, top = matrix.f-base.top;
    const project = (u,v,du=0,dv=0) => [left+scale*u,top+scale*v,scale*du,scale*dv];
    const box = el=>{
      const r = el.getBoundingClientRect();
      return {top:r.top-base.top,bottom:r.bottom-base.top,left:r.left-base.left,
        right:r.right-base.left,middle:(r.top+r.bottom)/2-base.top};
    };
    const narrow = matchMedia("(max-width:800px)").matches;
    const phone = matchMedia("(max-width:690px)").matches;
    const stack = box(programme), pic = box(programme.querySelector("figure"));
    const story = box(programme.querySelector(".story"));
    const details = box(visit), list = box(visit.querySelector("dl"));
    const title = box(document.getElementById("details-heading"));
    const labels = [...visit.querySelectorAll("dt")].map(dt=>
      box(dt.querySelector('[lang="'+root.lang+'"]') || dt)
    );
    const w = stack.right-stack.left, edge = story.left/2;
    const pX = narrow ? edge : (pic.right+story.left)/2;
    const vX = narrow ? edge : (title.right+list.left)/2;
    const pY = box(programme.querySelector(".kicker")).middle;
    const pEnd = Math.max(pic.bottom,story.bottom);
    const vY = narrow ? title.middle : labels[0].middle;
    const mid = stack.top, turn = box(document.querySelector(".headline-info")).top-16;
    const [sx,sy] = project(156,567);
    const endY = base.height-6, endX = stack.left+(narrow?38:w*.09);
    const readingLine = root.clientHeight*.55-base.top-window.scrollY;
    const maxScroll = Math.max(0,root.scrollHeight-root.clientHeight);
    const arrival = py=>{
      const fraction = (py-sy)/(endY-sy);
      return Math.max(.62*fraction,Math.min(.32+.68*fraction,(py-readingLine)/(maxScroll||1)));
    };
    const first = arrival(pY);
    const marks = [];
    cues.replaceChildren();
    function cue(cx,cy,end,r=4) {
      const mark = svg("circle",{class:"cue",cx,cy,r});
      cues.append(mark);
      marks.push({mark,end});
    }
    cue(pX,pY,first,5);
    cue(vX,vY,arrival(vY),5);
    const rows = narrow ? labels : labels.slice(1);
    for (const row of rows) cue(vX,row.middle,arrival(row.middle));
    cue(endX,endY,1);

    // Extend the hero gradient along its original axis, adding stops only
    // beyond the purple edge. There is no colour or stroke change at the bend.
    const [ox,oy] = project(63,546), dx = scale*762, dy = -scale*438;
    const far = Math.min(-.1,((endX-ox)*dx+(endY-oy)*dy)/(dx*dx+dy*dy));
    ink.setAttribute("x1",ox+far*dx);
    ink.setAttribute("y1",oy+far*dy);
    ink.setAttribute("x2",ox+dx);
    ink.setAttribute("y2",oy+dy);
    const palette = [[far,"#4823df"],[far*.78,"#1654e8"],[far*.55,"#009e88"],[far*.32,"#1766ed"],
      [0,"#5122d8"],[.38,"#2140eb"],[.57,"#1153ee"],[.84,"#008eaf"],[1,"#00ac7e"]];
    ink.replaceChildren(...palette.map(([t,color])=>svg("stop",{offset:(t-far)/(1-far),"stop-color":color})));
    group.setAttribute("stroke-width",scale*1.26);

    // Coordinates past the artwork are tied to real content, not a fixed
    // page height. The last value of each knot is its scroll arrival time.
    function route(band,progress) {
      const knots = [];
      const add = (cx,cy,ux,uy,t,outY=uy)=>knots.push([cx,cy,ux,uy,t,outY]);
      const fan = t=>band*smooth(clamp((progress-t)/.065));
      const reach = stack.left+w*(phone ? .70 : .79);
      const a = fan(0), pull = smooth(clamp(progress/first));
      if (phone) {
        add(edge,turn,0,33,0);
        add(edge+3*fan(first*.27),mid-44,0,32,first*.27);
      } else {
        const gap = mid-sy;
        add(mix(sx,reach,.51)+scale*(26*x+25*pull),sy+gap*.70+scale*(18*y+12*pull+16*a),
          (reach-sx)*.215,gap*.125,0);
      }
      const bendTime = first*(phone ? .61 : narrow ? .32 : .46);
      const b = fan(bendTime);
      add(reach+scale*20*x+b*(phone?17:38),mid+scale*13*y+13*b,0,phone?23:39,bendTime);
      add(pX,pY,0,Math.min(45,(pY-mid)*.5),first);

      function hum(cx,from,to,space,exitLength) {
        const h = to-from, amp = Math.min(space*.72,h*.068);
        const beats = [0,0,.19,-.5,.98,-.83,.42,-.16,0,0];
        const step = h/(beats.length-1), start = arrival(from), end = arrival(to);
        knots.at(-1)[5] = step*.4;
        for (let i=1; i<beats.length; i++) {
          const t = mix(start,end,i/(beats.length-1));
          const gain = fan(t);
          const last = i===beats.length-1;
          add(cx+beats[i]*amp*(.64+.36*gain),last?to:from+i*step,0,step*(.38+.16*gain),last?end:t);
        }
        if (exitLength) knots.at(-1)[5] = exitLength;
      }
      hum(pX,pY,pEnd,narrow?edge-5:pX-pic.right-8,(details.top-pEnd)*.62);
      const sign = narrow ? 1 : -1;
      const clear = title.top-12;
      const t = mix(arrival(pEnd),arrival(narrow ? clear : vY),.48);
      const lift = Math.min(1,(details.top-pEnd)/80,(vY-details.top)/80);
      add(stack.left+w*(narrow ? .68 : .21)+sign*fan(t)*.035*w,details.top+fan(t)*10,0,49*lift,t);
      // On stacked layouts finish the bend above the heading. Keep the
      // last stretch in the gutter even if the title wraps.
      if (narrow) {
        const run = (vY-clear)/3;
        add(vX,clear,0,32,arrival(clear),run);
        add(vX,vY,0,run,arrival(vY));
      } else {
        add(vX,vY,0,Math.min(36,(vY-details.top)*.46),arrival(vY));
      }
      let previous = vY;
      for (const row of rows) {
        hum(vX,previous,row.middle,narrow?edge-5:list.left-vX-8);
        previous = row.middle;
      }
      knots.at(-1)[5] = (endY-previous)*.64;
      add(endX,endY,0,34+16*band,1);
      return knots;
    }
    layout = {maxScroll,first,firstCue:base.top+window.scrollY+pY,project,route,phone,marks};
    paint();
  }

  window.addEventListener("scroll",()=>{if (!reduce.matches) queue();},{passive:true});
  let pending = 0;
  function scheduleMeasure() {
    if (pending) return;
    pending = requestAnimationFrame(()=>{pending=0;measure();});
  }
  const observer = new ResizeObserver(scheduleMeasure);
  [main,hero,programme,visit,document.querySelector("footer")].forEach(el=>observer.observe(el));
  toggle.addEventListener("click",scheduleMeasure);
  window.addEventListener("resize",scheduleMeasure);
  window.addEventListener("pageshow",scheduleMeasure);
  reduce.addEventListener("change",paint);
  document.fonts.ready.then(scheduleMeasure);
  measure();
})();
