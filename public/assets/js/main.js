/* ПищеАгроСтройПроект — интерактив: меню, фильтр проектов, лайтбокс, форма */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Год и стаж
  const now = new Date().getFullYear();
  $$("[data-year]").forEach(e => (e.textContent = now));
  $$("[data-years]").forEach(e => (e.textContent = now - 1948));

  // Мобильное меню
  const burger = $("[data-burger]");
  const nav = $("#nav");
  if (burger && nav) {
    const set = open => {
      burger.setAttribute("aria-expanded", open);
      nav.classList.toggle("is-open", open);
    };
    burger.addEventListener("click", () => set(burger.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", e => e.target.closest("a") && set(false));
    document.addEventListener("keydown", e => e.key === "Escape" && set(false));
  }

  // Фильтр проектов
  const grid = $("[data-grid]");
  $$("[data-filter]").forEach(chip =>
    chip.addEventListener("click", () => {
      $$("[data-filter]").forEach(c => c.classList.toggle("is-on", c === chip));
      const f = chip.dataset.filter;
      $$(".pcard", grid).forEach(c => c.classList.toggle("is-hidden", f !== "all" && c.dataset.cat !== f));
    })
  );

  // Слайдер на главной: стрелки, точки, свайп, стрелки клавиатуры, автосмена раз в 6 с
  const sl = $("[data-slider]");
  if (sl) {
    const slides = $$(".slide", sl), dots = $$("[data-slider-dot]", sl);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = 0, timer = null;
    const go = n => {
      cur = (n + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === cur;
        s.classList.toggle("is-on", on);
        s.inert = !on;
        on ? s.removeAttribute("aria-hidden") : s.setAttribute("aria-hidden", "true");
      });
      dots.forEach((d, k) => {
        d.classList.toggle("is-on", k === cur);
        k === cur ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current");
      });
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => { if (!still && !timer) timer = setInterval(() => go(cur + 1), 6000); };
    const step = n => { go(n); stop(); play(); };
    $("[data-slider-prev]", sl).addEventListener("click", () => step(cur - 1));
    $("[data-slider-next]", sl).addEventListener("click", () => step(cur + 1));
    dots.forEach(d => d.addEventListener("click", () => step(+d.dataset.sliderDot)));
    sl.addEventListener("mouseenter", stop);
    sl.addEventListener("mouseleave", play);
    sl.addEventListener("focusin", stop);
    sl.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") step(cur - 1);
      if (e.key === "ArrowRight") step(cur + 1);
    });
    let sx = null;
    sl.addEventListener("touchstart", e => (sx = e.touches[0].clientX), { passive: true });
    sl.addEventListener("touchend", e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) step(cur + (dx < 0 ? 1 : -1));
      sx = null;
    });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    play();
  }

  // Лайтбокс
  const lb = $("[data-lb]");
  if (lb) {
    const img = $("[data-lb-img]", lb);
    const cap = $("[data-lb-cap]", lb);
    let items = [], i = 0, last = null;
    const show = n => {
      i = (n + items.length) % items.length;
      img.src = items[i].href;
      img.alt = items[i].dataset.cap || "";
      cap.textContent = (items[i].dataset.cap || "") + (items.length > 1 ? `  ·  ${i + 1} / ${items.length}` : "");
    };
    const open = (list, n) => {
      items = list; last = document.activeElement;
      lb.classList.toggle("is-single", list.length < 2);
      lb.hidden = false; document.body.style.overflow = "hidden";
      show(n); $("[data-lb-close]", lb).focus();
    };
    const close = () => { lb.hidden = true; img.src = ""; document.body.style.overflow = ""; last && last.focus(); };

    document.addEventListener("click", e => {
      const a = e.target.closest("[data-lb-item]");
      if (a && !a.hidden) {
        e.preventDefault();
        const scope = a.closest(".gal, [data-lb-scope]") || document;
        const list = $$("[data-lb-item]", scope);
        open(list, list.indexOf(a));
        return;
      }
      const b = e.target.closest("[data-lb-open]");
      if (b) open($$("[data-lb-item]", b.closest(".docc")), 0);
    });
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", () => show(i - 1));
    $("[data-lb-next]", lb).addEventListener("click", () => show(i + 1));
    lb.addEventListener("click", e => e.target === lb && close());
    document.addEventListener("keydown", e => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(i - 1);
      if (e.key === "ArrowRight") show(i + 1);
    });
    let x0 = null;
    lb.addEventListener("touchstart", e => (x0 = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // Форма заявки: пока без сервера — собирает письмо и открывает почтовый клиент
  const form = $("[data-form]");
  if (form) {
    const fields = $(".form__fields", form);
    const fallback = $("[data-form-fallback]", form);
    const shownAt = Date.now();
    let lastSent = 0;
    form.addEventListener("submit", e => {
      e.preventDefault();
      // Защита от ботов: скрытое поле-ловушка, слишком быстрая отправка, повтор чаще раза в 30 с
      if (form.website.value || Date.now() - shownAt < 3000 || Date.now() - lastSent < 30000) return;
      let ok = true;
      $$("[required]", form).forEach(f => {
        const bad = f.type === "checkbox" ? !f.checked : !f.value.trim();
        f.closest(".fld, .consent").classList.toggle("is-err", bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      lastSent = Date.now();
      // Убираем управляющие символы, чтобы нельзя было подменить заголовки письма
      const clean = v => String(v || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 2000);
      const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, clean(v)]));
      const body = `Имя: ${d.name}\nКонтакт: ${d.contact}\nОрганизация: ${d.org || "—"}\n\n${d.msg || ""}`;
      $("[data-form-ok]", form).hidden = false;
      location.href = `mailto:info@profood.ru?subject=${encodeURIComponent("Заявка с сайта")}&body=${encodeURIComponent(body)}`;
    });
    fields.disabled = false;
    fields.hidden = false;
    fallback.hidden = true;
  }
})();
