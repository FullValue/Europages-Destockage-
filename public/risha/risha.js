/* Risha — boutique (données : /api/public/risha/*, panier dans localStorage « risha_cart »)
   Mise en page et mouvements repris du thème Shopify Risha en ligne
   (risha-premium.js, sections risha-*, fragrance-product, cross-collection-slider). */
(() => {
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = n => { const [i, d] = (Math.round(+n * 100) / 100).toFixed(2).split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + d + " €"; };
const Q = new URLSearchParams(location.search);
const PAGE = document.body.dataset.page;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const pad = n => String(n).padStart(2, "0");
const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;

const IC = {
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  x: '<path d="m7 7 10 10M17 7 7 17"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
};
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const AR = {
  right: '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  left: '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
};

/* ---------- données ---------- */
let PRODUCTS = [];
let SETTINGS = { shippingFee: 5.9, freeShippingFrom: 75, cardPayment: true, cardTest: false };

const api = async (url, opt) => {
  try {
    const r = await fetch(url, opt);
    const j = await r.json().catch(() => ({}));
    return r.ok ? j : { error: j.error || "Une erreur est survenue." };
  } catch { return { error: "Serveur injoignable, merci de réessayer." }; }
};
const post = (url, body) => api(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const KEY = "risha_cart";
const cart = {
  get() { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter(i => i && i.id && i.qty > 0) : []; } catch { return []; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} badge(true); },
  add(id, qty) { const c = cart.get(), it = c.find(x => x.id === id); it ? (it.qty += qty) : c.push({ id, qty }); cart.set(c); },
  count() { return cart.get().reduce((s, i) => s + i.qty, 0); },
};
addEventListener("storage", e => { if (e.key === KEY) badge(); });

function badge(bump) {
  const n = cart.count();
  $$("[data-count]").forEach(b => {
    b.textContent = n;
    if (bump && !reduce.matches) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  });
  $$(".hdr__cart").forEach(a => a.setAttribute("aria-label", `Panier, ${plural(n, "article")}`));
}

function toast(html) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.append(t); }
  t.innerHTML = html; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3200);
}

function addToCart(id, qty = 1) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return false;
  if (p.stock <= 0) { toast("Ce parfum sera bientôt disponible."); return false; }
  const inCart = cart.get().find(x => x.id === id)?.qty || 0;
  if (inCart + qty > p.stock) { toast(`Il reste ${plural(p.stock, "flacon")} de ${esc(p.name)}.`); return false; }
  cart.add(id, qty);
  toast(`<span>${esc(p.name)} ajouté au panier</span><a href="panier.html">Voir le panier</a>`);
  return true;
}

/* ---------- collections (comme sur Shopify : parfums / huiles-de-parfum / la-merveille) ---------- */
const COLL = {
  "": { title: "La Merveille", type: "", img: "assets/home/collection-hero.jpg" },
  parfums: { title: "Parfums", type: "Parfum", img: "assets/home/collection-parfums.jpg" },
  huiles: { title: "Huiles de parfum", type: "Huile de parfum", img: "assets/home/collection-huiles.jpg" },
};
const typeOf = p => p.type || (p.gender === "Femme" ? "Huile de parfum" : "Parfum");
const isOil = p => typeOf(p) === "Huile de parfum";
const collKey = () => { const c = Q.get("c"), g = Q.get("g"); return COLL[c] ? c : g === "homme" ? "parfums" : g === "femme" ? "huiles" : ""; };

/* ---------- gabarits ---------- */
const kind = p => [typeOf(p), p.size].filter(Boolean).join(" · ");
const url = p => `parfum.html?h=${encodeURIComponent(p.handle)}`;
const img = (p, attrs = 'loading="lazy"') => `<img src="${esc(p.images?.[0] || "assets/img/collection-hero.jpg")}" alt="Flacon ${esc(p.name)}, ${esc(typeOf(p).toLowerCase())} Risha" width="1000" height="1000" decoding="async" ${attrs}>`;
// carte éditoriale plein cadre du thème (risha-product-selection__card)
const rcard = (p, k, cls = "") => `<a class="rcard ${cls}" href="${url(p)}">
  <span class="rcard__n" aria-hidden="true">${pad(k + 1)}</span>${img(p)}
  <span class="rcard__veil" aria-hidden="true"></span>
  <span class="rcard__copy"><span class="rcard__t">${esc(p.name)}</span><span class="rcard__k">${esc(p.stock > 0 ? typeOf(p) : "Bientôt disponible")}</span></span></a>`;

/* ---------- en-tête, menu, recherche, newsletter ---------- */
function chrome() {
  $$("[data-free]").forEach(el => el.textContent = eur(SETTINGS.freeShippingFrom));
  badge();
  const hdr = $("#hdr");
  if (hdr) { const on = () => hdr.classList.toggle("is-scrolled", scrollY > 20); addEventListener("scroll", on, { passive: true }); on(); }
  if (PRODUCTS.length) $$(".menu [data-n]").forEach(s => { const t = s.dataset.n; s.textContent = pad(t ? PRODUCTS.filter(p => typeOf(p) === t).length : PRODUCTS.length); });
  drawer($("#menu"), $$(".hdr__burger"), $(".menu__close"));
  const search = $("#search");
  drawer(search, $$("[data-search]"), $(".search__close"), () => { setTimeout(() => $("#q")?.focus(), 80); findAll(""); });
  if (search) {
    const q = $("#q");
    q.addEventListener("input", () => findAll(q.value));
    $(".search__field").addEventListener("submit", e => { e.preventDefault(); const a = $("#search-res a"); if (a) location.href = a.href; });
  }
  const nf = $("#newsf");
  if (nf) nf.onsubmit = async e => {
    e.preventDefault();
    const m = $("#news-msg"), b = $("button", nf), em = nf.email.value.trim();
    if (!nf.reportValidity()) return;
    b.disabled = true;
    const r = await post("/api/public/messages", { site: "risha", type: "contact", name: "", email: em, sujet: "Inscription newsletter", message: "Inscription à la newsletter Risha depuis le site." });
    b.disabled = false;
    m.textContent = r.error ? r.error : "Merci, votre inscription est enregistrée.";
    if (!r.error) nf.reset();
  };
}

// tiroir accessible (menu à gauche, recherche à droite)
function drawer(box, openers, closer, onOpen) {
  if (!box || !openers.length) return;
  let last;
  const panel = box.firstElementChild;
  const open = v => {
    box.classList.toggle("is-open", v);
    box.setAttribute("aria-hidden", v ? "false" : "true");
    box.inert = !v;
    openers.forEach(o => o.setAttribute("aria-expanded", v));
    document.documentElement.style.overflow = v ? "hidden" : "";
    if (v) { last = document.activeElement; onOpen ? onOpen() : setTimeout(() => closer.focus(), 50); } else if (last) last.focus();
  };
  box.inert = true;
  openers.forEach(o => o.addEventListener("click", () => open(true)));
  closer.onclick = () => open(false);
  box.addEventListener("click", e => { if (e.target === box || e.target.closest("a")) open(false); });
  addEventListener("keydown", e => {
    if (!box.classList.contains("is-open")) return;
    if (e.key === "Escape") open(false);
    if (e.key === "Tab") {
      const f = $$("a,button,input", panel), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
}

async function findAll(term) {
  const res = $("#search-res"); if (!res) return;
  if (!PRODUCTS.length) { const p = await api("/api/public/risha/products"); if (Array.isArray(p)) PRODUCTS = p; }
  const n = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const t = n(term.trim());
  const r = PRODUCTS.filter(p => !t || n([p.name, typeOf(p), p.desc, ...Object.values(p.notes || {})].join(" ")).includes(t));
  res.innerHTML = r.length ? r.map(p => `<li><a href="${url(p)}">${img(p)}<span><b>${esc(p.name)}</b><small>${esc(kind(p))} · ${eur(p.price)}</small></span></a></li>`).join("")
    : `<li class="search__empty">Aucun parfum ne correspond à « ${esc(term)} ».</li>`;
}

/* ---------- mouvement (risha-premium.js) ---------- */
let io;
function reveal(root = document) {
  const sel = ".rv";
  if (!document.documentElement.classList.contains("motion") || !("IntersectionObserver" in window)) { $$(sel, root).forEach(el => el.classList.add("is-in")); return; }
  io ||= new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in"); io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -7% 0px", threshold: .08 });
  $$(sel, root).forEach((el, k) => {
    if (el.classList.contains("is-in") || el.dataset.rv) return;
    el.dataset.rv = 1;
    el.style.setProperty("--d", Math.min(k % 6, 5) * 70 + "ms");
    io.observe(el);
  });
}

function ambient() {
  if (reduce.matches) return;
  const bar = document.createElement("div"); bar.className = "progress"; bar.setAttribute("aria-hidden", "true"); document.body.append(bar);
  const pars = $$("[data-parallax]");
  let raf = 0;
  const tick = () => {
    raf = 0;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--sp", h > 0 ? Math.min(1, Math.max(0, scrollY / h)).toFixed(4) : 0);
    pars.forEach(m => {
      const b = m.parentElement.getBoundingClientRect();
      if (b.bottom < -100 || b.top > innerHeight + 100) return;
      m.style.setProperty("--py", (((b.top + b.height / 2 - innerHeight / 2) / innerHeight) * -24).toFixed(2) + "px");
    });
  };
  const req = () => { raf ||= requestAnimationFrame(tick); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req, { passive: true }); req();
  if (!fine.matches) return;
  const halo = document.createElement("div"); halo.className = "halo"; halo.setAttribute("aria-hidden", "true"); document.body.append(halo);
  addEventListener("pointermove", e => { halo.style.setProperty("--px", e.clientX + "px"); halo.style.setProperty("--py", e.clientY + "px"); halo.classList.add("is-on"); }, { passive: true });
  document.addEventListener("pointerover", e => halo.classList.toggle("is-active", !!e.target.closest?.("a,button,input,select,textarea")), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => halo.classList.remove("is-on"));
  document.addEventListener("pointermove", e => {
    const hero = e.target.closest?.(".hero");
    if (hero) { const b = hero.getBoundingClientRect(); hero.style.setProperty("--hx", ((e.clientX - b.left) / b.width * 100).toFixed(2) + "%"); hero.style.setProperty("--hy", ((e.clientY - b.top) / b.height * 100).toFixed(2) + "%"); }
    const c = e.target.closest?.(".rcard");
    if (c) { const b = c.getBoundingClientRect(); c.style.setProperty("--cx", ((e.clientX - b.left) / b.width * 100).toFixed(2) + "%"); c.style.setProperty("--cy", ((e.clientY - b.top) / b.height * 100).toFixed(2) + "%"); }
  }, { passive: true });
}

// carrousel avec flèches, défilement automatique et barre de progression (risha-cross-collection-slider)
function slider(sec) {
  const track = $(".cross__track", sec), bar = $(".cross__progress", sec);
  const slides = $$(":scope > li", track);
  if (slides.length < 2) return;
  const step = () => slides[0].getBoundingClientRect().width + 1;
  const upd = () => { const d = track.scrollWidth - track.clientWidth; bar.style.setProperty("--progress", Math.max(.12, d > 0 ? track.scrollLeft / d : 1).toFixed(3)); };
  const move = dir => {
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4, start = track.scrollLeft <= 4;
    const behavior = reduce.matches ? "auto" : "smooth";
    if (dir > 0 && end) track.scrollTo({ left: 0, behavior });
    else if (dir < 0 && start) track.scrollTo({ left: track.scrollWidth, behavior });
    else track.scrollBy({ left: step() * dir, behavior });
  };
  let timer, visible = false;
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (!reduce.matches && visible && !document.hidden) timer = setInterval(() => move(1), 4000); };
  $(".is-prev", sec).onclick = () => { move(-1); start(); };
  $(".is-next", sec).onclick = () => { move(1); start(); };
  track.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd, { passive: true }); upd();
  sec.addEventListener("mouseenter", stop); sec.addEventListener("mouseleave", start);
  sec.addEventListener("focusin", stop); sec.addEventListener("focusout", start);
  track.addEventListener("touchstart", stop, { passive: true });
  document.addEventListener("visibilitychange", start);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { threshold: .15 }).observe(sec);
}

/* ==========================================================================
   Pages
   ========================================================================== */
function home() {
  // la hauteur du hero suit la fenêtre (risha-hero : max(520, innerHeight))
  const hero = $("#hero");
  if (hero) { const size = () => hero.style.setProperty("--full-h", Math.max(520, innerHeight) + "px"); size(); addEventListener("resize", size, { passive: true }); }
  $$("[data-universe]").forEach(el => { const c = PRODUCTS.filter(p => typeOf(p) === el.dataset.universe).length; if (c) el.textContent = `Explorer — ${pad(c)} ${el.dataset.word}${c > 1 ? "s" : ""}`; });
  $$(".sel__grid[data-type]").forEach(grid => {
    const t = grid.dataset.type, list = PRODUCTS.filter(p => typeOf(p) === t);
    const link = $(`[data-sel-link="${t}"]`);
    if (link && list.length) link.firstChild.textContent = `Voir les ${list.length} ${t === "Parfum" ? "parfums" : "huiles"} `;
    grid.innerHTML = list.length ? list.map((p, k) => rcard(p, k, "rv")).join("") : `<p class="empty" style="grid-column:1/-1;margin:0;background:var(--card)">La collection arrive très bientôt.</p>`;
  });
}

function shop() {
  const grid = $("#grid"), count = $("#count"), sort = $("#sort"), hero = $("#chero"), himg = $("img", hero);
  let c = collKey();
  const tabs = $$(".ctabs a");
  tabs.forEach(a => { const t = COLL[a.dataset.c].type; const n = t ? PRODUCTS.filter(p => typeOf(p) === t).length : PRODUCTS.length; const s = $("small", a); if (s && PRODUCTS.length) s.textContent = `(${n})`; });
  let timer;
  const swap = src => {
    if (!src || himg.getAttribute("src") === src) return;
    clearTimeout(timer);
    if (reduce.matches) { himg.src = src; return; }
    hero.classList.add("is-switching");
    timer = setTimeout(() => {
      himg.src = src;
      himg.complete ? hero.classList.remove("is-switching") : himg.addEventListener("load", () => hero.classList.remove("is-switching"), { once: true });
    }, 150);
  };
  const draw = anim => {
    const C = COLL[c];
    const r = PRODUCTS.filter(p => !C.type || typeOf(p) === C.type);
    const s = sort.value;
    if (s === "asc") r.sort((a, b) => a.price - b.price);
    if (s === "desc") r.sort((a, b) => b.price - a.price);
    if (s === "az") r.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    if (s === "za") r.sort((a, b) => b.name.localeCompare(a.name, "fr"));
    r.sort((a, b) => (b.stock > 0) - (a.stock > 0));
    const html = r.length ? r.map((p, k) => `<li>${rcard(p, k)}</li>`).join("") : `<li class="empty" style="grid-column:1/-1">Aucun produit dans cette collection pour le moment.<br><a class="btn" href="boutique.html">Voir toute la collection <span class="arr">${AR.right}</span></a></li>`;
    const paint = () => { grid.innerHTML = html; grid.classList.remove("is-switching"); };
    count.textContent = plural(r.length, "produit");
    tabs.forEach(a => a.dataset.c === c ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    $$(".hdr__links a").forEach(l => { const m = l.getAttribute("href").match(/c=(\w+)/); (m ? m[1] === c : !c) ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"); });
    $("#coll-title").textContent = C.title;
    himg.alt = "";
    swap(C.img);
    document.title = `${c ? C.title : "La Merveille — tous les parfums et huiles"} — Risha`;
    if (anim && !reduce.matches) { grid.classList.add("is-switching"); setTimeout(paint, 260); } else paint();
  };
  // aperçu de l'image de la collection au survol des onglets (risha-premium.js)
  tabs.forEach(a => { a.addEventListener("pointerenter", () => swap(a.dataset.img)); a.addEventListener("focus", () => swap(a.dataset.img)); });
  $(".ctabs").addEventListener("pointerleave", () => swap(COLL[c].img));
  $(".ctabs").addEventListener("click", e => {
    const a = e.target.closest("a[data-c]"); if (!a) return;
    e.preventDefault(); c = a.dataset.c;
    history.replaceState(null, "", c ? `?c=${c}` : location.pathname);
    draw(true);
  });
  sort.onchange = () => draw(true);
  if (!PRODUCTS.length) { grid.innerHTML = `<li class="empty" style="grid-column:1/-1">La collection est momentanément indisponible. Merci de réessayer dans un instant.</li>`; count.textContent = ""; $("#coll-title").textContent = COLL[c].title; swap(COLL[c].img); return; }
  draw(false);
}

// couleur du panneau mobile sous l'image (fragrance-product, par flacon)
const PANEL = { "brown-amber": "#875227", chrosite: "#a76b3a", goldonite: "#a96f38", goldstone: "#995d27", "howlite-musk": "#ad6d35", "jade-safran": "#b16b35", labradorite: "#a57e53", "macylic-sandal-wood": "#af6a2e", "pink-quartz": "#9f4f3b", thulite: "#8f4a42", "tiger-oud-rouge": "#a05b23" };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(", ");

async function product() {
  const box = $("#frag");
  const h = Q.get("h") || "";
  let p = PRODUCTS.find(x => x.handle === h || x.id === h);
  if (!p && h && !PRODUCTS.length) { const r = await api(`/api/public/risha/products/${encodeURIComponent(h)}`); if (!r.error) { p = r; PRODUCTS.push(r); } }
  if (!p) {
    document.body.classList.remove("has-overlay", "is-product"); document.body.classList.add("risha-premium");
    box.outerHTML = `<section class="notfound"><div><p class="kicker is-center"><span></span>Collection La Merveille</p><h1>Ce parfum est introuvable</h1><p>Il a peut-être changé de nom. Découvrez nos onze sillages.</p><a class="btn is-solid" href="boutique.html">Voir toute la collection <span class="arr">${AR.right}</span></a></div></section>`;
    $("#cross")?.remove();
    document.title = "Parfum introuvable — Risha";
    return;
  }
  const T = typeOf(p), oil = isOil(p);
  document.title = `${p.name} — ${T} ${p.size}, collection ${p.collection || "La Merveille"} | Risha`;
  $('meta[name="description"]')?.setAttribute("content", `${p.name}, ${T.toLowerCase()} ${p.size} de la collection ${p.collection || "La Merveille"} par Risha. ${p.desc}`.slice(0, 300));
  const out = p.stock <= 0, low = !out && p.stock <= 5;
  const notes = [["top", "Notes de tête"], ["heart", "Notes de cœur"], ["base", "Notes de fond"]];
  const label = out ? "Rupture" : "AJOUTER AU PANIER";
  const buy = id => `<div class="fqty" role="group" aria-label="Quantité"><button type="button" data-q="-1" aria-label="Diminuer">−</button><input type="number" id="${id}" value="1" min="1" max="${Math.max(1, p.stock)}" inputmode="numeric" aria-label="Quantité" ${out ? "disabled" : ""}><button type="button" data-q="1" aria-label="Augmenter">+</button></div>
    <button type="button" class="fadd" ${out ? "disabled" : ""}><span>${label}</span><span data-total>${eur(p.price)}</span></button>`;
  const panel = PANEL[p.handle] || "#6b412b";
  box.style.setProperty("--panel", panel); box.style.setProperty("--panel-rgb", rgb(panel));
  const bgD = p.bg?.desktop || p.images?.[0] || "", bgM = p.bg?.mobile || bgD;
  const bg = $(".frag__bg", box);
  if (bgD) bg.style.setProperty("--bg-d", `url("${bgD}")`);
  if (p.bg?.mobile) bg.style.setProperty("--bg-m", `url("${bgM}")`);
  // hauteur réelle de l'image mobile : le texte commence là où elle se termine
  if (bgM) { const im = new Image(); im.onload = () => box.style.setProperty("--img-h", (100 * im.naturalHeight / im.naturalWidth).toFixed(2) + "vw"); im.src = bgM; }
  $(".frag__wrap", box).innerHTML = `<div class="frag__grid">
    <div class="frag__card">
      <h1>Risha - ${esc(p.name)}</h1>
      <p class="frag__price"><span>${eur(p.price)}</span> — <span>${esc(String(p.size || "").toUpperCase())}</span>${p.compareAt > p.price ? `<s>${eur(p.compareAt)}</s>` : ""}</p>
      <div class="frag__body">
        <p><strong>Collection ${esc(p.collection || "La Merveille")} — ${esc(T)}</strong></p>
        <p>${esc(p.desc)}</p>
        ${p.notes && Object.values(p.notes).some(Boolean) ? `<h2>Pyramide olfactive</h2>${notes.map(([k, l]) => p.notes[k] ? `<p><strong>${l} :</strong> ${esc(p.notes[k])}.</p>` : "").join("")}` : ""}
      </div>
      ${out || low ? `<p class="frag__stock">${out ? "Bientôt disponible — revenez très vite." : `Plus que ${plural(p.stock, "flacon")} disponible${p.stock > 1 ? "s" : ""}.`}</p>` : ""}
      <div class="fbuy">${buy("qty")}</div>
    </div>
    <div class="frag__notes">
      <ul class="fcircles" aria-label="Pyramide olfactive en images">${notes.map(([k, l]) => `<li class="fcircle"><div class="fcircle__shape">${p.noteImages?.[k] ? `<img src="${esc(p.noteImages[k])}" alt="${esc(p.name)} — ${l}" width="900" height="900" decoding="async">` : ""}</div><div class="fcircle__label">${l}</div></li>`).join("")}</ul>
    </div>
  </div>`;
  // barre d'achat fixe (mobile), comme le thème
  const sticky = document.createElement("div");
  sticky.className = "fsticky"; sticky.setAttribute("role", "region"); sticky.setAttribute("aria-label", "Achat rapide");
  sticky.style.setProperty("--panel", panel);
  sticky.innerHTML = buy("qty-m");
  document.body.append(sticky); document.body.classList.add("has-sticky");

  let qty = 1;
  const max = Math.max(1, p.stock);
  const setQ = v => { qty = Math.max(1, Math.min(max, parseInt(v) || 1)); $$("#qty, #qty-m").forEach(i => i.value = qty); $$("[data-total]").forEach(t => t.textContent = eur(p.price * qty)); };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if (b) { setQ(qty + +b.dataset.q); return; }
    const a = e.target.closest(".fadd"); if (a && !a.disabled && addToCart(p.id, qty)) {
      const l = a.firstElementChild; l.textContent = "AJOUTÉ ✓"; clearTimeout(a._t); a._t = setTimeout(() => l.textContent = label, 1600);
    }
  });
  $$("#qty, #qty-m").forEach(i => i.addEventListener("change", () => setQ(i.value)));

  // découverte croisée : depuis un parfum on propose les huiles, et inversement
  const cross = $("#cross");
  const others = PRODUCTS.filter(x => x.id !== p.id && isOil(x) !== oil).slice(0, 6);
  if (cross && others.length) {
    const lab = oil ? ["La collection de parfums", "Découvrez nos parfums", "Voir tous les parfums", "parfums"] : ["Le rituel de peau", "Découvrez nos huiles", "Voir toutes les huiles", "huiles"];
    cross.innerHTML = `<div class="sel__head rv">
      <div class="sel__intro"><span class="sel__num" aria-hidden="true">02</span><div><p>${lab[0]}</p><h2 id="cross-t">${lab[1]}</h2></div></div>
      <div class="sel__actions"><button type="button" class="carrow is-prev" aria-label="Produits précédents">${AR.left}</button><button type="button" class="carrow is-next" aria-label="Produits suivants">${AR.right}</button><a href="boutique.html?c=${lab[3]}">${lab[2]} ${AR.right}</a></div>
    </div>
    <div class="cross__vp rv"><ul class="cross__track" role="list">${others.map((x, k) => `<li>${rcard(x, k)}</li>`).join("")}</ul><div class="cross__progress" aria-hidden="true"><span></span></div></div>`;
    cross.hidden = false;
    slider(cross);
  } else cross?.remove();
}
/* ---------- panier ---------- */
function lines() { return cart.get().map(i => ({ ...i, p: PRODUCTS.find(x => x.id === i.id) })).filter(i => i.p); }
function totals(ls) {
  const sub = ls.reduce((s, i) => s + i.p.price * i.qty, 0);
  const ship = !ls.length || sub >= SETTINGS.freeShippingFrom ? 0 : SETTINGS.shippingFee;
  return { sub, ship, tot: sub + ship };
}
function summary(ls, mode) {
  const t = totals(ls), left = SETTINGS.freeShippingFrom - t.sub;
  return `<h2>Récapitulatif</h2>
  ${mode === "checkout" ? `<ul class="sum__items">${ls.map(i => `<li><span>${i.qty} × ${esc(i.p.name)} <small style="opacity:.7">${esc(i.p.size)}</small></span><span>${eur(i.p.price * i.qty)}</span></li>`).join("")}</ul>` : ""}
  ${ls.length ? `<div class="freebar">${left > 0 ? `Plus que <b>${eur(left)}</b> pour la livraison offerte` : `<b>Livraison offerte</b> sur cette commande`}<i><b style="width:${Math.min(100, t.sub / SETTINGS.freeShippingFrom * 100).toFixed(1)}%"></b></i></div>` : ""}
  <div class="sum__row"><span>Sous-total</span><span>${eur(t.sub)}</span></div>
  <div class="sum__row"><span>Livraison</span><span>${t.ship ? eur(t.ship) : "Offerte"}</span></div>
  <div class="sum__row is-total"><span>Total TTC</span><span>${eur(t.tot)}</span></div>
  ${mode === "cart" ? `<a class="btn is-copper is-block" style="margin-top:22px" href="commande.html" ${ls.length ? "" : 'aria-disabled="true" tabindex="-1"'}>Passer commande <span class="arr">→</span></a><a class="btn is-block" href="boutique.html">Continuer mes achats</a>` : ""}
  <p class="sum__note">Prix TTC, TVA incluse. Livraison ${eur(SETTINGS.shippingFee)}, offerte dès ${eur(SETTINGS.freeShippingFrom)}.</p>`;
}

function cartPage() {
  const L = $("#lines"), S = $("#sum");
  const draw = () => {
    let ls = lines();
    // ajuste les quantités au stock réel et retire les parfums disparus
    const fixed = ls.map(i => ({ id: i.id, qty: Math.min(i.qty, i.p.stock) })).filter(i => i.qty > 0);
    if (JSON.stringify(fixed) !== JSON.stringify(cart.get())) { cart.set(fixed); ls = lines(); }
    L.innerHTML = ls.length ? `<div class="lines">${ls.map(i => `<article class="line">
      <a class="line__img" href="${url(i.p)}" tabindex="-1" aria-hidden="true">${img(i.p)}</a>
      <div><h2><a href="${url(i.p)}">${esc(i.p.name)}</a></h2><p class="line__meta">${esc(kind(i.p))}</p>
        <div class="line__ctrl"><div class="qty" role="group" aria-label="Quantité de ${esc(i.p.name)}"><button type="button" data-d="-1" data-id="${esc(i.id)}" aria-label="Diminuer" ${i.qty <= 1 ? "disabled" : ""}>−</button><input value="${i.qty}" readonly tabindex="-1" aria-label="Quantité"><button type="button" data-d="1" data-id="${esc(i.id)}" aria-label="Augmenter" ${i.qty >= i.p.stock ? "disabled" : ""}>+</button></div>
        <button type="button" class="rm" data-rm="${esc(i.id)}">Retirer<span class="vh"> ${esc(i.p.name)}</span></button></div></div>
      <div class="line__total">${eur(i.p.price * i.qty)}${i.qty > 1 ? `<span class="line__unit">${eur(i.p.price)} l’unité</span>` : ""}</div></article>`).join("")}</div>`
      : `<div class="panel empty"><p style="margin:0">Votre panier est vide pour l’instant.</p><a class="btn is-solid" href="boutique.html">Découvrir la collection <span class="arr">→</span></a></div>`;
    S.innerHTML = summary(ls, "cart");
    reveal(L);
  };
  L.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    let c = cart.get();
    if (b.dataset.rm) c = c.filter(x => x.id !== b.dataset.rm);
    if (b.dataset.d) { const it = c.find(x => x.id === b.dataset.id), p = PRODUCTS.find(x => x.id === b.dataset.id); if (it && p) it.qty = Math.max(1, Math.min(p.stock, it.qty + +b.dataset.d)); }
    cart.set(c); draw();
    const again = b.dataset.id && $(`[data-id="${CSS.escape(b.dataset.id)}"][data-d="${b.dataset.d}"]`, L);
    (again && !again.disabled ? again : $("h1"))?.focus?.();
  });
  if (!PRODUCTS.length && cart.count()) { L.innerHTML = `<div class="msg err">La boutique est momentanément injoignable. Votre panier est conservé, merci de réessayer.</div>`; return; }
  draw();
}

/* ---------- commande ---------- */
function checkout() {
  const ls = lines();
  const co = $("#co");
  if (!ls.length) { co.innerHTML = `<div class="panel empty" style="grid-column:1/-1"><p style="margin:0">Votre panier est vide.</p><a class="btn is-solid" href="boutique.html">Découvrir la collection <span class="arr">→</span></a></div>`; return; }
  $("#sum").innerHTML = summary(ls, "checkout");
  const f = $("#cof"), btn = $("#pay");
  const card = $('input[value="carte"]', f), info = $("#paycardinfo");
  if (!SETTINGS.cardPayment) { card.disabled = true; $('input[value="virement"]', f).checked = true; info.textContent = "Momentanément indisponible"; }
  else if (SETTINGS.cardTest) $("#testmode").hidden = false;
  const label = () => { btn.querySelector("span").textContent = f.payment.value === "carte" ? `Payer ${eur(totals(ls).tot)} par carte` : "Valider la commande"; };
  f.addEventListener("change", label); label();
  f.onsubmit = async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f));
    btn.disabled = true; btn.querySelector("span").textContent = "Traitement…";
    const r = await post("/api/public/risha/orders", { customer: { name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(), address: d.address.trim(), zip: d.zip.trim(), city: d.city.trim() }, payment: d.payment, notes: d.notes.trim(), items: cart.get() });
    if (r.error) {
      btn.disabled = false; label();
      $("#err").innerHTML = `<div class="msg err" role="alert">${esc(r.error)}</div>`;
      $("#err").scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "center" });
      return;
    }
    cart.set([]);
    if (r.checkoutUrl) { btn.querySelector("span").textContent = "Redirection vers le paiement sécurisé…"; location.href = r.checkoutUrl; return; }
    location.href = `confirmation.html?id=${encodeURIComponent(r.id)}&email=${encodeURIComponent(d.email.trim())}`;
  };
}

/* ---------- suivi / confirmation ---------- */
const STEPS = [["en_attente", "Reçue"], ["confirmee", "Confirmée"], ["preparation", "Préparation"], ["expediee", "Expédiée"], ["livree", "Livrée"]];
function orderView(o) {
  const idx = STEPS.findIndex(s => s[0] === o.status);
  const pay = { carte: "Carte bancaire", virement: "Virement bancaire" }[o.payment] || o.payment;
  const paid = o.paymentStatus === "payee";
  return `<div class="panel is-dark">
  ${o.status === "annulee" ? `<div class="msg err" style="background:rgba(244,237,226,.1);color:var(--cream)">Cette commande a été annulée.</div>` : `<ol class="timeline" aria-label="Avancement de la commande">${STEPS.map((s, k) => `<li class="${k <= idx ? "on" : ""}"${k === idx ? ' aria-current="step"' : ""}>${s[1]}</li>`).join("")}</ol>`}
  <ul class="sum__items">${o.items.map(i => `<li><span>${i.qty} × ${esc(i.name)}</span><span>${eur(i.lineTTC)}</span></li>`).join("")}</ul>
  <div class="sum__row"><span>Livraison</span><span>${o.shipping ? eur(o.shipping) : "Offerte"}</span></div>
  <div class="sum__row is-total"><span>Total TTC</span><span>${eur(o.totalTTC)}</span></div>
  <p class="paybox">Paiement : ${esc(pay)} — ${paid ? "reçu" : "en attente"}${o.tracking ? `<br>N° de suivi du colis : <b>${esc(o.tracking)}</b>` : ""}</p>
  ${o.payment === "virement" && !paid && o.status !== "annulee" ? `<div class="transfer"><h3>Instructions de virement</h3><p>Merci d’effectuer un virement de <b>${eur(o.totalTTC)}</b> en indiquant la référence :<br><code>${esc(o.id)}</code></p><p style="margin-top:10px;opacity:.8">Votre commande est préparée dès réception du virement. Nos coordonnées bancaires vous sont communiquées sur simple demande via la <a href="contact.html" style="text-decoration:underline">page contact</a>.</p></div>` : ""}
  ${o.payUrl ? `<a class="btn is-copper is-block" style="margin-top:22px" href="${esc(o.payUrl)}">Finaliser le paiement <span class="arr">→</span></a>` : ""}
  </div>`;
}

async function confirmation() {
  const box = $("#conf");
  const id = Q.get("id"), email = Q.get("email") || "";
  if (!id) { box.innerHTML = `<div class="conf__icon">${ic("info")}</div><h1>Aucune commande à afficher</h1><p>Retrouvez une commande avec son numéro et votre e-mail depuis la page <a href="contact.html#suivi" style="text-decoration:underline">suivi de commande</a>.</p><div class="actions"><a class="btn is-solid" href="boutique.html">Découvrir la collection</a></div>`; return; }
  const check = () => post("/api/public/orders/check", { id, email });
  let o = await check();
  // au retour de Mollie, la confirmation du paiement peut prendre quelques secondes
  for (let k = 0; k < 4 && !o.error && o.payment === "carte" && o.paymentStatus !== "payee" && o.status !== "annulee" && !o.payUrl; k++) {
    await new Promise(r => setTimeout(r, 2500)); o = await check();
  }
  if (o.error) { box.innerHTML = `<div class="conf__icon is-err">${ic("x")}</div><h1>Commande introuvable</h1><p>${esc(o.error)}. Vérifiez le lien reçu ou contactez-nous.</p><div class="actions"><a class="btn is-solid" href="contact.html">Nous contacter</a></div>`; return; }
  const ref = `<b>${esc(o.id)}</b>`;
  const head = o.status === "annulee" && o.payment === "carte"
    ? `<div class="conf__icon is-err">${ic("x")}</div><p class="kicker is-center"><span></span>Commande ${esc(o.id)}</p><h1>Paiement non abouti</h1><p>Le paiement de la commande ${ref} n’a pas été validé : la commande est annulée et aucun montant n’a été prélevé. Vous pouvez recommencer votre commande.</p>`
    : o.payment === "carte" && o.paymentStatus !== "payee"
    ? `<div class="conf__icon is-warn">${ic("clock")}</div><p class="kicker is-center"><span></span>Commande ${esc(o.id)}</p><h1>Paiement en attente</h1><p>Votre commande ${ref} est enregistrée mais le paiement n’est pas encore confirmé.${o.payUrl ? " Vous pouvez le finaliser ci-dessous." : " Rafraîchissez cette page dans quelques instants."}</p>`
    : `<div class="conf__icon">${ic("check")}</div><p class="kicker is-center"><span></span>Commande ${esc(o.id)}</p><h1>Merci pour votre commande</h1><p>Votre commande ${ref} est enregistrée${o.paymentStatus === "payee" ? " et payée" : ""}. Conservez ce numéro : avec votre e-mail, il vous permet de <a href="contact.html#suivi" style="text-decoration:underline">suivre votre commande</a>.</p>`;
  box.innerHTML = `${head}${orderView(o)}<div class="actions"><a class="btn is-solid" href="boutique.html">${o.status === "annulee" ? "Retour à la collection" : "Continuer la découverte"} <span class="arr">→</span></a></div>`;
  reveal(box);
}

function contact() {
  const f = $("#contactf");
  f.onsubmit = async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f));
    const b = $("button[type=submit]", f); b.disabled = true;
    const r = await post("/api/public/messages", { site: "risha", type: "contact", name: d.name.trim(), email: d.email.trim(), tel: d.tel.trim(), sujet: d.sujet, message: d.message.trim() });
    b.disabled = false;
    $("#flash").innerHTML = r.error ? `<div class="msg err" role="alert">${esc(r.error)}</div>` : `<div class="msg ok" role="status"><b>Message envoyé.</b> Merci, la Maison vous répond dans les meilleurs délais.</div>`;
    if (!r.error) f.reset();
  };
  const t = $("#trackf");
  if (Q.get("id")) t.id.value = Q.get("id");
  t.onsubmit = async e => {
    e.preventDefault();
    if (!t.reportValidity()) return;
    const id = t.id.value.trim().toUpperCase();
    const res = $("#tres");
    res.innerHTML = `<div class="skeleton" aria-hidden="true"></div>`;
    const o = await api(`/api/public/risha/orders/${encodeURIComponent(id)}?email=${encodeURIComponent(t.email.value.trim())}`);
    res.innerHTML = o.error ? `<div class="msg err" role="alert">Aucune commande ne correspond à ces informations.</div>`
      : `<p class="kicker"><span></span>Commande ${esc(o.id)} · passée le ${new Date(o.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p><div style="margin-top:18px">${orderView(o)}</div>`;
  };
}

/* ---------- démarrage ---------- */
window.__risha = 1;
const need = { home: 1, shop: 1, product: 1, cart: 1, checkout: 1 }[PAGE];
(async () => {
  const [p, s] = await Promise.all([need ? api("/api/public/risha/products") : Promise.resolve([]), api("/api/public/risha/settings")]);
  if (Array.isArray(p)) PRODUCTS = p;
  if (s && !s.error) SETTINGS = { ...SETTINGS, ...s };
  chrome();
  try {
    await ({ home, shop, product, cart: cartPage, checkout, confirmation, contact }[PAGE] || (() => {}))();
  } finally {
    reveal();
    ambient();
  }
})();
})();
