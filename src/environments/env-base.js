import * as THREE from "three";

export function addMesh(parent, geo, mat, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

export function addInstanced(parent, geo, mat, transforms, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, transforms.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < transforms.length; i++) {
    const tr = transforms[i];
    dummy.position.set(...(tr.pos || [0, 0, 0]));
    dummy.rotation.set(...(tr.rot || [0, 0, 0]));
    dummy.scale.set(...(tr.scale || [1, 1, 1]));
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    if (tr.color) im.setColorAt(i, new THREE.Color(tr.color));
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = shadow;
  im.receiveShadow = shadow;
  parent.add(im);
  return im;
}

export function buildVenetianBlinds(parent, w, h, slats = 14, mat) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, 0.03, 0.06);
  const transforms = [];
  for (let i = 0; i < slats; i++) {
    const y = -h / 2 + (i + 0.5) * (h / slats);
    transforms.push({ pos: [0, y, 0], rot: [0.38, 0, 0] });
  }
  addInstanced(g, geo, mat, transforms, true);
  parent.add(g);
  return g;
}

export function buildDeskChair(matFabric, matMetal) {
  const g = new THREE.Group();
  addMesh(g, new THREE.BoxGeometry(0.52, 0.07, 0.50), matFabric, [0, 0.48, 0]);
  addMesh(g, new THREE.BoxGeometry(0.50, 0.56, 0.07), matFabric, [0, 0.78, 0.22], [-0.08, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12), matMetal, [0, 0.24, 0]);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    addMesh(g, new THREE.BoxGeometry(0.04, 0.03, 0.30), matMetal, [Math.sin(ang) * 0.14, 0.04, Math.cos(ang) * 0.14], [0, ang, 0]);
  }
  return g;
}
