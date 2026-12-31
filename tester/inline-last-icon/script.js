(function initResizeControllers() {
  const MIN_WIDTH = 120;
  const KEY_STEP = 10;

  document.querySelectorAll('.resize-wrap').forEach((wrap) => {
    const controller = wrap.querySelector('.resize-controller');
    const sizeEl = wrap.querySelector('.resize-size');
    if (!controller || !sizeEl) return;

    let pointerId = null;
    let startX = 0;
    let startWidth = 0;

    function getMaxWidth() {
      const parent = wrap.parentElement;
      return parent ? parent.clientWidth : window.innerWidth;
    }

    function getWidth() {
      return wrap.getBoundingClientRect().width;
    }

    function updateSize() {
      sizeEl.textContent = `${Math.round(getWidth())}px`;
    }

    function setWidth(nextWidth) {
      const width = Math.round(Math.min(getMaxWidth(), Math.max(MIN_WIDTH, nextWidth)));
      wrap.style.width = `${width}px`;
      updateSize();
    }

    // textarea 리사이즈처럼 핸들을 누른 뒤 가로로 드래그한다.
    controller.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startWidth = getWidth();
      controller.setPointerCapture(event.pointerId);
      controller.classList.add('is-dragging');
    });

    controller.addEventListener('pointermove', (event) => {
      if (pointerId !== event.pointerId || !controller.hasPointerCapture(event.pointerId)) return;
      setWidth(startWidth + (event.clientX - startX));
    });

    controller.addEventListener('lostpointercapture', () => {
      pointerId = null;
      controller.classList.remove('is-dragging');
    });

    controller.addEventListener('keydown', (event) => {
      const step = event.shiftKey ? KEY_STEP * 5 : KEY_STEP;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setWidth(getWidth() - step);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setWidth(getWidth() + step);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setWidth(MIN_WIDTH);
      } else if (event.key === 'End') {
        event.preventDefault();
        setWidth(getMaxWidth());
      }
    });

    // 창 크기나 max-width 때문에 실제 너비가 바뀌면 표시값을 맞춘다.
    new ResizeObserver(updateSize).observe(wrap);
    updateSize();
  });
})();
