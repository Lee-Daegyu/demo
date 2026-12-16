// AI대학 인트로. Family Site, 서명 선, ACE 글자를 한 모듈에서 돌린다.
// three@0.170.0. 이후 버전에는 이 예제 폰트가 없다. HTML import map과 맞출 것.
const FONT_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json';
const TURN_MS = 8000;
// 앞뒤 두 겹의 선 수, 가로 분할 수, 흐르는 속도, 선 굵기(px), 불투명도
const WAVE = {
  front: 40, back: 32, segments: 160,
  speed: 0.56, width: 1.15, opacity: 0.28,
};
const LETTER = {
  A: { color: 0x2a90f0, scale: 1 },
  C: { color: 0x71D0F9, scale: 1.05 },
  E: { color: 0x2a90f0, scale: 1 },
};
// 글자 조명. ground가 그늘 색, exposure가 전체 밝기다.
const LIGHT = {
  exposure: 1.25,
  hemi: { sky: 0xffffff, ground: 0x9bb6d4, intensity: 0.9 },
  key: { color: 0xffffff, intensity: 2.6 },
  rim: { color: 0xc5ddff, intensity: 0.8 },
  surface: { roughness: 0.62, metalness: 0.05, clearcoat: 0.15, clearcoatRoughness: 0.28 },
};

// 스크롤 연동 자리. 값을 넣는 프레임부터 루프는 시간을 더하지 않고 이 값을 쓴다.
// lineTime: 초. spin: 글자 Y 회전(라디안). 글자마다의 시작 위상은 루프가 더한다.
const motion = {
  lineTime: null,
  spin: null,
};

initFamilySite();
initFeature();

function initFamilySite() {
  const sites = [...document.querySelectorAll('#foot_layout .family-site')];
  if (!sites.length) return;

  function closeSite(wrap) {
    wrap.classList.remove('on');
    const title = wrap.querySelector('.title');
    if (!title) return;
    title.title = 'Family Site열기';
    title.setAttribute('aria-expanded', 'false');
  }

  sites.forEach((wrap) => {
    const btn = wrap.querySelector('.title');
    if (!btn) return;
    btn.setAttribute('aria-expanded', 'false');

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !wrap.classList.contains('on');
      sites.forEach(closeSite);
      if (!willOpen) return;
      wrap.classList.add('on');
      btn.title = 'Family Site닫기';
      btn.setAttribute('aria-expanded', 'true');
    });

    wrap.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !wrap.classList.contains('on')) return;
      const items = [...wrap.querySelectorAll('button, a')];
      const first = items[0];
      const last = items[items.length - 1];
      if ((e.shiftKey && e.target === first) || (!e.shiftKey && e.target === last)) closeSite(wrap);
    });
  });

  document.addEventListener('click', (e) => {
    sites.forEach((wrap) => {
      if (!wrap.contains(e.target)) closeSite(wrap);
    });
  });
}

async function initFeature() {
  const feature = document.querySelector('.main-feature');
  const bg = feature?.querySelector('.sec-bg');
  if (!feature || !bg) return;

  let THREE;
  let FontLoader;
  let TextGeometry;
  try {
    THREE = await import('three');
    ({ FontLoader } = await import('three/addons/loaders/FontLoader.js'));
    ({ TextGeometry } = await import('three/addons/geometries/TextGeometry.js'));
  } catch (err) {
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!renderer.getContext()) return;

  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LIGHT.exposure;
  // 선은 이 캔버스를 그대로 보여 준다. 섹션 전체를 2D로 복사하면 프레임마다 읽기 대기가 생긴다.
  renderer.domElement.setAttribute('aria-hidden', 'true');
  bg.appendChild(renderer.domElement);

  const lines = createLines(THREE);
  const hosts = [...feature.querySelectorAll('.feature-list .ico')].filter((el) => (
    /^[ACE]$/.test(el.getAttribute('aria-label') || '')
  ));
  const letters = [];

  let bufferW = 0;
  let bufferH = 0;
  let iconPx = 0;
  let letterTarget = null;
  let letterPixels = null;
  let letterImage = null;
  const letterFlip = document.createElement('canvas');
  const letterFlipCtx = letterFlip.getContext('2d', { alpha: true });
  let visible = intersects(feature);
  let pageOn = document.visibilityState !== 'hidden';
  let raf = 0;
  let last = 0;
  let lineClock = 0;
  let spinClock = 0;

  function ensureBuffer() {
    const cssW = bg.clientWidth;
    const cssH = bg.clientHeight;
    if (!cssW || !cssH) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.round(cssW * dpr);
    let h = Math.round(cssH * dpr);
    const maxPixels = 1280 * 1600;
    if (w * h > maxPixels) {
      const scale = Math.sqrt(maxPixels / (w * h));
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    }
    if (w === bufferW && h === bufferH) return true;
    bufferW = w;
    bufferH = h;
    renderer.setSize(w, h, false);
    lines.uniforms.uResolution.value.set(w, h);
    // 원본의 배경 위치와 비율을 기준으로, 세로 화면에서는 선 사이 여백을 확보한다.
    lines.uniforms.uAnchor.value = window.matchMedia('(max-width: 1023.98px)').matches ? 0.7 : 0.58;
    lines.uniforms.uHeight.value = Math.min(0.56, Math.max(0.20, (863 / 1920) * w / h));
    lines.uniforms.uWidth.value = WAVE.width * w / cssW;
    return true;
  }

  function ensureIcons() {
    if (!letters.length) return false;
    const css = letters[0].host.clientWidth;
    if (!css) return false;
    const px = Math.max(1, Math.round(css * Math.min(window.devicePixelRatio || 1, 2)));
    if (px === iconPx) return true;
    iconPx = px;
    letters.forEach((entry) => {
      entry.view.width = px;
      entry.view.height = px;
      entry.ctx.imageSmoothingEnabled = true;
      entry.ctx.imageSmoothingQuality = 'high';
    });
    return true;
  }

  function ensureLetterTarget() {
    const size = iconPx * 2;
    if (letterTarget && letterTarget.width === size) return size;
    if (!letterTarget) {
      letterTarget = new THREE.WebGLRenderTarget(size, size, {
        depthBuffer: true,
        stencilBuffer: false,
        samples: 4,
      });
      letterTarget.texture.colorSpace = THREE.SRGBColorSpace;
    } else {
      letterTarget.setSize(size, size);
    }
    letterPixels = new Uint8ClampedArray(size * size * 4);
    letterImage = new ImageData(letterPixels, size, size);
    letterFlip.width = size;
    letterFlip.height = size;
    return size;
  }

  function paintLetters() {
    if (!letters.length || !ensureIcons()) return;
    const size = ensureLetterTarget();
    const scale = iconPx / size;
    letters.forEach((entry) => {
      // 샘플이 있는 타깃은 그리는 버퍼와 읽는 버퍼가 다르다.
      // 글자마다 다시 묶지 않으면 다음 글자가 첫 글자를 읽는다.
      renderer.setRenderTarget(letterTarget);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, size, size);
      renderer.render(entry.scene, entry.camera);
      renderer.readRenderTargetPixels(letterTarget, 0, 0, size, size, letterPixels);
      renderer.setRenderTarget(null);
      letterFlipCtx.putImageData(letterImage, 0, 0);
      entry.ctx.setTransform(1, 0, 0, 1, 0, 0);
      entry.ctx.clearRect(0, 0, iconPx, iconPx);
      entry.ctx.imageSmoothingEnabled = true;
      entry.ctx.imageSmoothingQuality = 'high';
      entry.ctx.setTransform(scale, 0, 0, -scale, 0, iconPx);
      entry.ctx.drawImage(letterFlip, 0, 0);
      entry.ctx.setTransform(1, 0, 0, 1, 0, 0);
      entry.host.classList.add('is-3d');
    });
  }

  function paint() {
    if (!ensureBuffer()) return;
    paintLetters();
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, bufferW, bufferH);
    renderer.render(lines.scene, lines.camera);
    bg.classList.add('is-3d');
  }

  function stop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function canRun() {
    return visible && pageOn;
  }

  function tick(now) {
    if (!canRun()) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(32, now - last) : 16;
    last = now;

    if (motion.lineTime == null) lineClock += dt / 1000;
    else lineClock = motion.lineTime;
    lines.uniforms.uTime.value = lineClock * WAVE.speed;

    if (motion.spin == null) spinClock += (Math.PI * 2) * (dt / TURN_MS);
    else spinClock = motion.spin;
    letters.forEach((entry, index) => {
      entry.mesh.rotation.y = Math.PI / 2 + index * ((Math.PI * 2) / 3) + spinClock;
    });

    try {
      paint();
    } catch (err) {
      bg.classList.remove('is-3d');
      stop();
    }
  }

  function kick() {
    if (!canRun() || raf) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function mountLetters(font) {
    hosts.forEach((host, index) => {
      const view = document.createElement('canvas');
      view.setAttribute('aria-hidden', 'true');
      host.appendChild(view);

      const letter = host.getAttribute('aria-label');
      const setting = LETTER[letter];
      const geometry = new TextGeometry(letter, {
        font,
        size: 1,
        depth: 0.42,
        curveSegments: 32,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.035,
        bevelSegments: 8,
      });
      fitLetterHeight(geometry, setting.scale);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 50);
      scene.add(new THREE.HemisphereLight(LIGHT.hemi.sky, LIGHT.hemi.ground, LIGHT.hemi.intensity));
      const key = new THREE.DirectionalLight(LIGHT.key.color, LIGHT.key.intensity);
      key.position.set(-2.5, 4.2, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(LIGHT.rim.color, LIGHT.rim.intensity);
      rim.position.set(4, 1, -2);
      scene.add(rim);

      const mesh = new THREE.Mesh(geometry, makeMaterial(THREE, setting.color));
      mesh.rotation.y = Math.PI / 2 + index * ((Math.PI * 2) / 3);
      scene.add(mesh);

      const dist = 1 / (0.78 * 2 * Math.tan((camera.fov * Math.PI) / 360));
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);

      letters.push({
        host,
        view,
        ctx: view.getContext('2d', { alpha: true }),
        scene,
        camera,
        mesh,
      });
    });
    iconPx = 0;
    kick();
  }

  if (hosts.length) {
    const loader = new FontLoader();
    loader.load(FONT_URL, (font) => {
      try {
        mountLetters(font);
      } catch (err) {
        // 글자는 실패해도 webp를 남긴다. 선은 계속 그린다.
      }
    });
  }

  const observer = new IntersectionObserver((records) => {
    visible = records.some((record) => record.isIntersecting);
    if (visible) kick();
    else stop();
  }, { rootMargin: '200px' });
  observer.observe(feature);

  document.addEventListener('visibilitychange', () => {
    pageOn = document.visibilityState !== 'hidden';
    if (pageOn) kick();
    else stop();
  });

  const resize = new ResizeObserver(() => {
    bufferW = 0;
    bufferH = 0;
    iconPx = 0;
    if (canRun()) kick();
  });
  resize.observe(bg);
  if (hosts[0]) resize.observe(hosts[0]);

  kick();
}

function createLines(THREE) {
  const { front, back, segments } = WAVE;
  const count = (front + back) * (segments + 1) * 2;
  const position = new Float32Array(count * 3);
  const index = [];
  // 두 겹을 한 번에 그린다. x는 가로 진행률, y는 선의 양쪽 가장자리, z는 겹 안의 순서다.
  let vertex = 0;
  for (const [layer, rows] of [back, front].entries()) {
    for (let i = 0; i < rows; i += 1) {
      const band = layer * 2 + i / (rows - 1);
      for (let s = 0; s <= segments; s += 1) {
        const x = s / segments;
        position.set([x, -1, band, x, 1, band], vertex * 3);
        if (s < segments) index.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
        vertex += 2;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setIndex(index);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uHeight: { value: 0 },
    uAnchor: { value: 0 },
    uWidth: { value: 0 },
    uOpacity: { value: WAVE.opacity },
  };

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms,
    vertexShader: `
      precision highp float;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform float uHeight;
      uniform float uAnchor;
      uniform float uWidth;
      uniform float uOpacity;
      varying vec4 vColor;

      // 앞면은 넓은 호를 따라 뒤집히고, 뒷면은 선마다 다른 위치에서 가파르게 접힌다.
      float curve(float x, float v, bool front) {
        float phase = uTime + (front ? 0.0 : 1.4);
        float t = x + 0.045 * sin(4.8 * x - phase * 0.65 + 1.3 * v);
        float y;
        if (front) {
          float arc = sin(2.8 * (t - 0.045));
          float outer = 0.12 + 0.56 * arc * arc - 0.18 * smoothstep(0.78, 1.08, t);
          float inner = 0.43 + 0.12 * cos(9.0 * t - 1.3) + 0.37 * smoothstep(0.52, 0.91, t);
          y = mix(outer, inner, v) + 0.38 * v * (1.0 - v) * sin(9.8 * t - 3.4);
        } else {
          float fold = 0.78 - 0.21 * v + 0.035 * sin(phase + v);
          float crest = cos(9.4 * t - 1.35 + 0.55 * v);
          y = 0.34 + 0.15 * v + (0.07 + 0.15 * v) * crest;
          y += (0.53 - 0.23 * v) * smoothstep(fold - 0.12, fold + 0.14, t);
        }
        // 길고 짧은 파동의 위상을 선마다 조금씩 어긋나게 해 교차점도 움직이게 한다.
        y += 0.068 * sin(8.4 * x - phase + 2.3 * v);
        y += 0.030 * sin(15.2 * x - phase * 1.34 - 1.8 * v);
        return uAnchor + (y - uAnchor) * uHeight;
      }

      void main() {
        bool front = position.z > 1.5;
        float v = front ? position.z - 2.0 : position.z;
        float x = position.x * 1.02 - 0.01;
        float y = curve(x, v, front);
        // 픽셀 좌표에서 법선을 구해 가파른 접힘과 가로 구간의 굵기를 맞춘다.
        float dy = curve(x + 0.001, v, front) - y;
        vec2 normal = normalize(vec2(dy, 0.001) * uResolution.yx);
        vec2 point = vec2(x * 2.0 - 1.0, 1.0 - y * 2.0);
        point += normal * position.y * uWidth / uResolution;
        gl_Position = vec4(point, 0.0, 1.0);

        vec3 blue = vec3(0.36, 0.59, 0.95);
        vec3 sky = vec3(0.58, 0.80, 0.94);
        float depth = front ? v : 0.9;
        vColor = vec4(mix(blue, sky, depth), uOpacity * (1.0 - 0.38 * depth));
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec4 vColor;
      void main() {
        gl_FragColor = vColor;
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);

  return { scene, camera, uniforms };
}

function makeMaterial(THREE, color) {
  const surface = LIGHT.surface;
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: surface.roughness,
    metalness: surface.metalness,
    clearcoat: surface.clearcoat,
    clearcoatRoughness: surface.clearcoatRoughness,
  });
}

function fitLetterHeight(geometry, scale) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const height = box.max.y - box.min.y || 1;
  geometry.scale(1 / height, 1 / height, 1 / height);
  geometry.computeBoundingBox();
  const fitted = geometry.boundingBox;
  geometry.translate(
    -(fitted.max.x + fitted.min.x) / 2,
    -(fitted.max.y + fitted.min.y) / 2,
    -(fitted.max.z + fitted.min.z) / 2
  );
  geometry.scale(scale, scale, scale);
}

function intersects(el) {
  const rect = el.getBoundingClientRect();
  return rect.bottom > -200 && rect.top < window.innerHeight + 200;
}
