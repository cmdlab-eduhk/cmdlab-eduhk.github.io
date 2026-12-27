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
})();
