/**
 * VELFONT OFFICE — Hero Background Video
 * Phones (≤ 640px) get the light 720p file, everything else the 4K one
 * (the <source media> attributes in index.html). The `autoplay` attribute
 * alone isn't reliable on mobile — iOS can refuse it on the first visit —
 * so playback is started explicitly, and if the browser still blocks it,
 * retried on the visitor's first touch, click, or scroll.
 * Visitors who prefer reduced motion get it paused on its first frame.
 */
(function () {
  var video = document.querySelector("#hero .hero-video");
  if (!video) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.removeAttribute("autoplay");
    video.pause();
    return;
  }

  var INTERACTION_EVENTS = ["touchstart", "click", "scroll"];

  // iOS only autoplays when the *property* is muted, not just the attribute.
  video.muted = true;

  function playHeroVideo() {
    var attempt = video.play();
    if (attempt) attempt.catch(playOnFirstInteraction);
  }

  function playOnFirstInteraction() {
    INTERACTION_EVENTS.forEach(function (type) {
      window.addEventListener(type, resumeFromInteraction, { once: true, passive: true });
    });
  }

  function resumeFromInteraction() {
    INTERACTION_EVENTS.forEach(function (type) {
      window.removeEventListener(type, resumeFromInteraction);
    });
    if (video.paused) video.play().catch(function (error) {
      console.warn("Hero video could not start:", error);
    });
  }

  playHeroVideo();
})();

/**
 * VELFONT OFFICE — Draggable Header Elements
 * Lets the logo, each primary nav link, the social icon, the "+" toggle,
 * and each item inside its dropdown (members only / 5th ave / Hyungrok
 * Son) be picked up and moved as a single unit — the same plain
 * transform offset a hero letter uses (js/transform.js), just applied to
 * the whole element instead of splitting it into per-character spans
 * (unlike the hero title/js/labs/roulette.js, which is meant to spin
 * letter by letter). Registered before Header Navigation and before
 * more-menu.js/contact.js load, so a drag's click-suppression below runs
 * ahead of — and can cancel — their own click handlers on the same
 * element.
 */
(function () {
  var DRAG_THRESHOLD = 4;

  function makeElementDraggable(el) {
    el.style.touchAction = "none";
    // Anchors (logo/nav-link/social-icon) are natively draggable by the
    // browser itself (e.g. dragging a link to a bookmarks bar) — left
    // on, that native drag intercepts the gesture before pointermove
    // ever sees it, so the custom drag below silently never starts.
    el.draggable = false;
    var dragging = false;
    var moved = false;
    var startX = 0;
    var startY = 0;
    var baseX = 0;
    var baseY = 0;
    var offsetX = 0;
    var offsetY = 0;

    el.addEventListener("pointerdown", function (e) {
      // While Gravity is active, physics owns dragging for every body
      // (see gravity.js) — this handler would otherwise fight it for
      // control of the same transform every frame.
      if (window.__gravityActive) return;
      dragging = true;
      moved = false;
      baseX = offsetX;
      baseY = offsetY;
      startX = e.clientX;
      startY = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
    });

    el.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!moved && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) moved = true;
      offsetX = baseX + dx;
      offsetY = baseY + dy;
      window.labsTransform.update(el, { tx: offsetX, ty: offsetY });
    });

    function release() {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("is-dragging");
    }

    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);

    // A drag that crossed the threshold shouldn't also fire the
    // element's own click behavior (link navigation, menu toggle,
    // in-page scroll) — stopImmediatePropagation blocks every other
    // click listener on this same element too, not just this one's.
    el.addEventListener("click", function (e) {
      if (moved) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    });
  }

  var draggableHeaderEls = document.querySelectorAll(
    ".logo, .main-nav .nav-link, .social-icon, .more-toggle, .more-menu-link"
  );
  draggableHeaderEls.forEach(function (el) {
    makeElementDraggable(el);
  });
})();

/**
 * VELFONT OFFICE — Header Navigation
 * Scroll-driven active-link state. The mobile nav is a plain, always-
 * visible bar below the header (see .mobile-nav in style.css) rather
 * than an off-canvas drawer, so there's no open/close state to wire up
 * here — just the shared anchor-scroll/active-link behavior below.
 */
(function () {
  // In-page anchor links (Office/About) — scrolled to with JS instead
  // of the browser's native anchor-jump so the URL stays plain (no
  // #office appended). scroll-margin-top on .section-placeholder
  // already accounts for the fixed header, so scrollIntoView needs no
  // extra offset math.
  var anchorLinks = document.querySelectorAll(
    '.main-nav a[href^="#"], .mobile-nav a[href^="#"]'
  );
  if (!anchorLinks.length) return;

  anchorLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      var target = document.getElementById(link.getAttribute("href").slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    });
  });

  if (!("IntersectionObserver" in window)) return;

  var linksByTarget = {};
  anchorLinks.forEach(function (link) {
    var id = link.getAttribute("href").slice(1);
    if (!linksByTarget[id]) linksByTarget[id] = [];
    linksByTarget[id].push(link);
  });

  function setActive(id) {
    anchorLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
    });
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );

  Object.keys(linksByTarget).forEach(function (id) {
    var section = document.getElementById(id);
    if (section) observer.observe(section);
  });
})();

/**
 * VELFONT OFFICE — First-paint Typewriter
 * Reveals the nav, hero title/subtitle, and the scroll hint character by
 * character. Only runs when `.js-typing` is present on <html> (set by an
 * inline script in <head>, and skipped for prefers-reduced-motion), so
 * with JS disabled — or motion reduced — the text is simply already there.
 */
(function () {
  if (!document.documentElement.classList.contains("js-typing")) return;

  // Break an element's children into an ordered list of text runs and
  // <br> markers so multi-line copy (the hero subtitle) types correctly.
  function captureSegments(el) {
    var segments = [];
    Array.prototype.forEach.call(el.childNodes, function (node) {
      if (node.nodeType === 3 && node.textContent) {
        // Collapse HTML source whitespace (line breaks + indentation)
        // the way a browser normally would — otherwise it gets typed
        // out as real, non-collapsing letter spans and pushes each
        // line in from the left.
        segments.push({ type: "text", value: node.textContent.replace(/\s+/g, " ") });
      } else if (node.nodeName === "BR") {
        segments.push({ type: "br" });
      }
    });

    segments.forEach(function (seg, i) {
      if (seg.type !== "text") return;
      var prev = segments[i - 1];
      var next = segments[i + 1];
      if (i === 0 || (prev && prev.type === "br")) {
        seg.value = seg.value.replace(/^ /, "");
      }
      if (i === segments.length - 1 || (next && next.type === "br")) {
        seg.value = seg.value.replace(/ $/, "");
      }
    });

    return segments;
  }

  // Lets a single letter span be picked up and dragged around with the
  // pointer. Movement is a plain transform offset — it doesn't affect
  // layout or its neighboring letters.
  function makeLetterDraggable(el) {
    el.style.touchAction = "none";
    var dragging = false;
    var startX = 0;
    var startY = 0;
    var offsetX = 0;
    var offsetY = 0;
    var baseX = 0;
    var baseY = 0;

    el.addEventListener("pointerdown", function (e) {
      // While gravity is active, physics owns dragging for every body
      // (see gravity.js) — this handler would otherwise fight it for
      // control of the same transform every frame.
      if (window.__gravityActive) return;
      dragging = true;
      baseX = offsetX;
      baseY = offsetY;
      startX = e.clientX;
      startY = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
    });

    el.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      offsetX = baseX + (e.clientX - startX);
      offsetY = baseY + (e.clientY - startY);
      window.labsTransform.update(el, { tx: offsetX, ty: offsetY });
    });

    function releaseDrag(e) {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("is-dragging");
    }

    el.addEventListener("pointerup", releaseDrag);
    el.addEventListener("pointercancel", releaseDrag);
  }

  function typeElement(el, options) {
    if (!el) {
      if (options && options.onDone) options.onDone();
      return;
    }
    var speed = (options && options.speed) || 30;
    var onDone = options && options.onDone;
    var letterSpans = options && options.letterSpans;
    var draggable = options && options.draggable;
    var segments = captureSegments(el);

    // Tags this specific run so a stale step() can tell it's been
    // superseded by a second typeElement() call on the same element.
    // Without this, a still-pending step() scheduled against the segments
    // captured here would keep appending onto whatever text is there by
    // the time it fires, corrupting it.
    var runToken = {};
    el.__typeRun = runToken;

    el.textContent = "";
    el.classList.add("is-typing");

    var segIndex = 0;
    var charIndex = 0;

    function step() {
      if (el.__typeRun !== runToken) {
        // Superseded by a second typeElement() call — the element's
        // content is already final, so mark it typed rather than leaving
        // it with neither class: under
        // html.js-typing that combination stays visibility:hidden forever
        // (see .main-nav a in style.css), since only .is-typing/.is-typed
        // force it visible.
        el.classList.remove("is-typing");
        el.classList.add("is-typed");
        return;
      }

      if (segIndex >= segments.length) {
        el.classList.remove("is-typing");
        el.classList.add("is-typed");
        if (onDone) onDone();
        return;
      }

      var segment = segments[segIndex];

      if (segment.type === "br") {
        el.appendChild(document.createElement("br"));
        segIndex++;
        charIndex = 0;
        step();
        return;
      }

      // Each letter gets its own span so it can be hovered independently
      // (see the hero title/subtitle red-on-hover effect).
      if (letterSpans) {
        var letter = document.createElement("span");
        letter.className = "letter";
        var ch = segment.value.charAt(charIndex);
        // A lone space inside an inline-block box gets trimmed as
        // leading/trailing whitespace, so use a non-breaking space to
        // keep word gaps visible between letter spans.
        letter.textContent = ch === " " ? " " : ch;
        if (draggable) makeLetterDraggable(letter);
        el.appendChild(letter);
      } else {
        if (charIndex === 0) el.appendChild(document.createTextNode(""));
        var textNode = el.lastChild;
        textNode.textContent += segment.value.charAt(charIndex);
      }
      charIndex++;

      if (charIndex >= segment.value.length) {
        segIndex++;
        charIndex = 0;
      }

      setTimeout(step, speed);
    }

    step();
  }

  // Matches style.css's `heroSpinTick` animation duration — the final
  // tick (landing on English) is given this long to finish playing
  // before its text is swapped for real letter spans.
  var HERO_TICK_MS = 110;

  // "VELFONT OFFICE" in nine other scripts — spun through before landing
  // back on the English original. Plain strings, no dir metadata needed:
  // .hero-title-visual's `unicode-bidi: plaintext` (style.css) reads
  // each script's own directionality automatically, so Arabic/Hebrew
  // flip RTL on their own frames without any JS bookkeeping.
  var HERO_LANGS = {
    ko: "벨폰트 오피스",
    zh: "维尔方公司",
    ja: "ヴェルフォント オフィス",
    th: "เวลฟอนต์ ออฟฟิศ",
    ru: "ВЕЛФОНТ ОФИС",
    ar: "مكتب فيلفونت",
    hi: "वेलफोंट ऑफिस",
    el: "ΒΕΛΦΟΝΤ ΟΦΙΣ",
    he: "וולפונט אופיס",
  };
  var HERO_SPIN_ORDER = ["ko", "zh", "ja", "th", "ru", "ar", "hi", "el", "he"];
  var HERO_SPIN_LOOPS = 2;
  // The reel's final approach, right before landing on English.
  var HERO_LANDING_ORDER = ["zh", "ar", "ja", "ko"];

  var navLinks = document.querySelectorAll(".main-nav a");
  var heroTitle = document.querySelector(".hero-title");
  var heroTitleVisual = document.querySelector(".hero-title-visual");
  // Captured once, before the first spin ever runs, so it stays the
  // reliable "back to English" target even after Roulette (js/labs/roulette.js)
  // has landed the reel on something else.
  var HERO_ORIGINAL_TEXT = heroTitleVisual ? heroTitleVisual.textContent : "";

  // Nav links are no longer typed in on first paint — they're simply
  // there from the start. typeElement() stays for anything that calls it
  // later.

  // Swaps the landed text for real letter spans — same draggable-letter
  // treatment as every other typed element on the page, just built in
  // one shot instead of typed in.
  function buildHeroLetters(visual) {
    var text = visual.textContent;
    visual.textContent = "";
    text.split("").forEach(function (ch) {
      var span = document.createElement("span");
      span.className = "letter";
      span.textContent = ch === " " ? " " : ch;
      makeLetterDraggable(span);
      visual.appendChild(span);
    });
  }

  // Runs a given text sequence through the hero title like a slot machine
  // reel — quick ticks at first, slowing down near the end. Shared by the
  // first-paint spin below and by Roulette's re-triggerable spin
  // (window.spinHeroTitleRoulette, called from js/labs/roulette.js).
  function runHeroReel(visual, sequence, onDone) {
    var i = 0;

    function tick() {
      visual.textContent = sequence[i];
      // Restarts the CSS tick animation on every frame swap — remove,
      // force reflow, re-add, since re-adding an already-present class
      // wouldn't replay the animation on its own.
      visual.classList.remove("is-ticking");
      void visual.offsetWidth;
      visual.classList.add("is-ticking");
      i++;

      if (i >= sequence.length) {
        setTimeout(function () {
          visual.classList.remove("is-spinning", "is-ticking");
          buildHeroLetters(visual);
          heroTitle.classList.remove("is-typing");
          heroTitle.classList.add("is-typed");
          if (onDone) onDone();
        }, HERO_TICK_MS);
        return;
      }

      // Cubic (not quadratic) — ticks stay quick for most of the spin,
      // then stretch out hard over the last few frames, like a real
      // slot machine reel settling into place.
      var progress = i / sequence.length;
      var stepDelay = 40 + progress * progress * progress * 480;
      setTimeout(tick, stepDelay);
    }

    heroTitle.classList.add("is-typing");
    visual.classList.add("is-spinning");
    tick();
  }

  // Spins "VELFONT OFFICE" through its other-language renderings, with the
  // English original itself as the final tick, so landing is just the
  // reel's last stop rather than a separate reveal animation.
  function spinHeroTitle(visual, onDone) {
    var sequence = [];
    for (var loop = 0; loop < HERO_SPIN_LOOPS; loop++) {
      HERO_SPIN_ORDER.forEach(function (code) {
        sequence.push(HERO_LANGS[code]);
      });
    }
    HERO_LANDING_ORDER.forEach(function (code) {
      sequence.push(HERO_LANGS[code]);
    });
    sequence.push(HERO_ORIGINAL_TEXT);
    runHeroReel(visual, sequence, onDone);
  }

  // Re-triggerable version of the spin for the Roulette lab — same reel
  // mechanics, but lands on a random language other than whatever the
  // title currently shows (English included as one of the possible
  // outcomes). No-ops while a reel is already spinning.
  window.spinHeroTitleRoulette = function (onDone) {
    if (!heroTitle || !heroTitleVisual) return;
    if (heroTitleVisual.classList.contains("is-spinning")) return;

    var current = heroTitleVisual.textContent;
    var pool = HERO_SPIN_ORDER.map(function (code) {
      return HERO_LANGS[code];
    });
    pool.push(HERO_ORIGINAL_TEXT);
    pool = pool.filter(function (text) {
      return text !== current;
    });
    var target = pool[Math.floor(Math.random() * pool.length)];

    var shuffled = HERO_SPIN_ORDER.slice().sort(function () {
      return Math.random() - 0.5;
    });
    var sequence = shuffled.map(function (code) {
      return HERO_LANGS[code];
    });
    sequence.push(target);

    runHeroReel(heroTitleVisual, sequence, onDone);
  };

  // First-paint reel: the wordmark stays hidden (html.js-typing
  // .hero-title in style.css) until this spin starts, then lands on
  // English and gets its draggable letter spans.
  setTimeout(function () {
    if (heroTitle && heroTitleVisual) spinHeroTitle(heroTitleVisual);
  }, 200);
})();

/**
 * VELFONT OFFICE — Cross-section Page Transition
 * Fades a veil in before handing off to /shop/ or /hyungrokson/ (white —
 * other sections of the same site) or the 5th Ave. Bipolar Kids
 * site (black — a sharper break, since that link leaves VELFONT
 * entirely), then navigates, so the jump feels like one continuous
 * motion rather than a hard cut — still a full page load (separate
 * static HTML/site, not a shared SPA route) either way.
 */
(function () {
  var veil = document.querySelector(".page-veil");
  if (!veil) return;

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  var VEIL_MS = reduceMotion ? 0 : 420;

  var DARK_IDS = ["fifthAveLink", "fifthAveLinkMobile"];

  var links = document.querySelectorAll(
    'a[href^="/shop/"], a[href^="/hyungrokson/"], #fifthAveLink, #fifthAveLinkMobile'
  );

  Array.prototype.forEach.call(links, function (link) {
    link.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }

      e.preventDefault();
      veil.classList.toggle("is-dark", DARK_IDS.indexOf(link.id) !== -1);
      veil.classList.add("is-active");
      setTimeout(function () {
        window.location.href = link.href;
      }, VEIL_MS);
    });
  });

  // `.is-active` (and `.is-dark`) is a transient, JS-only class — never
  // present in the static HTML, only added right before the navigation
  // above. Back-forward cache can snapshot this page mid-transition
  // (veil fully opaque, z-index 9999, covering everything) and restore
  // that exact DOM state instantly on a bfcache hit, with no
  // DOMContentLoaded/load re-run to naturally clear it — the page looks
  // permanently blank until a manual reload. `pageshow`'s `persisted`
  // flag is what tells a bfcache restore apart from a normal load, so
  // only that case needs the veil explicitly cleared back to hidden.
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      veil.classList.remove("is-active", "is-dark");
    }
  });
})();

/**
 * VELFONT OFFICE — Header Contrast Over the Hero Photos
 * .site-header is fixed and transparent, so it sits directly on top of
 * whatever's behind it. With the hero now carrying real photos, the
 * header's own black text/logo disappear into them — this flips the
 * header to white (html.header-on-photo, see style.css) only while it's
 * actually overlapping the hero, and back to black once the page has
 * scrolled past it into the plain white sections below.
 */
(function () {
  var hero = document.getElementById("hero");
  if (!hero) return;

  var html = document.documentElement;

  function headerOverlapsHero() {
    var headerHeight = parseFloat(getComputedStyle(html).getPropertyValue("--header-height")) || 0;
    var heroRect = hero.getBoundingClientRect();
    return heroRect.top < headerHeight && heroRect.bottom > 0;
  }

  function update() {
    html.classList.toggle("header-on-photo", headerOverlapsHero());
  }

  var ticking = false;
  function scheduleUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      update();
    });
  }

  update();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
})();
