// AI대학 인트로.
// 기능을 끄려면 해당 함수 첫 줄 `// return;` 의 주석을 푼다. 그 함수만 건너뛴다.
// three@0.170.0. 이후 버전에는 이 예제 폰트가 없다. HTML import map과 맞출 것.

////////////////////////////////////////
// 0. 기타

let lenis = null;

function initEtc() {
  // return;
  initSmoothScroll();
  initFamilySite();
}

// Lenis 1.3.27. 보간은 GSAP ticker에서 돌린다.
// ScrollTrigger는 스크롤 리스너가 같은 프레임에 위치를 맞춘다.
function initSmoothScroll() {
  if (typeof Lenis === 'undefined' || typeof gsap === 'undefined') return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function start() {
    if (lenis || reduceMotion.matches) return;
    lenis = new Lenis();
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
    }
    gsap.ticker.add(syncLenis);
    gsap.ticker.lagSmoothing(0);
  }

  function stop() {
    if (!lenis) return;
    gsap.ticker.remove(syncLenis);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
    lenis = null;
  }

  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) stop();
    else start();
  });

  start();
}

function syncLenis(time) {
  lenis.raf(time * 1000);
}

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

////////////////////////////////////////
// 1. 페이드 모션

function initHeroShift() {
  // return;
  if (!hasScroll()) return;
  const hero = document.querySelector('.main-hero');
  const heroImg = hero?.querySelector('.sec-bg img');
  if (!hero || !heroImg) return;

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to(heroImg, {
      yPercent: 25,
      ease: 'none',
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        scrub: true,
      },
    });
  });
}

function initFadeUp() {
  // return;
  if (!hasScroll()) return;
  const groups = [
    ...document.querySelectorAll('.sec-header'),
    ...document.querySelectorAll('.feature-list'),
    ...document.querySelectorAll('.feature-ethics'),
    ...document.querySelectorAll('.diff-slogan'),
  ].filter((group) => !group.closest('.main-hero') && group.children.length);
  if (!groups.length) return;

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    groups.forEach((group) => {
      gsap.from([...group.children], {
        y: 32,
        opacity: 0,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.14,
        scrollTrigger: {
          trigger: group,
          start: 'top 85%',
          once: true,
        },
      });
    });
  });
}

function initSpreadPath() {
  // return;
  const spread = document.querySelector('.main-phil .sec-bg .spread');
  const section = spread?.closest('section');
  const bg = spread?.parentElement;
  if (!spread || !section || !bg || !hasScroll()) return;

  gsap.matchMedia().add('(prefers-reduced-motion: reduce)', () => {
    gsap.set(spread, { opacity: 1 });
  });

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // 시작 (30%, 0) → 끝 (70%, 100%). 조절점 둘이 왼쪽 아래로, 오른쪽 위로 휘어 S가 된다.
    const curve = (t) => {
      const u = 1 - t;
      const x = u * u * u * 0.30 + 3 * u * u * t * 0.02 + 3 * u * t * t * 0.98 + t * t * t * 0.70;
      const y = u * u * u * 0 + 3 * u * u * t * 0.28 + 3 * u * t * t * 0.72 + t * t * t * 1;
      return { x, y };
    };

    const apply = (t) => {
      const p = curve(t);
      const fade = Math.min(1, t / 0.5);
      gsap.set(spread, {
        x: (p.x - 0.40) * bg.clientWidth,
        y: p.y * bg.clientHeight * 1.2,
        opacity: fade * fade * (3 - 2 * fade),
      });
    };

    ScrollTrigger.create({
      trigger: section,
      start: 'top 90%',
      end: 'bottom 40%',
      scrub: 2,
      // markers: true,
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
    });
  });
}

function initDiffSpread() {
  // return;
  if (!hasScroll()) return;
  const diff = document.querySelector('.main-diff');
  const items = diff ? [...diff.querySelectorAll('.diff-list .item')] : [];
  if (!items.length) return;

  gsap.matchMedia().add({
    motion: '(prefers-reduced-motion: no-preference)',
    row: '(min-width: 1280px)',
  }, (context) => {
    if (!context.conditions.motion) return;

    if (context.conditions.row) {
      const count = items.length;
      gsap.timeline({
        scrollTrigger: {
          trigger: diff,
          start: 'top center',
          end: '95% bottom-=5%',
          scrub: 1.2,
          once: true,
          // markers: true,
        },
      }).fromTo(items, {
        opacity: 0,
        xPercent: (index) => ((count - 1) / 2 - index) * 50,
      }, {
        opacity: 1,
        xPercent: 0,
      });
      return;
    }

    items.forEach((item) => {
      gsap.from(item, {
        opacity: 0,
        y: 60,
        scrollTrigger: {
          trigger: item,
          start: 'top-=60 center+=25%',
          end: 'top+=120 center+=15%',
          once: true,
        },
      });
    });
  });
}

function hasScroll() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return false;
  gsap.registerPlugin(ScrollTrigger);
  return true;
}

////////////////////////////////////////
// 2. 웨이브

// 앞뒤 두 겹의 선 수, 가로 분할 수, 흐르는 속도, 선 굵기(px), 불투명도
const WAVE = {
  front: 40, back: 32, segments: 160,
  speed: 0.56, width: 1.15, opacity: 0.28,
};

// 스크롤 연동 자리. lineTime이 숫자면 그 초로 파형을 고정하고, null이면 시간을 쌓아 무한 반복한다.
// spin: 글자 Y 회전(라디안). 글자마다의 시작 위상은 루프가 더한다.
const motion = {
  lineTime: null,
  spin: null,
};

function initWave() {
  // return;
  scenePart.wave = true;
  startScene();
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
    uDiagonal: { value: 0 },
    uSpread: { value: 0 },
    uTilt: { value: 0 },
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
      uniform float uDiagonal;
      uniform float uSpread;
      uniform float uTilt;
      varying vec4 vColor;

      // 앞면은 넓은 호를 따라 뒤집히고, 뒷면은 선마다 다른 위치에서 가파르게 접힌다.
      float shape(float x, float v, bool front) {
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
        return y;
      }

      float curve(float x, float v, bool front) {
        float y = shape(x, v, front);
        return uAnchor + (y - uAnchor) * uHeight;
      }

      // 픽셀 (0,0)이 왼쪽 위. 꼭짓점 대각선을 화면에서 반시계로 uTilt만큼 돌리고, 변위는 그 수직 방향이다.
      vec2 diagonalPoint(float x, float v, bool front) {
        vec2 res = max(uResolution, vec2(1.0));
        float c = cos(uTilt);
        float s = sin(uTilt);
        vec2 dir = vec2(res.x * c + res.y * s, -res.x * s + res.y * c);
        float len = length(dir);
        vec2 nperp = vec2(-dir.y, dir.x) / len;
        vec2 px = res * 0.5 + dir * (x - 0.5) + nperp * ((shape(x, v, front) - 0.55) * uSpread);
        return vec2(px.x / res.x * 2.0 - 1.0, 1.0 - px.y / res.y * 2.0);
      }

      void main() {
        bool front = position.z > 1.5;
        float v = front ? position.z - 2.0 : position.z;
        float x = position.x * 1.02 - 0.01;
        vec2 p0;
        vec2 p1;
        if (uDiagonal < 0.5) {
          float y = curve(x, v, front);
          float y2 = curve(x + 0.001, v, front);
          p0 = vec2(x * 2.0 - 1.0, 1.0 - y * 2.0);
          p1 = vec2((x + 0.001) * 2.0 - 1.0, 1.0 - y2 * 2.0);
        } else {
          p0 = diagonalPoint(x, v, front);
          p1 = diagonalPoint(x + 0.001, v, front);
        }
        vec2 pixelDir = (p1 - p0) * uResolution;
        float len = length(pixelDir);
        pixelDir = len > 0.00001 ? pixelDir / len : vec2(1.0, 0.0);
        p0 += vec2(-pixelDir.y, pixelDir.x) * position.y * uWidth / uResolution;
        gl_Position = vec4(p0, 0.0, 1.0);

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

////////////////////////////////////////
// 3. 알파벳

const FONT_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json';
const TURN_MS = 12000;
const LETTER = {
  A: { color: 0x2a90f0, scale: 1 },
  C: { color: 0x3fc6ff, scale: 1.05 },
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

function initLetters() {
  // return;
  scenePart.letters = true;
  startScene();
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

////////////////////////////////////////
// 웨이브와 알파벳은 한 프레임에서 그린다. 위 두 함수가 켠 쪽만 만든다.

const scenePart = { wave: false, letters: false };
let sceneStarting = false;

function startScene() {
  if (sceneStarting) return;
  sceneStarting = true;
  mountScene();
}

async function mountScene() {
  const feature = document.querySelector('.main-feature');
  const bg = feature?.querySelector('.sec-bg');
  if (!feature || !bg) return;

  let THREE;
  let FontLoader;
  let TextGeometry;
  try {
    THREE = await import('three');
    if (scenePart.letters) {
      ({ FontLoader } = await import('three/addons/loaders/FontLoader.js'));
      ({ TextGeometry } = await import('three/addons/geometries/TextGeometry.js'));
    }
  } catch (err) {
    return;
  }

  let renderer = null;
  let lines = null;
  if (scenePart.wave) {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    if (!renderer.getContext()) renderer = null;
  }
  if (renderer) {
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHT.exposure;
    // 선은 이 캔버스를 그대로 보여 준다. 섹션 전체를 2D로 복사하면 프레임마다 읽기 대기가 생긴다.
    renderer.domElement.setAttribute('aria-hidden', 'true');
    bg.appendChild(renderer.domElement);
    lines = createLines(THREE);
  }

  const hosts = scenePart.letters
    ? [...feature.querySelectorAll('.feature-list .ico')].filter((el) => (
      /^[ACE]$/.test(el.getAttribute('aria-label') || '')
    ))
    : [];
  const letters = [];

  let bufferW = 0;
  let bufferH = 0;
  let visible = intersects(feature);
  let pageOn = document.visibilityState !== 'hidden';
  let raf = 0;
  let last = 0;
  let lineClock = 0;
  let spinClock = 0;

  // 첫 진입만 스크롤에 붙인다. 끝이 오면 lineTime을 놓고 지금처럼 무한 반복한다.
  function bindWaveScroll() {
    if (!lines || !hasScroll() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const introSec = 3.2;
    let freed = false;
    lines.uniforms.uOpacity.value = 0;
    motion.lineTime = 0;

    function apply(progress) {
      if (freed) return;
      if (progress >= 1) {
        freed = true;
        lineClock = introSec;
        motion.lineTime = null;
        lines.uniforms.uOpacity.value = WAVE.opacity;
        return;
      }
      const fade = progress * progress * (3 - 2 * progress);
      motion.lineTime = progress * introSec;
      lines.uniforms.uOpacity.value = WAVE.opacity * fade;
    }

    ScrollTrigger.create({
      trigger: feature,
      start: '40% 90%',
      end: '40% 60%',
      scrub: true,
      once: true,
      // markers: true,
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
    });
  }

  function ensureBuffer() {
    if (!renderer || !lines) return false;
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
    const narrow = window.matchMedia('(max-width: 1023.98px)').matches;
    const cover = (863 / 1920) * (cssW / cssH);
    lines.uniforms.uAnchor.value = narrow ? 0.7 : 0.58;
    // 1024px 이상은 분리 전(1배)과 직전(1.45배)의 70% 지점이다.
    lines.uniforms.uHeight.value = narrow
      ? Math.min(0.56, Math.max(0.20, cover))
      : Math.min(0.8, Math.max(0.26, cover * 1.315));
    // 1024px 미만은 목록이 세로로 길다. 선은 왼쪽 위→오른쪽 아래보다 반시계로 45도.
    // 퍼짐 1.56은 직전 1.95의 80%다. 위쪽 제목에 선이 덜 걸리게 한다.
    // uSpread는 버퍼 픽셀. reach는 CSS 픽셀이라 버퍼 배율을 곱한다.
    lines.uniforms.uDiagonal.value = narrow ? 1 : 0;
    lines.uniforms.uTilt.value = narrow ? 45 * Math.PI / 180 : 0;
    const reach = (cssW * cssH) / Math.max(1, Math.hypot(cssW, cssH));
    lines.uniforms.uSpread.value = reach * 1.56 * (w / cssW);
    lines.uniforms.uWidth.value = WAVE.width * w / cssW;
    if (w === bufferW && h === bufferH) return true;
    bufferW = w;
    bufferH = h;
    renderer.setSize(w, h, false);
    lines.uniforms.uResolution.value.set(w, h);
    return true;
  }

  function paintLetters() {
    letters.forEach((entry) => {
      const css = entry.host.clientWidth;
      if (!css) return;
      const px = Math.max(1, Math.round(css * Math.min(window.devicePixelRatio || 1, 2)));
      if (entry.px !== px) {
        entry.px = px;
        entry.renderer.setSize(px, px, false);
      }
      entry.renderer.render(entry.scene, entry.camera);
      entry.host.classList.add('is-3d');
    });
  }

  function paint() {
    if (renderer && lines && ensureBuffer()) {
      renderer.setRenderTarget(null);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, bufferW, bufferH);
      renderer.render(lines.scene, lines.camera);
      bg.classList.add('is-3d');
    }
    if (scenePart.letters) paintLetters();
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

    if (lines) {
      if (motion.lineTime == null) lineClock += dt / 1000;
      else lineClock = motion.lineTime;
      lines.uniforms.uTime.value = lineClock * WAVE.speed;
    }

    if (letters.length) {
      if (motion.spin == null) spinClock += (Math.PI * 2) * (dt / TURN_MS);
      else spinClock = motion.spin;
      letters.forEach((entry, index) => {
        entry.mesh.rotation.y = Math.PI / 2 + index * ((Math.PI * 2) / 3) + spinClock;
      });
    }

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
      const letterRenderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
      if (!letterRenderer.getContext()) return;
      letterRenderer.setPixelRatio(1);
      letterRenderer.setClearColor(0x000000, 0);
      letterRenderer.outputColorSpace = THREE.SRGBColorSpace;
      letterRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      letterRenderer.toneMappingExposure = LIGHT.exposure;
      letterRenderer.domElement.setAttribute('aria-hidden', 'true');
      host.appendChild(letterRenderer.domElement);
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
        renderer: letterRenderer,
        scene,
        camera,
        mesh,
        px: 0,
      });
    });
    kick();
  }

  if (hosts.length && FontLoader && TextGeometry) {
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
    letters.forEach((entry) => { entry.px = 0; });
    if (canRun()) kick();
  });
  if (renderer) resize.observe(bg);
  if (hosts[0]) resize.observe(hosts[0]);

  bindWaveScroll();
  kick();
}

function intersects(el) {
  const rect = el.getBoundingClientRect();
  return rect.bottom > -200 && rect.top < window.innerHeight + 200;
}

initEtc();
initHeroShift();
initFadeUp();
initSpreadPath();
initDiffSpread();
initWave();
initLetters();
