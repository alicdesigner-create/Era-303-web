/* ============================================
   ERA 303 Services — main.js
   ============================================ */

/* ---- Lead delivery ----
   Formspree forwards contact and quote-calculator submissions to
   info@era303co.com. */
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mkjoggpg';

/* Pricing assumptions — $ per sq ft, and the flat "up to" size assumed
   for each residential room type since customers only enter a count,
   not an exact measurement. Two of these (staircase, walk-in closet)
   were NOT given an exact sq ft by the client — defaults below are a
   reasonable placeholder; adjust freely, this is the only place needed. */
const RATE_PER_SQFT = 0.23;
const ROOM_SQFT = {
  living:   300,  // "up to 300 sq ft" — per client
  bedroom:  200,  // "up to 200 sq ft" — per client
  stair:    60,   // "up to 14 stairs" — no sq ft given by client, placeholder estimate
  closet:   40,   // "walk-in closet, no size limit" — no sq ft given by client, placeholder estimate
  hallway:  150,  // "up to 150 sq ft" — per client
  familyRoom: 300, // "up to 300 sq ft" — per client (surface not assumed; could be carpet or hard floor)
  openspace:500   // "up to 500 sq ft" — per client
};

document.addEventListener('DOMContentLoaded', () => {

  /* ---- Sticky navbar shadow ---- */
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- Hamburger menu ---- */
  const hamburger = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const open = hamburger.classList.toggle('open');
      mobileNav.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', open);
    });
    // Close on link click
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!hamburger.contains(e.target) && !mobileNav.contains(e.target)) {
        hamburger.classList.remove('open');
        mobileNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---- Active nav link ---- */
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      if (!link.classList.contains('nav-cta')) {
        link.classList.add('active');
      }
    }
  });
  // Residential/Commercial now live under the "Services" dropdown — highlight
  // its trigger (not a plain <a>, so the loop above can't reach it) when
  // either of those pages is open.
  if (currentPage === 'residential.html' || currentPage === 'commercial.html') {
    document.querySelectorAll('.nav-dropdown-trigger, .mobile-nav-dropdown-trigger').forEach(btn => {
      btn.classList.add('active');
    });
  }

  /* ---- Services dropdown (desktop hover + click, mobile tap) ---- */
  document.querySelectorAll('.nav-dropdown-trigger, .mobile-nav-dropdown-trigger').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const container = trigger.closest('.nav-dropdown, .mobile-nav-dropdown');
      const willOpen = !container.classList.contains('open');
      document.querySelectorAll('.nav-dropdown.open, .mobile-nav-dropdown.open').forEach(open => {
        if (open !== container) {
          open.classList.remove('open');
          open.querySelector('button').setAttribute('aria-expanded', 'false');
        }
      });
      container.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.nav-dropdown.open, .mobile-nav-dropdown.open').forEach(open => {
      if (!open.contains(e.target)) {
        open.classList.remove('open');
        open.querySelector('button').setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* ---- Hero video: slow-motion playback ---- */
  const heroVideo = document.querySelector('.hero-video');
  if (heroVideo) {
    // 0.55× = slow-motion feel without looking choppy
    heroVideo.playbackRate = 0.55;
    heroVideo.addEventListener('canplay', () => {
      heroVideo.playbackRate = 0.55; // re-apply after browser normalises it
    });
  }

  /* ---- Scroll fade-in animation ---- */
  const fadeEls = document.querySelectorAll('.fade-up');
  if (fadeEls.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    fadeEls.forEach(el => observer.observe(el));
  }

  /* ---- Parallax ----
     Layers move at different speeds while scrolling. Uses the CSS
     `translate` property (not `transform`) so it never fights the hover
     and fade-up effects, and works on iOS/Android where
     background-attachment: fixed does not. Skipped entirely for visitors
     who ask their device for reduced motion; toned down on small screens. */
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const wide = window.matchMedia('(min-width: 768px)');
    const hero = document.querySelector('.hero');
    const heroVideo = hero && hero.querySelector('.hero-video');
    const heroContent = hero && hero.querySelector('.hero-content');
    const pageHero = document.querySelector('.page-hero');
    const pageDecor = pageHero && pageHero.querySelector('.page-hero-decor');
    const pageContent = pageHero && pageHero.querySelector('.container');
    const ctaLayers = [...document.querySelectorAll('.cta-banner .parallax-bg')];

    // Gentle depth on section titles everywhere, and a staggered drift on
    // service cards (wide screens only, where they sit side by side).
    document.querySelectorAll('.section-header').forEach(el => {
      if (!el.dataset.parallax) el.dataset.parallax = '0.05';
    });
    document.querySelectorAll('.services-grid').forEach(grid => {
      [...grid.children].forEach((card, i) => {
        card.dataset.parallaxWide = i % 2 ? '0.06' : '0.025';
      });
    });
    const floaters = [...document.querySelectorAll('[data-parallax], [data-parallax-wide]')];

    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const k = wide.matches ? 1 : 0.6;

      if (hero) {
        const h = hero.offsetHeight;
        if (y < h + 100) {
          if (heroVideo) heroVideo.style.translate = `0 ${(y * 0.4).toFixed(1)}px`;
          if (heroContent) {
            heroContent.style.translate = `0 ${(y * 0.16 * k).toFixed(1)}px`;
            // Only fade on wide screens: on phones the hero content is taller
            // than the screen, and the estimate cards must stay readable.
            heroContent.style.opacity = wide.matches
              ? Math.max(0, 1 - Math.max(0, y - h * 0.3) / (h * 0.6)).toFixed(3)
              : '';
          }
        }
      }

      if (pageHero) {
        const h = pageHero.offsetHeight;
        if (y < h + 100) {
          if (pageDecor) pageDecor.style.translate = `0 ${(y * 0.35).toFixed(1)}px`;
          if (pageContent) {
            pageContent.style.translate = `0 ${(y * 0.15 * k).toFixed(1)}px`;
            pageContent.style.opacity = Math.max(0, 1 - y / (h * 1.1)).toFixed(3);
          }
        }
      }

      ctaLayers.forEach(layer => {
        const box = layer.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) return;
        // -1 when the banner is near the top of the screen, +1 near the bottom
        const p = (box.top + box.height / 2 - vh / 2) / (vh / 2 + box.height / 2);
        layer.style.translate = `0 ${(-p * box.height * 0.18).toFixed(1)}px`;
      });

      floaters.forEach(el => {
        const speed = el.dataset.parallaxWide !== undefined
          ? (wide.matches ? parseFloat(el.dataset.parallaxWide) : 0)
          : parseFloat(el.dataset.parallax) * k;
        if (!speed) {
          if (el._parallaxY) { el.style.translate = ''; el._parallaxY = 0; }
          return;
        }
        const r = el.getBoundingClientRect();
        // Measure from where the element would be without our offset
        const top = r.top - (el._parallaxY || 0);
        if (top > vh + 200 || top + r.height < -200) return;
        const p = Math.max(-1, Math.min(1, (top + r.height / 2 - vh / 2) / vh));
        el._parallaxY = -p * speed * vh;
        el.style.translate = `0 ${el._parallaxY.toFixed(1)}px`;
      });
    };
    const requestUpdate = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }

  /* ---- Generic Formspree submit helper ----
     Used by the main contact form and both calculator lead-capture
     forms. Sends JSON via fetch so we can show an inline "thank you"
     without leaving the page. */
  function submitToFormspree(data, { onSuccess, onError }) {
    const payload = { ...data };
    if (payload.email) payload._replyto = payload.email;
    fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => {
        if (res.ok) {
          onSuccess();
        } else {
          onError();
        }
      })
      .catch(() => onError());
  }

  /* Carry calculator context into the main contact form so a quote request
     arrives with the selected spaces/floors and any available estimate. */
  function goToContactFormWithQuote({ propertyType, details, estimate, note }) {
    const params = new URLSearchParams({ propertyType, quoteDetails: details });
    if (estimate) params.set('estimate', estimate);
    if (note) params.set('quoteNote', note);
    window.location.href = `contact.html?${params.toString()}#quoteForm`;
  }

  /* ---- Contact page form ---- */
  const form = document.getElementById('quoteForm');
  const thankYou = document.getElementById('thankYou');
  if (form && thankYou) {
    const quoteParams = new URLSearchParams(window.location.search);
    const calculatorDetails = quoteParams.get('quoteDetails');
    const calculatorPropertyType = quoteParams.get('propertyType');
    const fromCalculator = Boolean(
      calculatorDetails && ['residential', 'commercial'].includes(calculatorPropertyType)
    );

    if (fromCalculator) {
      const propertySelect = form.querySelector('#propertyType');
      if ([...propertySelect.options].some(option => option.value === calculatorPropertyType)) {
        propertySelect.value = calculatorPropertyType;
      }

      const message = form.querySelector('#message');
      const estimate = quoteParams.get('estimate');
      const note = quoteParams.get('quoteNote');
      message.value = [
        'Quote request from the website calculator',
        `Selected details: ${calculatorDetails}`,
        estimate ? `Preliminary estimate: ${estimate}` : '',
        note || ''
      ].filter(Boolean).join('\n');

      const subject = form.querySelector('[name="_subject"]');
      if (subject) subject.value = `New ${calculatorPropertyType} calculator quote request`;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries());
      data.form_source = fromCalculator
        ? `Website Calculator — ${calculatorPropertyType}`
        : 'Contact Page';
      const submitBtn = form.querySelector('.form-submit');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending...'; }
      submitToFormspree(data, {
        onSuccess: () => {
          form.style.opacity = '0';
          form.style.transition = 'opacity .4s ease';
          setTimeout(() => {
            form.style.display = 'none';
            thankYou.classList.add('show');
          }, 400);
        },
        onError: () => {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send My Request'; }
          alert('Something went wrong sending your request. Please call us directly at (303) 916-1095.');
        }
      });
    });
  }

  /* ---- Smooth scroll for anchor links ---- */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ================================================
     RESIDENTIAL CALCULATOR
     ================================================ */
  const resCalc = document.getElementById('residentialCalculator');
  if (resCalc) {
    const calcBtn = resCalc.querySelector('#calcBtn');
    const resultBox = resCalc.querySelector('#calcResult');
    const resultAmount = resCalc.querySelector('#calcResultAmount');
    const scheduleBtn = resCalc.querySelector('#scheduleBtn');
    const bigJobBox = resCalc.querySelector('#calcBigJob');
    const leadForm = resCalc.querySelector('#calcLeadForm');

    // Thresholds beyond which a flat $/sq ft estimate stops being reliable —
    // point to Contact for a personalized quote instead of a possibly-wrong price.
    const MAX_ROOMS_FOR_ESTIMATE = 10;
    const MAX_STAIRCASES_FOR_ESTIMATE = 4;

    function openLeadForm() {
      leadForm.classList.add('show');
      leadForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Reads the room inputs live — called both when calculating (to show a
    // price) and again right when the lead is sent, so the email always
    // reflects whatever is currently in the fields, even if the customer
    // tweaks a number after calculating without hitting Calculate again.
    function readRoomSelections() {
      let total = 0;
      let roomsCount = 0;
      let stairCount = 0;
      const breakdown = [];
      resCalc.querySelectorAll('.calc-item input[type="number"]').forEach(input => {
        const qty = parseInt(input.value, 10) || 0;
        const sqft = parseFloat(input.dataset.sqft) || 0;
        if (qty > 0) {
          const lineTotal = qty * sqft * RATE_PER_SQFT;
          total += lineTotal;
          breakdown.push(`${qty}x ${input.dataset.label} ($${lineTotal.toFixed(2)})`);
        }
        if (input.id === 'calc-stair') {
          stairCount += qty;
        } else {
          roomsCount += qty;
        }
      });
      return { total, roomsCount, stairCount, breakdownText: breakdown.join(', ') || 'No rooms selected' };
    }

    calcBtn.addEventListener('click', () => {
      const { total, roomsCount, stairCount } = readRoomSelections();

      const isBigJob = roomsCount > MAX_ROOMS_FOR_ESTIMATE || stairCount > MAX_STAIRCASES_FOR_ESTIMATE;

      if (isBigJob) {
        resultBox.classList.remove('show');
        bigJobBox.classList.add('show');
        bigJobBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        bigJobBox.classList.remove('show');
        resultAmount.textContent = total > 0 ? `$${total.toFixed(2)}` : '$0';
        resultBox.classList.add('show');
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    const quoteLink = bigJobBox.querySelector('a[href="contact.html"]');
    if (quoteLink) {
      quoteLink.addEventListener('click', (e) => {
        e.preventDefault();
        const { total, roomsCount: currentRoomsCount, stairCount: currentStairCount, breakdownText } = readRoomSelections();
        const exceedsEstimateLimit = currentRoomsCount > MAX_ROOMS_FOR_ESTIMATE || currentStairCount > MAX_STAIRCASES_FOR_ESTIMATE;
        goToContactFormWithQuote({
          propertyType: 'residential',
          details: exceedsEstimateLimit
            ? breakdownText.replace(/\s+\(\$[\d,]+\.\d{2}\)/g, '')
            : breakdownText,
          estimate: exceedsEstimateLimit ? '' : `$${total.toFixed(2)}`,
          note: exceedsEstimateLimit
            ? 'A price estimate was not shown because this is a large or complex project; a personalized quote is requested.'
            : ''
        });
      });
    }

    scheduleBtn.addEventListener('click', openLeadForm);

    const leadSubmitBtn = resCalc.querySelector('#calcSubmitBtn');
    const leadThankYou = resCalc.querySelector('#calcThankYou');
    leadSubmitBtn.addEventListener('click', () => {
      const name = resCalc.querySelector('#calcName');
      const phone = resCalc.querySelector('#calcPhone');
      const email = resCalc.querySelector('#calcEmail');
      if (!name.value || !phone.value || !email.checkValidity()) {
        [name, phone, email].forEach(f => f.reportValidity && f.reportValidity());
        return;
      }
      const notes = resCalc.querySelector('#calcNotes');
      const { total, breakdownText } = readRoomSelections();
      const data = {
        form_source: 'Residential Calculator — Ready to Schedule',
        name: name.value,
        phone: phone.value,
        email: email.value,
        estimated_total: `$${total.toFixed(2)}`,
        rooms_selected: breakdownText,
        notes: (notes && notes.value.trim()) || '(none)'
      };
      leadSubmitBtn.disabled = true;
      leadSubmitBtn.textContent = 'Sending...';
      submitToFormspree(data, {
        onSuccess: () => {
          leadForm.querySelectorAll('.form-row, .form-group, button:not(#calcThankYou *)').forEach(el => el.style.display = 'none');
          leadForm.querySelector('h4').style.display = 'none';
          leadThankYou.classList.add('show');
        },
        onError: () => {
          leadSubmitBtn.disabled = false;
          leadSubmitBtn.textContent = 'Send My Request';
          alert('Something went wrong. Please call us directly at (303) 916-1095.');
        }
      });
    });
  }

  /* ================================================
     COMMERCIAL CALCULATOR
     Each floor gets its own independent sq ft range picker,
     since different floors of the same building are often
     different sizes.
     ================================================ */
  const comCalc = document.getElementById('commercialCalculator');
  if (comCalc) {
    const floorsInput = comCalc.querySelector('#calcFloors');
    const floorsContainer = comCalc.querySelector('#floorsContainer');
    const calcBtn = comCalc.querySelector('#calcBtn');
    const resultBox = comCalc.querySelector('#calcResult');
    const resultAmount = comCalc.querySelector('#calcResultAmount');
    const errorBox = comCalc.querySelector('#calcError');
    const scheduleBtn = comCalc.querySelector('#scheduleBtn');
    const largeProjectBox = comCalc.querySelector('#calcLargeProject');
    const resultPrompt = comCalc.querySelector('#calcResultPrompt');
    const leadForm = comCalc.querySelector('#calcLeadForm');

    // The open-ended "10,000+" bracket has no defined upper bound, so it's
    // priced using this floor value — kept in one place in case it needs
    // adjusting later. Combined-sq-ft threshold above which we recommend an
    // on-site walkthrough instead of relying purely on the calculator.
    const CUSTOM_BRACKET_SQFT = 10000;
    const LARGE_PROJECT_THRESHOLD_SQFT = 20000;

    const SQFT_RANGES = [
      { low: 1000, high: 2000 },
      { low: 2000, high: 3000 },
      { low: 3000, high: 4000 },
      { low: 4000, high: 5000 },
      { low: 5000, high: 6000 },
      { low: 6000, high: 7000 },
      { low: 7000, high: 8000 },
      { low: 8000, high: 9000 },
      { low: 9000, high: 10000 }
    ];

    let lastEstimateLabel = '';

    function rangePickerHTML(floorNum) {
      const buttons = SQFT_RANGES.map(r =>
        `<button type="button" class="range-btn" data-low="${r.low}" data-high="${r.high}">${r.low.toLocaleString()} &ndash; ${r.high.toLocaleString()} sq ft</button>`
      ).join('');
      return `
        <div class="floor-block" data-floor="${floorNum}">
          <label class="floor-block-label">Floor ${floorNum} &mdash; Approximate Square Footage</label>
          <div class="range-picker">
            ${buttons}
            <button type="button" class="range-btn" data-custom="true">10,000+ sq ft</button>
          </div>
        </div>`;
    }

    function renderFloors(count) {
      // Remember any ranges already picked so re-rendering (e.g. typing
      // "1" then "12") doesn't wipe out selections for floors that still exist.
      const previousSelections = {};
      floorsContainer.querySelectorAll('.floor-block').forEach(block => {
        const active = block.querySelector('.range-btn.active');
        if (active) previousSelections[block.dataset.floor] = active.dataset;
      });

      floorsContainer.innerHTML = '';
      for (let i = 1; i <= count; i++) {
        floorsContainer.insertAdjacentHTML('beforeend', rangePickerHTML(i));
      }

      Object.keys(previousSelections).forEach(floorNum => {
        const block = floorsContainer.querySelector(`.floor-block[data-floor="${floorNum}"]`);
        if (!block) return;
        const prev = previousSelections[floorNum];
        const match = [...block.querySelectorAll('.range-btn')].find(btn =>
          prev.custom ? btn.dataset.custom : (btn.dataset.low === prev.low && btn.dataset.high === prev.high)
        );
        if (match) match.classList.add('active');
      });

      resultBox.classList.remove('show');
      errorBox.classList.remove('show');
    }

    function clampFloors() {
      let count = parseInt(floorsInput.value, 10);
      if (!count || count < 1) count = 1;
      if (count > 50) count = 50;
      floorsInput.value = count;
      return count;
    }

    floorsInput.addEventListener('input', () => renderFloors(clampFloors()));
    floorsInput.addEventListener('blur', () => renderFloors(clampFloors()));
    renderFloors(clampFloors());

    // Event delegation: one listener handles range-btn clicks in any floor block.
    floorsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.range-btn');
      if (!btn) return;
      const block = btn.closest('.floor-block');
      block.querySelectorAll('.range-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      errorBox.classList.remove('show');
    });

    function openLeadForm() {
      leadForm.classList.add('show');
      leadForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Reads the floor/range selections live — called both when calculating
    // and again right when the lead is sent, so the email always matches
    // whatever is currently selected even if it changed after calculating.
    // Every floor is priced off the upper limit of its bracket (the
    // open-ended "10,000+" bracket uses CUSTOM_BRACKET_SQFT), summed across
    // all floors — the pricing formula and ranges themselves are unchanged.
    function readFloorSelections() {
      const floorBlocks = [...floorsContainer.querySelectorAll('.floor-block')];
      const selections = floorBlocks.map(block => block.querySelector('.range-btn.active'));
      if (selections.some(sel => !sel)) {
        return { ok: false, floorBlocks, selections };
      }

      let combinedSqft = 0;
      let total = 0;
      const floorDescriptions = selections.map((sel, i) => {
        const isCustom = !!sel.dataset.custom;
        const repSqft = isCustom ? CUSTOM_BRACKET_SQFT : parseFloat(sel.dataset.high);
        combinedSqft += repSqft;
        total += repSqft * RATE_PER_SQFT;
        return isCustom
          ? `Floor ${i + 1}: 10,000+ sq ft`
          : `Floor ${i + 1}: ${parseFloat(sel.dataset.low).toLocaleString()}–${parseFloat(sel.dataset.high).toLocaleString()} sq ft`;
      });

      const isLargeProject = combinedSqft > LARGE_PROJECT_THRESHOLD_SQFT;
      const label = `${floorDescriptions.join('; ')} — combined ~${combinedSqft.toLocaleString()} sq ft, est. $${total.toFixed(2)}`
        + (isLargeProject ? ' (large project — walkthrough recommended)' : '');

      return { ok: true, total, combinedSqft, isLargeProject, label };
    }

    calcBtn.addEventListener('click', () => {
      const result = readFloorSelections();

      if (!result.ok) {
        const missing = result.floorBlocks
          .map((block, i) => (result.selections[i] ? null : i + 1))
          .filter(n => n !== null);
        errorBox.textContent = `Please select a square footage range for floor${missing.length > 1 ? 's' : ''} ${missing.join(', ')}.`;
        errorBox.classList.add('show');
        resultBox.classList.remove('show');
        return;
      }
      errorBox.classList.remove('show');
      lastEstimateLabel = result.label;

      // The estimate is always shown — for projects over 20,000 combined
      // sq ft we additionally recommend an on-site walkthrough instead of
      // hiding the number.
      resultAmount.textContent = `$${result.total.toFixed(2)}`;
      largeProjectBox.hidden = !result.isLargeProject;
      resultPrompt.hidden = result.isLargeProject;
      scheduleBtn.textContent = result.isLargeProject ? 'Request a Walkthrough →' : 'Request a Quote →';
      resultBox.classList.add('show');
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    scheduleBtn.addEventListener('click', () => {
      const result = readFloorSelections();
      if (!result.ok) {
        const missing = result.floorBlocks
          .map((block, i) => (result.selections[i] ? null : i + 1))
          .filter(n => n !== null);
        errorBox.textContent = `Please select a square footage range for floor${missing.length > 1 ? 's' : ''} ${missing.join(', ')}.`;
        errorBox.classList.add('show');
        return;
      }
      goToContactFormWithQuote({
        propertyType: 'commercial',
        details: result.label,
        estimate: `$${result.total.toFixed(2)}`,
        note: result.isLargeProject ? 'An on-site walkthrough is recommended for this large project.' : ''
      });
    });

    const leadSubmitBtn = comCalc.querySelector('#calcSubmitBtn');
    const leadThankYou = comCalc.querySelector('#calcThankYou');
    leadSubmitBtn.addEventListener('click', () => {
      const name = comCalc.querySelector('#calcName');
      const phone = comCalc.querySelector('#calcPhone');
      const email = comCalc.querySelector('#calcEmail');
      if (!name.value || !phone.value || !email.checkValidity()) {
        [name, phone, email].forEach(f => f.reportValidity && f.reportValidity());
        return;
      }
      const notes = comCalc.querySelector('#calcNotes');
      const fresh = readFloorSelections();
      const data = {
        form_source: 'Commercial Calculator — Ready to Schedule',
        name: name.value,
        phone: phone.value,
        email: email.value,
        building_details: (fresh.ok ? fresh.label : lastEstimateLabel) || 'Not calculated',
        notes: (notes && notes.value.trim()) || '(none)'
      };
      leadSubmitBtn.disabled = true;
      leadSubmitBtn.textContent = 'Sending...';
      submitToFormspree(data, {
        onSuccess: () => {
          leadForm.querySelectorAll('.form-row, .form-group, button:not(#calcThankYou *)').forEach(el => el.style.display = 'none');
          leadForm.querySelector('h4').style.display = 'none';
          leadThankYou.classList.add('show');
        },
        onError: () => {
          leadSubmitBtn.disabled = false;
          leadSubmitBtn.textContent = 'Send My Request';
          alert('Something went wrong. Please call us directly at (303) 916-1095.');
        }
      });
    });
  }

});
