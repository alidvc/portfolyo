// ===========================================================
// ALI DEVECI — PORTFOLIO
// Kaydırmaya bağlı sahne animasyonu + başlık "decode" efekti
// ===========================================================

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     1) BAŞLIK DECODE EFEKTİ
     Başlık önce kontur + karışık karakterlerle belirir,
     harfler soldan sağa çözülür, sonunda dolu renge geçer.
     ========================================================= */
  const GLYPHS = 'ABCDEFGHİJKLMNOPRSTUVYZ0123456789#%&*+<>/=';

  function decodeHeading(el){
    if (el.dataset.decoded) return;
    el.dataset.decoded = '1';
    if (reduceMotion) return;

    // Ekran okuyucular hep son metni duysun
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.nodeValue });

    const total = nodes.reduce((n, t) => n + t.text.length, 0);
    const duration = Math.min(1400, 500 + total * 22);
    const start = performance.now();

    el.classList.add('is-decoding');

    function frame(now){
      const p = Math.min(1, (now - start) / duration);
      let index = 0;
      nodes.forEach(({ node, text }) => {
        let out = '';
        for (const ch of text) {
          const solvedAt = index / total;         // harf sırası → çözülme anı
          // Boşluklar sabit; diğer harfler sırası gelene kadar karışık karakter
          if (ch.trim() === '' || p >= solvedAt * 0.8 + 0.2) out += ch;
          else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
          index++;
        }
        node.nodeValue = out;
      });

      if (p < 1) requestAnimationFrame(frame);
      else {
        nodes.forEach(({ node, text }) => { node.nodeValue = text; });
        el.classList.remove('is-decoding');
        el.classList.add('is-decoded');
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Bölümleri görünür olunca göster ---------- */
  const sections = document.querySelectorAll('.section');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      entry.target.querySelectorAll('h2').forEach(decodeHeading);
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  sections.forEach(section => {
    section.classList.add('reveal');
    revealObserver.observe(section);
  });

  const heroTitle = document.querySelector('.hero h1');
  if (heroTitle) decodeHeading(heroTitle);

  if (reduceMotion) return;

  /* =========================================================
     2) KAYDIRMAYA BAĞLI PARÇACIK SAHNESİ
     Her bölümün kendi "şekli" var; kaydırdıkça parçacıklar
     bir şekilden diğerine akar.
     ========================================================= */
  const canvas = document.getElementById('sceneCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const AMBER = [232, 163, 61];
  const BLUE  = [79, 161, 201];
  const GREEN = [111, 191, 115];

  let W = 0, H = 0, DPR = 1, isMobile = false;
  let particles = [];
  let anchors = [];   // her sahnenin sayfa içindeki dikey merkezi
  const mouse = { x: -9999, y: -9999 };

  // Sahne sırası: HTML'deki bölüm sırasıyla aynı
  const sceneEls = [
    document.querySelector('.hero'),
    ...document.querySelectorAll('main > .section')
  ].filter(Boolean);

  // Her sahne: şekil üreten fonksiyon + çizim ayarları
  //   links: parçacıklar arası çizgi yoğunluğu, square: kare piksel modu
  const SCENES = [
    { shape: shapeField,         color: AMBER, links: 0.35, square: 0 }, // Giriş
    { shape: shapeConstellation, color: BLUE,  links: 1.0,  square: 0 }, // Hakkımda
    { shape: shapeGrid,          color: AMBER, links: 0.0,  square: 1 }, // Beceriler
    { shape: shapeHelix,         color: BLUE,  links: 0.8,  square: 0 }, // Eğitim
    { shape: shapeRing,          color: GREEN, links: 0.6,  square: 0 }, // Gönüllü
    { shape: shapeDataWall,      color: GREEN, links: 0.0,  square: 1 }, // Projeler
    { shape: shapeCore,          color: AMBER, links: 0.9,  square: 0 }  // İletişim
  ];

  // Parçacıkların yerleşeceği bölge: masaüstünde sağ taraf, mobilde tüm ekran
  //   'side': sağ kenar (metnin yanında), 'wide': tüm ekran (kartların arkasında arka plan dokusu)
  function region(kind = 'side'){
    if (isMobile || kind === 'wide') return { x: W * 0.04, y: H * 0.12, w: W * 0.92, h: H * 0.8 };
    return { x: W * 0.6, y: H * 0.14, w: W * 0.36, h: H * 0.72 };
  }

  function shapeField(p){            // tüm ekrana dağılmış yıldız alanı
    return { x: p.r1 * W, y: p.r2 * H };
  }
  function shapeConstellation(p, i){ // 5 kümeli takımyıldız
    const R = region();
    const c = i % 5;
    const cx = [0.2, 0.75, 0.45, 0.15, 0.8][c], cy = [0.2, 0.25, 0.55, 0.8, 0.78][c];
    const a = p.r1 * Math.PI * 2, d = Math.sqrt(p.r2) * Math.min(R.w, R.h) * 0.16;
    return { x: R.x + cx * R.w + Math.cos(a) * d, y: R.y + cy * R.h + Math.sin(a) * d };
  }
  function shapeGrid(p, i, n){       // düzenli ızgara (araç kutusu)
    const R = region('wide');
    const cols = Math.ceil(Math.sqrt(n * (R.w / R.h)));
    const rows = Math.ceil(n / cols);
    const col = i % cols, row = (i / cols) | 0;
    return { x: R.x + (col + 0.5) * (R.w / cols), y: R.y + (row + 0.5) * (R.h / rows) };
  }
  function shapeHelix(p, i, n, t){   // dönen çift sarmal (zaman çizelgesi)
    const R = region();
    const k = (i >> 1) / (n / 2);
    const phase = k * Math.PI * 4 + t * 0.0008 + (i & 1) * Math.PI;
    return {
      x: R.x + R.w * 0.5 + Math.sin(phase) * R.w * 0.22,
      y: R.y + k * R.h,
      z: Math.cos(phase)
    };
  }
  function shapeRing(p, i, n, t){    // yavaş dönen halka, ekranın sağ kenarına yaslı
    const a = (i / n) * Math.PI * 2 + t * 0.00015;
    const rad = (isMobile ? W * 0.42 : H * 0.36) * (1 + (i % 3) * 0.08);
    const cx = isMobile ? W * 0.5 : W * 0.92;
    return { x: cx + Math.cos(a) * rad, y: H * 0.5 + Math.sin(a) * rad };
  }
  function shapeDataWall(p, i, n){   // veri duvarı: yoğun sütunlar
    const R = region('wide');
    const cols = isMobile ? 10 : 12;
    const col = i % cols, row = (i / cols) | 0;
    const rows = Math.ceil(n / cols);
    return { x: R.x + (col + 0.5) * (R.w / cols), y: R.y + (row + 0.5) * (R.h / rows) };
  }
  function shapeCore(p, i, n, t){    // merkezde atan çekirdek (iletişim)
    const R = region();
    if (!isMobile) { R.x = W * 0.72; R.w = W * 0.24; }   // kartlardan uzak dur
    const pulse = 1 + Math.sin(t * 0.002) * 0.06;
    const a = p.r1 * Math.PI * 2, d = Math.sqrt(p.r2) * Math.min(R.w, R.h) * 0.3 * pulse;
    return { x: R.x + R.w / 2 + Math.cos(a) * d, y: R.y + R.h / 2 + Math.sin(a) * d };
  }

  function buildParticles(){
    const n = isMobile ? 60 : 96;
    particles = Array.from({ length: n }, () => ({
      r1: Math.random(), r2: Math.random(),
      seed: Math.random() * 1000,
      x: Math.random() * W, y: Math.random() * H,
      vx: 0, vy: 0
    }));
  }

  function measure(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    isMobile = W < 900;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    anchors = sceneEls.map(el => {
      const r = el.getBoundingClientRect();
      return r.top + window.scrollY + r.height / 2;
    });
    if (!particles.length || particles.length !== (isMobile ? 60 : 96)) buildParticles();
  }

  // Kaydırma konumundan: hangi iki sahne arasındayız, ne kadar geçtik
  function sceneProgress(){
    const focus = window.scrollY + H * 0.5;
    if (focus <= anchors[0]) return { a: 0, b: 0, t: 0 };
    for (let i = 0; i < anchors.length - 1; i++) {
      if (focus < anchors[i + 1]) {
        const raw = (focus - anchors[i]) / (anchors[i + 1] - anchors[i]);
        // Bölüm ortasında şekil sabit kalsın, geçiş araya sıkışsın
        const s = Math.min(1, Math.max(0, (raw - 0.2) / 0.6));
        return { a: i, b: i + 1, t: s * s * (3 - 2 * s) };
      }
    }
    const last = anchors.length - 1;
    return { a: last, b: last, t: 0 };
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c1, c2, t) => c1.map((v, k) => Math.round(lerp(v, c2[k], t)));

  function draw(now){
    const { a, b, t } = sceneProgress();
    const A = SCENES[Math.min(a, SCENES.length - 1)];
    const B = SCENES[Math.min(b, SCENES.length - 1)];
    const color = mix(A.color, B.color, t);
    const links = lerp(A.links, B.links, t);
    const square = lerp(A.square, B.square, t);
    const n = particles.length;

    ctx.clearRect(0, 0, W, H);

    particles.forEach((p, i) => {
      const pa = A.shape(p, i, n, now);
      const pb = B.shape(p, i, n, now);
      // Hafif dalgalanma: şekiller "canlı" dursun
      const wob = 4 + square * -3;
      let tx = lerp(pa.x, pb.x, t) + Math.sin(now * 0.0007 + p.seed) * wob;
      let ty = lerp(pa.y, pb.y, t) + Math.cos(now * 0.0006 + p.seed) * wob;
      p.z = lerp(pa.z ?? 0, pb.z ?? 0, t);

      // Fare yakınındaysa it
      const dx = tx - mouse.x, dy = ty - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 12000) { const f = (1 - d2 / 12000) * 40; const d = Math.sqrt(d2) || 1; tx += dx / d * f; ty += dy / d * f; }

      // Yay benzeri yumuşak takip
      p.vx = (p.vx + (tx - p.x) * 0.06) * 0.78;
      p.vy = (p.vy + (ty - p.y) * 0.06) * 0.78;
      p.x += p.vx; p.y += p.vy;
    });

    // Bağlantı çizgileri
    if (links > 0.02) {
      const maxD = isMobile ? 90 : 120;
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const p = particles[i];
        for (let j = i + 1; j < n; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < maxD) {
            ctx.strokeStyle = `rgba(${color},${(1 - d / maxD) * 0.35 * links})`;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
      }
    }

    // Parçacıklar: nokta ↔ kare piksel arası geçiş
    particles.forEach((p, i) => {
      const depth = 0.65 + p.z * 0.35;            // sarmalda arkadakiler sönük
      const flicker = square > 0.5 ? 0.55 + 0.45 * Math.abs(Math.sin(now * 0.002 + p.seed)) : 1;
      const alpha = 0.85 * depth * flicker;
      const size = lerp(2.2, 7, square) * (0.8 + p.r2 * 0.5);
      ctx.fillStyle = `rgba(${color},${alpha})`;
      if (square > 0.5) {
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, size * 0.6 * depth + 0.6, 0, Math.PI * 2); ctx.fill();
        // Bazı düğümlere parıltı (lehim noktası etkisi)
        if (i % 9 === 0) {
          ctx.fillStyle = `rgba(${color},${0.12 * depth})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, size * 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);           // fontlar/projeler yüklenince yükseklikler değişir
  new ResizeObserver(measure).observe(document.querySelector('main'));
  window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  measure();
  requestAnimationFrame(draw);
})();
