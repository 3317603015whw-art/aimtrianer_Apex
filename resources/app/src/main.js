import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Player } from './Player.js';
import { Environment } from './Environment.js';
import { TargetManager } from './TargetManager.js';
import { WeaponSystem } from './Weapon.js';

// Setup basic scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Sky blue
scene.fog = new THREE.Fog(0x87ceeb, 50, 150);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// Setup physics
const world = new CANNON.World({
  gravity: new CANNON.Vec3(0, -30, 0), // Stronger gravity for snappy jumps like Apex
});
world.broadphase = new CANNON.SAPBroadphase(world);

// Initialize systems
const env = new Environment(scene, world);
const player = new Player(camera, scene, world, renderer.domElement);
const targetManager = new TargetManager(scene, world);
const weaponSystem = new WeaponSystem(camera, scene, targetManager);

// Input handling for weapons
document.addEventListener('mousedown', (e) => {
  if (e.button === 0 && player.controls.isLocked) {
    weaponSystem.setFiring(true);
  }
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    weaponSystem.setFiring(false);
  }
});

// Weapon switching
document.addEventListener('keydown', (e) => {
  if (!player.controls.isLocked) return;
  if (e.key === '1') weaponSystem.switchWeapon(0); // R-301
  else if (e.key === '2') weaponSystem.switchWeapon(1); // R-99
  else if (e.key === '3') weaponSystem.switchWeapon(2); // Wingman
  else if (e.key.toLowerCase() === 'r') weaponSystem.reload();
});

document.addEventListener('wheel', (e) => {
  if (!player.controls.isLocked) return;
  if (e.deltaY > 0) {
    weaponSystem.switchWeapon((weaponSystem.currentWeaponIndex + 1) % 3);
  } else {
    weaponSystem.switchWeapon((weaponSystem.currentWeaponIndex + 2) % 3); // equivalent to -1 mod 3
  }
});

// Handle window resize
window.addEventListener('resize', onWindowResize, false);
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// Game Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const time = performance.now();
  
  // Cap physics steps to prevent explosions on lag
  world.step(1/60, Math.min(delta, 0.1), 3);

  player.update(delta);
  targetManager.update(delta);
  weaponSystem.update(delta, time);

  renderer.render(scene, camera);
}

// Start loop
animate();
