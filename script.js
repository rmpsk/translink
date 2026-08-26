(() => {
  const viewport = document.querySelector("#reviews-carousel");
  const track = viewport?.querySelector(".review-track");
  const cards = track ? [...track.querySelectorAll(".review-card")] : [];
  const previousButton = document.querySelector(".review-prev");
  const nextButton = document.querySelector(".review-next");
  const progress = document.querySelector(".review-progress");
  const progressThumb = progress?.querySelector("span");

  if (!viewport || !track || !cards.length || !previousButton || !nextButton || !progress || !progressThumb) {
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let updateFrame = 0;
  let dragging = false;
  let pointerId = null;
  let dragStartX = 0;
  let dragStartScroll = 0;

  const cardStep = () => {
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap) || 0;
    return cards[0].getBoundingClientRect().width + gap;
  };

  const updateControls = () => {
    const maximum = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const position = maximum ? Math.min(1, Math.max(0, viewport.scrollLeft / maximum)) : 0;
    const visiblePart = Math.min(1, viewport.clientWidth / viewport.scrollWidth);
    const thumbSize = Math.max(18, visiblePart * 100);

    previousButton.disabled = viewport.scrollLeft <= 2;
    nextButton.disabled = viewport.scrollLeft >= maximum - 2;
    progressThumb.style.width = `${thumbSize}%`;
    progressThumb.style.left = `${position * (100 - thumbSize)}%`;
    updateFrame = 0;
  };

  const requestUpdate = () => {
    if (!updateFrame) {
      updateFrame = window.requestAnimationFrame(updateControls);
    }
  };

  const moveByCard = (direction) => {
    viewport.scrollBy({
      left: cardStep() * direction,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  };

  previousButton.addEventListener("click", () => moveByCard(-1));
  nextButton.addEventListener("click", () => moveByCard(1));

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      moveByCard(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  viewport.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    dragging = true;
    pointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartScroll = viewport.scrollLeft;
    viewport.classList.add("is-dragging");
    viewport.setPointerCapture(pointerId);
  });

  viewport.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== pointerId) {
      return;
    }

    viewport.scrollLeft = dragStartScroll - (event.clientX - dragStartX);
  });

  const stopDragging = (event) => {
    if (!dragging || event.pointerId !== pointerId) {
      return;
    }

    dragging = false;
    viewport.classList.remove("is-dragging");
    if (viewport.hasPointerCapture(pointerId)) {
      viewport.releasePointerCapture(pointerId);
    }
    pointerId = null;
    requestUpdate();
  };

  viewport.addEventListener("pointerup", stopDragging);
  viewport.addEventListener("pointercancel", stopDragging);

  updateControls();
})();

(() => {
  const section = document.querySelector(".teachers");
  const viewport = document.querySelector("#teachers-carousel");
  const track = viewport?.querySelector(".teacher-track");
  const cards = track ? [...track.querySelectorAll(".teacher-card")] : [];
  const previousButton = document.querySelector(".teacher-prev");
  const nextButton = document.querySelector(".teacher-next");

  if (!section || !viewport || !track || !cards.length || !previousButton || !nextButton) {
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let cloneCount = 0;
  let currentIndex = 0;
  let cardStep = 0;
  let isAnimating = false;
  let resizeFrame = 0;
  let autoplayPaused = false;
  let pointerStartX = null;
  let pointerStartY = null;

  const setCardDetailsState = (card, isOpen) => {
    card.classList.toggle("is-details-open", isOpen);
    card.querySelector(".teacher-details-toggle")?.setAttribute("aria-expanded", String(isOpen));
  };

  const closeDetails = (exception = null) => {
    track.querySelectorAll(".teacher-card.is-details-open").forEach((card) => {
      if (card !== exception) {
        setCardDetailsState(card, false);
      }
    });
  };

  const makeClone = (card) => {
    const clone = card.cloneNode(true);
    clone.classList.add("is-clone");
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("aria-label");
    clone.querySelectorAll("button, a, [tabindex]").forEach((element) => {
      element.setAttribute("tabindex", "-1");
    });
    return clone;
  };

  const measureStep = () => {
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap) || 0;
    return cards[0].getBoundingClientRect().width + gap;
  };

  const setPosition = (animate) => {
    const shouldAnimate = animate && !reducedMotion.matches;
    track.classList.toggle("is-resetting", !shouldAnimate);
    track.style.transform = `translate3d(${-currentIndex * cardStep}px, 0, 0)`;

    if (!shouldAnimate) {
      window.requestAnimationFrame(() => track.classList.remove("is-resetting"));
    }
  };

  const normalizePosition = () => {
    let normalized = false;

    if (currentIndex < cloneCount) {
      currentIndex += cards.length;
      normalized = true;
    } else if (currentIndex >= cloneCount + cards.length) {
      currentIndex -= cards.length;
      normalized = true;
    }

    if (normalized) {
      setPosition(false);
    }
  };

  const rebuildCarousel = () => {
    const activeCardIndex = cloneCount
      ? ((currentIndex - cloneCount) % cards.length + cards.length) % cards.length
      : 0;

    track.querySelectorAll(".teacher-card.is-clone").forEach((clone) => clone.remove());
    closeDetails();
    cardStep = measureStep();
    cloneCount = Math.min(cards.length, Math.ceil(viewport.clientWidth / cardStep) + 1);

    const leadingClones = document.createDocumentFragment();
    cards.slice(-cloneCount).forEach((card) => leadingClones.append(makeClone(card)));
    track.insertBefore(leadingClones, cards[0]);

    const trailingClones = document.createDocumentFragment();
    cards.slice(0, cloneCount).forEach((card) => trailingClones.append(makeClone(card)));
    track.append(trailingClones);

    cardStep = measureStep();
    currentIndex = cloneCount + activeCardIndex;
    isAnimating = false;
    setPosition(false);
  };

  const moveByCard = (direction) => {
    if (isAnimating) {
      return;
    }

    closeDetails();
    currentIndex += direction;

    if (reducedMotion.matches) {
      setPosition(false);
      normalizePosition();
      return;
    }

    isAnimating = true;
    setPosition(true);
  };

  previousButton.addEventListener("click", () => moveByCard(-1));
  nextButton.addEventListener("click", () => moveByCard(1));

  track.addEventListener("transitionend", (event) => {
    if (event.target !== track || event.propertyName !== "transform") {
      return;
    }

    isAnimating = false;
    normalizePosition();
  });

  viewport.addEventListener("click", (event) => {
    const toggle = event.target.closest(".teacher-details-toggle");
    const card = toggle?.closest(".teacher-card");

    if (!toggle || !card || card.classList.contains("is-clone")) {
      return;
    }

    const shouldOpen = !card.classList.contains("is-details-open");
    closeDetails(card);
    setCardDetailsState(card, shouldOpen);
  });

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      moveByCard(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === "Escape") {
      const openCard = track.querySelector(".teacher-card.is-details-open");
      if (openCard) {
        setCardDetailsState(openCard, false);
        openCard.querySelector(".teacher-details-toggle")?.focus();
      }
    }
  });

  viewport.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.target.closest("button, .teacher-details")) {
      return;
    }

    pointerStartX = event.clientX;
    pointerStartY = event.clientY;
  });

  viewport.addEventListener("pointerup", (event) => {
    if (pointerStartX === null || pointerStartY === null) {
      return;
    }

    const distanceX = event.clientX - pointerStartX;
    const distanceY = event.clientY - pointerStartY;
    pointerStartX = null;
    pointerStartY = null;

    if (Math.abs(distanceX) > 48 && Math.abs(distanceX) > Math.abs(distanceY)) {
      moveByCard(distanceX > 0 ? -1 : 1);
    }
  });

  viewport.addEventListener("pointercancel", () => {
    pointerStartX = null;
    pointerStartY = null;
  });

  section.addEventListener("mouseenter", () => {
    autoplayPaused = true;
  });

  section.addEventListener("mouseleave", () => {
    autoplayPaused = false;
  });

  section.addEventListener("focusin", () => {
    autoplayPaused = true;
  });

  section.addEventListener("focusout", () => {
    window.setTimeout(() => {
      autoplayPaused = section.contains(document.activeElement);
    }, 0);
  });

  document.addEventListener("click", (event) => {
    if (!section.contains(event.target)) {
      closeDetails();
    }
  });

  window.addEventListener("resize", () => {
    if (!resizeFrame) {
      resizeFrame = window.requestAnimationFrame(() => {
        rebuildCarousel();
        resizeFrame = 0;
      });
    }
  });

  window.setInterval(() => {
    const detailsAreOpen = Boolean(track.querySelector(".teacher-card.is-details-open"));
    if (!reducedMotion.matches && !autoplayPaused && !detailsAreOpen && !document.hidden) {
      moveByCard(1);
    }
  }, 5600);

  rebuildCarousel();
})();

(() => {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#main-navigation");

  if (!header || !toggle || !navigation) {
    return;
  }

  const closeMenu = () => {
    header.classList.remove("is-menu-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Открыть меню");
  };

  const openMenu = () => {
    header.classList.add("is-menu-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Закрыть меню");
  };

  toggle.addEventListener("click", () => {
    if (header.classList.contains("is-menu-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      closeMenu();
    }
  });
})();
