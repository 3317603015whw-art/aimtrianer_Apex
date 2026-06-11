import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class TargetManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.targets = [];
    this.targetMeshes = [];
    
    // Spawn multiple targets behind the covers
    this.spawnTarget(new THREE.Vector3(0, 0, -60), 15);
    this.spawnTarget(new THREE.Vector3(-20, 0, -65), 10);
    this.spawnTarget(new THREE.Vector3(20, 0, -70), 20);
    this.spawnTarget(new THREE.Vector3(10, 0, -55), 12);
    this.spawnTarget(new THREE.Vector3(-15, 0, -75), 18);
    this.spawnTarget(new THREE.Vector3(30, 0, -80), 22);
    this.spawnTarget(new THREE.Vector3(-30, 0, -85), 16);
  }

  spawnTarget(position, speed) {
    const id = this.targets.length;
    
    // Graphics
    const targetGroup = new THREE.Group();
    targetGroup.position.copy(position);

    // Body (Doubled height)
    const bodyGeometry = new THREE.CylinderGeometry(0.6, 0.6, 3.6, 16);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x0088ff });
    const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
    bodyMesh.position.y = 1.8;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.userData = { isHead: false, targetId: id };
    targetGroup.add(bodyMesh);

    // Head (Raised and slightly larger)
    const headGeometry = new THREE.SphereGeometry(0.5, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0xff8800 });
    const headMesh = new THREE.Mesh(headGeometry, headMaterial);
    headMesh.position.y = 4.1;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headMesh.userData = { isHead: true, targetId: id };
    targetGroup.add(headMesh);

    this.scene.add(targetGroup);
    
    // Track meshes for raycasting
    this.targetMeshes.push(bodyMesh, headMesh);

    // Physics
    const cylinderShape = new CANNON.Cylinder(0.6, 0.6, 4.6, 16);
    const body2 = new CANNON.Body({ mass: 50 });
    const quat = new CANNON.Quaternion();
    quat.setFromAxisAngle(new CANNON.Vec3(1,0,0), -Math.PI/2);
    body2.addShape(cylinderShape, new CANNON.Vec3(0,0,0), quat);
    body2.position.copy(position);
    body2.position.y += 2.3;
    body2.linearDamping = 0.9;
    body2.fixedRotation = true;
    body2.updateMassProperties();
    this.world.addBody(body2);

    this.targets.push({
      id: id,
      meshGroup: targetGroup,
      physicsBody: body2,
      health: 200,
      maxHealth: 200,
      speed: speed,
      direction: 1, // 1 for right, -1 for left
      startX: position.x,
      range: 15 // move 15 units left and right
    });
  }

  getTargetMeshes() {
    return this.targetMeshes;
  }

  hitTarget(id, damage) {
    const target = this.targets[id];
    if (!target) return;

    target.health -= damage;
    
    // Flash white effect
    target.meshGroup.children.forEach(mesh => {
      const origColor = mesh.material.color.clone();
      mesh.material.color.setHex(0xffffff);
      setTimeout(() => {
        if (mesh && mesh.material) {
          mesh.material.color.copy(origColor);
        }
      }, 50);
    });

    if (target.health <= 0) {
      // "Kill" target - drop it or hide it, then respawn
      target.health = target.maxHealth;
      // move to random position for respawn effect
      target.physicsBody.position.x = target.startX + (Math.random() - 0.5) * 10;
      target.physicsBody.velocity.set(0,0,0);
    }
  }

  update(delta) {
    this.targets.forEach(target => {
      // Simple strafing AI
      if (target.physicsBody.position.x > target.startX + target.range) {
        target.direction = -1;
      } else if (target.physicsBody.position.x < target.startX - target.range) {
        target.direction = 1;
      }
      
      // Apply velocity
      target.physicsBody.velocity.x = target.speed * target.direction;
      
      // Sync graphics
      target.meshGroup.position.copy(target.physicsBody.position);
      // Adjust because physics body is centered at Y=2.3
      target.meshGroup.position.y -= 2.3;
    });
  }
}
