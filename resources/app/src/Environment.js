import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Environment {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.init();
  }

  init() {
    this.createLighting();
    this.createFloor();
    this.createWalls();
    this.createCovers();
  }

  createLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 500;
    dirLight.shadow.camera.left = -100;
    dirLight.shadow.camera.right = 100;
    dirLight.shadow.camera.top = 100;
    dirLight.shadow.camera.bottom = -100;
    this.scene.add(dirLight);
  }

  createFloor() {
    // Graphics
    const floorGeometry = new THREE.PlaneGeometry(200, 200);
    const floorMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x333333,
      roughness: 0.8,
      metalness: 0.2
    });
    
    // Add grid helper for better visual
    const gridHelper = new THREE.GridHelper(200, 100, 0x666666, 0x444444);
    gridHelper.position.y = 0.01;
    this.scene.add(gridHelper);

    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);

    // Physics
    const floorShape = new CANNON.Plane();
    const floorBody = new CANNON.Body({ mass: 0 }); // Static
    floorBody.addShape(floorShape);
    floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(floorBody);
  }

  createWalls() {
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x555555 });
    
    // Create a simple back wall for the firing range
    const backWallGeom = new THREE.BoxGeometry(200, 20, 2);
    const backWallMesh = new THREE.Mesh(backWallGeom, wallMaterial);
    backWallMesh.position.set(0, 10, -100);
    backWallMesh.castShadow = true;
    backWallMesh.receiveShadow = true;
    this.scene.add(backWallMesh);

    const wallShape = new CANNON.Box(new CANNON.Vec3(100, 10, 1));
    const wallBody = new CANNON.Body({ mass: 0 });
    wallBody.addShape(wallShape);
    wallBody.position.set(0, 10, -100);
    this.world.addBody(wallBody);
    
    // Side walls
    const sideWallGeom = new THREE.BoxGeometry(2, 20, 200);
    
    const leftWallMesh = new THREE.Mesh(sideWallGeom, wallMaterial);
    leftWallMesh.position.set(-100, 10, 0);
    leftWallMesh.receiveShadow = true;
    this.scene.add(leftWallMesh);
    
    const leftWallShape = new CANNON.Box(new CANNON.Vec3(1, 10, 100));
    const leftWallBody = new CANNON.Body({ mass: 0 });
    leftWallBody.addShape(leftWallShape);
    leftWallBody.position.set(-100, 10, 0);
    this.world.addBody(leftWallBody);

    const rightWallMesh = new THREE.Mesh(sideWallGeom, wallMaterial);
    rightWallMesh.position.set(100, 10, 0);
    rightWallMesh.receiveShadow = true;
    this.scene.add(rightWallMesh);
    
    const rightWallShape = new CANNON.Box(new CANNON.Vec3(1, 10, 100));
    const rightWallBody = new CANNON.Body({ mass: 0 });
    rightWallBody.addShape(rightWallShape);
    rightWallBody.position.set(100, 10, 0);
    this.world.addBody(rightWallBody);
  }

  createCovers() {
    const coverMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x445566,
      roughness: 0.9
    });

    const createBoxCover = (x, y, z, width, height, depth) => {
      // Graphics
      const geom = new THREE.BoxGeometry(width, height, depth);
      const mesh = new THREE.Mesh(geom, coverMaterial);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Physics
      const shape = new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2));
      const body = new CANNON.Body({ mass: 0 });
      body.addShape(shape);
      body.position.set(x, y, z);
      this.world.addBody(body);
    };

    // Center low cover
    createBoxCover(0, 1.5, -20, 8, 3, 2);
    
    // Left tall pillar
    createBoxCover(-15, 4, -30, 4, 8, 4);
    
    // Right wide cover
    createBoxCover(20, 2.5, -40, 12, 5, 2);
    
    // Far left small block
    createBoxCover(-25, 2, -50, 4, 4, 4);
  }
}
