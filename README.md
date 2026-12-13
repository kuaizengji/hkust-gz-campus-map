<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/hkust-gz-zh-white.png">
    <img src=".github/assets/hkust-gz-lockup.png" alt="香港科技大学（广州）校方标志" width="440" />
  </picture>
</p>
<h1 align="center">香港科技大学（广州）3D 校园地图</h1>
<p align="center"><a href="https://hkustgz.kuaizengji.com/">打开校园地图</a></p>

这是香港科技大学（广州）的**开源网页交互式 3D 校园地图**。用电脑浏览器打开即可浏览校园、搜索地点和查看楼栋，无需打开「科大Go」或登录校园账号。校内师生、来校交流的师生和其他访客都可以用它查找校园地点。

地图覆盖广州南沙笃学路 1 号校区，包含一期三维模型与二期建设图层。建筑在 Blender 中建模，以压缩 GLB 交给 Three.js / WebGL 渲染。网页使用 React、TypeScript 和 Vite。浏览地图和构建网站都无需安装 Blender。

## 本地运行

需要 Node.js 22.12 或更新的兼容版本。在此项目目录运行以下命令。

~~~sh
npm ci
npm run dev
~~~

~~~sh
npm run build
npm run preview
~~~

构建会执行 TypeScript 检查，并将静态网站写入 `dist/`。

## 浏览地图

- 3D 视图支持左键旋转、右键平移和滚轮缩放。触屏可单指旋转、双指缩放和平移。俯视模式采用正北朝上。
- 点击建筑、地标或地点索引查看详情。索引可以按类别、楼号、中英文名称和别称查找。
- 可以切换全校、一期和二期范围。图层可控制地点标注、OSM 校园边界和周边道路与建筑。无 WebGL 的设备可使用平面图和地点索引。
- 餐饮点显示楼栋、楼层和可核实的校方实拍。地点索引可查找师生服务、门诊部、两侧常规公交站台和地下停车场。
- 校方 VR 通过外链打开。照片旁的署名链接可查看原图。

## 作者

### 第一作者

- 郭骐畅，香港科技大学（广州），人工智能 '30。[GitHub 仓库](https://github.com/Guoqichang?tab=repositories)

### 协作者

- 徐赫铖，北师香港浸会大学，计算机科学与技术 '29。[GitHub 仓库](https://github.com/NemoArce2007?tab=repositories)
- 尚逸哲，香港科技大学（广州），人工智能 '30。[GitHub 仓库](https://github.com/3365384362-cmd?tab=repositories)

## 赞助商

<table>
  <tr>
    <td align="center" valign="middle" width="165">
      <a href="https://www.kuaizengji.com/">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset=".github/assets/kuaizengji-white.svg">
          <img src="public/brand/kuaizengji.svg" alt="快增绩" width="120" />
        </picture>
      </a>
    </td>
    <td valign="middle">
      感谢<strong>快增绩</strong>为本项目提供域名与代码托管支持。<br />
      专为中外合办学生的 AI 学习神器，上课再也不用记笔记，复习再也不用担心压不中题，论文阅读再也不用担心读不明白。<a href="https://www.kuaizengji.com/">访问快增绩</a>
    </td>
  </tr>
</table>

## 参与贡献

欢迎补充校园实拍、标牌与楼层信息，纠正点位和出入口，或提交代码改进。附上楼栋、拍摄方向和资料日期有助于核对点位。[提 Issue](https://github.com/kuaizengji/hkust-gz-campus-map/issues/new) · [提交 PR](https://github.com/kuaizengji/hkust-gz-campus-map/pulls) · [点 Star](https://github.com/kuaizengji/hkust-gz-campus-map)

## 数据来源

| 来源 | 用途 |
| --- | --- |
| [OpenStreetMap Way 894157108](https://www.openstreetmap.org/way/894157108) | 校园边界、楼体轮廓、道路、水面、场地和已有高度标签。 |
| [Mapcarta](https://mapcarta.com/W894157108) | 校名及地址核对。 |
| [高德 1 号门](https://www.amap.com/place/B0J6BMNZ3N) · [高德港科大公交站](https://www.amap.com/place/BV09037935) | 核对校门和公交站的相对位置及公交线路。双侧站台坐标来自 OSM。 |
| [一站式师生服务中心](https://www.hkust-gz.edu.cn/zh/campus-life/one-stop-service-center/?variant=zh-cn) · [门诊部就诊指引](https://onestopservice.hkust-gz.edu.cn/zh/2023/10/20/香港科技大学（广州）门诊部就医指引/) | 5C 一楼和 1A 栋北侧的服务点位。 |
| [校方打印机分布图](https://itdid.hkust-gz.edu.cn/cn/detail-436) | 图书馆二至四楼的公共打印点和南区门诊部的相对位置。 |
| [校方一期校园平面图](https://nso.hkust-gz.edu.cn/campus-map) | 教学楼号、体育场馆、南区宿舍和主入口。 |
| [校方会议导览图](https://cogi.hkust-gz.edu.cn/public/static/picture/school_map.png) · [演讲厅 C 楼层指引](https://cogi.hkust-gz.edu.cn/public/static/picture/school_map1.png) · [研究生院寄件指引](https://fytgs.hkust-gz.edu.cn/admissions/after-getting-an-offer/submitting-official-documents) | 4 号门、演讲厅 C 二楼和菜鸟驿站（6A 栋 118 铺）。 |
| [校方楼栋编号图](https://hse.hkust-gz.edu.cn/wp-content/uploads/2024/01/香港科技大学（广州）火灾专项应急预案.pdf#page=12) · [本科开放日指引](https://dsa.hkust-gz.edu.cn/zh/blog/2025/09/23/information-day-for-ug-admissions-2026/) | 演讲厅 A（C4）和 B（C5）及二楼走廊。 |
| [校方建筑实景报道](https://www.hkust-gz.edu.cn/zh/2023/07/08/%E6%B8%AF%E7%A7%91%E5%A4%A7%EF%BC%88%E5%B9%BF%E5%B7%9E%EF%BC%89%E6%A0%A1%E5%9B%AD%E9%A1%B9%E7%9B%AE%E5%B1%A1%E8%8E%B7%E5%A4%A7%E5%A5%96%EF%BC%81/?variant=zh-cn) · [校方校园设计](https://www.hkust-gz.edu.cn/zh/about/campus-design/?variant=zh-cn) · [KPF](https://www.kpf.com/project/hkustgz) | 红鸟广场、半环形行政楼、活动中心绿化屋面和建筑立面参考。 |
| [KPF 图书馆项目](https://www.kpf.com/project/hkust-gz-library) | 图书馆跨越中央水道的空间关系。 |
| [北师大二附中校园地图](https://shsbnu.yu3jia.top/) | 地点索引及地图交互参考。 |
| [校方 2026 创科嘉年华校园指引图](https://innotech.hkust-gz.edu.cn/m/innotech/guide/year_id/7.html) · [校方餐厅介绍](https://www.hkust-gz.edu.cn/zh/campus-life/facilities-services/restaurant/) | 1、2 号门、餐饮及商铺、地下停车场入口及电梯的点位。 |

二期采用广州市规划和自然资源局 2026 年 4 月批后总平面图，结合一期公示的预留发展用地和环评平面布局。以红鸟日晷配准，并用 OSM 的图书馆、田径场、体育馆与宿舍交叉核对。地图绘出 13 处二期楼栋与组团，地块边界及规划轮廓为示意。C-11 高约 28.5 米，南沙区于 2026 年 12 月 4 日确认完工。其余楼栋按项目整体进度标为在建。[二期批后公示](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/2025/content/post_10768506.html) · [南沙区工程进度](https://www.gzns.gov.cn/gzjg/fdjg/cyyqkfjsglj/gzdt/content/post_11136929.html)

页眉和地图水印使用香港科技大学（广州）官网原版标志和校徽。界面采用视觉规范的标准蓝 #003366、金 #996600 和黄 #CC9900。[校方视觉规范第 54 页](https://geco.hkust.edu.hk/files/HKUST_Brand_guideline.pdf#page=54) · [港科大（广州）官网](https://www.hkust-gz.edu.cn/zh/?variant=zh-cn)

1 号门参照校方航拍和实景建模。从笃学路面向红鸟广场，校名石靠近入口内侧，旗台在其左侧、靠笃学路一侧，尺寸和坐标由照片估算。3、5、7 号门取自 OSM 的带编号入口。餐饮、停车入口和电梯的位置按校方指引图和建筑轮廓定位，室内点位为示意。[校方 1 号门航拍](https://material.hkust-gz.edu.cn/wp-content/uploads/2026/01/Aerial-view-of-the-campus-6-scaled.jpg) · [校方主入口实景](https://www.hkust-gz.edu.cn/zh/2022/07/10/%E5%80%AA%E6%98%8E%E9%80%89%E6%A0%A1%E9%95%BF%E8%B0%83%E7%A0%94%E6%A0%A1%E5%9B%AD%E5%BB%BA%E8%AE%BE%E7%8E%B0%E5%9C%BA/) · [校方旗台实景](https://www.hkust-gz.edu.cn/zh/2023/10/03/%E8%BF%99%E4%BA%9B%E7%85%A7%E7%89%87%EF%BC%8C%E8%97%8F%E7%9D%80%E6%B8%AF%E7%A7%91%E5%B9%BF%E6%97%B6%E5%85%89%E7%9A%84%E5%9B%9E%E5%BF%86/?variant=zh-cn)

创科嘉年华指引图所列校内接驳按活动安排。地图标出笃学路两侧的常规公交站台，日常到校交通见校方指引。[校方校园地图与周边交通](https://studyathkustgz.hkust-gz.edu.cn/detail-819)

### 三维模型精度

- [C1 行政楼](https://www.kpf.com/project/hkust-gz-administration-building)的架空门洞、退台，红鸟日晷和环形水池参照主入口航拍与广场实拍建模。[图书馆](https://www.kpf.com/project/hkust-gz-library)的跨河拱、椭圆窗及遮阳片沿楼体轮廓布置。
- [学术核心区](https://www.kpf.com/project/hkust-gz-academic-and-research-hub)的连廊、屋顶花园和[学生活动中心](https://www.kpf.com/project/hkust-gz-university-activity-center)的斜屋面参照[校方实景](https://www.hkust-gz.edu.cn/zh/2023/08/10/港科大（广州）校园项目获国际建筑大奖！/?variant=zh-cn)及设计方资料估算。连廊表达建筑之间的空间关系，具体通行情况以现场为准。
- [校方体育设施资料](https://www.hkust-gz.edu.cn/zh/campus-life/facilities-services/sports-facilities/)给出体育馆高 15.85 米、田径场弯道内半径 36.5 米、直道长 84.39 米、分道宽 1.22 米和 105 × 68 米足球场。体育馆屋顶和看台参照[设计方资料](https://www.kpf.com/project/hkust-gz-athletic-village)与实拍简化。
- [C7 规划核实意见书](https://ghzyj.gz.gov.cn/attachment/7/7545/7545463/9463935.pdf#page=1)列明地上六层。外立面按公开照片中的五排连续窗带建模，未按层数推断室内布局。[C1 公布图](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_7601199.html)与[西侧科研楼规划许可](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gcghxkz/content/mpost_7672968.html)用于核对层数。
- [规划总图](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/2025/content/post_10768506.html)包含一期楼栋各翼段的层数和限高。1B 和 3 栋沿用 OSM 的分段轮廓，楼层根据总图调整。北区另核对了 [NN-1、2、3](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_9487731.html) 和 [NN-6、9](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_9487207.html) 的规划核实图。
- [C-11 校方报道](https://www.hkust-gz.edu.cn/zh/?p=13873%2F%2F)公布地上五层、高 28.5 米。弧形平面来自[规划公布图](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_10316211.html)与总图。外立面参考[南方+ 2026 年 7 月工程实拍](https://static.nfnews.com/content/202607/31/c12681123.html)。[信息时报的航拍](https://xxsb.gz-cmc.com/pages/2025/12/23/a09691f63fd34a368865ab84156c56fa.html)可见体育馆椭圆屋顶的两组校名。
- OSM 快照中有四条服务支路及球场东侧车道的一段与已完工的 C-11 重叠。地图只在端点落入 C-11 轮廓时隐藏相应路段，保留原始数据。楼前铺装和草地参考工程照片示意。
- 图中 H≤ 表示规划限高。仅有层数和限高的建筑按实景比例估算主体屋面高度，详情中注明估算及资料出处。立面分格、退台边界、屋顶设备、园路、树木和近似水平地面均为示意。地图不提供室内实测模型或无障碍通行判断。

### 编辑和导出 Blender 模型

仓库中的 `src/models/campus.glb` 是网页使用的建筑文件。首次打开先显示轻量模型，加载完成后原位替换楼体。加载失败时保留轻量模型。地形、水系、植被、道路、校名石及部分文字由网页绘制，独立于建筑 GLB。二期在建组团保留平面轮廓。

**从资料重建**时使用 Blender 4.5 LTS，在项目根目录执行 `npm ci` 后运行以下命令。脚本可找到 Windows 常见的 Blender 安装目录，也可以用环境变量 `BLENDER_BIN` 指定可执行文件。

~~~sh
npm run model:build
npm run build
~~~

`model:build` 会重新生成 `build/blender/HKUST-GZ.blend` 和网页 GLB。请先把手工编辑过的工程另存为其他文件。要让本地工程也包含地图的地面和树木，先运行 `npm run dev`，然后用已安装 Playwright 和 Chrome 的 Python 环境在另一终端执行以下命令。端口以 Vite 的实际输出为准。

~~~sh
python scripts/blender/export_site.py http://127.0.0.1:5173
npm run model:build
~~~

`build/blender/site.glb` 是本地景观快照，修改园路或植被后需要重新导出。工程按建筑组团分集合，`08` 为可选景观，`09` 为默认隐藏的在建轮廓。场景采用米制，Blender 的 X 向东、Y 向北、Z 向上。七台相机可用于查看入口、图书馆、C-11 和全景。

**手动精修后**保留网格的 `assetId`、`closeUp` 自定义属性、材质与坐标原点，保持建筑网格位于场景顶层。使用下列命令直接导出编辑后的建筑，避免覆盖工程。导出器会校验建筑编号和顶点，网站依据编号关联原有地点、点选和近景细节。无需在 Vercel 安装 Blender。

~~~sh
npm run model:export -- "path/to/edited.blend"
npm run build
~~~

在本地启动 `npm run preview` 后，运行 `python scripts/blender/check_map.py http://127.0.0.1:4173/` 可以检查桌面和手机尺寸下的模型加载、C7 和 C-11 详情，以及 GLB 请求失败和 WebGL 不可用时的后备视图。该检查使用 Python Playwright 和 Chrome。

`src/data/architecture.ts` 记录楼层、限高、建模高度和资料来源。`scripts/blender/landmarks.py` 包含中轴建筑和 C-11，`precincts.py` 包含科研楼、宿舍及体育区。更新 OSM 快照或二期建设状态后，请核对编号和分翼，再生成 GLB。

## 更新 OSM 快照

~~~sh
npm run data:osm
npm run data:osm -- path/to/map.json 2026-12-10
~~~

第一条命令从 OSM API 抓取校园边界和周边范围。第二条读取已取得的 OSM API JSON，日期应使用下载日期。导入脚本保留要素编号，将 WGS84 经纬度换算为局部米制坐标（X 向东，Z 向南）。地点索引位于 `src/data/campus.ts`。更新快照后应核对地点与轮廓之间的对应关系。

## 许可与素材署名

项目代码依 [MIT 许可证](LICENSE) 开源。校方标志、校徽和快增绩、华润万家的品牌标志归各自权利人所有。餐厅实拍由校方媒体站提供。香港特别行政区区旗图样来自 Wikimedia Commons，场景使用其 PNG 转码。[区旗原文件与来源](https://commons.wikimedia.org/wiki/File:Flag_of_Hong_Kong.svg)

地理数据 © OpenStreetMap 贡献者，按 [ODbL 1.0](https://www.openstreetmap.org/copyright) 使用。本版快照日期为 2026-12-10。

校园实景照片由 Tim Wu 拍摄，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可。应用中的 WebP 为缩放和转码版本。原图见[一期航拍](https://commons.wikimedia.org/wiki/File:Aerial_View_of_Phase_I,_HKUST(GZ)_20220827.jpg)、[红鸟日晷](https://commons.wikimedia.org/wiki/File:Red_Bird_Sundial,_HKUST(GZ)_20220827.jpg)、[行政大楼](https://commons.wikimedia.org/wiki/File:C-1_Administration_Building,_HKUST(GZ)_20220827.jpg)及[主入口](https://commons.wikimedia.org/wiki/File:Main_Entrance,_HKUST(GZ)_20220827.jpg)。

## 致谢

感谢香港科技大学（广州）DSA 实验室及实验室负责人 **李佳 副教授**。

感谢香港科技大学（广州）创业协会及会长 **倪佳哲学长**、前会长 **张文博学长**。

感谢**北京快增绩科技有限公司**。
