/* Visual opsional: kain bergelombang dengan Three.js (CDN).
   Bila CDN/WebGL tidak tersedia atau pengguna mengurangi animasi, latar CSS tetap tampil. */
(function () {
  'use strict';
  const SA = window.SA;
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  let loading = null;

  function load() {
    if (window.THREE) return Promise.resolve();
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = SRC; s.async = true;
        s.onload = resolve;
        s.onerror = () => { s.remove(); loading = null; reject(new Error('CDN tidak tersedia')); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  function start(host) {
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
    camera.position.z = 4;
    const geometry = new THREE.PlaneGeometry(4.6, 5.4, 70, 80);
    const material = new THREE.MeshStandardMaterial({ color: 0xd87355, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });
    scene.add(new THREE.Mesh(geometry, material));
    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x8a5a4a, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 0.34);
    sun.position.set(-2.5, 1.5, 2);
    scene.add(sun);
    const base = geometry.attributes.position.array.slice();

    function draw(t) {
      const pos = geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const loose = 0.55 + (2.7 - y) * 0.16;
        pos.setZ(i, loose * (0.13 * Math.sin(x * 3.6 + y * 0.7 + t) + 0.05 * Math.sin(x * 7.3 - y * 1.2 - t * 0.7)));
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      renderer.render(scene, camera);
    }
    function resize() {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    host.appendChild(renderer.domElement);
    host.classList.add('live');
    resize();
    draw(0);

    let frame = 0, visible = true;
    const tick = (ms) => {
      frame = 0;
      if (!visible || document.hidden) return;
      draw(ms / 1400);
      frame = requestAnimationFrame(tick);
    };
    const run = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); });
    io.observe(host);
    const onResize = () => { resize(); run(); };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', run);
    run();

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', run);
      geometry.dispose(); material.dispose(); renderer.dispose(); renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }

  function mount(host) {
    let stop = null, cancelled = false;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (host && !reduce && !navigator.connection?.saveData) {
      load().then(() => { if (!cancelled && host.isConnected) stop = start(host); }).catch(() => { /* latar CSS */ });
    }
    return () => { cancelled = true; if (stop) stop(); };
  }

  SA.hero3d = { mount };
})();
