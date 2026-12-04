/* Fresco Fragrances — UI interactions & cart */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const PRODUCTS = {
    "sensation-v1": {
      name: "Sensation V1",
      variant: "Eau de Parfum · 50 ml",
      price: 200,
      img: "assets/sensation-v1-cutout.png",
    },
  };
  const fmt = (n) => `$${n.toFixed(2)} AUD`;

  /* ---------- Loader ---------- */
  window.addEventListener("load", () => {
    setTimeout(() => {
      $("#loader").classList.add("done");
      document.body.classList.add("loaded");
    }, 1500);
  });

  /* ---------- Header ---------- */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("#burger"), menu = $("#mobileMenu");
  burger.addEventListener("click", () => {
    burger.classList.toggle("open");
    menu.classList.toggle("open");
    document.body.classList.toggle("locked", menu.classList.contains("open"));
  });
  $$("a", menu).forEach((a) => a.addEventListener("click", () => {
    burger.classList.remove("open"); menu.classList.remove("open"); document.body.classList.remove("locked");
  }));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 0.08}s`;
    io.observe(el);
  });

  /* ---------- Word-by-word statement ---------- */
  const st = $(".reveal-words");
  if (st) {
    st.innerHTML = st.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    const words = $$(".w", st);
    const updateWords = () => {
      const r = st.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(Math.max((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0), 1);
      const n = Math.floor(p * words.length * 1.05);
      words.forEach((w, i) => w.classList.toggle("on", i < n));
    };
    window.addEventListener("scroll", updateWords, { passive: true });
    updateWords();
  }

  /* ---------- Parallax: house image ---------- */
  const hImg = $(".house__media img");
  window.addEventListener("scroll", () => {
    if (!hImg) return;
    const r = hImg.parentElement.getBoundingClientRect();
    const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
    hImg.style.transform = `translateY(${-6 + p * 6}%)`;
  }, { passive: true });

  /* ---------- Collection filters ---------- */
  $$(".filters button").forEach((b) => b.addEventListener("click", () => {
    $$(".filters button").forEach((x) => x.classList.remove("is-active"));
    b.classList.add("is-active");
    const f = b.dataset.filter;
    $$(".pcard").forEach((c) => c.classList.toggle("is-hidden", f !== "all" && c.dataset.status !== f));
  }));

  /* ---------- Cart ---------- */
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem("fresco-cart-v2")) || {}; } catch { cart = {}; }
  const save = () => localStorage.setItem("fresco-cart-v2", JSON.stringify(cart));
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);

  const drawer = $("#drawer"), overlay = $("#overlay"), body = $("#drawerBody");
  const openCart = () => { drawer.classList.add("open"); overlay.classList.add("open"); document.body.classList.add("locked"); };
  const closeCart = () => { drawer.classList.remove("open"); overlay.classList.remove("open"); document.body.classList.remove("locked"); };
  $("#cartOpen").addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeCart());

  const render = () => {
    const c = count();
    const badge = $("#cartCount");
    badge.textContent = c;
    badge.classList.toggle("show", c > 0);
    $("#drawerCount").textContent = `(${c})`;

    const ids = Object.keys(cart).filter((id) => PRODUCTS[id]);
    if (!ids.length) {
      body.innerHTML = `<div class="drawer__empty"><p>Your bag is empty.</p><a href="#collection" class="btn btn--outline" id="emptyShop"><span>Explore the Collection</span></a></div>`;
      $("#emptyShop").addEventListener("click", closeCart);
    } else {
      body.innerHTML = ids.map((id) => {
        const p = PRODUCTS[id], q = cart[id];
        return `
        <div class="line-item" data-id="${id}">
          <div class="line-item__img"><img src="${p.img}" alt="${p.name}"></div>
          <div>
            <h4>${p.name}</h4>
            <small>${p.variant}</small>
            <div class="qty"><button data-a="-">−</button><span>${q}</span><button data-a="+">+</button></div>
          </div>
          <div class="line-item__price">$${(p.price * q).toFixed(2)}<button class="line-item__remove" data-a="x">Remove</button></div>
        </div>`;
      }).join("");
      $$("[data-a]", body).forEach((b) => b.addEventListener("click", () => {
        const id = b.closest(".line-item").dataset.id;
        const a = b.dataset.a;
        if (a === "+") cart[id] = Math.min(10, cart[id] + 1);
        if (a === "-") cart[id] -= 1;
        if (a === "x" || cart[id] <= 0) delete cart[id];
        save(); render();
      }));
    }
    const total = ids.reduce((s, id) => s + PRODUCTS[id].price * cart[id], 0);
    $("#subtotal").textContent = fmt(total);
    $("#checkout").disabled = !total;
    $("#checkout").style.opacity = total ? 1 : 0.4;
  };

  const toast = (msg) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  };

  const add = (id, n = 1) => {
    if (!PRODUCTS[id]) return;
    cart[id] = Math.min(10, (cart[id] || 0) + n);
    save(); render();
    const badge = $("#cartCount");
    badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump");
    setTimeout(openCart, 250);
  };

  $$("[data-add]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); add(b.dataset.add); }));
  $("#checkout").addEventListener("click", () => toast("Redirecting to secure checkout…"));

  $("#newsForm").addEventListener("submit", (e) => {
    e.preventDefault(); e.target.reset();
    toast("Welcome to the House of Fresco");
  });
  $("#waitlistForm").addEventListener("submit", (e) => {
    e.preventDefault(); e.target.reset();
    toast("You're on the Seduction V1 waitlist");
  });

  render();
})();
