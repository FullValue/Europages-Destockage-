/* Risha — boutique (données : /api/public/risha/*, panier dans localStorage « risha_cart ») */
(() => {
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = n => { const [i, d] = (Math.round(+n * 100) / 100).toFixed(2).split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + d + " €"; };
const Q = new URLSearchParams(location.search);
const PAGE = document.body.dataset.page;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const pad = n => String(n).padStart(2, "0");
const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;

const IC = {
  bag: '<path d="M5.5 8.5h13l-1 11.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  bagplus: '<path d="M5.5 8.5h13l-1 11.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/><path d="M12 12v5M9.5 14.5h5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  x: '<path d="m7 7 10 10M17 7 7 17"/>',
  truck: '<path d="M2 6h11v10H2zM13 9h5l3 3v4h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-1.5-3-5-3.5-5-1.2C7 9 12 9 12 9Zm0 0c1.5-3 5-3.5 5-1.2C17 9 12 9 12 9Z"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
};
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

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

/* ---------- gabarits ---------- */
const kind = p => [p.gender, p.size].filter(Boolean).join(" · ");
const url = p => `parfum.html?h=${encodeURIComponent(p.handle)}`;
const img = (p, attrs = 'loading="lazy"') => `<img src="${esc(p.images[0] || "assets/img/collection-hero.jpg")}" alt="Flacon ${esc(p.name)}, ${esc(p.collection || "Risha")}" width="1000" height="1000" decoding="async" ${attrs}>`;

const scard = (p, k) => `<a class="scard" href="${url(p)}">
  <span class="scard__n" aria-hidden="true">${pad(k + 1)}</span>${img(p)}
  <div class="scard__veil" aria-hidden="true"></div>
  <div class="scard__copy"><h3>${esc(p.name)}</h3><p>${esc(p.stock > 0 ? kind(p) : "Bientôt disponible")}</p></div></a>`;

const pcard = p => {
  const out = p.stock <= 0;
  return `<article class="pc rv">
  <div class="pc__frame">
    <a class="pc__media" href="${url(p)}" tabindex="-1" aria-hidden="true">${img(p)}${out ? `<span class="pc__tag is-soon">Bientôt disponible</span>` : `<span class="pc__tag">${esc(p.gender)}</span>`}</a>
    <button type="button" class="pc__add" data-add="${esc(p.id)}" ${out ? "disabled" : ""} aria-label="${out ? `${esc(p.name)} : bientôt disponible` : `Ajouter ${esc(p.name)} au panier`}">${ic("bagplus", "bag")}${ic("check", "ok")}</button>
  </div>
  <div class="pc__info"><h3><a href="${url(p)}">${esc(p.name)}</a></h3><p class="pc__meta">${esc(p.collection)} · ${esc(p.size)}</p>
  <p class="pc__price">${eur(p.price)}${p.compareAt > p.price ? `<s>${eur(p.compareAt)}</s>` : ""}</p></div></article>`;
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-add]");
  if (!b || b.disabled) return;
  e.preventDefault();
  if (addToCart(b.dataset.add, 1)) {
    b.classList.add("done"); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("done"), 1500);
  }
});

/* ---------- en-tête, menu, annonce ---------- */
function chrome() {
  $$("[data-free]").forEach(el => el.textContent = eur(SETTINGS.freeShippingFrom));
  badge();
  const top = $(".top");
  if (top && document.body.classList.contains("is-home")) {
    const on = () => top.classList.toggle("is-solid", scrollY > 60);
    addEventListener("scroll", on, { passive: true }); on();
  }
  // menu mobile
  const menu = $("#menu"), burger = $(".hdr__burger");
  if (menu && burger) {
    const close = $(".menu__close", menu);
    let last;
    const open = v => {
      menu.classList.toggle("is-open", v);
      menu.setAttribute("aria-hidden", v ? "false" : "true");
      menu.inert = !v;
      burger.setAttribute("aria-expanded", v);
      document.documentElement.style.overflow = v ? "hidden" : "";
      if (v) { last = document.activeElement; setTimeout(() => close.focus(), 50); } else if (last) last.focus();
    };
    menu.inert = true;
    burger.onclick = () => open(true);
    close.onclick = () => open(false);
    menu.addEventListener("click", e => { if (e.target.closest("a")) open(false); });
    addEventListener("keydown", e => {
      if (!menu.classList.contains("is-open")) return;
      if (e.key === "Escape") open(false);
      if (e.key === "Tab") { // garde le focus dans le menu
        const f = $$("a,button", menu), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    matchMedia("(min-width: 1024px)").addEventListener("change", m => { if (m.matches && menu.classList.contains("is-open")) open(false); });
  }
}

/* ---------- préchargement ---------- */
function preloader() {
  const el = $("#preloader");
  const ready = () => document.documentElement.classList.add("is-ready");
  if (!el || document.documentElement.classList.contains("pl-skip")) { ready(); el?.remove(); return; }
  let done = false;
  const hide = () => {
    if (done) return; done = true;
    el.classList.add("is-hidden"); ready();
    try { sessionStorage.setItem("risha_pl", "1"); } catch {}
    setTimeout(() => el.remove(), 700);
  };
  el.addEventListener("click", hide);
  addEventListener("keydown", hide, { once: true });
  const t0 = performance.now();
  const go = () => setTimeout(hide, Math.max(0, 900 - (performance.now() - t0)));
  document.readyState === "complete" ? go() : addEventListener("load", go, { once: true });
  setTimeout(hide, 2200); // jamais plus long
}

/* ---------- mouvement ---------- */
let io;
function reveal(root = document) {
  const sel = ".rv";
  if (!document.documentElement.classList.contains("motion") || !("IntersectionObserver" in window)) { $$(sel, root).forEach(el => el.classList.add("is-in")); return; }
  io ||= new IntersectionObserver(es => {
    let k = 0;
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el);
      el.style.setProperty("--d", Math.min(k++, 5) * 80 + "ms");
      el.classList.add("is-in");
      setTimeout(() => { el.style.removeProperty("--d"); }, 1400);
    });
  }, { rootMargin: "0px 0px -7% 0px", threshold: .06 });
  // ce qui est déjà à l'écran apparaît tout de suite (en cascade), le reste au défilement
  let k = 0;
  $$(sel, root).forEach(el => {
    if (el.classList.contains("is-in")) return;
    const b = el.getBoundingClientRect();
    if (b.top < innerHeight * .93 && b.bottom > 0) { el.style.setProperty("--d", Math.min(k++, 5) * 80 + "ms"); el.classList.add("is-in"); }
    else io.observe(el);
  });
}

function ambient() {
  if (reduce.matches) return;
  // barre de progression de lecture
  const bar = document.createElement("div"); bar.className = "progress"; bar.setAttribute("aria-hidden", "true"); document.body.append(bar);
  const pars = $$("[data-parallax]");
  let raf = 0;
  const tick = () => {
    raf = 0;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--sp", h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0);
    pars.forEach(m => {
      const b = m.parentElement.getBoundingClientRect();
      if (b.bottom < -100 || b.top > innerHeight + 100) return;
      m.style.setProperty("--py", (((b.top + b.height / 2 - innerHeight / 2) / innerHeight) * -24).toFixed(2) + "px");
    });
  };
  const req = () => { raf ||= requestAnimationFrame(tick); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req, { passive: true }); req();
  if (!fine.matches) return;
  // halo qui suit le pointeur
  const halo = document.createElement("div"); halo.className = "halo"; halo.setAttribute("aria-hidden", "true"); document.body.append(halo);
  addEventListener("pointermove", e => { halo.style.setProperty("--px", e.clientX + "px"); halo.style.setProperty("--py", e.clientY + "px"); halo.classList.add("is-on"); }, { passive: true });
  document.addEventListener("pointerover", e => halo.classList.toggle("is-active", !!e.target.closest("a,button,input,select,textarea,summary")), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => halo.classList.remove("is-on"));
  // lumière sous le pointeur (hero et cartes)
  document.addEventListener("pointermove", e => {
    const hero = e.target.closest?.(".hero");
    if (hero) { const b = hero.getBoundingClientRect(); hero.style.setProperty("--hx", ((e.clientX - b.left) / b.width * 100).toFixed(2) + "%"); hero.style.setProperty("--hy", ((e.clientY - b.top) / b.height * 100).toFixed(2) + "%"); }
    const c = e.target.closest?.(".scard, .pc");
    if (c) { const b = c.getBoundingClientRect(); c.style.setProperty("--cx", ((e.clientX - b.left) / b.width * 100).toFixed(2) + "%"); c.style.setProperty("--cy", ((e.clientY - b.top) / b.height * 100).toFixed(2) + "%"); }
  }, { passive: true });
}

/* ==========================================================================
   Pages
   ========================================================================== */
function home() {
  const n = g => PRODUCTS.filter(p => p.gender === g).length;
  $$("[data-universe]").forEach(el => { const c = n(el.dataset.universe); if (c) el.textContent = `Explorer — ${pad(c)} création${c > 1 ? "s" : ""}`; });
  const track = $("#selection-track");
  if (!track) return;
  if (!PRODUCTS.length) { track.innerHTML = `<p class="empty" style="flex:1;background:var(--sand)">La collection arrive très bientôt.</p>`; return; }
  track.innerHTML = PRODUCTS.map(scard).join("");
  carousel($(".selection"));
}

function carousel(sec) {
  const track = $(".selection__track", sec), vp = $(".selection__viewport", sec);
  const cards = $$(".scard", track);
  if (cards.length < 2) return;
  const step = () => cards[0].getBoundingClientRect().width + 1;
  const move = dir => {
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4, start = track.scrollLeft <= 4;
    const behavior = reduce.matches ? "auto" : "smooth";
    if (dir > 0 && end) track.scrollTo({ left: 0, behavior });
    else if (dir < 0 && start) track.scrollTo({ left: track.scrollWidth, behavior });
    else track.scrollBy({ left: step() * dir, behavior });
  };
  const upd = () => { const d = track.scrollWidth - track.clientWidth; vp.style.setProperty("--progress", Math.max(.08, d > 0 ? track.scrollLeft / d : 1).toFixed(3)); };
  track.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd, { passive: true }); upd();
  let timer, visible = false;
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (!reduce.matches && visible && !document.hidden) timer = setInterval(() => move(1), 4000); };
  $(".arrow.is-prev", sec).onclick = () => { move(-1); start(); };
  $(".arrow.is-next", sec).onclick = () => { move(1); start(); };
  sec.addEventListener("mouseenter", stop); sec.addEventListener("mouseleave", start);
  sec.addEventListener("focusin", stop); sec.addEventListener("focusout", start);
  track.addEventListener("touchstart", stop, { passive: true });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(sec);
}

function shop() {
  const grid = $("#grid"), count = $("#count"), sort = $("#sort");
  const G = { homme: "Homme", femme: "Femme" };
  let g = G[Q.get("g")] ? Q.get("g") : "";
  const tabs = $$(".tabs a");
  tabs.forEach(a => { const k = a.dataset.g; const n = k ? PRODUCTS.filter(p => p.gender === G[k]).length : PRODUCTS.length; $("small", a).textContent = n; });
  const draw = (anim) => {
    const r = PRODUCTS.filter(p => !g || p.gender === G[g]);
    const s = sort.value;
    if (s === "asc") r.sort((a, b) => a.price - b.price);
    if (s === "desc") r.sort((a, b) => b.price - a.price);
    if (s === "az") r.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    r.sort((a, b) => (b.stock > 0) - (a.stock > 0));
    const html = r.length ? r.map(pcard).join("") : `<div class="empty" style="grid-column:1/-1">Aucun parfum dans cette sélection pour le moment.<br><a class="btn" href="boutique.html">Voir toute la collection <span class="arr">→</span></a></div>`;
    const paint = () => { grid.innerHTML = html; reveal(grid); grid.classList.remove("is-switching"); };
    count.textContent = plural(r.length, "parfum");
    tabs.forEach(a => a.dataset.g === g ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    // la navigation principale reflète le filtre
    $$(".hdr__nav a").forEach(l => { const m = l.getAttribute("href").match(/g=(\w+)/); const on = m ? m[1] === g : l.getAttribute("href") === "boutique.html" && !g; on ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"); });
    $("#coll-title").textContent = g ? `Collection ${G[g]}` : "La Merveille";
    document.title = `${g ? `Parfums ${G[g].toLowerCase()}` : "Tous les parfums"} — Risha, collection La Merveille`;
    if (anim && !reduce.matches) { grid.classList.add("is-switching"); setTimeout(paint, 260); } else paint();
  };
  $(".tabs").addEventListener("click", e => {
    const a = e.target.closest("a[data-g]"); if (!a) return;
    e.preventDefault(); g = a.dataset.g;
    history.replaceState(null, "", g ? `?g=${g}` : location.pathname);
    draw(true);
  });
  sort.onchange = () => draw(true);
  if (!PRODUCTS.length) { grid.innerHTML = `<div class="empty" style="grid-column:1/-1">La collection est momentanément indisponible. Merci de réessayer dans un instant.</div>`; count.textContent = ""; return; }
  draw(false);
}

async function product() {
  const box = $("#frag");
  const h = Q.get("h") || "";
  let p = PRODUCTS.find(x => x.handle === h || x.id === h);
  if (!p && h && !PRODUCTS.length) { const r = await api(`/api/public/risha/products/${encodeURIComponent(h)}`); if (!r.error) { p = r; PRODUCTS.push(r); } }
  if (!p) {
    box.outerHTML = `<section class="notfound"><div><p class="kicker is-center"><span></span>Collection La Merveille</p><h1>Ce parfum est introuvable</h1><p style="color:var(--text);font-family:var(--serif);font-size:18px">Il a peut-être changé de nom. Découvrez nos onze sillages.</p><a class="btn is-solid" href="boutique.html">Voir tous les parfums <span class="arr">→</span></a></div></section>`;
    $("#related")?.remove(); $(".pdp-assure")?.remove();
    document.title = "Parfum introuvable — Risha";
    return;
  }
  document.title = `${p.name} — ${p.collection ? `${p.collection}, ` : ""}parfum ${p.gender.toLowerCase()} ${p.size} | Risha`;
  $('meta[name="description"]')?.setAttribute("content", `${p.name}, extrait de parfum ${p.gender.toLowerCase()} de la collection ${p.collection} par Risha. ${p.desc}`.slice(0, 300));
  const out = p.stock <= 0, low = !out && p.stock <= 5;
  const notes = [["top", "Notes de tête"], ["heart", "Notes de cœur"], ["base", "Notes de fond"]];
  const buy = (id, label = "Ajouter au panier") => `<div class="qty" role="group" aria-label="Quantité"><button type="button" data-q="-1" aria-label="Diminuer la quantité">−</button><input type="number" id="${id}" value="1" min="1" max="${Math.max(1, p.stock)}" inputmode="numeric" aria-label="Quantité" ${out ? "disabled" : ""}><button type="button" data-q="1" aria-label="Augmenter la quantité">+</button></div>
    <button type="button" class="add" data-label="${label}" ${out ? "disabled" : ""}><span>${out ? "Bientôt disponible" : label}</span><span data-total>${eur(p.price)}</span></button>`;
  box.innerHTML = `
  <div class="frag__bg" style="background-image:url('${esc(p.images[0] || "")}')" aria-hidden="true"></div>
  <div class="frag__in">
    <div class="frag__card glass rv">
      <ol class="crumb"><li><a href="index.html">Risha</a></li><li><a href="boutique.html?g=${p.gender === "Femme" ? "femme" : "homme"}">${esc(p.gender)}</a></li><li aria-current="page">${esc(p.name)}</li></ol>
      <p class="frag__kicker">Collection ${esc(p.collection)} — ${esc(p.gender)}</p>
      <h1>${esc(p.name)}</h1>
      <p class="frag__price"><span>${eur(p.price)}</span>${p.compareAt > p.price ? `<s>${eur(p.compareAt)}</s>` : ""}<small>— ${esc(p.size)}</small></p>
      <p class="frag__desc">${esc(p.desc)}</p>
      <div class="acc" id="acc">
        <button type="button" class="acc__toggle" aria-expanded="false" aria-controls="acc-panel">En savoir plus <i aria-hidden="true">+</i></button>
        <div class="acc__panel" id="acc-panel" role="region" aria-label="Détails du parfum"><div><div class="acc__inner">
          <h3>Pyramide olfactive</h3>${notes.map(([k, l]) => p.notes?.[k] ? `<p><b>${l} :</b> ${esc(p.notes[k])}</p>` : "").join("")}
          <h3>Contenance</h3><p>Extrait de parfum, flacon de ${esc(p.size)}.</p>
          <h3>Le rituel</h3><p>Vaporisez sur les points de pulsation et sur les vêtements pour prolonger le sillage.</p>
          <h3>Livraison</h3><p>Offerte dès ${eur(SETTINGS.freeShippingFrom)} d’achat, sinon ${eur(SETTINGS.shippingFee)}.</p>
        </div></div></div>
      </div>
      <div class="buy">${buy("qty")}</div>
      <p class="frag__stock ${out ? "is-out" : low ? "is-low" : ""}"><i aria-hidden="true"></i>${out ? "Bientôt disponible — revenez très vite" : low ? `Plus que ${plural(p.stock, "flacon")} disponible${p.stock > 1 ? "s" : ""}` : "En stock, prêt à être expédié"}</p>
    </div>
    <figure class="frag__bottle rv" style="margin:0">${img(p, 'fetchpriority="high"')}</figure>
    <section class="notes rv" aria-labelledby="notes-t">
      <h2 id="notes-t">Pyramide olfactive</h2>
      <ul class="notes__grid">${notes.map(([k, l]) => `<li class="note">
        <div class="note__circle">${p.noteImages?.[k] ? `<img src="${esc(p.noteImages[k])}" alt="" width="520" height="520" loading="lazy" decoding="async">` : ""}</div>
        <h3>${l}</h3>${p.notes?.[k] ? `<p>${esc(p.notes[k])}</p>` : ""}</li>`).join("")}</ul>
    </section>
  </div>`;
  // barre d'achat fixe (mobile)
  const sticky = document.createElement("div");
  sticky.className = "sticky-buy"; sticky.setAttribute("aria-label", "Achat rapide"); sticky.setAttribute("role", "region");
  sticky.innerHTML = buy("qty-m", "Ajouter");
  document.body.append(sticky); document.body.classList.add("has-sticky");

  let qty = 1;
  const max = Math.max(1, p.stock);
  const setQ = v => { qty = Math.max(1, Math.min(max, parseInt(v) || 1)); $$("#qty, #qty-m").forEach(i => i.value = qty); $$("[data-total]").forEach(t => t.textContent = eur(p.price * qty)); };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if (b) { setQ(qty + +b.dataset.q); return; }
    const a = e.target.closest(".add"); if (a && !a.disabled && addToCart(p.id, qty)) {
      const l = a.firstElementChild; l.textContent = "Ajouté ✓"; clearTimeout(a._t); a._t = setTimeout(() => l.textContent = a.dataset.label, 1600);
    }
  });
  $$("#qty, #qty-m").forEach(i => i.addEventListener("change", () => setQ(i.value)));
  const acc = $("#acc"), tg = $(".acc__toggle", acc);
  tg.onclick = () => { const o = acc.classList.toggle("is-open"); tg.setAttribute("aria-expanded", o); };
  reveal(box);
  const rel = $("#related-grid");
  if (rel) {
    const others = PRODUCTS.filter(x => x.id !== p.id && x.stock > 0);
    const pick = [...others.filter(x => x.gender === p.gender), ...others.filter(x => x.gender !== p.gender)].slice(0, 3);
    rel.innerHTML = pick.map((x, k) => scard(x, PRODUCTS.indexOf(x))).join("");
    if (!pick.length) $("#related").remove();
  }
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
preloader();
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
