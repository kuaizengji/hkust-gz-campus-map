import { architectureNote, plans, profiles } from './data/architecture'
import { useMemo, useRef, useState } from 'react'
import {
  Camera, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ExternalLink, MapPin, Search, X,
} from 'lucide-react'
import { AboutDialog, SourceLink, sponsorUrl } from './AboutDialog'
import { CampusMap } from './map/CampusMap'
import type { CampusMapControls } from './map/CampusMap'
import { buildingModel, categories, filterPlaces, osm, photos, placesById, sources, toLonLat } from './data/campus'
import type { Category, Place } from './data/campus'
import { phaseBuildingsById, statusLabels } from './data/phaseTwo'
import type { CampusScope } from './data/phaseTwo'

import { placeIcon } from './placeIcons'
const categoryKeys = Object.keys(categories) as Category[]
const brandUrl = (file: string) => import.meta.env.BASE_URL + 'brand/' + file
const photoUrl = (src: string) => src.startsWith('https://') ? src : import.meta.env.BASE_URL + 'photos/' + src

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [scope, setScope] = useState<CampusScope>('all')
  const [query, setQuery] = useState('')
  const [context, setContext] = useState(true)
  const info = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const controls = useRef<CampusMapControls>(null)
  const selected = selectedId ? placesById.get(selectedId) : undefined
  const results = useMemo(() => filterPlaces(query, category, scope), [query, category, scope])
  const filtered = Boolean(query.trim() || category !== 'all')

  function select(id: string, focus = false) {
    setSelectedId(id)
    if (id === 'metro') setContext(true)
    if (focus) controls.current?.focus(id)
  }

  return (
    <div className="atlas-app">
      <header className="site-header">
        <div className="site-identity">
          <a className="brand" href={sources.school} target="_blank" rel="noreferrer" aria-label="香港科技大学（广州）官网">
            <img className="brand-lockup" src={brandUrl('hkust-gz-zh-white.png')} alt="香港科技大学（广州）" width="764" height="106" />
            <span className="brand-compact">
              <img src={brandUrl('hkust-gz-emblem.png')} alt="" width="192" height="192" />
              <span>港科大（广州）</span>
            </span>
          </a>
          <button className="map-home" type="button" aria-label="重置校园地图" onClick={() => {
            setQuery('')
            setCategory('all')
            setScope('all')
            controls.current?.reset()
          }}>3D 校园地图</button>
        </div>
        <div className="header-actions">
          <a className="header-photo" href={sources.aerial} target="_blank" rel="noreferrer" aria-label="打开校方校园航拍">
            <Camera size={18} aria-hidden="true" /><span>校方实景</span><ExternalLink className="header-external" size={13} aria-hidden="true" />
          </a>
          <button className="header-info" type="button" onClick={() => info.current?.showModal()} aria-haspopup="dialog">
            <CircleHelp size={18} aria-hidden="true" /><span>关于地图</span>
          </button>
        </div>
      </header>

      <main className="atlas-layout">
        <aside className="atlas-sidebar" aria-label="地点索引">
          {selected ? (
            <PlaceDetail
              key={selected.id}
              place={selected}
              onBack={() => setSelectedId(null)}
              onFocus={() => controls.current?.focus(selected.id)}
            />
          ) : (
            <>
              <div className="sidebar-top">
                <h1>探索校园</h1>
                <p className="sidebar-location"><MapPin size={13} aria-hidden="true" /> 广州南沙 · 笃学路 1 号</p>
                <form className="site-search" role="search" onSubmit={(event) => {
                  event.preventDefault()
                  if (results[0]) select(results[0].id, true)
                }}>
                  <Search size={18} aria-hidden="true" />
                  <input
                    type="search" aria-label="搜索地点或楼号" ref={search}
                    placeholder="搜索地点或楼号" value={query} onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setQuery('')
                    }}
                  />
                  {query && <button className="clear-search" type="button" aria-label="清空搜索" onClick={() => {
                    setQuery('')
                    search.current?.focus()
                  }}><X size={15} aria-hidden="true" /></button>}
                </form>
                <div className="filters" role="group" aria-label="地点类别">
                  <button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>全部</button>
                  {categoryKeys.map((key) => (
                    <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>
                      {categories[key]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sidebar-scroll">
                {!filtered && scope !== 'phase2' && (
                  <a className="campus-photo" href={photos.campus.source} target="_blank" rel="noreferrer" aria-label="查看一期校园航拍原图">
                    <img src={photoUrl(photos.campus.src)} alt={photos.campus.caption} width="900" height="600" />
                    <span><Camera size={15} aria-hidden="true" />一期校园实景<ExternalLink size={12} aria-hidden="true" /></span>
                  </a>
                )}
                <h2 className="list-heading"><span>{filtered ? '符合条件的地点' : '地点索引'}</span><span aria-live="polite">{results.length} 处</span></h2>
                {results.length ? (
                  <ul className="place-list">
                    {results.map((place) => {
                      const Icon = placeIcon(place)
                      return (
                        <li key={place.id}>
                          <button type="button" className={'place-row' + (place.constructionStatus ? ' place-row--status' : '')} onClick={() => select(place.id, true)}>
                            <span className={'place-icon marker-' + place.category}><Icon size={17} aria-hidden="true" /></span>
                            <span className="place-titles">
                              <span className="place-name">{place.name}</span>
                              <span className="place-subtitle">{place.code && !place.constructionStatus ? place.code + ' · ' : ''}{place.en}</span>
                            </span>
                            {place.constructionStatus
                              ? <span className={'place-status status-' + place.constructionStatus}>{statusLabels[place.constructionStatus]}</span>
                              : <ChevronRight size={16} aria-hidden="true" className="row-chevron" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="no-results">没有找到地点。试试「图书馆」或楼号「E1」。</p>
                )}
              </div>
            </>
          )}
        </aside>
        <CampusMap
          mapRef={controls} selected={selected} results={results} filtered={filtered} context={context} scope={scope}
          onScope={(next) => {
            if (next === scope) return
            setScope(next)
            setSelectedId(null)
          }}
          onSelect={select} onReset={() => setSelectedId(null)} onContext={setContext}
        />
      </main>
      <AboutDialog dialogRef={info} />
    </div>
  )
}

function PlaceDetail({ place, onBack, onFocus }: { place: Place; onBack: () => void; onFocus: () => void }) {
  const Icon = placeIcon(place)
  const [photoFailed, setPhotoFailed] = useState(false)
  const { photo, brand } = place
  const [lon, lat] = toLonLat(place.point)
  const phaseBuilding = phaseBuildingsById.get(place.id)
  const footprint = osm.areas.find((area) => area.id === place.geometry?.[0] && area.kind === 'building')
  const group = place.id === 'north-residences'
  const note = footprint && !group ? architectureNote(footprint.id) : undefined
  const drawing = footprint && profiles[footprint.id]?.drawing
  const model = footprint && !group ? buildingModel(footprint) : undefined
  return (
    <div className="place-detail">
      <button type="button" className="detail-back" onClick={onBack}><ChevronLeft size={17} aria-hidden="true" />返回地点索引</button>
      {photo && !photoFailed ? (
        <figure className={photo.contain ? "detail-photo detail-photo--contain" : "detail-photo"}>
          <img src={photoUrl(photo.src)} alt={photo.caption} width="900" height="600"
            referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
          <figcaption><a href={photo.source} target="_blank" rel="noreferrer">{photo.credit} <ExternalLink size={11} aria-hidden="true" /></a></figcaption>
        </figure>
      ) : brand && (
        <a className="detail-brand" href={brand.source} target="_blank" rel="noreferrer" aria-label={brand.name + '标志来源'}>
          <img src={brandUrl(brand.file)} alt={brand.name + '标志'} />
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
      <div className="detail-body">
        <div className="detail-type">
          <span className={'place-icon marker-' + place.category}><Icon size={19} aria-hidden="true" /></span>
          <span>{phaseBuilding ? '二期 · ' : ''}{categories[place.category]}{place.code && !phaseBuilding ? ' · ' + place.code : ''}</span>
          {phaseBuilding && <span className={'place-status status-' + phaseBuilding.status}>{statusLabels[phaseBuilding.status]}</span>}
        </div>
        <h1>{place.name}</h1>
        <p className="detail-english">{place.en}</p>
        <p className="detail-description">{place.description}</p>
        <button type="button" className="focus-button" onClick={onFocus}><MapPin size={17} aria-hidden="true" />在地图上查看</button>
        <details className="detail-source">
          <summary>位置与资料<ChevronDown size={16} aria-hidden="true" /></summary>
          <p className="coordinates">{lat.toFixed(5)}° N, {lon.toFixed(5)}° E</p>
          {(place.approximate || place.category === 'dining' || place.icon === 'elevator') && (
            <p className="model-height">地图以所在楼栋或入口为参考，楼内点位为示意。</p>
          )}
          {model && <p className="model-height">模型高度 {Number(model.height.toFixed(2))} m · {model.heightSource}</p>}
          {note && <p className="model-height">{note}</p>}
          {note && drawing && drawing !== 'master' && <SourceLink title="楼栋规划资料" href={plans[drawing]} />}
          {group && <><SourceLink title="北区 NN-1、2、3 规划核实图" href={plans.nn123} />
            <SourceLink title="北区 NN-6、9 规划核实图" href={plans.nn69} /></>}
          {(group || note) && <SourceLink title="总平面图与建筑限高" href={plans.master} />}
          {phaseBuilding?.height && <p className="model-height">模型高度 {phaseBuilding.height} m · 校方公布</p>}
          <SourceLink title="地点资料" href={place.source} />
          {place.references?.map(({ title, href }) => <SourceLink key={href} title={title} href={href} />)}
          {place.id === 'phase2-c11' && <>
            <p className="model-height">外立面参照 2026 年 7 月工程实拍，柱距、窗格与屋面为估算。</p>
            <SourceLink title="校方楼层与高度资料" href="https://www.hkust-gz.edu.cn/zh/?p=13873%2F%2F" />
            <SourceLink title="南方+ 施工实景" href="https://static.nfnews.com/content/202607/31/c12681123.html" />
          </>}
          {phaseBuilding?.permit && <SourceLink title="建设工程规划许可证附图" href={phaseBuilding.permit} />}
          {place.geometry?.[0] && (
            <SourceLink title="OpenStreetMap 轮廓" href={'https://www.openstreetmap.org/' +
              (place.geometry[0].startsWith('r') ? 'relation/' : 'way/') + place.geometry[0].slice(1)} />
          )}
        </details>
        <a className="detail-sponsor" href={sponsorUrl} target="_blank" rel="noreferrer">
          用快增绩，再也不用记笔记 <ExternalLink size={12} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
