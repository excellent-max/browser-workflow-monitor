# 浏览器媒体流程巡检

从中注协继续教育的 ZCode 自动化流程中抽取的两个 JavaScript 模块。一个读取播放器状态，一个根据目录、完成回执和前后两次快照判断发生了什么。

## 什么时候用

- 播放器已经播到下一节，目录还在等上一节的完成回执。需要识别这种状态，避免把播放器拉回去。
- 播放器页面重载后，需要确认观察器还在不在，并决定是否补装。
- 进度从几分钟变回几秒，需要先确认是否切换了片段，再判断同一片段有没有回退。

## 怎么获取

```sh
git clone https://github.com/excellent-max/browser-workflow-monitor.git
cd browser-workflow-monitor
```

也可以直接下载源码包。解压后，用 Node.js 22 或更高版本在项目根目录运行 `node --test`。两个模块都是 JavaScript ES 模块，可在接入代码里直接导入。 [下载 ZIP](https://github.com/excellent-max/browser-workflow-monitor/archive/refs/heads/main.zip)

## 怎么用

从 [`src/observer.mjs`](src/observer.mjs) 导入 `readSnapshot` 和 `installObserver`，从 [`src/monitor.mjs`](src/monitor.mjs) 导入 `inspectPlayback`。

1. 从业务系统拿到按播放顺序排列的片段 ID `catalog` 和已收到完成回执的片段 ID `confirmedIds`。
2. 对当前能访问的 `<video>` 元素执行 `readSnapshot(video, mediaId)`，得到本轮的 `current`。同一片段在各次巡检里使用同一个 ID。
3. 调用 `inspectPlayback({ catalog, confirmedIds, current, previous })`。第一次巡检时把 `previous` 设为 `null`，以后传入上次保存的快照。
4. 如果结果中的 `needsObserver` 为 `true`，调用 `installObserver(video, mediaId)` 补装监听器，再读取一次快照。每轮结束时保存最新快照，供下轮比较。

结果里的 `plannedId` 是目录中第一个待确认的片段。`playbackAhead` 表示播放器已经在播排在它后面的片段。`documentChanged` 表示播放器文档变了。`rollbackSeconds` 只在同一片段回退至少 5 秒时给出回退秒数。

## 接入前先看

- 宿主负责定时检查、保存快照和决定是否导航。课程完成由业务系统的回执确认。
- 手动拖动也可能产生进度回退。排查时结合 `documentChanged`、片段 ID 和前后位置判断原因。
- 请在自有或已获授权的页面使用，接入其他站点前先核对其条款。

## 项目来源

原项目为中国注册会计师协会（中注协，CICPA）行业管理信息系统的「继续教育在线」开发。用户在 ZCode 内置浏览器中登录，宿主定期核对目录计划和播放器状态，页面重载后按需补装脚本，再返回巡检摘要。 [系统入口（cmis.cicpa.org.cn）](https://cmis.cicpa.org.cn/#/main)

中注协行业管理信息系统提供考试报名、注册管理、会员年检和继续教育服务。继续教育相关功能包括在线学习、学时查询与申请、培训班报名。 [中注协官方介绍](https://www.cicpa.org.cn/xxfb/news/202312/t20231218_64585.html) · [系统操作说明](https://www.cicpa.org.cn/xxfb/tzgg/202406/W020240604519543035321.pdf)

**检索关键词**　中注协继续教育、注册会计师继续教育、CICPA CMIS、CICPA continuing education、注协在线学习自动化、网课播放巡检。

## 仓库里有什么

- [`src/observer.mjs`](src/observer.mjs) 监听媒体事件、读取播放快照。
- [`src/monitor.mjs`](src/monitor.mjs) 计算待确认目标并比较前后两次播放快照。
- [`test/monitor.test.mjs`](test/monitor.test.mjs) 覆盖回执滞后、页面更换与进度回退、重复安装观察器。
- [`docs/architecture.md`](docs/architecture.md) 记录原流程的三层架构和开源模块的快照字段。
- [`docs/failure-log.md`](docs/failure-log.md) 整理原项目的故障现象与处理思路。
- [MIT 许可证](LICENSE)
