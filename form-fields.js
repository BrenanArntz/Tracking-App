(() => {
  // WebKit can send native pinch gestures independently of CSS touch-action.
  // Leave one-finger scrolling, pull-to-refresh, and keyboard zoom alone.
  function preventPinch(event) {
    if (event.cancelable) event.preventDefault();
  }
  const pinchOptions = { capture: true, passive: false };
  for (const type of ['gesturestart', 'gesturechange']) {
    window.addEventListener(type, preventPinch, pinchOptions);
  }

  // A second finger can join after a one-finger scroll has already started.
  // Check all screen touches, including fingers on different scroll containers.
  function preventMultiTouchZoom(event) {
    if (event.touches.length > 1) preventPinch(event);
  }
  window.addEventListener('touchstart', preventMultiTouchZoom, pinchOptions);
  window.addEventListener('touchmove', preventMultiTouchZoom, pinchOptions);

  function resizeTextarea(field) {
    if (!field.getClientRects().length) return;
    field.style.height = 'auto';
    // A long placeholder should never enlarge an empty single-line field.
    if (field.hasAttribute('data-single-line') && !field.value) return;
    field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
  }

  // Allow visual wrapping without storing line breaks. Keep Enter available
  // to the location picker, and normalize pasted or dictated text before search.
  document.addEventListener('beforeinput', event => {
    if (event.target.matches('textarea[data-single-line]') &&
        ['insertLineBreak', 'insertParagraph'].includes(event.inputType)) event.preventDefault();
  });
  document.addEventListener('input', ({ target }) => {
    if (!target.matches('textarea[data-single-line]') || !target.value.includes('\n')) return;
    const { selectionStart, selectionEnd } = target;
    target.value = target.value.replaceAll('\n', ' ');
    target.setSelectionRange(selectionStart, selectionEnd);
  }, true);
  document.addEventListener('autosize', ({ target }) => resizeTextarea(target));

  // Width changes cover rotation and fields populated before their dialog opens.
  const textareaWidths = new WeakMap();
  const textareaObserver = window.ResizeObserver && new ResizeObserver(entries => {
    for (const { target } of entries) {
      const width = target.offsetWidth;
      if (width === textareaWidths.get(target)) continue;
      textareaWidths.set(target, width);
      if (width) resizeTextarea(target);
    }
  });
  document.querySelectorAll('textarea').forEach(field => textareaObserver?.observe(field));

  document.addEventListener('input', ({ target }) => {
    if (target instanceof HTMLTextAreaElement) resizeTextarea(target);
    if (target === document.activeElement) scheduleKeyboardCheck();
  });
  document.addEventListener('reset', ({ target }) => {
    requestAnimationFrame(() => target.querySelectorAll('textarea').forEach(resizeTextarea));
  });

  const viewport = window.visualViewport;
  const touchDevice = matchMedia('(pointer: coarse), (any-pointer: coarse)');
  const root = document.documentElement;
  const typingField = 'textarea, input:is(:not([type]), [type="text"], [type="search"], [type="email"], [type="tel"], [type="url"], [type="password"], [type="number"])';
  let layoutWidth = root.clientWidth;
  let fullHeight = viewport ? viewport.height * viewport.scale : 0;
  let keyboardFrame = 0;

  function scheduleKeyboardCheck() {
    if (!viewport || !touchDevice.matches || keyboardFrame) return;
    keyboardFrame = requestAnimationFrame(keepFocusedFieldVisible);
  }

  function keepFocusedFieldVisible() {
    keyboardFrame = 0;
    const focused = document.activeElement;
    const field = focused?.matches(typingField) && !focused.readOnly && !focused.disabled
      && focused.inputMode !== 'none' ? focused : null;
    const visibleHeight = viewport.height * viewport.scale;
    if (layoutWidth !== root.clientWidth) {
      layoutWidth = root.clientWidth;
      fullHeight = Math.max(visibleHeight, root.clientHeight);
    }
    const obscuredHeight = Math.max(fullHeight, root.clientHeight) - visibleHeight;
    const keyboardOpen = Boolean(field && obscuredHeight > 100);
    root.toggleAttribute('data-keyboard-viewport', keyboardOpen);
    if (!keyboardOpen) {
      if (!field && obscuredHeight <= 100) fullHeight = visibleHeight;
      return;
    }

    root.style.setProperty('--keyboard-viewport-top', `${viewport.offsetTop}px`);
    root.style.setProperty('--keyboard-viewport-height', `${viewport.height}px`);
    root.style.setProperty('--keyboard-scroll-clearance', `${Math.max(obscuredHeight / viewport.scale, root.clientHeight - viewport.height)}px`);

    const dialog = field.closest('dialog:modal, .modal.active .modal-content');
    const dialogRect = dialog?.getBoundingClientRect();
    const top = Math.max(viewport.offsetTop, dialogRect?.top ?? 0) + 12;
    const bottom = Math.min(viewport.offsetTop + viewport.height, dialogRect?.bottom ?? Infinity) - 12;
    const bounds = field.getBoundingClientRect();
    const shift = bounds.top < top || bounds.height > bottom - top ? bounds.top - top
      : bounds.bottom > bottom ? bounds.bottom - bottom : 0;
    if (Math.abs(shift) > 1) (dialog ?? window).scrollBy({ top: shift, behavior: 'instant' });
  }

  document.addEventListener('focusin', ({ target }) => {
    if (target instanceof HTMLTextAreaElement) {
      textareaObserver?.observe(target);
      resizeTextarea(target);
    }
    scheduleKeyboardCheck();
  });
  document.addEventListener('focusout', scheduleKeyboardCheck);
  window.addEventListener('resize', scheduleKeyboardCheck);
  viewport?.addEventListener('resize', scheduleKeyboardCheck);
  viewport?.addEventListener('scroll', scheduleKeyboardCheck);
})();
