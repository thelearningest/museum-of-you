import * as THREE from "three"

import type { MuseumObject } from "@/lib/museum-schema"

/** One of the 6 room objects, built from primitives and tinted with the stage colour. */
export function buildArtifact(object: MuseumObject, color: string) {
  const root = new THREE.Group()
  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const mat = (extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.25, ...extra })
    materials.push(m)
    return m
  }
  const main = mat({ emissive: color, emissiveIntensity: 0.18 })
  const dark = mat({ color: "#1d1b26", roughness: 0.7, metalness: 0.1 })
  const glow = mat({ emissive: color, emissiveIntensity: 1.6 })
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    geometries.push(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    root.add(mesh)
    return mesh
  }

  switch (object) {
    case "door": {
      add(new THREE.BoxGeometry(0.14, 1.9, 0.14), main, -0.5, 0.95, 0)
      add(new THREE.BoxGeometry(0.14, 1.9, 0.14), main, 0.5, 0.95, 0)
      add(new THREE.BoxGeometry(1.14, 0.14, 0.14), main, 0, 1.9, 0)
      const panel = add(new THREE.BoxGeometry(0.84, 1.8, 0.06), dark, 0.42, 0.9, 0)
      panel.geometry.translate(-0.42, 0, 0)
      panel.rotation.y = -0.6
      add(new THREE.PlaneGeometry(0.84, 1.8), glow, 0, 0.9, -0.05).rotation.y = Math.PI
      break
    }
    case "lamp": {
      add(new THREE.CylinderGeometry(0.3, 0.36, 0.1, 24), main, 0, 0.05, 0)
      add(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 12), main, 0, 0.7, 0)
      add(new THREE.SphereGeometry(0.32, 24, 16), glow, 0, 1.5, 0)
      break
    }
    case "mountain": {
      add(new THREE.ConeGeometry(0.75, 1.5, 6), main, 0, 0.75, 0)
      add(new THREE.ConeGeometry(0.26, 0.52, 6), mat({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.3 }), 0, 1.25, 0)
      add(new THREE.ConeGeometry(0.45, 0.9, 6), main, 0.6, 0.45, 0.2)
      break
    }
    case "key": {
      const key = new THREE.Group()
      const parts = [
        new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 12, 32), main),
        new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.11, 0.11), main),
        new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), main),
        new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), main),
      ]
      parts[1].position.set(0.72, 0, 0)
      parts[2].position.set(1.02, -0.14, 0)
      parts[3].position.set(0.84, -0.11, 0)
      parts.forEach((p) => {
        geometries.push(p.geometry)
        key.add(p)
      })
      key.position.set(-0.45, 1.1, 0)
      key.rotation.z = 0.5
      root.add(key)
      break
    }
    case "book": {
      const left = add(new THREE.BoxGeometry(0.62, 0.06, 0.86), main, -0.3, 0.75, 0)
      left.rotation.z = 0.35
      const right = add(new THREE.BoxGeometry(0.62, 0.06, 0.86), main, 0.3, 0.75, 0)
      right.rotation.z = -0.35
      add(new THREE.BoxGeometry(0.06, 0.5, 0.06), dark, 0, 0.45, 0)
      add(new THREE.PlaneGeometry(1.0, 0.7), glow, 0, 0.9, 0).rotation.x = -Math.PI / 2
      break
    }
    case "trophy": {
      add(new THREE.BoxGeometry(0.6, 0.16, 0.6), dark, 0, 0.08, 0)
      add(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 12), main, 0, 0.41, 0)
      const cup = new THREE.LatheGeometry(
        [0, 0.12, 0.3, 0.38, 0.4].map((r, i) => new THREE.Vector2(r + 0.02, i * 0.16)),
        32
      )
      add(cup, main, 0, 0.66, 0)
      break
    }
  }

  return {
    root,
    dispose() {
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
    },
  }
}
