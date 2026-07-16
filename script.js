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
