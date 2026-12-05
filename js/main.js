/* =========================================================
   Campagne Présidentielle Étudiante — UTA / ISCAT 2026-2027
   Interactions : thème, navigation, révélations, compteurs,
   galerie, partage
   ========================================================= */

(function () {
  "use strict";

  const root = document.documentElement;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Thème clair / sombre ---------- */
  const THEME_KEY = "utais-iscat-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#070b17" : "#f6f7fb");
  }

  function initTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) {
      applyTheme(stored);
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      applyTheme(prefersDark ? "dark" : "light");
    }

    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
        localStorage.setItem(THEME_KEY, next);
      });
    }
  }

  /* ---------- En-tête : rétrécissement au scroll ---------- */
  function initHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Menu mobile ---------- */
  function initMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    const close = () => {
      nav.classList.remove("open");
      toggle.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.classList.toggle("open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    window.addEventListener("resize", () => { if (window.innerWidth > 1024) close(); });
  }

  /* ---------- Révélation au scroll ---------- */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in-view"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal")) : [];
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = Math.min(idx * 70, 420) + "ms";
        el.classList.add("in-view");
        observer.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

    items.forEach((el) => observer.observe(el));
  }

  /* ---------- Compteurs animés ---------- */
  function initCounters() {
    const counters = document.querySelectorAll(".counter");
    if (!counters.length) return;

    const runCounter = (el) => {
      const parsedTarget = Number.parseFloat(el.dataset.target);
      const target = Number.isFinite(parsedTarget) ? parsedTarget : 0;
      const decimals = Math.max(0, Number.parseInt(el.dataset.decimals, 10) || 0);
      const suffix = el.dataset.suffix || "";
      const factor = 10 ** decimals;
      const formatValue = (value) => {
        const rounded = Math.round(value * factor) / factor;
        return rounded.toLocaleString("fr-FR", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }) + suffix;
      };
      if (prefersReduced) { el.textContent = formatValue(target); return; }

      const duration = 1600;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatValue(eased * target);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(runCounter);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    counters.forEach((el) => observer.observe(el));
  }

  /* ---------- Lien de navigation actif ---------- */
  function initActiveNav() {
    const links = Array.from(document.querySelectorAll(".nav-link"));
    if (!links.length || !("IntersectionObserver" in window)) return;

    const map = new Map();
    links.forEach((link) => {
      const id = link.getAttribute("href").replace("#", "");
      const section = document.getElementById(id);
      if (section) map.set(section, link);
    });

    const setActive = (link) => {
      links.forEach((l) => l.classList.toggle("active", l === link));
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(map.get(entry.target));
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    map.forEach((_link, section) => observer.observe(section));
  }

  /* ---------- Bouton retour en haut ---------- */
  function initToTop() {
    const btn = document.getElementById("to-top");
    if (!btn) return;
    const onScroll = () => btn.classList.toggle("show", window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" }));
  }

  /* ---------- Galerie + lightbox ---------- */
  function initGallery() {
    const items = Array.from(document.querySelectorAll(".gallery-item"));
    const lightbox = document.getElementById("lightbox");
    const img = document.getElementById("lightbox-img");
    const closeBtn = document.getElementById("lightbox-close");
    if (!items.length || !lightbox || !img) return;

    const open = (src) => {
      img.src = src;
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    };
    const close = () => {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };

    items.forEach((item) => {
      item.addEventListener("click", () => open(item.dataset.full || item.querySelector("img").src));
    });
    closeBtn.addEventListener("click", close);
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  /* ---------- Carrousels des piliers du mandat ---------- */
  function initPillarCarousels() {
    const carousels = Array.from(document.querySelectorAll("[data-pillar-carousel]"));

    carousels.forEach((carousel) => {
      const stage = carousel.querySelector("[data-carousel-stage]");
      const track = carousel.querySelector("[data-carousel-track]");
      const slides = track ? Array.from(track.children) : [];
      const count = carousel.querySelector("[data-carousel-count]");
      const previous = carousel.querySelector("[data-carousel-prev]");
      const next = carousel.querySelector("[data-carousel-next]");
      if (!stage || !track || !slides.length || !count || !previous || !next) return;

      let index = 0;
      const update = () => {
        track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
        slides.forEach((slide, slideIndex) => {
          slide.classList.toggle("is-active", slideIndex === index);
          slide.setAttribute("aria-hidden", String(slideIndex !== index));
          slide.setAttribute("aria-label", `${slideIndex + 1} sur ${slides.length}`);
        });
        count.textContent = `${index + 1} / ${slides.length}`;
      };
      const move = (direction) => {
        index = (index + direction + slides.length) % slides.length;
        update();
      };

      previous.addEventListener("click", () => move(-1));
      next.addEventListener("click", () => move(1));
      stage.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
      });

      let pointerStart = null;
      stage.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        pointerStart = { x: event.clientX, y: event.clientY };
        stage.setPointerCapture(event.pointerId);
      });
      stage.addEventListener("pointerup", (event) => {
        if (!pointerStart) return;
        const deltaX = event.clientX - pointerStart.x;
        const deltaY = event.clientY - pointerStart.y;
        pointerStart = null;
        if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
        move(deltaX < 0 ? 1 : -1);
      });
      stage.addEventListener("pointercancel", () => { pointerStart = null; });

      update();
    });
  }

  /* ---------- Fiches interactives des projets ---------- */
  function initProjects() {
    const projects = {
      competences: {
        number: "01",
        title: "UTA Compétences 360",
        tag: "Savoir",
        description: "Un parcours de formations et d'ateliers pour aider chaque étudiant à développer des compétences utiles à ses études et à son avenir professionnel."
      },
      career: {
        number: "02",
        title: "UTA Career Day",
        tag: "Carrière",
        description: "Une journée de rencontres entre étudiants, entreprises et professionnels autour des stages, de l'emploi et des parcours de carrière."
      },
      startup: {
        number: "03",
        title: "Startup UTA",
        tag: "Entrepreneuriat",
        description: "Un espace pour faire émerger les idées, présenter des projets étudiants et favoriser les rencontres avec des entrepreneurs."
      },
      bibliotheque: {
        number: "04",
        title: "Bibliothèque numérique",
        tag: "Innovation",
        description: "Un accès centralisé à des ressources pédagogiques numériques pour accompagner les révisions et le travail universitaire."
      },
      "campus-propre": {
        number: "05",
        title: "Campus Propre",
        tag: "Engagement",
        description: "Des actions collectives de sensibilisation et de mobilisation pour un campus plus propre et agréable à vivre."
      },
      sante: {
        number: "06",
        title: "Journée de la Santé",
        tag: "Humain",
        description: "Une journée consacrée à la prévention, au bien-être et à l'information sur les enjeux de santé des étudiants."
      },
      gala: {
        number: "07",
        title: "Gala des Étudiants",
        tag: "Culture",
        description: "Un rendez-vous festif pour célébrer les talents, les initiatives et les temps forts de la communauté étudiante."
      },
      excellence: {
        number: "08",
        title: "Prix de l'Excellence Étudiante",
        tag: "Savoir",
        description: "Une reconnaissance des parcours, des efforts et des réussites qui contribuent au rayonnement de l'université."
      },
      semaine: {
        number: "09",
        title: "Semaine de l'Étudiant",
        tag: "Culture",
        description: "Une semaine d'activités, de rencontres et d'animations pour mettre à l'honneur la vie et les talents du campus."
      },
      bourses: {
        number: "10",
        title: "Programme de Bourses et Partenariats",
        tag: "Solidarité / Réseau",
        description: "Développer des partenariats et faciliter l'accès des étudiants à des opportunités de soutien et de bourses."
      },
      campustalk: {
        number: "11",
        title: "CampusTalk",
        tag: "Podcast étudiant",
        description: "Un podcast pour donner la parole aux étudiants, partager les initiatives du campus et échanger avec des invités inspirants."
      },
      afterschool: {
        number: "12",
        title: "AfterSchool",
        tag: "Vie du campus",
        description: "Des rendez-vous après les cours pour apprendre autrement, découvrir de nouvelles activités et renforcer les liens entre étudiants."
      }
    };
    const modal = document.getElementById("project-modal");
    const title = document.getElementById("project-modal-title");
    const description = document.getElementById("project-modal-description");
    const number = document.getElementById("project-modal-number");
    const tag = document.getElementById("project-modal-tag");
    const cards = document.querySelectorAll(".project-card");
    const board = document.querySelector(".project-board");
    const grid = board?.querySelector(".project-grid");
    const pawn = board?.querySelector(".project-pawn");
    if (!modal || !cards.length || !board || !grid || !pawn) return;

    let activeCard = null;
    let pawnCard = cards[0];
    let openTimer = null;
    let pawnTimer = null;

    const positionPawn = (card) => {
      pawn.style.left = `${grid.offsetLeft + card.offsetLeft + card.offsetWidth - 16}px`;
      pawn.style.top = `${grid.offsetTop + card.offsetTop + 16}px`;
      cards.forEach((step) => step.removeAttribute("aria-current"));
      card.setAttribute("aria-current", "step");
    };

    const movePawnTo = (card) => {
      const moved = pawnCard !== card;
      pawnCard = card;
      positionPawn(card);
      if (moved) {
        pawn.classList.remove("is-moving");
        void pawn.offsetWidth;
        pawn.classList.add("is-moving");
        window.clearTimeout(pawnTimer);
        pawnTimer = window.setTimeout(() => pawn.classList.remove("is-moving"), 650);
      }
      return moved;
    };

    positionPawn(pawnCard);
    pawn.classList.add("is-visible");
    requestAnimationFrame(() => requestAnimationFrame(() => pawn.classList.add("is-ready")));

    if ("ResizeObserver" in window) {
      new ResizeObserver(() => positionPawn(pawnCard)).observe(board);
    } else {
      window.addEventListener("resize", () => positionPawn(pawnCard));
    }

    const close = () => {
      window.clearTimeout(openTimer);
      openTimer = null;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      if (activeCard) activeCard.focus();
    };

    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const project = projects[card.dataset.project];
        if (!project) return;
        const moved = movePawnTo(card);
        window.clearTimeout(openTimer);

        const openProject = () => {
          activeCard = card;
          number.textContent = project.number;
          title.textContent = project.title;
          description.textContent = project.description;
          tag.textContent = project.tag;
          modal.classList.add("open");
          modal.setAttribute("aria-hidden", "false");
          modal.querySelector(".project-modal-close").focus();
          openTimer = null;
        };

        if (moved && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          openTimer = window.setTimeout(openProject, 650);
        } else {
          openProject();
        }
      });
    });

    modal.querySelectorAll("[data-close-project]").forEach((button) => button.addEventListener("click", close));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.classList.contains("open")) close();
    });
  }

  /* ---------- Partage ---------- */
  function initShare() {
    const shareBtn = document.getElementById("share-btn");
    const copyBtn = document.getElementById("copy-btn");

    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const data = {
          title: document.title,
          text: "Découvrez le programme du candidat à la présidence des étudiants UTA / ISCAT 2026-2027.",
          url: window.location.href
        };
        if (navigator.share) {
          try { await navigator.share(data); } catch (e) { /* annulé */ }
        } else if (copyBtn) {
          copyBtn.click();
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const original = copyBtn.innerHTML;
        try {
          await navigator.clipboard.writeText(window.location.href);
          copyBtn.innerHTML = "Lien copié !";
        } catch (e) {
          copyBtn.innerHTML = "Copie impossible";
        }
        setTimeout(() => { copyBtn.innerHTML = original; }, 2000);
      });
    }
  }

  /* ---------- Année du footer ---------- */
  function initYear() {
    const el = document.getElementById("year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------- Initialisation ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initHeader();
    initMobileMenu();
    initReveal();
    initCounters();
    initActiveNav();
    initToTop();
    initGallery();
    initPillarCarousels();
    initProjects();
    initShare();
    initYear();
  });
})();
