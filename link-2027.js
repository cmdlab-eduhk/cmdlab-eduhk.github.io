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

  // Each strand is a closed curve. The tangents match at all four joins.
  const group = document.getElementById("filaments");
  const count = 108;
  const strands = Array.from({ length: count }, (_, i) => {
    const phase = 2 * Math.PI * i / count;
    return { path: document.createElementNS("http://www.w3.org/2000/svg", "path"),
      a: Math.cos(phase), b: Math.sin(phase) };
  });
  group.replaceChildren(...strands.map(({ path }) => path));

  const point = (x, y) => x.toFixed(1) + " " + y.toFixed(1);
  function draw(x, y) {
    for (const { path, a, b } of strands) {
      const nodes = [
        [451+37*a+30*x, 340+60*b+26*y, 157-68*b, -225+38*a+40*x],
        [756+85*a, 219+125*b+16*y, 66-70*b+26*x, 159-36*a],
        [449-36*a-28*x, 336-44*b-32*y, -212+36*b, -150+74*a-40*y],
        [156+82*a, 467-100*b-16*y, 61+72*b-28*x, 190+43*a]
      ];
      let d = "M" + point(...nodes[0]);
      nodes.forEach(([px, py, tx, ty], i) => {
        const [qx, qy, ux, uy] = nodes[(i + 1) % nodes.length];
        d += "C" + point(px+tx,py+ty) + " " + point(qx-ux,qy-uy) + " " + point(qx,qy);
      });
      path.setAttribute("d", d + "Z");
    }
  }
  draw(0, 0);

  // Only redraw while the pointer moves the strands or they settle back.
  const art = document.querySelector(".art");
  const pointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let x = 0, y = 0, goalX = 0, goalY = 0, frame = 0;
  function step() {
    x += (goalX - x) * 0.14;
    y += (goalY - y) * 0.14;
    if (Math.abs(goalX-x) + Math.abs(goalY-y) < .004) {
      draw(x = goalX, y = goalY);
      frame = 0;
    } else {
      draw(x, y);
      frame = requestAnimationFrame(step);
    }
  }
  function move(toX, toY) {
    goalX = toX;
    goalY = toY;
    if (!frame) frame = requestAnimationFrame(step);
  }
  art.addEventListener("pointermove", e => {
    if (!pointer.matches) return;
    const rect = art.getBoundingClientRect();
    move(2*(e.clientX-rect.left)/rect.width-1, 2*(e.clientY-rect.top)/rect.height-1);
  });
  art.addEventListener("pointerleave", () => { if (pointer.matches) move(0, 0); });
  pointer.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    frame = x = y = goalX = goalY = 0;
    draw(0, 0);
  });

  // Pick up the lower loop of the artwork and draw one continuous score.
  // Measure in local CSS pixels, so the line follows the real text and image
  // positions even when the hero SVG is letterboxed or the language changes.
  const main = document.querySelector("main");
  if (!main || !("ResizeObserver" in window)) return;
  const hero = document.getElementById("link-art");
  const programme = document.getElementById("programme");
  const visit = document.getElementById("visit");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const svg = (type, attrs = {}) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const thread = svg("svg", { class: "sound-thread", "aria-hidden": "true", focusable: "false" });
  const defs = svg("defs");
  const ink = svg("linearGradient", { id: "thread-ink", gradientUnits: "userSpaceOnUse", x1: 0, x2: 0 });
  ["#4823df", "#1948ed", "#008eaf", "#00a67d", "#1654e8", "#4823df"].forEach((color, i) => {
    ink.append(svg("stop", { offset: i / 5, "stop-color": color }));
  });
  defs.append(ink);
  const lines = svg("g");
  const cues = svg("g");
  const tip = svg("circle", { class: "tip", r: 4 });
  thread.append(defs, lines, cues, tip);
  main.append(thread);
  root.classList.add("with-thread");
  // Keep the original page usable if the stylesheet is missing or still cached.
  if (getComputedStyle(thread).position !== "absolute") {
    thread.remove();
    root.classList.remove("with-thread");
    return;
  }

  let spans = [], marks = [], maxScroll = 0, scrollFrame = 0;
  function measureThread() {
    const base = main.getBoundingClientRect();
    const box = el => {
      const r = el.getBoundingClientRect();
      return { top: r.top-base.top, bottom:r.bottom-base.top, left:r.left-base.left,
        right:r.right-base.left, middle:(r.top+r.bottom)/2-base.top };
    };
    const matrix = hero.getScreenCTM();
    if (!matrix || !base.width) return;
    const narrow = matchMedia("(max-width:800px)").matches;
    const phone = matchMedia("(max-width:690px)").matches;
    const stack = box(programme);
    const story = box(programme.querySelector(".story"));
    const pic = box(programme.querySelector("figure"));
    const details = box(visit);
    const list = box(visit.querySelector("dl"));
    const title = box(document.getElementById("details-heading"));
    // The grid stretches each dt to the height of its entire details row.
    // Align the point with the text in the active language instead.
    const labels = [...visit.querySelectorAll("dt")].map(dt =>
      box(dt.querySelector('[lang="' + root.lang + '"]') || dt)
    );
    const w = stack.right-stack.left;
    const edge = story.left / 2;
    const pX = narrow ? edge : (pic.right + story.left)/2;
    const vX = narrow ? edge : (title.right + list.left)/2;
    const pY = box(programme.querySelector(".kicker")).middle;
    const pEnd = Math.max(pic.bottom, story.bottom);
    const vY = narrow ? title.middle : labels[0].middle;
    const start = new DOMPoint(phone ? 116 : 156, phone ? 494 : 567).matrixTransform(matrix);
    const sx = start.x - base.left, sy = start.y - base.top;
    const turn = phone ? box(document.querySelector(".headline-info")).top-16 : 0;
    const endY = base.height - 6;
    const endX = stack.left + (narrow ? 38 : w*.09);
    const readingLine = root.clientHeight*.55 - base.top - window.scrollY;
    maxScroll = Math.max(0, root.scrollHeight - root.clientHeight);
    ink.setAttribute("y1", sy);
    ink.setAttribute("y2", endY);

    // Each transition unfurls in the blank space above its next section.
    // A bundle of fine curves shares the same endpoints as the lead line.
    const intro = (a,b) => {
      const mid = stack.top;
      const reach = stack.left + w*(phone ? .72 : .79);
      const bend = Math.min(1, (mid-sy)/135);
      let d = "M"+point(sx,sy);
      if (phone) {
        d += "C"+point(sx-11,sy+48)+" "+point(edge,turn-32)+" "+point(edge,turn);
        d += "C"+point(edge,turn+45)+" "+point(edge+4*a,mid-82)+" "+point(edge,mid-42);
      }
      const lead = phone ? edge : sx;
      const crest = phone ? 32+15*a : (68+32*a)*bend;
      const trough = phone ? -4+12*a : -12+16*a;
      d += "C"+point(lead+(phone?0:36+22*a),phone?mid-1:sy+65*bend)+" "+
        point(reach-w*.23,mid-crest)+" "+point(reach-14*b,mid+trough);
      d += "C"+point(reach+w*.18+8*b,mid+31+20*a)+" "+
        point(pX,mid+10-35*b)+" "+point(pX,pY);
      return d;
    };
    // A small, tapering oscillation echoes a vibrating string in each gutter.
    const hum = (cx, from, to, space) => (a,b) => {
      const height = to-from;
      const amp = Math.min(space*.72, height*.068);
      let d = "M"+point(cx,from);
      const beats = [0,0,.19,-.5,.98,-.83,.42,-.16,0,0];
      const step = height/(beats.length-1);
      let px = cx;
      for (let i=1; i<beats.length; i++) {
        const py = from+i*step;
        const nx = cx + beats[i]*amp*(.62+.38*a);
        const cy = py-step*(.5+.26*b);
        d += "C"+point(px,cy)+" "+point(nx,cy)+" "+point(nx,py);
        px = nx;
      }
      return d;
    };
    const bridge = (a,b) => {
      const mid = details.top;
      const reach = stack.left + w*(narrow ? .68 : .21);
      const sign = narrow ? 1 : -1;
      const diff = Math.min(mid-pEnd, vY-mid);
      const lift = Math.min(1,diff/80);
      return "M"+point(pX,pEnd) +
        "C"+point(pX,pEnd+diff*.6)+" "+point(reach+sign*w*.08,mid-(44+23*a)*lift)+" "+point(reach,mid+7*b)+
        "C"+point(reach-sign*w*.095,mid+(55+24*a)*lift)+" "+point(vX,mid+(10+22*b)*lift)+" "+point(vX,vY);
    };
    const lastY = labels[labels.length-1].middle;
    const coda = (a,b) => "M"+point(vX,lastY)+
      "C"+point(vX,lastY+(endY-lastY)*.72)+" "+point(endX+18*a,endY-43+18*b)+" "+point(endX,endY);

    const programmesGap = narrow ? edge-5 : pX-pic.right-8;
    const detailsGap = narrow ? edge-5 : list.left-vX-8;
    const segments = [
      [intro, pY], [hum(pX,pY,pEnd,programmesGap), pEnd], [bridge, vY]
    ];
    const rows = narrow ? labels : labels.slice(1);
    for (const row of rows) {
      segments.push([hum(vX,segments.at(-1)[1],row.middle,detailsGap), row.middle]);
    }
    segments.push([coda, endY]);

    // Keep the tip near the reading area, including on very tall screens.
    const arrival = y => {
      const natural = y - readingLine;
      const fraction = (y-sy)/(endY-sy);
      return Math.max(.62*fraction, Math.min(.32+.68*fraction, natural/(maxScroll || 1)));
    };
    lines.replaceChildren();
    cues.replaceChildren();
    marks = [];
    let previous = 0;
    spans = segments.map(([curve, y], index) => {
      const end = index === segments.length-1 ? 1 : arrival(y);
      const bundle = svg("g", {"stroke-dasharray":"1 1"});
      const lead = svg("path",{ d:curve(0,0), class:"voice", pathLength:1 });
      for (let i=0; i<10; i++) {
        const theta = i*Math.PI/5;
        bundle.append(svg("path",{ d:curve(Math.cos(theta), Math.sin(theta)), class:"voice harmonic", pathLength:1 }));
      }
      bundle.append(lead);
      lines.append(bundle);
      if (y !== pEnd) {
        const x = y === pY ? pX : y === endY ? endX : vX;
        const mark = svg("circle",{ class:"cue", r: y===pY || y===vY ? 5 : 4, cx:x, cy:y });
        cues.append(mark);
        marks.push({mark, end});
      }
      const span = {bundle, lead, start:previous, end};
      previous = end;
      return span;
    });
    for (const span of spans) span.length = span.lead.getTotalLength();
    paintThread();
  }

  function paintThread() {
    // scrollHeight rounds to whole pixels, while scrollY may be fractional.
    const atEnd = maxScroll - window.scrollY < 1;
    const progress = reduce.matches || !maxScroll || atEnd ? 1 : Math.max(0, window.scrollY/maxScroll);
    let active = null;
    for (const span of spans) {
      const amount = Math.max(0, Math.min(1,(progress-span.start)/(span.end-span.start)));
      if (amount !== span.amount) {
        span.bundle.style.visibility = amount ? "visible" : "hidden";
        span.bundle.setAttribute("stroke-dashoffset",1-amount);
        span.amount = amount;
      }
      if (amount>0 && amount<1) active = span.lead.getPointAtLength(span.length*amount);
    }
    for (const { mark, end } of marks) mark.style.visibility = progress>=end ? "visible" : "hidden";
    tip.style.visibility = active ? "visible" : "hidden";
    if (active) tip.setAttribute("transform","translate("+point(active.x,active.y)+")");
  }
  window.addEventListener("scroll", () => {
    if (scrollFrame || reduce.matches) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      paintThread();
    });
  }, {passive:true});
  let measureFrame = 0;
  function scheduleMeasure() {
    if (measureFrame) return;
    measureFrame = requestAnimationFrame(() => {
      measureFrame = 0;
      measureThread();
    });
  }
  const observer = new ResizeObserver(scheduleMeasure);
  [main, hero, programme, visit, document.querySelector("footer")].forEach(el=>observer.observe(el));
  toggle.addEventListener("click", scheduleMeasure);
  window.addEventListener("resize", scheduleMeasure);
  window.addEventListener("pageshow", scheduleMeasure);
  reduce.addEventListener("change", paintThread);
  document.fonts.ready.then(scheduleMeasure);
  measureThread();
})();
