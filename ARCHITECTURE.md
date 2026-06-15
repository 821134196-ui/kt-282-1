# 田园物语 - 农场经营游戏 架构说明与扩展指南

## 项目架构
============

### 模块拆分
==========

项目采用模块化 ES Modules (ESM) 模块化架构，核心逻辑严格拆分，禁止将业务逻辑塞进单一入口脚本。

### 目录结构

```
kt-282-1/
├── index.html              # 游戏入口 HTML
├── styles.css              # 全局样式
├── data/                  # 数据驱动配置（全部 JSON）
│   ├── crops.json         # 作物数据
│   ├── items.json         # 道具、加工品、饲料
│   ├── events.json        # 天气/随机事件/节日
│   ├── quests.json        # 每日订单/悬赏任务模板
│   ├── achievements.json  # 成就
│   └── facilities.json  # 建筑/农机/牲畜
└── js/
    ├── main.js          # 应用入口（仅做初始化和路由）
    ├── data.js          # 数据加载器
    ├── grid.js          # 农场网格与地块系统
    ├── crop.js          # 作物渲染与信息
    ├── economy.js         # 经济、市场、钱包
    ├── warehouse.js    # 仓库系统
    ├── shop.js           # 商店买卖
    ├── quests.js         # 任务管理
    ├── events.js         # 时间系统（时间、天气、事件
    ├── facilities.js     # 设施建筑与农机
    ├── livestock.js     # 牲畜
    ├── achievements.js # 成就
    ├── save.js           # 存档系统
    ├── ui.js              # UI 面板与交互
    └── game.js          # 游戏主循环与状态管理
```

## 核心模块职责

### 1. grid.js - 农场网格与地块系统

**核心类：
- `FarmGrid: 6x10 网格管理
  - 网格管理
  - 管理 负责管理
  - 负责管理

核心功能：
- 地块开垦、播种、浇水、施肥、收获、清除
- 每日生长更新（考虑天气、季节、水分、肥料加成
- 病虫害与枯萎判定
- 数据序列化/反序列化

### 2. crop.js - 作物渲染与信息
- CropRenderer: Canvas 渲染
- CropInfo: 工具类（生长进度、预计天数、状态文本

### 3. economy.js - 经济系统
- Economy: 市场价格波动（每日随机涨跌
- Wallet: 钱包、收入/支出/破产判定

### 4. 各功能系统
- 负责购买/出售/加工，容量管理

### 5. quests.js - 任务系统
- 每日订单（3个/天，随机模板生成
- 悬赏任务（长期目标

### 6. events.js - 时间与事件
- TimeSystem: 年/季节/天/时/分
- WeatherSystem: 天气随机天气、灾害、随机事件、节日

### 7. facilities.js + livestock.js - 设施与牲畜
- 建筑升级、农机购买、牲畜饲养产

### 8. achievements.js - 成就
- 成就检查、成就

### 9. save.js - 存档
- localStorage 5存档槽+自动存档

### 10. ui.js - UI交互
- 面板、商店、仓库、任务、设施、成就面板渲染与交互
- 顶部/事件弹窗、每日结算、Toast 提示

### 11. game.js - 游戏主循环
- Canvas 渲染循环
- 工具交互逻辑（开垦、每日结算、破产判定
- 事件执行和存档

### 12. main.js - 应用入口
- 仅负责加载数据、绑定菜单事件、创建 Game 实例

## 扩展指南：新增一种作物
============

### 步骤 1：在 data/crops.json 中添加作物数据

在 `crops` 对象中添加：

```json
"rice": {
  "id": "rice",
  "name": "水稻",
  "icon": "🌾",
  "seedIcon": "🌾",
  "description": "夏季水生作物，产量稳定",
  "seasons": ["summer", "fall"],
  "growthDays": 8,
  "stages": [
    { "day": 0, "icon": "🟫", "name": "种子" },
    { "day": 2, "icon": "🌱", "name": "发芽" },
    { "day": 4, "icon": "🌿", "name": "幼苗" },
    { "day": 6, "icon": "🌾", "name": "抽穗" },
    { "day": 8, "icon": "🌾", "name": "成熟" }
  ],
  "seedPrice": 45,
  "basePrice": 140,
  "yieldMin": 2,
  "yieldMax": 3,
  "waterNeed": 2,
  "fertilizerBoost": 0.25,
  "diseaseChance": 0.05,
  "pestChance": 0.1,
  "witherDays": 4,
  "canProcess": true,
  "processedItem": "rice_cooked",
  "category": "grain"
}
```

### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 唯一标识（必填
| name | string | 作物名称 |
| icon | string | 成熟后显示的 emoji |
| seedIcon | string | 种子显示的 emoji |
| description | string | 商店描述 |
| seasons | array | 可种植季节，可选 spring/summer/fall/winter |
| growthDays | number | 总生长天数 |
| stages | array | 生长阶段数组，每项含 day(进入该阶段天数)、icon、name |
| seedPrice | number | 种子售价 |
| basePrice | number | 基础出售价 |
| yieldMin/max | number | 产量范围 |
| waterNeed | number | 每日需水量（预留 |
| fertilizerBoost | number | 肥料对产量加成系数 |
| diseaseChance | number | 每天染病概率 0~1 |
| pestChance | number | 每天虫害概率 0~1 |
| witherDays | number | 多少天完全枯萎天数 |
| regrowDays | number | （可选| 可选，有则可多次收获再生天数 |
| requiresGreenhouse | boolean | （可选）是否需要温室 |
| canProcess | boolean | 是否可加工 |
| processedItem | string | 加工后产出的物品 id |
| category | string | 分类 vegetable/fruit/grain |

### 步骤 2（可选）：如果可加工，在 data/items.json 添加加工品

```json
"rice_cooked": {
  "id": "rice_cooked",
  "name": "煮熟的米饭",
  "icon": "🍚",
  "description": "香喷喷的白米饭",
  "type": "processed",
  "basePrice": 300,
  "source": "rice"
}
```

### 步骤 3（可选）：在 data/quests.json 的 harvest_specific 任务 cropPool 加入新作物 id，使其能随机出任务里出现

### 完成！

无需修改任何 JavaScript 代码。所有系统通过读取 crops.json 的新作物将自动：
- 出现在商店对应季节种子
- 可播种、生长、收获、出售
- 参与市场价格波动
- 可加工（如配置）
- 可出现在任务目标
- 可获得成就计数

## 其他扩展点

### 新增道具/随机事件：
1. 在 data/events.json 的 random_events 数组中添加即可

### 新增节日：
1. 在 data/events.json 的 festivals 数组添加

### 新增成就：
1. 在 data/achievements.json 添加，在 achievements.js _isAchieved 方法添加类型判断逻辑（如需要

### 新增建筑/农机/牲畜：
1. 在 data/facilities.json 对应部分添加

## 运行方式

由于使用 ES 本项目使用 ES Modules + 本地启动任意静态文件需要通过 服务器运行。

启动方式：
```bash
# 方式一：Python 内置 HTTP 方式
cd c:\0601solocoder\kt-282-1
python -m http.server 8000

# 方式二：Node.js
npx serve .
```

然后浏览器打开浏览器访问 http://localhost:8000
