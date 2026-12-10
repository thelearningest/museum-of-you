"use client"

// Adapted from the walkable museum in Playable Books (MuseumWorld). The exhibit
// puzzles are replaced by the visitor's 6 room objects.
import { useEffect, useImperativeHandle, useRef, type Ref } from "react"
import * as THREE from "three"

import { buildArtifact } from "@/lib/museum3d/artifacts"
import { buildMuseum, ENTRANCE, GALLERIES, MUSEUM_BOUNDS } from "@/lib/museum3d/architecture"
import { MuseumWalker } from "@/lib/museum3d/navigation"
import { STAGE_COLORS, STAGE_LABELS, type Museum } from "@/lib/museum-schema"

export type MuseumWorldHandle = {
  visit(index: number): void
  entrance(): void
  setMove(forward: number, strafe: number): void
}

type Props = {
  museum: Museum
  visited: boolean[]
  onNearby(index: number | null): void
  onAvailability(available: boolean): void
  apiRef?: Ref<MuseumWorldHandle>
}

export default function MuseumWorld(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const runtime = useRef<{ walker: MuseumWalker; setVisited(v: boolean[]): void } | null>(null)
  useEffect(() => {
    latest.current = props
    runtime.current?.setVisited(props.visited)
  }, [props])
  useImperativeHandle(props.apiRef, () => ({
    visit(index) {
      const gallery = GALLERIES[index]
      if (gallery) runtime.current?.walker.setPosition(...gallery.standing, gallery.yaw)
    },
    entrance() {
      runtime.current?.walker.setPosition(ENTRANCE.x, ENTRANCE.z, ENTRANCE.yaw)
    },
    setMove(forward, strafe) {
      runtime.current?.walker.setInput(forward, strafe)
    },
  }), [])

  useEffect(() => {
    const container = host.current
    if (!container) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
    } catch {
      latest.current.onAvailability(false)
      return
    }
    const canvas = renderer.domElement
    canvas.tabIndex = 0
    canvas.setAttribute("aria-label", "Walkable museum. W A S D to move, drag to look.")
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none"
    container.appendChild(canvas)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    const scene = new THREE.Scene()
    scene.background = new THREE.Color("#18262e")
    scene.fog = new THREE.Fog("#18262e", 24, 72)
    scene.add(new THREE.HemisphereLight(0xb6d4e8, 0x45403a, 0.9))
    const sun = new THREE.DirectionalLight(0xc4dce8, 0.75)
    sun.position.set(-8, 18, 4)
    scene.add(sun)
    const camera = new THREE.PerspectiveCamera(62, 1, 0.08, 110)
    camera.position.set(ENTRANCE.x, 1.7, ENTRANCE.z)

    const { museum: data } = latest.current
    const museum = buildMuseum(scene, {
      title: data.title,
      rooms: data.rooms.map((r) => ({ title: r.title, stage: STAGE_LABELS[r.stage] })),
    })

    // A pedestal, a coloured light and the room's object in each gallery.
    const pedestalGeometry = new THREE.BoxGeometry(0.9, 1.1, 0.9)
    const pedestalMaterial = new THREE.MeshStandardMaterial({ color: "#29322d", roughness: 0.8 })
    const artifacts = data.rooms.map((room, index) => {
      const gallery = GALLERIES[index]
      const color = STAGE_COLORS[room.stage]
      const [x, y, z] = gallery.position
      const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial)
      pedestal.position.set(x, y + 0.55, z)
      pedestal.castShadow = pedestal.receiveShadow = true
      scene.add(pedestal)
      const artifact = buildArtifact(room.object, color)
      artifact.root.position.set(x, y + 1.1, z)
      artifact.root.scale.setScalar(0.8)
      artifact.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = true
      })
      scene.add(artifact.root)
      const light = new THREE.PointLight(color, 6, 6, 2)
      light.position.set(x, y + 2.6, z)
      scene.add(light)
      return { ...artifact, pedestal, light }
    })

    const walker = new MuseumWalker(camera, canvas, {
      colliders: museum.colliders,
      bounds: MUSEUM_BOUNDS,
      onInteract: () => {},
    })
    // Open on room 1.
    walker.setPosition(...GALLERIES[0].standing, GALLERIES[0].yaw)
    let nearby: number | null = null

    const setVisited = (visited: boolean[]) =>
      museum.setCompleted(visited.flatMap((done, i) => (done ? [i] : [])))
    setVisited(latest.current.visited)
    runtime.current = { walker, setVisited }

    const resize = () => {
      const { width, height } = container.getBoundingClientRect()
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(height, 1)
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    resize()
    const contextLost = (event: Event) => {
      event.preventDefault()
      latest.current.onAvailability(false)
    }
    canvas.addEventListener("webglcontextlost", contextLost)
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    let previous = performance.now()
    const draw = (now: number) => {
      const delta = (now - previous) / 1000
      walker.update(delta)
      previous = now
      museum.update(delta, camera.position, reducedMotion.matches, document.hidden)
      if (!reducedMotion.matches) {
        artifacts.forEach((a) => (a.root.rotation.y += Math.min(delta, 0.05) * 0.4))
      }
      let next: number | null = null
      let distance = 3.8
      GALLERIES.forEach((gallery) => {
        const side = Math.sign(gallery.position[0])
        const insideGallery =
          camera.position.x * side > 4.35 && Math.abs(camera.position.z - gallery.position[2]) < 2.3
        const d = Math.hypot(camera.position.x - gallery.standing[0], camera.position.z - gallery.standing[1])
        if (insideGallery && d < distance) {
          distance = d
          next = gallery.index
        }
      })
      if (next !== nearby) {
        nearby = next
        latest.current.onNearby(next)
      }
      if (!document.hidden) renderer.render(scene, camera)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    latest.current.onAvailability(true)

    return () => {
      runtime.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      walker.dispose()
      canvas.removeEventListener("webglcontextlost", contextLost)
      artifacts.forEach((a) => {
        a.dispose()
        a.light.dispose()
      })
      pedestalGeometry.dispose()
      pedestalMaterial.dispose()
      museum.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [])

  return <div ref={host} style={{ position: "absolute", inset: 0 }} />
}
