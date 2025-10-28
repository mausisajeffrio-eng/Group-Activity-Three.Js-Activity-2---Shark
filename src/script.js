import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as dat from "lil-gui";

/**
 * Base
 */
// Debug
const gui = new dat.GUI();

// Texture
const textureLoader = new THREE.TextureLoader();
const grassColorTexture = textureLoader.load("/textures/grass/color.jpg");
const grassAmbientOcclusionTexture = textureLoader.load(
  "/textures/grass/ambientOcclusion.jpg"
);
const grassNormalTexture = textureLoader.load("/textures/grass/normal.jpg");
const grassRoughnessTexture = textureLoader.load("/textures/grass/roughness.jpg");

const parameters = {
  materialColor: "#4a5f7a",
  backgroundColor: "#262837",
  ambientLightColor: "#ffffff",
  ambientLightIntensity: 0.5,
  directionalLightColor: "#ffffff",
  directionalLightIntensity: 0.8,
  pointLightColor: "#ffffff",
  pointLightIntensity: 1,
  sharkSwimSpeed: 1,
  sharkRotationSpeed: 0.5,
  backgroundAnimationSpeed: 0.5,
  enableSharkAnimation: true,
  enableTailWag: true,
  enableFinMovement: true,
  fogDensity: 0.05,
  enableBackgroundAnimation: true,
  coralCount: 250, // ✅ added coral count parameter
};

// Shark color control
gui.addColor(parameters, "materialColor").onChange(() => {
  bodyMaterial.color.set(parameters.materialColor);
});

// Background color control
gui.addColor(parameters, "backgroundColor").onChange(() => {
  if (!parameters.enableBackgroundAnimation) {
    renderer.setClearColor(parameters.backgroundColor);
    scene.fog.color.set(parameters.backgroundColor);
  }
});

gui.add(parameters, "enableBackgroundAnimation").name("Animate Background");

const ambientFolder = gui.addFolder("Ambient Light");
ambientFolder.addColor(parameters, "ambientLightColor").onChange(() => {
  ambientLight.color.set(parameters.ambientLightColor);
});
ambientFolder
  .add(parameters, "ambientLightIntensity", 0, 2, 0.01)
  .onChange(() => {
    ambientLight.intensity = parameters.ambientLightIntensity;
  });

const directionalFolder = gui.addFolder("Directional Light");
directionalFolder.addColor(parameters, "directionalLightColor").onChange(() => {
  directionalLight.color.set(parameters.directionalLightColor);
});
directionalFolder
  .add(parameters, "directionalLightIntensity", 0, 3, 0.01)
  .onChange(() => {
    directionalLight.intensity = parameters.directionalLightIntensity;
  });

const pointFolder = gui.addFolder("Point Light");
pointFolder.addColor(parameters, "pointLightColor").onChange(() => {
  pointLight.color.set(parameters.pointLightColor);
});
pointFolder.add(parameters, "pointLightIntensity", 0, 3, 0.01).onChange(() => {
  pointLight.intensity = parameters.pointLightIntensity;
});

const animationFolder = gui.addFolder("Animations");
animationFolder.add(parameters, "enableSharkAnimation").name("Shark Swimming");
animationFolder.add(parameters, "enableTailWag").name("Tail Wagging");
animationFolder.add(parameters, "enableFinMovement").name("Fin Movement");
animationFolder.add(parameters, "sharkSwimSpeed", 0, 3, 0.1).name("Swim Speed");
animationFolder
  .add(parameters, "sharkRotationSpeed", 0, 2, 0.1)
  .name("Rotation Speed");
animationFolder
  .add(parameters, "backgroundAnimationSpeed", 0, 2, 0.1)
  .name("Background Speed");

const fogFolder = gui.addFolder("Underwater Fog");
fogFolder
  .add(parameters, "fogDensity", 0, 0.2, 0.001)
  .name("Fog Density")
  .onChange(() => {
    scene.fog.density = parameters.fogDensity;
  });

// Canvas
const canvas = document.querySelector("canvas.webgl");

// Scene
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a3a52, parameters.fogDensity);

/**
 * Shark
 */
const shark = new THREE.Group();
scene.add(shark);

const bodyGeometry = new THREE.SphereGeometry(1, 32, 32);
bodyGeometry.scale(2, 0.8, 0.8);
const bodyMaterial = new THREE.MeshStandardMaterial({
  color: parameters.materialColor,
  roughness: 0.5,
  metalness: 0.2,
});
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
body.castShadow = true;
shark.add(body);

const headGeometry = new THREE.ConeGeometry(0.5, 1.5, 32);
headGeometry.rotateZ(Math.PI / 2);
const head = new THREE.Mesh(headGeometry, bodyMaterial);
head.position.set(2, 0, 0);
shark.add(head);

const dorsalFinGeometry = new THREE.ConeGeometry(0.4, 1.2, 4);
dorsalFinGeometry.rotateZ(Math.PI);
const dorsalFin = new THREE.Mesh(dorsalFinGeometry, bodyMaterial);
dorsalFin.position.set(0, 1.2, 0);
shark.add(dorsalFin);

const tailGeometry = new THREE.ConeGeometry(0.8, 1.5, 4);
tailGeometry.rotateZ(-Math.PI / 2);
const tail = new THREE.Mesh(tailGeometry, bodyMaterial);
tail.position.set(-2.5, 0.3, 0);
shark.add(tail);

const finGeometry = new THREE.ConeGeometry(0.3, 1, 4);
finGeometry.rotateZ(Math.PI / 2);
finGeometry.rotateY(Math.PI / 4);
const leftFin = new THREE.Mesh(finGeometry, bodyMaterial);
leftFin.position.set(0.5, -0.5, 0.8);
shark.add(leftFin);
const rightFin = new THREE.Mesh(finGeometry.clone(), bodyMaterial);
rightFin.position.set(0.5, -0.5, -0.8);
rightFin.rotation.y *= -1;
shark.add(rightFin);

const eyeGeometry = new THREE.SphereGeometry(0.1, 16, 16);
const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
leftEye.position.set(1.8, 0.3, 0.3);
shark.add(leftEye);
const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
rightEye.position.set(1.8, 0.3, -0.3);
shark.add(rightEye);

// Make all shark parts cast shadows
shark.traverse((child) => {
  if (child.isMesh) child.castShadow = true;
});


/**
 * Ocean floor
 */
const floorGeometry = new THREE.PlaneGeometry(50, 50);
const floorMaterial = new THREE.MeshStandardMaterial({
  map: grassColorTexture,
  aoMap: grassAmbientOcclusionTexture,
  normalMap: grassNormalTexture,
  roughnessMap: grassRoughnessTexture,
});
grassColorTexture.repeat.set(8, 8);
[grassColorTexture, grassAmbientOcclusionTexture, grassNormalTexture, grassRoughnessTexture].forEach(
  (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
);
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -5;
floor.receiveShadow = true;
scene.add(floor);

/**
 * Coral setup 🌿
 */
const coralGroup = new THREE.Group();
scene.add(coralGroup);

const coralColors = [0xff7f50, 0xffb6c1, 0xff6347, 0xff4500, 0xffd700];

function generateCorals(count) {
  coralGroup.clear();
  for (let i = 0; i < count; i++) {
    const geometry = new THREE.ConeGeometry(
      Math.random() * 0.3 + 0.2,
      Math.random() * 1 + 0.5,
      6
    );
    const material = new THREE.MeshStandardMaterial({
      color: coralColors[Math.floor(Math.random() * coralColors.length)],
    });
    const coral = new THREE.Mesh(geometry, material);
    coral.position.set(
      (Math.random() - 0.5) * 40,
      -5,
      (Math.random() - 0.5) * 40
    );
    coral.rotation.x = Math.PI;
    coral.castShadow = true;
    coralGroup.add(coral);
  }
}

generateCorals(parameters.coralCount);

// ✅ GUI control for coral count
const coralFolder = gui.addFolder("Corals");
coralFolder
  .add(parameters, "coralCount", 0, 300, 1)
  .name("Coral Quantity")
  .onChange((value) => {
    generateCorals(value);
  });

/**
 * Bubble effect 💨
 */
const bubbleGeometry = new THREE.SphereGeometry(0.05, 16, 16);
const bubbleMaterial = new THREE.MeshStandardMaterial({
  color: 0xaeeefc,
  transparent: true,
  opacity: 0.8,
});
const bubbles = [];
for (let i = 0; i < 100; i++) {
  const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
  bubble.position.set(
    (Math.random() - 0.5) * 20,
    Math.random() * 5 - 5,
    (Math.random() - 0.5) * 20
  );
  bubbles.push(bubble);
  scene.add(bubble);
}

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(
  parameters.ambientLightColor,
  parameters.ambientLightIntensity
);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(
  parameters.directionalLightColor,
  parameters.directionalLightIntensity
);
directionalLight.position.set(8, 12, 8);
directionalLight.castShadow = true;

// High-quality shadow map
directionalLight.shadow.mapSize.width = 4096;
directionalLight.shadow.mapSize.height = 4096;

// Extend shadow camera so the shark never goes out of range
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 100;
directionalLight.shadow.camera.left = -30;
directionalLight.shadow.camera.right = 30;
directionalLight.shadow.camera.top = 30;
directionalLight.shadow.camera.bottom = -30;

// Slightly bluish tint for underwater look
directionalLight.color.set(0x9fc5e8);
directionalLight.intensity = 0.8;

// Soft shadows
directionalLight.shadow.radius = 4;

// Optional debug helper
// const helper = new THREE.CameraHelper(directionalLight.shadow.camera);
// scene.add(helper);

scene.add(directionalLight);


const pointLight = new THREE.PointLight(
  parameters.pointLightColor,
  parameters.pointLightIntensity,
  100
);
pointLight.position.set(-3, 3, 3);
scene.add(pointLight);

const underwaterLight = new THREE.PointLight(0x4da6ff, 0.5, 20);
underwaterLight.position.set(0, -2, 5);
scene.add(underwaterLight);

/**
 * Camera & Renderer
 */
const sizes = { width: window.innerWidth, height: window.innerHeight };
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
camera.position.set(4, 2, 5);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(parameters.backgroundColor);
renderer.shadowMap.enabled = true;

/**
 * Animate 🐟
 */
let target = new THREE.Vector3();
const clock = new THREE.Clock();

const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  // Animate fog/background
  if (parameters.enableBackgroundAnimation) {
    const blue =
      Math.sin(elapsedTime * parameters.backgroundAnimationSpeed) * 0.5 + 0.5;
    const bgColor = new THREE.Color(0.1, 0.3 + blue * 0.2, 0.4 + blue * 0.3);
    renderer.setClearColor(bgColor);
    scene.fog.color = bgColor;
  }

  // Shark movement
if (parameters.enableSharkAnimation) {
  if (elapsedTime % 10 < 0.02) {
    target.set(
      (Math.random() - 0.5) * 20,
      Math.sin(elapsedTime) * 2,
      (Math.random() - 0.5) * 20
    );
  }
  shark.position.lerp(target, 0.002 * parameters.sharkSwimSpeed);
  shark.lookAt(target);
}

// Body motion
shark.position.y += Math.sin(elapsedTime * 0.8) * 0.002;

// Tail and fins
if (parameters.enableTailWag) tail.rotation.y = Math.sin(elapsedTime * 5) * 0.3;
if (parameters.enableFinMovement) {
  leftFin.rotation.z = Math.sin(elapsedTime * 4) * 0.2;
  rightFin.rotation.z = Math.sin(elapsedTime * 4) * 0.2;
  dorsalFin.rotation.x = Math.sin(elapsedTime * 3) * 0.1;
}

  // Coral sway
  coralGroup.children.forEach((coral, i) => {
    coral.rotation.z = Math.sin(elapsedTime * 1.5 + i) * 0.1;
  });

  // Bubble rising
  bubbles.forEach((bubble) => {
    bubble.position.y += 0.02;
    if (bubble.position.y > 3) {
      bubble.position.y = -5;
      bubble.position.x = (Math.random() - 0.5) * 20;
      bubble.position.z = (Math.random() - 0.5) * 20;
    }
  });
  
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
};

tick();
