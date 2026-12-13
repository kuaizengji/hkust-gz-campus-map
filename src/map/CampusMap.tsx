import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Box, CircleHelp, Crosshair, Layers3, Minus, Navigation, Plus } from 'lucide-react'
import {
  areaCenter, campusBuildings, inside, osm, visibleLines, placeByGeometry, places, placesById, surroundingBuildings,
} from '../data/campus'
import type { LayerOptions, Place, Ring, ViewMode } from '../data/campus'
import { phaseColors, phaseTwo, scopes, statusLabels } from '../data/phaseTwo'
import type { CampusScope } from '../data/phaseTwo'
import type { MapFrame, Viewer } from './viewer'
import { placeIcon } from '../placeIcons'

export type CampusMapControls = { focus: (id: string) => void; reset: () => void }
type Props = {
  mapRef: RefObject<CampusMapControls | null>
  selected: Place | undefined
  scope: CampusScope
  onScope: (scope: CampusScope) => void
  results: Place[]
  filtered: boolean
  context: boolean
  onSelect: (id: string) => void
  onReset: () => void
  onContext: (visible: boolean) => void
}
const baseLayers = { labels: true, boundary: false }
const mobile = () => window.matchMedia('(max-width: 790px)').matches

export function CampusMap(props: Props) {
  const map = useRef<HTMLDivElement>(null)
  const mount = useRef<HTMLDivElement>(null)
  const fallback = useRef<HTMLCanvasElement>(null)
  const view = useRef<Viewer | null>(null)
  const compass = useRef<HTMLSpanElement>(null)
  const scale = useRef<HTMLDivElement>(null)
  const scaleValue = useRef<HTMLSpanElement>(null)
  const markerRefs = useRef(new Map<string, HTMLButtonElement>())
  const lastFrame = useRef<MapFrame | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [mode, setMode] = useState<ViewMode>('3d')
  const [options, setOptions] = useState(baseLayers)
  const [fallbackZoom, setFallbackZoom] = useState(1)
  const { selected, results, filtered, context, scope } = props
  const layers: LayerOptions = { ...options, context }
  const current = useRef({ props, layers, mode })
  current.current = { props, layers, mode }

  function showFrame(frame: MapFrame) {
    lastFrame.current = frame
    const { labels, context } = current.current.layers
    const { selected, results, filtered, scope } = current.current.props
    const eligible = new Set(results.map(({ id }) => id))
    const viewport = map.current
    const boxes: [number, number, number, number][] = []
    if (!viewport) return
    const height = viewport.clientHeight
    const width = viewport.clientWidth
    const shown: string[] = []
    const rank = (id: string) => id === selected?.id ? 2 : id === 'phase2-c11' ? 1 : 0
    // Keep markers clear of .map-navigation, including its bottom inset and an 8px gap.
    const reserved: [number, number, number, number] = [width - 64, height - (mobile() ? 234 : 250), width, height]
    const candidates = [...frame.labels].sort((a, b) => rank(b.id) - rank(a.id))
    if (labels || selected) {
      for (const label of candidates) {
        const entry = placesById.get(label.id)
        const marker = markerRefs.current.get(label.id)
        if (!entry || !marker || !label.inView) continue
        const active = selected?.id === entry.id
        if (!context && entry.id === 'metro' && !active) continue
        const near = frame.zoom > 1.9
        const compactOverview = [
          'red-bird', 'library', 'sports-hall', 'south-residences', 'north-residences',
          'phase2-c11', 'phase2-c10', 'phase2-nn-21-28',
        ].includes(entry.id) || scope === 'phase2'
        if (!active && (!labels || !eligible.has(entry.id) || (!filtered && !near && !(entry.overview && (!mobile() || compactOverview))))) continue
        const x = label.x
        const y = label.y
        const half = marker.offsetWidth / 2 + 5
        const box: [number, number, number, number] = [x - half, y - 42, x + half, y + 4]
        if (box[0] < 10 || box[2] > width - 10 || box[1] < 72 || box[3] > height - 47) continue
        if ([reserved, ...boxes].some(([l, t, r, b]) => box[2] > l && box[0] < r && box[3] > t && box[1] < b)) continue
        boxes.push(box)
        shown.push(entry.id)
        marker.style.left = x + 'px'
        marker.style.top = y + 'px'
      }
    }
    const visible = new Set(shown)
    for (const [id, element] of markerRefs.current) {
      const shown = visible.has(id)
      element.classList.toggle('is-visible', shown)
      element.tabIndex = shown ? 0 : -1
      if (shown) element.removeAttribute('aria-hidden')
      else element.setAttribute('aria-hidden', 'true')
    }
    if (compass.current) compass.current.style.transform = 'rotate(' + frame.azimuth + 'rad)'
    const raw = frame.metersPerPixel * 87
    const power = 10 ** Math.floor(Math.log10(raw))
    const units = [5, 2, 1].find((n) => n * power <= raw) ?? 1
    const meters = power * units
    if (scale.current && scaleValue.current) {
      scale.current.style.width = (meters / frame.metersPerPixel).toFixed(1) + 'px'
      scaleValue.current.textContent = meters + ' m'
    }
  }

  useEffect(() => {
    let disposed = false
    const initialize = async () => {
      try {
        const { createCampusViewer } = await import('./viewer')
        if (disposed || !mount.current) return
        const viewer = createCampusViewer(mount.current, {
          onFrame: showFrame,
          onPick: (id) => current.current.props.onSelect(id),
          onFailure: () => {
            view.current?.destroy()
            view.current = null
            setStatus('fallback')
          },
        }, current.current.props.scope)
        view.current = viewer
        viewer.setView(current.current.mode)
        viewer.setLayers(current.current.layers)
        if (current.current.props.selected) viewer.select(current.current.props.selected.id, true)
        setStatus('ready')
      } catch (error) {
        if (!disposed) {
          console.warn('切换到平面地图', error)
          setStatus('fallback')
        }
      }
    }
    void initialize()
    return () => {
      disposed = true
      view.current?.destroy()
      view.current = null
    }
  }, [])

  useEffect(() => { view.current?.setView(mode) }, [mode])
  useEffect(() => {
    view.current?.setScope(scope)
    setFallbackZoom(1)
  }, [scope])
  useEffect(() => {
    view.current?.setLayers({ ...options, context })
    if (lastFrame.current) showFrame(lastFrame.current)
  }, [options, context, results, filtered, selected])

  useEffect(() => {
    if (status !== 'fallback' || !fallback.current || !map.current) return
    const canvas = fallback.current
    const element = map.current
    const draw = () => drawPlan(canvas, element.clientWidth, element.clientHeight, current.current.layers, selected, fallbackZoom, scope, showFrame)
    const observer = new ResizeObserver(draw)
    observer.observe(element)
    draw()
    const pick = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const hit = lastFrame.current?.labels.find((label) => label.inView
        && Math.hypot(label.x - (event.clientX - rect.left), label.y - (event.clientY - rect.top)) < 9)
      if (hit) current.current.props.onSelect(hit.id)
    }
    canvas.addEventListener('pointerup', pick)
    return () => {
      observer.disconnect()
      canvas.removeEventListener('pointerup', pick)
    }
  }, [status, options, context, selected, fallbackZoom, scope])

  useEffect(() => {
    view.current?.select(selected?.id ?? null, false)
  }, [selected])

  function selectMarker(id: string) {
    view.current?.select(id, true)
    props.onSelect(id)
  }
  function reset() {
    setFallbackZoom(1)
    view.current?.reset()
    props.onReset()
  }
  function zoom(factor: number) {
    if (status === 'fallback') setFallbackZoom((value) => Math.max(0.66, Math.min(value * factor, 4.6)))
    else view.current?.zoom(factor)
  }

  useImperativeHandle(props.mapRef, () => ({
    focus(id) {
      if (mobile() && (map.current?.getBoundingClientRect().top ?? 0) < 0) {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      if (status === 'fallback') setFallbackZoom((value) => Math.max(1.85, value))
      else view.current?.select(id, true)
    },
    reset,
  }))

  return (
    <section
      className="atlas-map" id="campus-map" ref={map} aria-label="校园地图" tabIndex={0}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === '+' || event.key === '=') zoom(1.34)
        else if (event.key === '-') zoom(1 / 1.34)
        else if (event.key === '0') reset()
        else return
        event.preventDefault()
      }}
    >
      <div className="map-mount" ref={mount}>
        {status === 'fallback' && <canvas className="map-canvas" ref={fallback} aria-label="校园平面图" />}
      </div>
      <div className="campus-scopes" role="group" aria-label="校园范围">
        {scopes.map((item) => (
          <button type="button" key={item.id} aria-pressed={scope === item.id} onClick={() => props.onScope(item.id)}>{item.name}</button>
        ))}
      </div>
      <div className="map-tools">
        <div className="view-toggle" role="group" aria-label="地图视图">
          <button type="button" aria-pressed={mode === '3d' && status !== 'fallback'} disabled={status !== 'ready'} onClick={() => setMode('3d')}>
            <Box size={15} aria-hidden="true" /><span>3D</span>
          </button>
          <button type="button" aria-pressed={mode === 'plan' || status === 'fallback'} disabled={status !== 'ready'} onClick={() => setMode('plan')}>
            <span>俯视</span>
          </button>
        </div>
        <details className="layers-popover">
          <summary aria-label="图层" title="图层"><Layers3 size={19} aria-hidden="true" /></summary>
          <div className="layer-options">
            <h2>图层</h2>
            <label><input type="checkbox" checked={options.labels} onChange={(event) => setOptions({ ...options, labels: event.target.checked })} />地点标注</label>
            <label><input type="checkbox" checked={options.boundary} onChange={(event) => setOptions({ ...options, boundary: event.target.checked })} />OSM 校园边界</label>
            <label><input type="checkbox" checked={context} onChange={(event) => props.onContext(event.target.checked)} />周边道路与建筑</label>
          </div>
        </details>
      </div>

      {status === 'loading' && <p className="map-message" role="status">正在加载三维校园</p>}
      {status === 'fallback' && <p className="map-message map-message--compact" role="status">当前设备使用平面视图</p>}

      <img className="campus-watermark" src={import.meta.env.BASE_URL + 'brand/hkust-gz-emblem.png'} alt="" aria-hidden="true" width="192" height="192" />
      <div className="map-markers">
        {places.map((place) => {
          const Icon = placeIcon(place)
          return (
            <button
              key={place.id}
              ref={(node) => {
                if (node) markerRefs.current.set(place.id, node)
                else markerRefs.current.delete(place.id)
              }}
              tabIndex={-1} aria-hidden="true" type="button"
              aria-label={place.name + '，在地图上查看'}
              aria-current={selected?.id === place.id ? 'location' : undefined}
              aria-description={place.constructionStatus ? statusLabels[place.constructionStatus] : undefined}
              className={'map-marker marker-' + place.category + (place.constructionStatus ? ' status-' + place.constructionStatus : '')}
              onClick={() => selectMarker(place.id)}
            >
              <Icon size={13} aria-hidden="true" />
              <span>{place.constructionStatus ? place.code : place.overview || place.category === 'dining' || place.icon ? place.name : place.code ?? place.name}</span>
              {place.constructionStatus && <span className="marker-status">{statusLabels[place.constructionStatus]}</span>}
            </button>
          )
        })}
      </div>

      <div className="map-navigation" role="group" aria-label="地图镜头控制">
        <button type="button" className="north-button" aria-label="转向正北" title="转向正北" disabled={status !== 'ready' || mode === 'plan'} onClick={() => view.current?.north()}>
          <b>北</b><span ref={compass}><Navigation size={19} aria-hidden="true" /></span>
        </button>
        <div className="zoom-buttons">
          <button type="button" aria-label="放大" title="放大" disabled={status === 'loading'} onClick={() => zoom(1.34)}><Plus size={20} aria-hidden="true" /></button>
          <button type="button" aria-label="缩小" title="缩小" disabled={status === 'loading'} onClick={() => zoom(1 / 1.34)}><Minus size={20} aria-hidden="true" /></button>
        </div>
        <button type="button" aria-label="重置视角" title="重置视角" onClick={reset}><Crosshair size={19} aria-hidden="true" /></button>
      </div>

      {scope !== 'phase1' && (
        <div className="phase-legend" aria-label="二期图例">
          <span><i className="legend-boundary" />二期范围</span>
          <span><i className="legend-complete" />已完工</span>
          <span><i className="legend-construction" />在建</span>
        </div>
      )}
      <footer className="map-footer">
        <div className="map-scale" aria-label="地图比例尺"><span ref={scaleValue}>100 m</span><div ref={scale} /></div>
        {status === 'ready' && (
          <span className="map-gestures">
            <CircleHelp size={14} aria-hidden="true" />
            {mode === '3d'
              ? <><span className="desktop-gesture">拖动旋转 · 右键平移 · 滚轮缩放</span><span className="mobile-gesture">拖动旋转 · 双指缩放</span></>
              : <><span className="desktop-gesture">拖动平移 · 滚轮缩放</span><span className="mobile-gesture">拖动平移 · 双指缩放</span></>}
          </span>
        )}
        <a className="map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者</a>
      </footer>
    </section>
  )
}

function drawPlan(canvas: HTMLCanvasElement, width: number, height: number, layers: LayerOptions, selected: Place | undefined, zoom: number, scope: CampusScope, show: (frame: MapFrame) => void) {
  const context = canvas.getContext('2d')
  if (!context || width <= 0 || height <= 0) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = width * dpr
  canvas.height = height * dpr
  context.scale(dpr, dpr)
  context.fillStyle = '#e4e9da'
  context.fillRect(0, 0, width, height)
  const [[left, top], [right, bottom]] = scope === 'phase1' ? [[-440, -490], [545, 535]] : phaseTwo.bounds
  const scale = Math.min(width / ((right - left) * 1.13), height / ((bottom - top) * 1.23)) * zoom
  const center = selected?.point ?? [(left + right) / 2, (top + bottom) / 2]
  const project = ([x, z]: readonly [number, number]) => [width / 2 + (x - center[0]) * scale, height / 2 + (z - center[1]) * scale]
  function path(ring: Ring, closed = false) {
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = project(ring[i])
      if (i === 0) context!.moveTo(x, y)
      else context!.lineTo(x, y)
    }
    if (closed) context!.closePath()
  }
  function fill(rings: readonly Ring[], color: string, stroke?: string) {
    context!.beginPath()
    rings.forEach((ring) => path(ring, true))
    context!.fillStyle = color
    context!.fill('evenodd')
    if (stroke) {
      context!.strokeStyle = stroke
      context!.lineWidth = 0.8
      context!.stroke()
    }
  }
  fill([osm.boundary], '#d9e2c9')
  for (const area of osm.areas.filter(({ kind }) => kind !== 'building')) {
    const color = { water: '#85b7c0', sport: '#a6b88b', green: '#b8c89a', paving: '#efe9d9', building: '' }[area.kind]
    fill(area.rings, color)
  }
  for (const line of visibleLines.filter(({ kind }) => kind === 'road' || kind === 'rail')) {
    if (!layers.context && line.tags.name !== '笃学路' && !line.points.some((p) => inside(p, osm.boundary))) continue
    context.beginPath()
    path(line.points)
    context.lineWidth = Math.max(0.65, (line.tags.highway === 'tertiary' ? 8 : 4) * scale)
    context.strokeStyle = line.kind === 'rail' ? '#a0aaa3' : '#f8f5e9'
    context.stroke()
  }
  for (const area of (layers.context ? [...campusBuildings, ...surroundingBuildings] : campusBuildings)) {
    const active = placeByGeometry.get(area.id)?.id === selected?.id && Boolean(selected)
    fill(area.rings, active ? '#c76552' : '#f7f2e6', active ? '#8e3f30' : '#99a69d')
  }
  if (layers.boundary) {
    context.beginPath()
    path(osm.boundary, true)
    context.strokeStyle = '#567560'
    context.lineWidth = 1.5
    context.setLineDash([5, 4])
    context.stroke()
    context.setLineDash([])
  }
  for (const area of osm.areas.filter(({ id }) => id === 'r19105528')) {
    fill(area.rings, '#bc8168')
    const [cx, cy] = project(areaCenter(area.rings[0]))
    context.fillStyle = '#8a9e74'
    context.fillRect(cx - scale * 19, cy - scale * 16, scale * 38, scale * 32)
  }
  if (scope !== 'phase1') {
    context.save()
    context.setLineDash([5, 3])
    for (const parcel of phaseTwo.ranges) {
      context.globalAlpha = 0.26
      fill(parcel, phaseColors.area)
      context.globalAlpha = 1
      context.beginPath()
      parcel.forEach((ring) => path(ring, true))
      context.strokeStyle = phaseColors.boundary
      context.lineWidth = 1.3
      context.stroke()
    }
    context.restore()
    for (const building of phaseTwo.buildings) {
      const color = building.status === 'complete' ? phaseColors.complete : phaseColors.construction
      for (const footprint of building.footprints) fill(footprint, color, phaseColors.boundary)
    }
  }
  show({
    labels: places.map((place) => {
      const [x, y] = project(place.point)
      return { id: place.id, x, y, inView: x > 0 && y > 0 && x < width && y < height }
    }),
    azimuth: 0, zoom, metersPerPixel: 1 / scale,
  })
}
