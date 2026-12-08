/* Home page animations: break-and-melt on scroll, fly-to-box. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* a cookie drawn in code, coloured by --dough and --fill */
  const EDGE = "M200 32C228 28 244 45 266 50C292 58 297 82 308 101C322 122 314 142 316 164C316 192 296 204 283 223C265 244 240 242 218 250C194 258 174 245 150 242C122 237 114 215 99 198C82 178 86 158 85 136C86 108 104 96 117 77C133 54 156 55 175 41C183 35 190 33 200 32Z";
  const chip = (x,y,s,r) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M-14 -4Q-8 -15 6 -11Q17 -6 12 6Q4 15 -8 10Q-17 6 -14 -4Z" fill="#3a2013"/>`;
  const face = `<path d="${EDGE}" style="fill:var(--dough)"/>
    <path d="${EDGE}" fill="none" stroke="#2b170c" stroke-opacity=".35" stroke-width="7"/>
    <path d="M130 120q22 8 30 30M236 82q-6 24 12 40M170 214q20-14 44-6M262 176q14 4 26-4" fill="none" stroke="#2b170c" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
    ${chip(158,88,1.3,10)}${chip(238,66,.9,60)}${chip(264,132,1.4,-30)}${chip(124,166,1.1,45)}${chip(188,150,1,120)}${chip(232,210,1.2,15)}${chip(158,210,.9,-60)}${chip(212,108,.7,80)}`;

  $("#meltArt").innerHTML = `<svg viewBox="-20 0 440 340" aria-hidden="true">
    <defs>
      <clipPath id="leftHalf"><path d="M-50 0H208L190 70L214 120L188 168L212 214L196 340H-50Z"/></clipPath>
      <clipPath id="rightHalf"><path d="M450 0H208L190 70L214 120L188 168L212 214L196 340H450Z"/></clipPath>
    </defs>
    <ellipse cx="200" cy="312" rx="150" ry="12" fill="#2b170c" opacity=".15"/>
    <g id="roller">
      <path id="goo" style="fill:var(--fill)"/>
      <g id="half1"><g clip-path="url(#leftHalf)">${face}</g></g>
      <g id="half2"><g clip-path="url(#rightHalf)">${face}</g></g>
    </g></svg>`;

  const section = $("#melt");
  function draw() {
    const box = section.getBoundingClientRect();
    const p = still ? 1 : Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
    const roll = Math.min(1, p / .4);                      // first it rolls in
    const open = Math.min(1, Math.max(0, (p - .42) / .5)); // then it breaks
    const gap = open * 78;
    $("#roller").setAttribute("transform", `translate(${(roll-1)*240} 0) rotate(${(roll-1)*360} 200 142)`);
    $("#half1").setAttribute("transform", `translate(${-gap} ${open*8}) rotate(${-open*9} 150 150)`);
    $("#half2").setAttribute("transform", `translate(${gap} ${open*8}) rotate(${open*9} 250 150)`);
    const l = 196 - gap, r = 204 + gap, sag = open * 46, neck = open * 30;
    $("#goo").setAttribute("d", !open ? "" :
      `M${l-14} 88C${l+30} ${96+neck} ${r-30} ${96+neck} ${r+14} 88L${r+14} 196` +
      `C${r-14} ${204-neck/3} ${r-30} ${196+sag/2} 232 ${200+sag/2}` +
      `C220 ${200+sag/2} 222 ${222+sag*1.7} 208 ${222+sag*1.7}C194 ${222+sag*1.7} 200 ${198+sag/2} 184 ${196+sag/2}` +
      `C174 ${194+sag/2} 176 ${206+sag} 166 ${206+sag}C156 ${206+sag} 160 ${196} ${l-14} 196Z`);
    section.classList.toggle("opened", open > .5);
  }
  let queued = false;
  addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
  }, { passive:true });
  addEventListener("resize", draw);
  draw();
})();

/* a little cookie flies into the box when you add something */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-add]");
  if (!b || b.closest("dialog") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = b.getBoundingClientRect(), to = $("#openBox").getBoundingClientRect();
  const dot = document.body.appendChild(Object.assign(document.createElement("i"), { className:"fly" }));
  const x = from.left + from.width/2 - 17, y = from.top - 10;
  const dx = to.left + to.width/2 - 17 - x, dy = to.top - y;
  dot.style.left = x + "px"; dot.style.top = y + "px";
  dot.animate([{ transform:"none" }, { transform:`translate(${dx*.4}px,${dy*.7 - 80}px) rotate(300deg) scale(1.2)` }, { transform:`translate(${dx}px,${dy}px) rotate(720deg) scale(.4)` }],
    { duration:750, easing:"ease-in-out" }).onfinish = () => {
      dot.remove();
      $("#openBox").animate([{ transform:"scale(1)" }, { transform:"scale(1.18)" }, { transform:"scale(1)" }], 300);
    };
}, true);
