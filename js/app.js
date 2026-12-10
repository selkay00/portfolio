/* ==========================================================================
   Selin Kaya — portfolio app (v3)
   Plain JavaScript, no build step. Content: js/data.js
   Views: portal (#/), chapters (#/istanbul · #/lille · #/paris), CV (#/cv)
   Reusable pieces: logo() · photo() · xpRow() · eduRow() · sec() · caseStudy() · hero() · lionEl() · applyTheme()
   ========================================================================== */
SKStore.prepare().then(function () {
  "use strict";

  /* content layering (defaults ← published override ← browser draft) is applied by SKStore.prepare() in js/store.js */
  var KEY = SKStore.KEY;
  function isOwner() { try { return sessionStorage.getItem("sk.owner") === "1"; } catch (e) { return false; } }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ORDER = ["istanbul", "lille", "paris"];          // chapter order
  var main = $("#main"), veil = $("#veil"), bar = $("#bar");
  var busy = false, firstRender = true;
  var TIMING = { city: 1700, parisFull: 2900, parisShort: 1800 };   // ms the veil plays before the page swaps

  /* ---------- tiny DOM helpers ---------- */
  // Text with the TBC marker highlighted, so unfinished content is obvious.
  function T(s) {
    var f = document.createDocumentFragment();
    String(s).split(TBC).forEach(function (part, i, arr) {
      if (part) f.appendChild(document.createTextNode(part));
      if (i < arr.length - 1) { var sp = document.createElement("span"); sp.className = "tbc"; sp.textContent = TBC; f.appendChild(sp); }
    });
    return f;
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v == null) return;
      if (k === "class") e.className = v; else if (v === true) e.setAttribute(k, ""); else e.setAttribute(k, v);
    });
    (function add(list) {
      [].concat(list == null ? [] : list).forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) return add(c);
        e.appendChild(typeof c === "string" || typeof c === "number" ? T(c) : c);
      });
    })(kids);
    return e;
  }
  function html(tag, cls, markup) { var e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = markup; e.setAttribute("aria-hidden", "true"); return e; }
  var ICONS = {
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 4h4l1.6 4.4-2.3 1.5a11 11 0 0 0 5.8 5.8l1.5-2.3L20 15v4a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/></svg>'
  };
  function icon(n) { var s = document.createElement("span"); s.innerHTML = ICONS[n]; s.style.display = "inline-flex"; return s; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function zoneFor(id) { return ZONES.filter(function (z) { return z.id === id; })[0]; }

  /* ==========================================================================
     Reusable components
     ========================================================================== */
  // Logo tile. Shows the official file from LOGOS[id].file, or a neutral monogram tile.
  function logo(id, size) {
    var L = LOGOS[id] || { name: id, mono: "", file: "" };
    var box = h("span", { class: "logo logo--" + (size || "md") + (L.wide ? " logo--wide" : "") });
    function placeholder() {
      box.replaceChildren(h("span", { class: "logo__ph", role: "img", "aria-label": L.name, title: isOwner() ? "Logo to add: " + L.name : L.name }, [L.mono || "", isOwner() ? h("small", {}, "logo") : null]));
    }
    if (L.file) {
      var img = h("img", { src: L.file, alt: L.name + " logo", loading: "lazy", decoding: "async" });
      img.addEventListener("error", placeholder);
      box.appendChild(img);
    } else placeholder();
    return box;
  }
  // The Publicis mark: the official file when supplied, otherwise a neutral outline placeholder (never a fake lion).
  function lionPh() {
    return html("span", "", '<svg class="lion-ph" viewBox="0 0 120 120" role="img" aria-hidden="true"><circle cx="60" cy="56" r="40" stroke-width="1"/><text x="60" y="108" text-anchor="middle">PUBLICIS</text></svg>');
  }
  function lionEl(onLight) {
    var L = LOGOS["publicis-lion"] || {};
    if (!L.file) return lionPh();
    var img = h("img", { src: L.file, alt: "", decoding: "async" });
    if (L.invert && !onLight) img.className = "is-invert";
    img.addEventListener("error", function () { img.replaceWith(lionPh()); });
    return img;
  }

  function tags(list) { return h("ul", { class: "tags" }, list.map(function (s) { return h("li", {}, s); })); }
  function mini(t) { return h("p", { class: "mini" }, t); }
  function vis(list) { return (list || []).filter(function (x) { return !x.hidden; }); }
  function filled(a) { return (a || []).filter(function (s) { return s && String(s).trim(); }); }

  // Photo slot: a real image when PHOTOS[key].src is set. Without a file the slot is hidden from visitors
  // and shown (as a labelled placeholder) only to the owner while Edit Mode is unlocked.
  function photo(key, cls, onEmpty) {
    var P = PHOTOS[key] || { src: "", brief: "" };
    var fig = h("figure", { class: "photo " + (cls || ""), style: "--r:" + (P.ratio || "4/5") });
    function empty() {
      if (onEmpty) onEmpty();
      if (!isOwner()) { fig.hidden = true; return; }
      fig.classList.add("photo--empty"); fig.replaceChildren(h("div", { class: "photo__ph" }, [h("b", {}, key === "profile" ? "Upload photo" : "Image to add"), P.brief || ""]));
      fig.setAttribute("role", "img"); fig.setAttribute("aria-label", "Image to add: " + (P.brief || ""));
    }
    if (P.src) {
      var img = h("img", { src: P.src, alt: P.alt || "", loading: "lazy", decoding: "async" });
      if (P.pos) img.style.objectPosition = P.pos;
      if (P.zoom && +P.zoom > 1) { img.style.transform = "scale(" + (+P.zoom) + ")"; img.style.transformOrigin = P.pos || "50% 50%"; }
      img.addEventListener("error", empty);
      fig.appendChild(img);
    } else empty();
    return fig;
  }

  // A photograph with its saved caption directly underneath (left-aligned, wraps; nothing when the caption is empty or the photo is missing).
  function captioned(key, cls) {
    var P = PHOTOS[key] || {}, text = String(P.caption || "").trim(), desc = key === "profile" ? "" : String(SKStore.photoDesc(key, P) || "").trim();
    var cap = (text || desc) ? h("figcaption", { class: "photo-text" }, [text ? h("span", { class: "photo-cap" }, text) : null, desc ? h("span", { class: "photo-desc" }, desc) : null]) : null;
    var fig = photo(key, cls, function () { if (cap) cap.hidden = true; });
    if (fig.classList.contains("photo--empty")) { if (cap) cap.hidden = true; }
    return h("div", { class: "photo-item" }, [fig, cap]);
  }

  var uid = 0;
  // Experience row: logo · company · position · location · dates, then description. Click to expand details.
  function xpRow(e, open) {
    var id = "x" + (++uid), body = [], resp = filled(e.responsibilities), sk = filled(e.skills);
    if (resp.length) body.push(h("div", {}, [mini("Responsibilities"), h("ul", { class: "list" }, resp.map(function (r) { return h("li", {}, r); }))]));
    if (sk.length) body.push(h("div", {}, [mini("Skills developed"), tags(sk)]));
    var expandable = body.length > 0;
    var kids = [
      e.logo ? logo(e.logo, "md") : null,
      h("span", {}, [h("span", { class: "xp__co" }, e.company), e.role ? h("span", { class: "xp__role" }, e.role) : null, e.summary ? h("span", { class: "xp__sum" }, e.summary) : null]),
      h("span", { class: "xp__meta" }, [e.location ? h("span", {}, e.location) : null, e.dates ? h("span", {}, e.dates) : null]),
      expandable ? h("span", { class: "xp__chev", "aria-hidden": "true" }) : null
    ];
    var cls = "xp__head" + (e.logo ? "" : " no-logo") + (expandable ? "" : " static");
    var head = expandable ? h("button", { class: cls, type: "button", "aria-expanded": open ? "true" : "false", "aria-controls": id }, kids) : h("div", { class: cls }, kids);
    var row = h("article", { class: "xp" + (open && expandable ? " open" : "") }, [head]);
    if (expandable) {
      var inner = h("div", { class: "xp__inner" }, h("div", { class: "xp__pad" }, body));
      if (!open) inner.inert = true;
      row.appendChild(h("div", { class: "xp__body", id: id, role: "region", "aria-label": e.company + " details" }, inner));
    }
    return row;
  }
  function eduRow(e) {
    return h("article", { class: "edr" }, [
      logo(e.logo, "lg"),
      h("div", {}, [h("h3", { class: "edr__school" }, e.school), e.degree ? h("div", { class: "edr__deg" }, e.degree) : null, e.notes ? h("p", { class: "note" }, e.notes) : null]),
      h("div", { class: "edr__meta" }, [e.location ? h("span", {}, e.location) : null, e.dates ? h("span", {}, e.dates) : null])
    ]);
  }
  function eduList(chapter) { return h("div", {}, vis(EDUCATION).filter(function (e) { return !chapter || e.chapter === chapter; }).map(eduRow)); }
  // Editorial section: sticky label on the left, content on the right.
  function sec(label, num, kids, cls, id) {
    return h("section", { class: "sec reveal" + (cls ? " " + cls : ""), id: id || null }, h("div", { class: "wrap sec__grid" }, [
      h("div", { class: "sec__label" }, [num ? h("i", {}, num) : null, label]),
      h("div", { class: "sec__body" }, kids)
    ]));
  }
  // Typography-led case study. Only what has content is shown: Brief · Challenge · Strategy · Execution · Outcome · Visual documentation.
  // Featured image: shown complete (no cropping), click to enlarge, caption and description underneath.
  function featuredFig(F) {
    var img = h("img", { src: F.src, alt: F.alt || F.caption || "", decoding: "async" });
    var cap = (F.caption || "").trim(), desc = (F.description || "").trim();
    var btn = h("button", { class: "feat__btn", type: "button", "aria-label": "Enlarge image" + (cap ? ": " + cap : "") }, img);
    var fig = h("figure", { class: "feat reveal" }, [btn, (cap || desc) ? h("figcaption", { class: "photo-text" }, [cap ? h("span", { class: "photo-cap" }, cap) : null, desc ? h("span", { class: "photo-desc" }, desc) : null]) : null]);
    img.addEventListener("error", function () { fig.hidden = true; });
    btn.addEventListener("click", function () { lightbox(F.src, F.alt || cap, btn); });
    return fig;
  }
  function lightbox(src, alt, opener) {
    var box = h("div", { class: "lightbox", role: "dialog", "aria-modal": "true", "aria-label": alt || "Enlarged image" });
    var close = h("button", { class: "lightbox__x", type: "button", "aria-label": "Close" }, "×");
    var img = h("img", { src: src, alt: alt || "" });
    box.appendChild(img); box.appendChild(close);
    function done() { document.removeEventListener("keydown", key); box.remove(); document.documentElement.classList.remove("lb-open"); if (opener) opener.focus(); }
    function key(e) { if (e.key === "Escape") done(); else if (e.key === "Tab") { e.preventDefault(); close.focus(); } }
    box.addEventListener("click", done); document.addEventListener("keydown", key);
    document.body.appendChild(box); document.documentElement.classList.add("lb-open"); close.focus();
  }
  function caseStudy(p, compact) {
    var facts = [["Organisation", p.organization], ["Year", p.year], ["My role", p.role], ["Team", p.team]].filter(function (f) { return f[1] && String(f[1]).trim(); });
    var art = p.art === "bernays", F = p.featured || {}, hasFeat = art && F.src;
    if (art) facts = facts.map(function (f) { return f[0] === "Team" ? ["My team", f[1]] : f; });
    var title = h("h3", { class: "cs__title" }, art ? h("span", { class: "cs__word" }, p.title) : p.title);
    if (art) {   // the two original graphics (PNG): the hat above the letter N, the moustache centred under the heading
      var word = title.firstChild, hat = h("img", { class: "cs__hat", src: "assets/bernays/hat.png", alt: "", "aria-hidden": "true", decoding: "async" });
      var mo = h("img", { class: "cs__mo", src: "assets/bernays/moustache.png", alt: "", "aria-hidden": "true", decoding: "async" });
      hat.addEventListener("error", function () { hat.remove(); }); mo.addEventListener("error", function () { mo.remove(); });
      word.appendChild(hat);
      function placeHat() {   // centre the hat on the 4th letter (N) of the heading
        var t = word.firstChild; if (!t || t.nodeType !== 3 || t.length < 4 || !word.isConnected) return;
        var r = document.createRange(); r.setStart(t, 3); r.setEnd(t, 4);
        var n = r.getBoundingClientRect(), w = word.getBoundingClientRect(); if (!n.width) return;
        hat.style.left = (n.left - w.left + n.width / 2) + "px";
      }
      placeHat(); requestAnimationFrame(placeHat);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeHat);
      window.addEventListener("resize", placeHat);
      title.classList.add("cs__title--mo"); title.appendChild(mo);
    }
    var head = h("div", { class: "cs__head" }, [
      p.context ? h("p", { class: "cs__kicker" }, p.context) : null, title, p.subtitle ? h("p", { class: "cs__subtitle" }, p.subtitle) : null
    ]);
    var factsEl = facts.length ? h("dl", { class: "cs__facts" }, facts.map(function (f) { return h("div", {}, [h("dt", {}, f[0]), h("dd", {}, f[1])]); })) : null;
    var top = art ? h("div", { class: "cs__top cs__top--art" + (hasFeat ? " has-feat" : "") }, [head, hasFeat ? featuredFig(F) : null, factsEl])
                  : h("div", { class: "cs__top" }, [head, factsEl]);
    var el = h("div", { class: "cs" + (compact ? " cs--compact" : "") + (art ? " cs--art" : "") }, [top]);
    var n = 0;
    (p.sections || []).forEach(function (s) {
      var paras = filled(s.body);
      if (!paras.length) return;
      n++;
      el.appendChild(h("div", { class: "cs__sec reveal" + (s.lead ? " cs__sec--lead" : "") }, [
        h("h3", {}, s.title),
        h("div", { class: "cs__text" }, paras.map(function (t) { return h("p", {}, t); }))
      ]));
    });
    if (filled(p.skills).length) el.appendChild(h("div", { class: "cs__sec reveal" }, [h("h3", {}, "Skills"), h("div", { class: "cs__text" }, tags(filled(p.skills)))]));
    var shots = (p.gallery || []).filter(function (g) { return g.src; });
    if (shots.length) {
      el.appendChild(h("div", { class: "cs__docs reveal" }, [h("p", { class: "mini" }, "Visual documentation"), h("div", { class: "grid" }, shots.map(function (g) {
        return h("figure", {}, [h("div", { class: "photo", style: "--r:4/3" }, h("img", { src: g.src, alt: g.caption || "", loading: "lazy" })), ((g.caption || "").trim() || (g.description || "").trim()) ? h("figcaption", { class: "photo-text" }, [(g.caption || "").trim() ? h("span", { class: "photo-cap" }, g.caption.trim()) : null, (g.description || "").trim() ? h("span", { class: "photo-desc" }, g.description.trim()) : null]) : null]);
      }))]));
    }
    if (p.confidential) el.appendChild(h("p", { class: "note" }, "Client work is confidential — only publicly shareable information is shown here."));
    return el;
  }

  /* ---------- footer (contact) ---------- */
  function buildFooter() {
    var c = SITE.contact, ul = $("#footerLinks");
    ul.replaceChildren();
    if (c.linkedin) ul.appendChild(h("li", {}, h("a", { href: c.linkedin, target: "_blank", rel: "noopener noreferrer" }, [icon("linkedin"), "Connect with me on LinkedIn"])));
    if (c.email) ul.appendChild(h("li", {}, h("a", { href: "mailto:" + c.email }, [icon("mail"), "Email me"])));
    if (c.phone) ul.appendChild(h("li", {}, h("a", { href: "tel:" + c.phone.replace(/[^\d+]/g, "") }, [icon("phone"), "Call me"])));
    $("#footerCopy").textContent = "© " + new Date().getFullYear() + " " + SITE.name;
  }

  /* ==========================================================================
     VIEW: the portal
     ========================================================================== */
  // Renault + Publicis logos: link straight to the Paris → Publicis Conseil → Renault account section.
  function brands() {
    var items = ["renault", "publicis"].filter(function (id) { return (LOGOS[id] || {}).file; });
    if (!items.length) return null;
    return h("div", { class: "portal__brands" }, [
      h("p", { class: "brands__label" }, "Currently · Renault international account"),
      h("div", { class: "brands__row" }, items.map(function (id) {
        return h("a", { class: "brand brand--" + id, href: "#/paris/publicis", "aria-label": LOGOS[id].name + " — see my role on the Renault international account" }, logo(id, "md"));
      }))
    ]);
  }
  function viewPortal() {
    var W = 1122, Hh = 1402;
    var img = h("img", {
      class: "portal__img", src: "assets/images/portal.webp",
      srcset: "assets/images/portal-sm.webp 900w, assets/images/portal.webp 1122w",
      sizes: "(max-width: 820px) 70vw, 62vh", width: W, height: Hh,
      alt: "Illustrated Gothic portal in three layers. At the base, Istanbul with the Galata Tower and the Bosphorus; in the middle, a band of city life; at the apex, a sculpted tympanum of architects and students reaching upward.",
      fetchpriority: "high", decoding: "async", draggable: "false"
    });
    var layer = h("div", { class: "portal__layer" }, [img]);

    ZONES.forEach(function (z) {     // ZONES is already in chapter order, so Tab follows I → II → III
      var C = CHAPTERS[z.id], b = z.box;
      var art = h("span", { class: "zone__art", "aria-hidden": "true" });
      art.style.backgroundImage = "url(assets/images/portal.webp)";
      art.style.backgroundSize = (10000 / b.w).toFixed(3) + "% auto";
      art.style.backgroundPosition = (b.x / (100 - b.w) * 100).toFixed(3) + "% " + (b.y / (100 - b.h) * 100).toFixed(3) + "%";
      var plaque = h("span", { class: "plaque", "aria-hidden": "true" }, [
        h("span", { class: "plaque__num" }, "Chapter " + C.numeral),
        h("span", { class: "plaque__city" }, C.city),
        h("span", { class: "plaque__cue" }, ["Enter chapter ", h("b", {}, "→")])
      ]);
      plaque.style.left = ((z.plaque.x - b.x) / b.w * 100).toFixed(2) + "%";
      plaque.style.top = ((z.plaque.y - b.y) / b.h * 100).toFixed(2) + "%";
      var a = h("a", { class: "zone", href: "#/" + z.id, "data-zone": z.id, "aria-label": "Chapter " + C.numeral + ": " + C.city + ". Enter chapter." },
        [art, h("span", { class: "zone__glow", "aria-hidden": "true" }), plaque]);
      a.style.left = b.x + "%"; a.style.top = b.y + "%"; a.style.width = b.w + "%"; a.style.height = b.h + "%";
      layer.appendChild(a);
    });
    layer.appendChild(h("a", { class: "door", href: "#/cv", "aria-label": "Open the curriculum vitae" }, [
      h("span", { class: "door__veil", "aria-hidden": "true" }), h("span", { class: "door__cue", "aria-hidden": "true" }, "Curriculum vitae")
    ]));
    var stage = h("div", { class: "portal__stage" }, [layer]);

    // wide screens: name block + chronological chapter index
    var nameBlock = h("div", { class: "portal__name" }, [
      h("p", { class: "kicker" }, "Portfolio"),
      h("p", { class: "name" }, ["Selin", h("em", {}, "Kaya")]),
      h("p", { class: "role" }, SITE.headline || ""),
      brands()
    ]);
    var index = h("nav", { class: "portal__index", "aria-label": "Chapters" }, [
      h("ol", {}, ORDER.map(function (id) {
        var C = CHAPTERS[id];
        return h("li", {}, h("a", { class: "row", href: "#/" + id, "data-hot": id }, [h("i", {}, pad2(ORDER.indexOf(id) + 1)), h("b", {}, C.city), h("span", { "aria-hidden": "true" }, "→")]));
      })),
      h("a", { class: "cvlink", href: "#/cv" }, "Curriculum vitae →")
    ]);

    // mobile: frontispiece + chronological tiles, each with its own cropped scene
    var tiles = h("ol", { class: "portal__mobile" }, []);
    ORDER.forEach(function (id) {
      var C = CHAPTERS[id], z = zoneFor(id);
      var tImg = h("img", { class: "tile__img", src: z.crop, alt: "", loading: "lazy", decoding: "async" });
      tImg.style.objectPosition = z.pos;
      tiles.appendChild(h("li", {}, h("a", { class: "tile", href: "#/" + id, "data-zone": id }, [
        tImg,
        h("span", { class: "tile__txt" }, [h("span", { class: "tile__num" }, "Chapter " + C.numeral), h("span", { class: "tile__city" }, C.city)]),
        h("span", { class: "tile__go", "aria-hidden": "true" }, "Enter →")
      ])));
    });
    tiles.appendChild(h("li", { class: "portal__brandsli" }, brands()));
    tiles.appendChild(h("li", {}, h("a", { class: "tile tile--cv", href: "#/cv" }, [
      h("span", { class: "tile__txt" }, [h("span", { class: "tile__city" }, "Curriculum vitae")]), h("span", { class: "tile__go", "aria-hidden": "true" }, "Open →")
    ])));
    var frontis = h("div", { class: "portal__frontis", "aria-hidden": "true" }, h("img", { src: "assets/images/portal-sm.webp", alt: "", width: W, height: Hh, decoding: "async" }));

    var sec = h("section", { class: "portal", "aria-label": "The portal" }, [
      h("h1", { class: "sr" }, SITE.name),
      nameBlock, stage, index,
      frontis, tiles
    ]);

    // hovering the index lights the matching band of the artwork
    $$("[data-hot]", sec).forEach(function (a) {
      var z = $('.zone[data-zone="' + a.getAttribute("data-hot") + '"]', sec);
      function on() { z.classList.add("is-hot"); } function off() { z.classList.remove("is-hot"); }
      a.addEventListener("mouseenter", on); a.addEventListener("mouseleave", off); a.addEventListener("focus", on); a.addEventListener("blur", off);
    });
    // subtle pointer parallax (desktop, motion allowed)
    stage.addEventListener("pointermove", function (e) {
      if (reduce.matches || e.pointerType !== "mouse") return;
      var r = stage.getBoundingClientRect();
      layer.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      layer.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    stage.addEventListener("pointerleave", function () { layer.style.setProperty("--px", 0); layer.style.setProperty("--py", 0); });
    return sec;
  }

  /* ==========================================================================
     Chapter scaffolding (modern editorial pages)
     ========================================================================== */
  function pal() { return PALETTES[PALETTE_SET] || PALETTES.A; }
  // Sets the city colours on <body>; every inner-page colour comes from these variables.
  function applyTheme(r) {
    document.body.removeAttribute("style");
    if (r === "") return;
    var P = pal()[r === "cv" ? "cv" : r];
    Object.keys(P).forEach(function (k) { document.body.style.setProperty("--" + k, P[k]); });
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", P.bg);
  }
  function pager(id) {
    var i = ORDER.indexOf(id), prev = ORDER[i - 1], next = ORDER[i + 1];
    function link(k, dir) { var C = CHAPTERS[k]; return h("a", { href: "#/" + k }, [h("small", {}, dir === "prev" ? "← Previous" : "Next →"), h("b", {}, C.city)]); }
    return h("div", { class: "wrap" }, h("nav", { class: "pager", "aria-label": "Neighbouring chapters" }, [
      prev ? link(prev, "prev") : h("a", { href: "#/" }, [h("small", {}, "← Previous"), h("b", {}, "The Portal")]),
      next ? link(next, "next") : h("a", { href: "#/cv" }, [h("small", {}, "Next →"), h("b", {}, "Curriculum vitae")])
    ]));
  }
  function hero(id) {
    var C = CHAPTERS[id], i = ORDER.indexOf(id), mark = null;
    if (id === "paris") {
      var hasLogo = !!(LOGOS["publicis-lion"] || {}).file;
      mark = h("a", { class: "hero__mark", href: "#/paris/publicis", "aria-label": "Publicis Conseil — Renault international account" }, [h("span", { class: "lionmini", "aria-hidden": "true" }, lionEl(true)), hasLogo ? null : "Publicis Conseil"]);
    }
    return h("header", { class: "hero" }, h("div", { class: "wrap" }, [
      h("div", { class: "hero__meta" }, [h("span", {}, h("b", {}, pad2(i + 1) + " / 03")), C.place ? h("span", {}, C.place) : null, C.coords ? h("span", {}, C.coords) : null]),
      h("h1", { id: "pageTitle", tabindex: "-1" }, C.city),
      mark ? h("div", { class: "hero__row hero__row--mark" }, mark) : null,
      h("div", { class: "photo-wrap" }, captioned(id + "-hero", "photo--hero"))
    ]));
  }
  function pairOf(a, b) { return h("div", { class: "wrap photo-wrap reveal" }, h("div", { class: "pair" }, [captioned(a), captioned(b)])); }

  /* ==========================================================================
     VIEW: a chapter
     ========================================================================== */
  function viewChapter(id) {
    var art = h("article", { class: "chapter" + (firstRender ? "" : " view-enter") }, [hero(id)]);
    var exps = vis(EXPERIENCES).filter(function (e) { return e.chapter === id; });
    var k = 0;
    function add(label, kids, cls, sid) { if (kids) art.appendChild(sec(label, pad2(++k), kids, cls, sid)); }
    function projs(list) { return vis(PROJECTS).filter(function (p) { return p.chapter === id && (!list || list.indexOf(p.id) > -1); }); }
    function eduIf() { return vis(EDUCATION).some(function (e) { return e.chapter === id; }) ? eduList(id) : null; }
    function xpList(list) { return list.length ? h("div", { class: "xp-list" }, list.map(function (e, i) { return xpRow(e, i === 0); })) : null; }

    if (id === "istanbul") {
      add("Internships", xpList(exps));              // internships first …
      add("High school", eduIf());                   // … then high school (Pierre Loti)
      art.appendChild(pairOf("istanbul-bridge", "istanbul-school"));
    }
    if (id === "lille") {
      add("Education", eduIf());
      var cs = projs();
      if (cs.length) add("Case study", h("div", {}, cs.map(function (p, i) { return h("div", {}, [i ? h("div", { class: "cs-sep" }) : null, caseStudy(p, i > 0)]); })));
      add("Experience", xpList(exps));
      art.appendChild(pairOf("lille-cathedral", "lille-campus"));
    }
    if (id === "paris") {
      var cur = EXPERIENCES.filter(function (e) { return e.id === "publicis" && !e.hidden; })[0];
      if (cur) art.appendChild(h("section", { class: "now reveal", id: "publicis" }, h("div", { class: "wrap" }, [
        h("div", {}, [
          h("p", { class: "now__tag" }, "Current position"),
          h("div", { class: "now__id" }, [logo(cur.logo, "lg"), (LOGOS.renault || {}).file ? logo("renault", "lg") : null, h("p", { class: "now__co" }, [cur.company, h("br"), "Renault international account"])]),
          h("h2", {}, cur.role),
          cur.summary ? h("p", { style: "margin-top:1.2rem;max-width:34rem" }, cur.summary) : null,
          h("p", { class: "mini", style: "margin-top:1.4rem" }, [cur.kind, cur.kind && cur.dates ? " · " : "", cur.dates, (cur.kind || cur.dates) && cur.location ? " · " : "", cur.location])
        ]),
        h("div", {}, [
          filled(cur.responsibilities).length ? [mini("Responsibilities"), h("ul", { class: "list" }, filled(cur.responsibilities).map(function (r) { return h("li", {}, r); })), h("div", { style: "height:1.6rem" })] : null,
          filled(cur.skills).length ? [mini("Skills"), tags(filled(cur.skills))] : null
        ])
      ])));
      add("Education", eduIf());
      var sk = (SKILLS || []).filter(function (g) { return filled(g.items).length; });
      add("Skills", sk.length ? h("div", { class: "skills" }, sk.map(function (g) { return h("div", {}, [h("h3", {}, g.group), tags(filled(g.items))]); })) : null);
      var pp = projs();
      add("Projects", pp.length ? h("div", {}, pp.map(function (p) { return caseStudy(p, true); })) : null);
      add("Ambitions", ABOUT.ambitions && ABOUT.ambitions.trim() ? h("p", { class: "amb" }, ABOUT.ambitions) : null);
      art.appendChild(pairOf("paris-cnam", "paris-street"));
    }
    art.appendChild(pager(id));
    return art;
  }

  /* ==========================================================================
     VIEW: the CV
     ========================================================================== */
  function viewCV() {
    var cvExt = (function () { var b = SKStore.blobOf(SITE.cvFile); if (b) return b.type === "application/pdf" ? "pdf" : "docx"; return (/\.(pdf|docx)(\?|$)/i.exec(SITE.cvFile || "") || [, "pdf"])[1].toLowerCase(); })();
    var cvBtn = SITE.cvFile
      ? h("a", { class: "btn", href: SITE.cvFile, download: "Selin_Kaya_CV." + cvExt }, "Download my CV")
      : h("button", { class: "btn", type: "button", title: "Opens the print dialog — choose “Save as PDF”" }, "Download my CV");
    if (!SITE.cvFile) cvBtn.addEventListener("click", function () { window.print(); });
    function row(title, kids, ok) { return ok === false ? null : h("div", { class: "cv-row reveal" }, [h("h2", {}, title), h("div", {}, kids)]); }
    function item(t, r, m, extra, logoId, chapter) {
      var dot = chapter && pal()[chapter] ? h("span", { class: "dot", style: "background:" + pal()[chapter].accent, "aria-hidden": "true" }) : null;
      var body = [h("h3", {}, [dot, t]), r ? h("div", { class: "r" }, r) : null, m ? h("div", { class: "m" }, m) : null, extra];
      return h("div", { class: "cv-item" + (logoId ? " has-logo" : "") }, logoId ? [logo(logoId, "sm"), h("div", {}, body)] : body);
    }
    function ordered(list) {
      var a = list.slice().sort(function (x, y) { return ORDER.indexOf(x.chapter) - ORDER.indexOf(y.chapter); });
      return CV_ORDER === "chronological" ? a : a.reverse();
    }
    function line() { return [].slice.call(arguments).filter(Boolean).join(" · "); }
    var exps = ordered(vis(EXPERIENCES)), edus = ordered(vis(EDUCATION)), prj = ordered(vis(PROJECTS)), c = SITE.contact;
    var langs = (LANGUAGES || []).filter(function (l) { return l.name; }), ach = filled(ACHIEVEMENTS), cert = filled(CERTIFICATIONS);
    var sk = (SKILLS || []).filter(function (g) { return filled(g.items).length; });
    var about = filled([ABOUT.summary, ABOUT.personal]);

    return h("article", { class: "chapter" + (firstRender ? "" : " view-enter") }, [
      h("header", { class: "hero cv-hero" }, h("div", { class: "wrap cv-hero__grid" }, [
        h("div", { class: "cv-hero__text" }, [
          h("div", { class: "hero__meta" }, [h("span", {}, "Curriculum vitae"), h("span", {}, "Istanbul · Lille · Paris")]),
          h("h1", { id: "pageTitle", tabindex: "-1" }, SITE.name),
          h("p", { class: "hero__sub" }, "International Assistant Account Executive · Publicis Conseil"),
          h("div", { class: "cv-actions" }, [cvBtn, h("a", { class: "btn btn--ghost", href: c.linkedin, target: "_blank", rel: "noopener noreferrer" }, "LinkedIn")])
        ]),
        PHOTOS.profile ? h("div", { class: "cv-hero__photo" }, captioned("profile", "photo--portrait")) : null
      ])),
      h("div", { class: "wrap cv-grid", style: "margin-top:clamp(1.5rem,4vw,3rem)" }, [
        row("About", about.map(function (t) { return h("p", {}, t); }), about.length > 0),
        row("Experience", exps.map(function (e) { return item(e.company, e.role, line(e.dates, e.location), filled([e.summary].concat(e.responsibilities)).length ? h("ul", {}, filled([e.summary].concat(e.responsibilities)).map(function (r) { return h("li", {}, r); })) : null, e.logo, e.chapter); }), exps.length > 0),
        row("Education", edus.map(function (e) { return item(e.school, e.degree, line(e.dates, e.location), null, e.logo, e.chapter); }), edus.length > 0),
        row("Projects", prj.map(function (p) { return item(p.title, p.subtitle, p.role, null, p.logo, p.chapter); }), prj.length > 0),
        row("Skills", sk.map(function (g) { return h("div", { class: "cv-item" }, [h("div", { class: "m" }, g.group), tags(filled(g.items))]); }), sk.length > 0),
        row("Languages", langs.map(function (l) { return h("p", {}, [l.name, l.level ? " — " + l.level : ""]); }), langs.length > 0),
        row("Achievements", h("ul", {}, ach.map(function (a) { return h("li", {}, a); })), ach.length > 0),
        row("Certifications", h("ul", {}, cert.map(function (a) { return h("li", {}, a); })), cert.length > 0),
        row("Contact", h("ul", { style: "list-style:none;padding:0;margin:0" }, [
          c.linkedin ? h("li", {}, h("a", { href: c.linkedin, target: "_blank", rel: "noopener noreferrer" }, c.linkedin)) : null,
          c.email ? h("li", {}, h("a", { href: "mailto:" + c.email }, c.email)) : null,
          c.phone ? h("li", {}, h("a", { href: "tel:" + c.phone.replace(/[^\d+]/g, "") }, c.phone)) : null
        ]))
      ])
    ]);
  }

  /* ==========================================================================
     Router + city-specific transitions
     ========================================================================== */
  function routeName() {
    var r = location.hash.replace(/^#\/?/, "").replace(/\/$/, "").split("/")[0];
    return (CHAPTERS[r] || r === "cv") ? r : "";
  }
  function routeSub() { var p = location.hash.replace(/^#\/?/, "").replace(/\/$/, "").split("/"); return p[1] || ""; }
  var TITLES = { "": SITE.title, cv: "Curriculum Vitae · " + SITE.name };
  ORDER.forEach(function (k) { TITLES[k] = CHAPTERS[k].city + " · " + SITE.name; });

  function render() {
    var r = routeName();
    var view = r === "" ? viewPortal() : r === "cv" ? viewCV() : viewChapter(r);
    main.replaceChildren(view);
    document.title = TITLES[r];
    document.body.className = r === "" ? "" : "theme-" + r;
    applyTheme(r);
    $$(".bar__nav a[data-route]").forEach(function (a) {
      if (a.getAttribute("data-route") === r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      var i = a.querySelector("i"), k = ORDER.indexOf(a.getAttribute("data-route"));
      if (i && k > -1) i.textContent = pad2(k + 1);
    });
    closeMenu();
    window.scrollTo(0, 0);
    var sub = routeSub(), target = sub && document.getElementById(sub);
    if (target) window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - 64), behavior: "instant" });
    if (!firstRender) { var t = $("#pageTitle") || main; t.focus({ preventScroll: true }); }
    observeReveals(); bindScroll();
    firstRender = false;
    requestAnimationFrame(function () {
      if (veil.classList.contains("on")) {
        veil.classList.remove("on"); veil.classList.add("out");
        setTimeout(function () { veil.className = ""; veil.removeAttribute("style"); veil.setAttribute("data-city", ""); veil.replaceChildren(); busy = false; }, veil.classList.contains("fast") ? 600 : 1100);
      } else busy = false;
    });
  }

  function cityOf(href) { var r = href.replace(/^#\/?/, "").split("/")[0]; return CHAPTERS[r] ? r : null; }
  function wordEl(C, i) {
    return h("p", { class: "veil__word" }, [h("small", {}, pad2(i + 1) + " / 03  ·  " + C.place), h("b", {}, h("span", {}, C.city)), h("span", { class: "veil__rule" })]);
  }
  function fillVeil(city, full) {
    var P = pal()[city], i = ORDER.indexOf(city);
    veil.className = ""; veil.setAttribute("data-city", city); veil.setAttribute("data-full", full ? "1" : "0"); veil.replaceChildren();
    veil.style.setProperty("--vbg", city === "paris" ? "radial-gradient(ellipse 70% 60% at 50% 42%, color-mix(in srgb, " + P.dark + " 82%, #fff 18%), " + P.dark + " 72%)" : P.dark);
    veil.style.setProperty("--vfg", P.ondark);
    if (city === "paris") {
      veil.appendChild(h("div", { class: "veil__sweep", "aria-hidden": "true" }));
      var ln = lionEl(false);
      veil.appendChild(h("div", { class: "veil__lion" + (ln.tagName === "IMG" ? " veil__lion--logo" : ""), "aria-hidden": "true" }, ln));
    }
    veil.appendChild(wordEl(CHAPTERS[city], i));
  }

  // Click on any internal link: play the chapter's own "entering" sequence, then swap the page.
  function navigate(href, origin) {
    if (busy || href === location.hash) return;
    if (reduce.matches) { location.hash = href; return; }
    busy = true;
    var city = cityOf(href), el = origin && origin.closest ? origin : null;
    var zoneEl = el && el.closest(".zone"), fromPortal = !!(el && el.closest(".zone, .tile, .portal__index"));
    var stage = $(".portal__stage"), zoom = !!(zoneEl && stage && stage.offsetParent !== null);
    var delay = 240;
    if (city) {
      var full = city === "paris" ? fromPortal : true;
      delay = city === "paris" ? (full ? TIMING.parisFull : TIMING.parisShort) : TIMING.city;
      var start = function () { fillVeil(city, full); veil.classList.add("on"); };
      if (zoom) {
        var s = stage.getBoundingClientRect(), z = zoneEl.getBoundingClientRect();
        stage.style.transformOrigin = (((z.left + z.width / 2 - s.left) / s.width) * 100).toFixed(1) + "% " + (((z.top + z.height / 2 - s.top) / s.height) * 100).toFixed(1) + "%";
        stage.classList.add("is-entering");
        setTimeout(start, 360); delay += 360;
      } else start();
    } else {
      veil.className = ""; veil.removeAttribute("style"); veil.setAttribute("data-city", ""); veil.replaceChildren(); veil.classList.add("on", "fast");
    }
    setTimeout(function () { location.hash = href; }, delay);
    setTimeout(function () { busy = false; }, delay + 2200);   // safety net
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.hasAttribute("data-contact")) { e.preventDefault(); closeMenu(); $("#contact").scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" }); return; }
    var href = a.getAttribute("href");
    if (href && href.indexOf("#/") === 0) { e.preventDefault(); navigate(href, a); }
  });
  window.addEventListener("hashchange", render);

  // expandable cards
  main.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".xp__head");
    if (!btn || btn.tagName !== "BUTTON") return;
    var row = btn.parentNode, open = !row.classList.contains("open");
    row.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    $(".xp__inner", row).inert = !open;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute && e.target.getAttribute("aria-disabled") === "true") e.preventDefault();
  });

  // mobile menu
  var toggle = $("#menuToggle"), menu = $("#menu");
  function closeMenu() { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", function () {
    var open = !menu.classList.contains("open");
    menu.classList.toggle("open", open); toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // scroll-triggered reveals
  var io = null;
  function observeReveals() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window) || reduce.matches) { els.forEach(function (el) { el.classList.add("in"); }); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el, i) { el.style.setProperty("--d", (i % 3) * 0.05 + "s"); io.observe(el); });
  }

  // header hairline on scroll
  var ticking = false;
  function bindScroll() { onScroll(); }
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { bar.classList.toggle("is-scrolled", window.scrollY > 8); ticking = false; });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  window.SK = { KEY: KEY, isOwner: isOwner, rerender: function () { buildFooter(); render(); } };

  /* ---------- go ---------- */
  buildFooter();
  render();
});
