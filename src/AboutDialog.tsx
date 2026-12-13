import { useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { ArrowUpRight, CircleDot, ExternalLink, GitFork, GitPullRequest, Star, X } from 'lucide-react'
import { osm, sources } from './data/campus'
import { phaseTwo } from './data/phaseTwo'

export const sponsorUrl = 'https://www.kuaizengji.com/'
const projectRepo = 'https://github.com/kuaizengji/hkust-gz-campus-map'
const sponsorLogo = import.meta.env.BASE_URL + 'brand/kuaizengji.svg'

const authorGroups = [
  {
    role: '第一作者',
    people: [
      {
        name: '郭骐畅', school: '香港科技大学（广州）', major: "人工智能 '30",
        repositories: 'https://github.com/Guoqichang?tab=repositories',
      },
    ],
  },
  {
    role: '协作者',
    people: [
      {
        name: '徐赫铖', school: '北师香港浸会大学', major: "计算机科学与技术 '29",
        repositories: 'https://github.com/NemoArce2007?tab=repositories',
      },
      {
        name: '尚逸哲', school: '香港科技大学（广州）', major: "人工智能 '30",
        repositories: 'https://github.com/3365384362-cmd?tab=repositories',
      },
    ],
  },
]

const sourceLinks = [
  ['校方校园平面图', sources.plan],
  ['校方 VR 入口', sources.vr],
  ['校方校园实景报道', sources.press],
  ['校方 1 号门航拍', sources.aerial],
  ['校方品牌视觉规范', sources.brand],
  ['校方通行、餐饮及停车指引图', sources.gateGuide],
  ['校方餐厅介绍', sources.dining],
  ['校方到校交通指引', sources.travel],
  ['KPF 校园与建筑资料', sources.kpf],
  ['OpenStreetMap · Way ' + osm.source.campusWay, sources.osm],
  ['Mapcarta 校址参考', sources.mapcarta],
  ['规划局二期批后总平面图', phaseTwo.plan],
  ['南沙区二期工程资料', sources.phaseTwo],
  ['北师大二附中校园地图 · 交互参考', sources.reference],
]

const tabs = [
  { id: 'project', label: '项目与作者' },
  { id: 'sources', label: '资料来源' },
] as const

export function AboutDialog({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('project')
  const tabList = useRef<HTMLDivElement>(null)

  function handleTabs(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((item) => item.id === tab)
    const last = tabs.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowLeft': next = index === 0 ? last : index - 1; break
      case 'ArrowRight': next = index === last ? 0 : index + 1; break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }
    event.preventDefault()
    setTab(tabs[next].id)
    tabList.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <dialog className="about-dialog" ref={dialogRef} aria-labelledby="about-title" onClose={() => setTab('project')} onClick={(event) => {
      if (event.target === event.currentTarget) event.currentTarget.close()
    }}>
      <div className="about-inner">
        <div className="about-heading">
          <h2 id="about-title">关于校园地图</h2>
          <button type="button" className="icon-button" aria-label="关闭关于校园地图" onClick={() => dialogRef.current?.close()}>
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <div className="about-tabs" ref={tabList} role="tablist" aria-label="关于校园地图" onKeyDown={handleTabs}>
          {tabs.map((item) => (
            <button type="button" key={item.id} id={'about-tab-' + item.id} role="tab" aria-selected={tab === item.id}
              aria-controls={'about-panel-' + item.id} tabIndex={tab === item.id ? 0 : -1} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </div>

        <section className="about-panel" id="about-panel-project" role="tabpanel" aria-labelledby="about-tab-project" hidden={tab !== 'project'}>
          <h3>关于作者</h3>
          {authorGroups.map((group) => (
            <div className="about-author-group" key={group.role}>
              <h4 className="author-role">{group.role}</h4>
              <ul className="about-authors" aria-label={group.role}>
                {group.people.map((author) => (
                  <li key={author.name} className="about-author">
                    <p className="author-name">{author.name}</p>
                    <p className="author-affiliation"><span>{author.school}</span><span>{author.major}</span></p>
                    <a className="about-inline-link" href={author.repositories} target="_blank" rel="noreferrer"
                      aria-label={author.name + '的 GitHub 仓库'} title="GitHub 仓库">
                      <span>GitHub 仓库</span> <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <h3>赞助商</h3>
          <div className="about-sponsor">
            <a href={sponsorUrl} target="_blank" rel="noreferrer" aria-label="快增绩官网">
              <img src={sponsorLogo} alt="" width="127" height="35" />
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <p>专为中外合办学生的 AI 学习神器，上课再也不用记笔记，复习再也不用担心压不中题，论文阅读再也不用担心读不明白</p>
          </div>

          <h3>开源仓库</h3>
          <a className="about-repo" href={projectRepo} target="_blank" rel="noreferrer">
            <GitFork size={18} aria-hidden="true" /><span>kuaizengji/hkust-gz-campus-map</span><ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <p className="about-contribute">欢迎补充校园资料、纠正点位和参与代码改进。</p>
          <div className="about-actions">
            <a href={projectRepo + '/issues/new'} target="_blank" rel="noreferrer"><CircleDot size={15} aria-hidden="true" />提 Issue</a>
            <a href={projectRepo + '/compare'} target="_blank" rel="noreferrer"><GitPullRequest size={15} aria-hidden="true" />提交 PR</a>
            <a href={projectRepo} target="_blank" rel="noreferrer"><Star size={15} aria-hidden="true" />点 Star</a>
          </div>
        </section>

        <section className="about-panel" id="about-panel-sources" role="tabpanel" aria-labelledby="about-tab-sources" hidden={tab !== 'sources'}>
          <p>这是香港科技大学（广州）的独立校园导览。一期建筑与二期 C-11 参照 OSM、规划图及公开实景建模。二期轮廓按公示图配准，位置为示意。</p>
          <p>楼栋详情列出可核对的层数和规划限高。未公布的实际楼高、立面分格、园路及植被按实景估算。</p>
          <p>C-11 已完工，南沙区于 2026 年 12 月 4 日公布。其余楼栋与组团按二期工程整体标为在建。已核对的单体进度随地点展示。</p>
          <div className="about-links">
            {sourceLinks.map(([title, href]) => <SourceLink key={href} title={title} href={href} />)}
          </div>
          <p className="about-credit">
            地理数据 © OpenStreetMap 贡献者 · <a href={sources.license} target="_blank" rel="noreferrer">ODbL</a> · 快照 {osm.source.date}<br />
            校园照片 © Tim Wu · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · 已缩放和转码<br />
            校名标志与校徽来源于香港科技大学（广州）官网
          </p>
        </section>
      </div>
    </dialog>
  )
}

export function SourceLink({ title, href }: { title: string; href: string }) {
  return <a className="source-link" href={href} target="_blank" rel="noreferrer"><span>{title}</span><ExternalLink size={14} aria-hidden="true" /></a>
}
