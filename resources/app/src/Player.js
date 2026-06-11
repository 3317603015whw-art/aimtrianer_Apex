import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

export class Player {
  constructor(camera, scene, world, domElement) {
    this.camera = camera;
    this.scene = scene;
    this.world = world;
    
    // Controls
    this.controls = new PointerLockControls(camera, domElement);
    // Physics body
    // Physics body
    const radius = 1;
    const shape = new CANNON.Sphere(radius);
    this.physicsBody = new CANNON.Body({
      mass: 75,
      shape: shape,
      position: new CANNON.Vec3(0, 5, 0),
      material: new CANNON.Material({ friction: 0.0 }) // low friction so we don't stick to walls
    });
    this.physicsBody.linearDamping = 0.9;
    this.world.addBody(this.physicsBody);
    
    // Movement state
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.canJump = false;
    this.isSprinting = false;
    this.isSliding = false;
    
    // We will use velocity checking in update() for more robust jump detection

    this.setupEventListeners();
    
    // Setup controls click lock
    document.addEventListener('click', () => {
      this.controls.lock();
    });
    
    this.controls.addEventListener('lock', () => {
      document.getElementById('instructions').style.display = 'none';
    });
    this.controls.addEventListener('unlock', () => {
      document.getElementById('instructions').style.display = 'flex';
    });
  }

  setupEventListeners() {
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('keyup', (e) => this.onKeyUp(e));
  }

  onKeyDown(event) {
    switch (event.code) {
      case 'KeyW': this.moveForward = true; break;
      case 'KeyA': this.moveLeft = true; break;
      case 'KeyS': this.moveBackward = true; break;
      case 'KeyD': this.moveRight = true; break;
      case 'Space': 
        if (this.canJump) {
          this.physicsBody.velocity.y = 12; // Jump force
          this.canJump = false;
        }
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isSprinting = true;
        break;
      case 'KeyC':
      case 'ControlLeft':
        // Allow slide if moving and on the ground
        if (!this.isSliding && this.canJump && (this.moveForward || this.moveLeft || this.moveRight)) { 
          this.isSliding = true;
          // Apply slide boost (massive increase)
          const direction = this.getForwardVector();
          this.physicsBody.velocity.x += direction.x * 25;
          this.physicsBody.velocity.z += direction.z * 25;
        }
        break;
    }
  }

  onKeyUp(event) {
    switch (event.code) {
      case 'KeyW': this.moveForward = false; break;
      case 'KeyA': this.moveLeft = false; break;
      case 'KeyS': this.moveBackward = false; break;
      case 'KeyD': this.moveRight = false; break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isSprinting = false;
        this.isSliding = false; // Stop sliding if sprint released
        break;
      case 'KeyC':
      case 'ControlLeft':
        this.isSliding = false;
        break;
    }
  }

  getForwardVector() {
    const vector = new THREE.Vector3(0, 0, -1);
    vector.applyQuaternion(this.camera.quaternion);
    vector.y = 0;
    if (vector.lengthSq() > 0.0001) vector.normalize();
    return vector;
  }

  getRightVector() {
    const vector = new THREE.Vector3(1, 0, 0);
    vector.applyQuaternion(this.camera.quaternion);
    vector.y = 0;
    if (vector.lengthSq() > 0.0001) vector.normalize();
    return vector;
  }

  update(delta) {
    if (!this.controls.isLocked) return;

    // Robust jump reset: if we are near the floor and not moving vertically
    if (Math.abs(this.physicsBody.velocity.y) < 0.1 && this.physicsBody.position.y < 1.5) {
      this.canJump = true;
    }

    // Auto-Sprint feature: moving forward automatically sprints
    if (this.moveForward) {
      this.isSprinting = true;
    }

    // Movement speed settings
    let speed = 12;
    if (this.isSprinting) speed = 20; // Increased to make sprint more obvious
    if (this.isSliding) speed = 1.5;

    // Air control penalty
    if (!this.canJump) speed *= 0.1; 

    // Dynamic friction (damping)
    if (this.isSliding) {
      this.physicsBody.linearDamping = 0.3; // low friction for sliding
    } else if (!this.canJump) {
      this.physicsBody.linearDamping = 0.1; // very low friction in air
    } else {
      this.physicsBody.linearDamping = 0.9; // normal ground friction
    }

    const forward = this.getForwardVector();
    const right = this.getRightVector();

    let moveX = 0;
    let moveZ = 0;

    if (this.moveForward) { moveX += forward.x; moveZ += forward.z; }
    if (this.moveBackward) { moveX -= forward.x; moveZ -= forward.z; }
    if (this.moveLeft) { moveX -= right.x; moveZ -= right.z; }
    if (this.moveRight) { moveX += right.x; moveZ += right.z; }

    // Normalize movement vector if diagonal
    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= length;
      moveZ /= length;
      
      // Apply forces
      this.physicsBody.applyForce(new CANNON.Vec3(moveX * speed * this.physicsBody.mass, 0, moveZ * speed * this.physicsBody.mass), this.physicsBody.position);
    } else {
      // Stop completely when no input on ground
      if (!this.isSliding && this.canJump) {
        this.physicsBody.velocity.x *= 0.6;
        this.physicsBody.velocity.z *= 0.6;
      }
    }

    // Sync camera to physics body
    // Head height simulation: normal is 1.7, sliding drops extremely low to 0.0 (near floor)
    const targetHeight = this.isSliding ? 0.0 : 1.7;
    
    this.camera.position.x = this.physicsBody.position.x;
    // Faster crouch/slide transition (0.5)
    this.camera.position.y += (this.physicsBody.position.y + targetHeight - this.camera.position.y) * 0.5;
    this.camera.position.z = this.physicsBody.position.z;

    // Stronger FOV shift for slide feel
    const targetFov = this.isSliding ? 90 : 75;
    this.camera.fov += (targetFov - this.camera.fov) * 0.2;
    this.camera.updateProjectionMatrix();
  }
}
