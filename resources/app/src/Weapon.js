import * as THREE from 'three';

export class WeaponSystem {
  constructor(camera, scene, targetManager) {
    this.camera = camera;
    this.scene = scene;
    this.targetManager = targetManager;

    this.weapons = {
      // Adjusted spread, bulletSpeed, bulletDrop, and increased recoil
      'R-301': { type: 'auto', fireRate: 75, damage: 14, magSize: 28, maxAmmo: Infinity, recoil: 0.008, spread: 0.01, headshotMultiplier: 1.75, color: 0x555555, reloadTime: 2000, bulletSpeed: 300, bulletDrop: 9.8 },
      'R-99': { type: 'auto', fireRate: 54, damage: 11, magSize: 27, maxAmmo: Infinity, recoil: 0.012, spread: 0.025, headshotMultiplier: 1.5, color: 0x333333, reloadTime: 1500, bulletSpeed: 250, bulletDrop: 12.0 },
      'Wingman': { type: 'semi', fireRate: 380, damage: 45, magSize: 8, maxAmmo: Infinity, recoil: 0.045, spread: 0.002, headshotMultiplier: 2.15, color: 0x883333, reloadTime: 2100, bulletSpeed: 200, bulletDrop: 15.0 }
    };

    this.currentWeaponIndex = 0;
    this.currentWeaponName = 'R-301';
    this.currentWeapon = this.weapons[this.currentWeaponName];
    this.ammo = this.currentWeapon.magSize;

    this.isFiring = false;
    this.isReloading = false;
    this.lastFireTime = 0;
    
    this.bullets = []; // Store active projectiles
    
    // Create a material for bullet tracers
    this.bulletMaterial = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    this.bulletGeometry = new THREE.SphereGeometry(0.1, 4, 4);

    this.initAudio();
    this.initModel();
    this.initUI();
    this.updateUI();
  }

  initModel() {
    this.scene.add(this.camera);

    this.gunGroup = new THREE.Group();
    // Position it to the bottom right of the screen
    this.gunGroup.position.set(0.2, -0.2, -0.4);
    
    this.camera.add(this.gunGroup);
    
    this.buildWeaponModel();
  }

  buildWeaponModel() {
    // Clear old model
    while(this.gunGroup.children.length > 0) { 
        this.gunGroup.remove(this.gunGroup.children[0]); 
    }

    const material = new THREE.MeshStandardMaterial({ color: this.currentWeapon.color });
    this.gunMesh = new THREE.Group();

    if (this.currentWeaponName === 'R-301') {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.6), material);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.2), material);
      stock.position.set(0, -0.05, 0.2);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.05), new THREE.MeshStandardMaterial({color: 0xff0000}));
      sight.position.set(0, 0.06, 0);
      this.gunMesh.add(barrel, stock, sight);
    } else if (this.currentWeaponName === 'R-99') {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.4), material);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.06), material);
      mag.position.set(0, -0.1, 0.05);
      this.gunMesh.add(barrel, mag);
    } else if (this.currentWeaponName === 'Wingman') {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.25), material);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.05), material);
      grip.position.set(0, -0.08, 0.1);
      grip.rotation.x = Math.PI / 8;
      this.gunMesh.add(barrel, grip);
    }
    
    // Allow animation of the entire gun model
    this.gunGroup.add(this.gunMesh);
  }

  initAudio() {
    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }

  playShootSound() {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    
    const osc = this.audioCtx.createOscillator();
    const gainNode = this.audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(this.audioCtx.destination);
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.05, this.audioCtx.currentTime); // volume
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
    
    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.1);
  }

  playHitSound() {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    
    const osc = this.audioCtx.createOscillator();
    const gainNode = this.audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(this.audioCtx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
    
    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.1);
  }

  playReloadSound() {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    
    const osc = this.audioCtx.createOscillator();
    const gainNode = this.audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(this.audioCtx.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.audioCtx.currentTime + 0.2);
    
    gainNode.gain.setValueAtTime(0.05, this.audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.4);
    
    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.4);
  }

  initUI() {
    this.weaponNameElement = document.getElementById('weapon-name');
    this.ammoCountElement = document.getElementById('ammo-count');
    this.hitmarkerElement = document.getElementById('hitmarker');
    this.damageContainer = document.getElementById('damage-container');
  }

  switchWeapon(index) {
    if (this.isReloading) return; // Prevent switching while reloading for simplicity
    const weaponNames = Object.keys(this.weapons);
    if (index >= 0 && index < weaponNames.length) {
      this.currentWeaponIndex = index;
      this.currentWeaponName = weaponNames[index];
      this.currentWeapon = this.weapons[this.currentWeaponName];
      this.ammo = this.currentWeapon.magSize;
      
      this.buildWeaponModel();
      this.updateUI();
    }
  }

  updateUI() {
    this.weaponNameElement.innerText = this.currentWeaponName;
    this.ammoCountElement.innerText = `${this.ammo} / ∞`;
  }

  setFiring(isFiring) {
    if (this.currentWeapon.type === 'semi' && isFiring && !this.isFiring) {
      // Semi-auto, fire once per click, honoring the physical fire rate limit
      if (performance.now() - this.lastFireTime > this.currentWeapon.fireRate) {
        this.fire();
      }
    }
    this.isFiring = isFiring;
  }

  update(delta, time) {
    if (this.isFiring && this.currentWeapon.type === 'auto') {
      if (time - this.lastFireTime > this.currentWeapon.fireRate) {
        this.fire(time);
      }
    }
    
    this.updateBullets(delta);
  }
  
  updateBullets(delta) {
    const targets = this.targetManager.getTargetMeshes();
    const raycaster = new THREE.Raycaster();

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      
      // Calculate next position
      const nextPos = b.mesh.position.clone();
      
      // Apply gravity drop to velocity
      b.velocity.y -= b.drop * delta;
      
      // Apply velocity to next position
      nextPos.addScaledVector(b.velocity, delta);
      
      // Raycast from current to next to detect hit during this frame
      const distance = b.mesh.position.distanceTo(nextPos);
      const direction = nextPos.clone().sub(b.mesh.position).normalize();
      
      raycaster.set(b.mesh.position, direction);
      const intersects = raycaster.intersectObjects(targets, true);
      
      if (intersects.length > 0 && intersects[0].distance <= distance) {
        // Hit!
        const hit = intersects[0];
        const object = hit.object;
        
        let damage = b.damage;
        let isHeadshot = false;

        if (object.userData.isHead) {
          damage = Math.floor(damage * b.headshotMultiplier);
          isHeadshot = true;
        }

        this.showHitmarker();
        this.playHitSound();
        this.showDamageNumber(damage, hit.point, isHeadshot);
        
        if (object.userData.targetId !== undefined) {
          this.targetManager.hitTarget(object.userData.targetId, damage);
        }
        
        // Remove bullet
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
        continue;
      }
      
      // Update bullet position if no hit
      b.mesh.position.copy(nextPos);
      b.life -= delta;
      
      // Remove if life expires or hits the floor (roughly y < 0)
      if (b.life <= 0 || b.mesh.position.y < -1) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
  }

  fire(time = performance.now()) {
    if (this.ammo <= 0 && !this.isReloading) {
      this.reload();
      return;
    }
    if (this.isReloading) return;

    this.ammo--;
    this.lastFireTime = time;
    this.updateUI();

    // Recoil (prevent Z-axis roll by using YXZ Euler)
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    euler.setFromQuaternion(this.camera.quaternion);
    euler.x += this.currentWeapon.recoil * (Math.random() * 0.5 + 0.5);
    euler.y += (Math.random() - 0.5) * this.currentWeapon.recoil;
    // Cap vertical look to prevent flipping
    euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.x));
    this.camera.quaternion.setFromEuler(euler);

    this.playShootSound();

    // Recoil animation for gun model
    this.gunGroup.position.z = -0.3; // kick back
    this.gunGroup.rotation.x = 0.1; // kick up
    setTimeout(() => {
      if(this.gunGroup) {
        this.gunGroup.position.z = -0.4; // return
        this.gunGroup.rotation.x = 0;
      }
    }, 50);

    // Bullet Projectile Creation
    const bulletDir = new THREE.Vector3(0, 0, -1);
    bulletDir.applyQuaternion(this.camera.quaternion);
    
    // Add Bullet Spread (small random trajectory deviation)
    const spread = this.currentWeapon.spread;
    bulletDir.x += (Math.random() - 0.5) * spread;
    bulletDir.y += (Math.random() - 0.5) * spread;
    bulletDir.z += (Math.random() - 0.5) * spread;
    bulletDir.normalize();

    const bulletMesh = new THREE.Mesh(this.bulletGeometry, this.bulletMaterial);
    
    // Spawn bullet slightly in front of the camera so it doesn't clip into the player
    bulletMesh.position.copy(this.camera.position).addScaledVector(bulletDir, 2);
    this.scene.add(bulletMesh);
    
    const velocity = bulletDir.multiplyScalar(this.currentWeapon.bulletSpeed);

    this.bullets.push({
      mesh: bulletMesh,
      velocity: velocity,
      damage: this.currentWeapon.damage,
      drop: this.currentWeapon.bulletDrop,
      headshotMultiplier: this.currentWeapon.headshotMultiplier,
      life: 3.0 // 3 seconds max life
    });
  }

  reload() {
    if (this.isReloading || this.ammo === this.currentWeapon.magSize) return;
    
    this.isReloading = true;
    this.ammoCountElement.innerText = `Reloading...`;
    this.playReloadSound();

    // Reload animation
    this.gunGroup.rotation.x = Math.PI / 4;
    this.gunGroup.position.y = -0.4;

    setTimeout(() => {
      this.ammo = this.currentWeapon.magSize;
      this.isReloading = false;
      
      if (this.gunGroup) {
        this.gunGroup.rotation.x = 0;
        this.gunGroup.position.y = -0.2;
      }
      this.updateUI();
    }, this.currentWeapon.reloadTime);
  }

  showHitmarker() {
    this.hitmarkerElement.classList.add('active');
    if (this.hitmarkerTimeout) clearTimeout(this.hitmarkerTimeout);
    this.hitmarkerTimeout = setTimeout(() => {
      this.hitmarkerElement.classList.remove('active');
    }, 100);
  }

  showDamageNumber(damage, point, isHeadshot) {
    const num = document.createElement('div');
    num.innerText = damage;
    num.className = `damage-number ${isHeadshot ? 'damage-headshot' : ''}`;
    
    // Project 3D point to 2D screen coordinates
    const p = point.clone();
    p.project(this.camera);
    
    const x = (p.x * .5 + .5) * window.innerWidth;
    const y = (p.y * -.5 + .5) * window.innerHeight;

    // Add random scatter to numbers so they don't overlap completely
    const scatterX = (Math.random() - 0.5) * 30;
    const scatterY = (Math.random() - 0.5) * 30;

    num.style.left = `${x + scatterX}px`;
    num.style.top = `${y + scatterY}px`;
    
    this.damageContainer.appendChild(num);
    
    setTimeout(() => {
      num.remove();
    }, 1000);
  }
}
