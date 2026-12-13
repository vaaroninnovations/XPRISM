// A small 3D viewer for the animal atlas: one glTF model, studio lights, its own idle animation.
// The page drives the turn (setYaw) and the top/underside view (setPitch); the viewer eases pitch and renders
// only while it is on screen. Bundled with three.js into assets/js/vendor/model3d.min.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Box3, Vector3,
  AnimationMixer, ACESFilmicToneMapping, SRGBColorSpace, TextureLoader,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

function mount(el, url, opts = {}) {
  return new Promise((resolve, reject) => {
    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) { reject(e); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = opts.exposure || 1.1;
    const cv = renderer.domElement;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';

    const scene = new Scene();
    const camera = new PerspectiveCamera(28, 1, 0.01, 50);
    scene.add(new HemisphereLight(0xf8fafc, 0x1e293b, 1.25));
    const key = new DirectionalLight(0xffffff, 2.6); key.position.set(2.5, 4, 3.5); scene.add(key);
    const fill = new DirectionalLight(0xdbeafe, 0.9); fill.position.set(-3, 1.5, 2); scene.add(fill);
    const rim = new DirectionalLight(opts.rim || 0x86efac, 1.6); rim.position.set(-2, 2.5, -4); scene.add(rim);

    const pitchG = new Group(), yawG = new Group();
    pitchG.add(yawG); scene.add(pitchG);
    let yaw = 0, pitch = 0, pitchNow = 0, mixer = null, shown = true, active = true, alive = true, raf = 0;
    let last = performance.now();

    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size); ro.observe(el);
    const io = new IntersectionObserver(es => { shown = es.some(e => e.isIntersecting); }); io.observe(el);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    // Embedded textures load as <img> from blob: URLs (allowed by img-src). GLTFLoader's default ImageBitmapLoader
    // fetch()es them instead, which XPRISM's Content-Security-Policy (connect-src) refuses.
    loader.register(parser => { parser.textureLoader = new TextureLoader(parser.options.manager); return { name: 'xprism_img_textures' }; });
    loader.load(url, gltf => {
      const model = gltf.scene;
      const box = new Box3().setFromObject(model), c = box.getCenter(new Vector3()), s = box.getSize(new Vector3());
      model.position.sub(c);                       // turn and tip about the middle of the body
      yawG.add(model);
      let morph = null; model.traverse(o => { if (!morph && o.morphTargetInfluences) morph = o; });
      const r = 0.5 * Math.max(s.x, s.y, s.z);
      const dist = r / Math.sin((camera.fov * Math.PI / 180) / 2) * (opts.zoom || 1.08);
      const el0 = (opts.elevation ?? 14) * Math.PI / 180;
      camera.position.set(0, Math.sin(el0) * dist, Math.cos(el0) * dist);
      camera.lookAt(0, r * (opts.lift ?? 0.2), 0);     // aim a little above the body so it sits low, on the stage floor
      if (gltf.animations.length) {
        mixer = new AnimationMixer(model);
        gltf.animations.forEach(a => mixer.clipAction(a).play());
      }
      el.appendChild(cv); size();
      const tick = () => {
        if (!alive) return;
        raf = requestAnimationFrame(tick);
        const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05); last = now;
        if (!shown || !active || document.hidden) return;
        if (mixer && !opts.still) mixer.update(dt);
        pitchNow += (pitch - pitchNow) * Math.min(1, dt * 7);
        pitchG.rotation.x = pitchNow;
        yawG.rotation.y = yaw;
        renderer.render(scene, camera);
      };
      tick();
      resolve({
        setYaw(rad) { yaw = rad; },
        setPitch(rad) { pitch = rad; },
        setActive(on) { active = !!on; },
        stats() { return { time: mixer ? mixer.time : 0, weights: morph ? [...morph.morphTargetInfluences] : [], frames: renderer.info.render.frame }; },          // the page pauses models whose card is out of view
        dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); cv.remove(); },
      });
    }, undefined, err => { renderer.dispose(); reject(err); });
  });
}

window.Model3D = { mount };
