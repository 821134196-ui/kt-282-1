import { FarmGrid } from './grid.js';
import { CropRenderer, CropInfo } from './crop.js';
import { Economy, Wallet } from './economy.js';
import { Warehouse } from './warehouse.js';
import { Shop } from './shop.js';
import { QuestManager } from './quests.js';
import { TimeSystem, WeatherSystem } from './events.js';
import { FacilityManager } from './facilities.js';
import { LivestockManager } from './livestock.js';
import { AchievementManager } from './achievements.js';
import { UIManager } from './ui.js';
import { dataLoader } from './data.js';
import { saveManager } from './save.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.running = false;
        this.currentTool = 'hoe';
        this.selectedSeedCrop = null;
        this.selectedFertilizer = 'fertilizer_basic';
        this.hoveredTile = null;
        this.dailyReport = null;

        this.farmGrid = null;
        this.cropRenderer = null;
        this.economy = null;
        this.wallet = null;
        this.warehouse = null;
        this.shop = null;
        this.quests = null;
        this.time = null;
        this.weather = null;
        this.facilities = null;
        this.livestock = null;
        this.achievements = null;
        this.ui = null;

        this.offsetX = 160;
        this.offsetY = 100;
        this.tileSize = 64;
    }

    initNewGame() {
        this.farmGrid = new FarmGrid(6, 10);
        this.cropRenderer = new CropRenderer(this.ctx, this.tileSize);
        this.economy = new Economy();
        this.economy.init();
        this.wallet = new Wallet(1000);
        this.warehouse = new Warehouse(50);
        this.shop = new Shop(this.economy, this.warehouse, this.wallet);
        this.quests = new QuestManager();
        this.quests.init();
        this.time = new TimeSystem();
        this.weather = new WeatherSystem();
        this.weather.rollWeather(this.time.season);
        this.facilities = new FacilityManager();
        this.livestock = new LivestockManager();
        this.achievements = new AchievementManager();
        this.ui = new UIManager(this);
        this.ui.init();

        this._bindCanvasEvents();
        this.updateHUD();
        this.start();
    }

    loadGame(slotIndex) {
        const save = saveManager.loadGame(slotIndex);
        if (!save || !save.data) return false;

        const d = save.data;

        this.farmGrid = FarmGrid.fromJSON(d.farmGrid);
        this.cropRenderer = new CropRenderer(this.ctx, this.tileSize);
        this.economy = Economy.fromJSON(d.economy);
        this.wallet = Wallet.fromJSON(d.wallet);
        this.warehouse = Warehouse.fromJSON(d.warehouse);
        this.shop = Shop.fromJSON(d.shop, this.economy, this.warehouse, this.wallet);
        this.quests = QuestManager.fromJSON(d.quests);
        this.time = TimeSystem.fromJSON(d.time);
        this.weather = WeatherSystem.fromJSON(d.weather);
        this.facilities = FacilityManager.fromJSON(d.facilities);
        this.livestock = LivestockManager.fromJSON(d.livestock);
        this.achievements = AchievementManager.fromJSON(d.achievements);
        this.ui = new UIManager(this);
        this.ui.init();

        this._bindCanvasEvents();
        this.updateHUD();
        this.start();
        return true;
    }

    serialize() {
        return {
            farmGrid: this.farmGrid.toJSON(),
            economy: this.economy.toJSON(),
            wallet: this.wallet.toJSON(),
            warehouse: this.warehouse.toJSON(),
            shop: this.shop.toJSON(),
            quests: this.quests.toJSON(),
            time: this.time.toJSON(),
            weather: this.weather.toJSON(),
            facilities: this.facilities.toJSON(),
            livestock: this.livestock.toJSON(),
            achievements: this.achievements.toJSON()
        };
    }

    saveCurrentGame() {
        saveManager.autoSave(this.serialize());
    }

    _bindCanvasEvents() {
        this.canvas.addEventListener('click', (e) => this._handleClick(e));
        this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => { this.hoveredTile = null; });
    }

    _getTileFromMouse(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - this.offsetX;
        const y = e.clientY - rect.top - this.offsetY;
        const tileX = Math.floor(x / this.tileSize);
        const tileY = Math.floor(y / this.tileSize);
        return this.farmGrid.getTile(tileX, tileY);
    }

    _handleClick(e) {
        const tile = this._getTileFromMouse(e);
        if (!tile) return;
        this._applyTool(tile);
    }

    _handleMouseMove(e) {
        this.hoveredTile = this._getTileFromMouse(e);
    }

    _applyTool(tile) {
        switch (this.currentTool) {
            case 'hoe':
                if (tile.hoe()) {
                    this.ui.showToast('开垦了一块土地', 'success');
                }
                break;
            case 'seed':
                this._handleSeedTool(tile);
                break;
            case 'water':
                if (tile.water()) {
                    this.quests.updateProgress('water', 1);
                    this.ui.showToast('浇水成功', 'success');
                } else {
                    this.ui.showToast('无法浇水', 'error');
                }
                break;
            case 'fertilize':
                this._handleFertilizeTool(tile);
                break;
            case 'harvest':
                this._handleHarvestTool(tile);
                break;
            case 'remove':
                if (tile.hasCrop()) {
                    tile.clear();
                    this.ui.showToast('已清除作物', 'warning');
                } else if (tile.isTilled()) {
                    tile.state = 'grass';
                    this.ui.showToast('土地恢复为草地', 'warning');
                }
                break;
        }
    }

    _handleSeedTool(tile) {
        if (!tile.isTilled() || tile.hasCrop()) {
            this.ui.showToast('请先开垦土地', 'error');
            return;
        }
        const availableSeeds = Object.keys(this.warehouse.items).filter(id => {
            const cropId = this.shop.getSeedIdFromWarehouseId(id);
            return cropId && this.warehouse.getItemCount(id) > 0;
        });

        if (availableSeeds.length === 0) {
            this.ui.showToast('没有种子，去商店购买吧', 'error');
            return;
        }

        const seedId = availableSeeds[0];
        const cropId = this.shop.getSeedIdFromWarehouseId(seedId);
        const crop = dataLoader.getCrop(cropId);

        if (crop.requiresGreenhouse && !tile.isGreenhouse) {
            this.ui.showToast('该作物需要在温室中种植', 'error');
            return;
        }
        if (!crop.seasons.includes(this.time.season) && !tile.isGreenhouse) {
            this.ui.showToast(`${crop.name}不适合在${this.time.seasonName}季种植`, 'warning');
        }

        this.warehouse.removeItem(seedId, 1);
        tile.plant(cropId);
        this.quests.updateProgress('plant', 1);
        this.achievements.record('plant', 1);
        this.ui.showToast(`种下了${crop.name}`, 'success');
        this.checkAchievements();
    }

    _handleFertilizeTool(tile) {
        const fertilizers = Object.keys(this.warehouse.items).filter(id => {
            const item = dataLoader.getItem(id);
            return item && item.type === 'fertilizer' && this.warehouse.getItemCount(id) > 0;
        });

        if (fertilizers.length === 0) {
            this.ui.showToast('没有肥料，去商店购买吧', 'error');
            return;
        }

        const fertilizerId = fertilizers.includes(this.selectedFertilizer)
            ? this.selectedFertilizer
            : fertilizers[0];
        const fertilizer = dataLoader.getItem(fertilizerId);

        if (!tile.hasCrop() && !tile.isTilled()) {
            this.ui.showToast('无法施肥', 'error');
            return;
        }

        this.warehouse.removeItem(fertilizerId, 1);
        tile.fertilize(fertilizer);
        this.ui.showToast(`施肥成功：${fertilizer.name}`, 'success');
    }

    _handleHarvestTool(tile) {
        if (!tile.isMature()) {
            if (tile.hasCrop()) {
                this.ui.showToast('作物尚未成熟', 'warning');
            } else {
                this.ui.showToast('没有可收获的作物', 'error');
            }
            return;
        }
        if (tile.isWithered()) {
            this.ui.showToast('作物已枯萎', 'error');
            return;
        }

        const result = tile.harvest();
        if (result) {
            if (!this.warehouse.addItem(result.cropId, result.amount)) {
                this.ui.showToast('仓库已满！请出售或升级仓库', 'error');
                this.warehouse.addItem(result.cropId, Math.max(0, this.warehouse.capacity - this.warehouse.getTotalCount()));
            } else {
                this.quests.updateProgress('harvest', result.amount, result.cropId);
                this.quests.updateProgress('harvest_specific', result.amount, result.cropId);
                this.achievements.record('harvest', result.amount, result.cropId);
                this.ui.showToast(`收获了${result.amount}个${dataLoader.getCrop(result.cropId).name}`, 'success');
                this.checkAchievements();
            }
        }
    }

    checkAchievements() {
        this.achievements.checkAchievements(this, (ach) => {
            this.ui.showToast(`🏆 解锁成就：${ach.name}`, 'success');
            if (ach.rewards && ach.rewards.money) {
                this.wallet.earn(ach.rewards.money);
                this.achievements.record('money', ach.rewards.money);
            }
            this.updateHUD();
        });
    }

    nextDay() {
        const prevIncome = this.wallet.dailyIncome;
        const prevExpense = this.wallet.dailyExpense;
        this.wallet.resetDaily();
        this.warehouse.resetDaily();

        const autoWater = this.facilities.getIrrigationTiles();
        this.farmGrid.dailyUpdate(this.weather.currentWeather, this.time.season, autoWater);

        if (this.facilities.hasMachine('auto_harvester')) {
            const dailyHarvest = dataLoader.facilities.machines.auto_harvester.effect.dailyHarvest;
            const results = this.farmGrid.autoHarvest(dailyHarvest);
            for (const r of results) {
                this.warehouse.addItem(r.cropId, r.amount);
                this.quests.updateProgress('harvest', r.amount, r.cropId);
                this.achievements.record('harvest', r.amount, r.cropId);
            }
        }

        const produced = this.livestock.dailyUpdate(this.warehouse);
        produced.forEach(p => {
            const item = dataLoader.getItem(p.product);
            this.ui.showToast(`${dataLoader.facilities.livestock[p.animalId].name}产出了${item ? item.name : p.product}`, 'success');
        });

        this.economy.dailyUpdate();
        this.quests.dailyUpdate();
        this.achievements.record('day', 1);

        const seasonResult = this.time.nextDay();
        if (seasonResult.seasonChanged) {
            this.achievements.record('season', 1);
            this.ui.showToast(`季节变化：进入${this.time.seasonName}季`, 'warning');
            this.quests.generateDailyQuests(this.time.season);
        } else {
            this.quests.generateDailyQuests(this.time.season);
        }

        this.weather.rollWeather(this.time.season);
        const disaster = this.weather.rollDisaster();
        if (disaster) {
            this.ui.showToast(`⚠️ ${disaster.name}：${disaster.description}`, 'error');
            this._applyDisaster(disaster);
        }

        const festival = this.weather.getTodayFestival(this.time.season, this.time.day);
        if (festival) {
            this.ui.showToast(`🎉 ${festival.name}！`, 'success');
            if (festival.rewards) {
                this.wallet.earn(festival.rewards.money || 0);
                if (festival.rewards.item) {
                    this.warehouse.addItem(festival.rewards.item, festival.rewards.amount || 1);
                }
            }
        }

        const randomEvent = this.weather.getRandomEvent(this.time.season);
        if (randomEvent) {
            this.ui.showEventPopup(randomEvent, (choice) => this._handleEventChoice(randomEvent, choice));
        }

        this.dailyReport = this._buildDailyReport(prevIncome, prevExpense, festival);
        this.ui.showDailyReport(this.dailyReport);

        saveManager.autoSave(this.serialize());

        if (this.wallet.isBankrupt()) {
            this.achievements.record('bankrupt', 1);
            this.running = false;
            this.ui.showGameOver();
            return;
        }

        this.updateHUD();
        this.checkAchievements();
    }

    _applyDisaster(disaster) {
        const tiles = this.farmGrid.getPlantedTiles();
        const affected = Math.floor(tiles.length * (disaster.affectedTiles || 0.2));
        const shuffled = tiles.sort(() => Math.random() - 0.5);

        for (let i = 0; i < affected && i < shuffled.length; i++) {
            const tile = shuffled[i];
            if (tile.isGreenhouse) continue;

            if (disaster.id === 'locust') {
                if (tile.pestImmuneDays <= 0 && Math.random() < (disaster.killChance || 0.5)) {
                    tile.witherProgress = 100;
                } else {
                    tile.hasPest = true;
                }
            } else if (disaster.id === 'plant_disease') {
                if (tile.diseaseImmuneDays <= 0 && Math.random() < (disaster.diseaseChance || 0.7)) {
                    tile.hasDisease = true;
                }
            }
        }
    }

    _handleEventChoice(event, choice) {
        if (!choice || !choice.effect) return;

        if (choice.cost && choice.cost.money) {
            if (!this.wallet.canAfford(choice.cost.money)) {
                this.ui.showToast('金币不足', 'error');
                return;
            }
            this.wallet.spend(choice.cost.money);
        }

        const effect = choice.effect;
        switch (effect.type) {
            case 'money':
                this.wallet.earn(effect.value);
                this.ui.showToast(`获得 ${effect.value} 金币`, 'success');
                break;
            case 'item':
                this.warehouse.addItem(effect.value, effect.amount || 1);
                const item = dataLoader.getItem(effect.value);
                this.ui.showToast(`获得 ${item ? item.name : effect.value} x${effect.amount || 1}`, 'success');
                break;
            case 'random':
                this._applyRandomEffect(effect.options);
                break;
            case 'random_gift':
                const gifts = ['fertilizer_basic', 'pesticide', 'fungicide', 'seed_turnip', 'seed_potato'];
                const gift = gifts[Math.floor(Math.random() * gifts.length)];
                this.warehouse.addItem(gift, 3 + Math.floor(Math.random() * 5));
                this.ui.showToast('邻居送了你一些礼物！', 'success');
                break;
            case 'shop_discount':
                this.shop.applyDiscount(effect.value);
                this.ui.showToast(`商店${Math.round((1 - effect.value) * 100)}%折扣！`, 'success');
                break;
            case 'price_boost':
                this.economy.applyPriceBoost(effect.value, effect.days || 3);
                this.ui.showToast(`市价${effect.value > 1 ? '上涨' : '下跌'}！持续${effect.days || 3}天`, 'warning');
                break;
            case 'weather_preview':
                const nextW = this.weather.rollNextWeather(this.time.season);
                if (nextW) {
                    this.ui.showToast(`明天天气：${nextW.icon} ${nextW.name}`, 'warning');
                }
                break;
            case 'friendship':
                this.ui.showToast(`与村民的好感度+${effect.value}`, 'success');
                break;
            case 'none':
            default:
                break;
        }
        this.updateHUD();
    }

    _applyRandomEffect(options) {
        const totalWeight = options.reduce((s, o) => s + (o.weight || 1), 0);
        let roll = Math.random() * totalWeight;
        for (const opt of options) {
            roll -= (opt.weight || 1);
            if (roll <= 0) {
                if (opt.type === 'money') {
                    this.wallet.earn(opt.value);
                    this.ui.showToast(`获得 ${opt.value} 金币！`, 'success');
                } else if (opt.type === 'item') {
                    this.warehouse.addItem(opt.value, opt.amount || 1);
                    const item = dataLoader.getItem(opt.value);
                    this.ui.showToast(`获得 ${item ? item.name : opt.value} x${opt.amount || 1}！`, 'success');
                }
                return;
            }
        }
    }

    _buildDailyReport(income, expense, festival) {
        const report = {
            date: this.time.dateString,
            weather: this.weather.currentWeather ? `${this.weather.currentWeather.icon} ${this.weather.currentWeather.name}` : '未知',
            festival: festival ? `${festival.icon} ${festival.name}` : null,
            income: [],
            expense: []
        };
        if (income > 0) report.income.push({ name: '销售/奖励', amount: income });
        if (expense > 0) report.expense.push({ name: '购买/升级', amount: expense });
        return report;
    }

    updateHUD() {
        if (this.ui) this.ui.updateHUD();
    }

    backToMenu() {
        this.running = false;
        this.saveCurrentGame();
        document.getElementById('top-bar').classList.add('hidden');
        document.getElementById('bottom-bar').classList.add('hidden');
        document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
        document.getElementById('main-menu').classList.remove('hidden');
    }

    start() {
        this.running = true;
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('load-menu').classList.add('hidden');
        document.getElementById('top-bar').classList.remove('hidden');
        document.getElementById('bottom-bar').classList.remove('hidden');
        this.updateHUD();
        this._loop();
    }

    _loop() {
        if (!this.running) return;
        this._render();
        requestAnimationFrame(() => this._loop());
    }

    _render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this._drawBackground();

        if (this.hoveredTile) {
            this.cropRenderer.drawTileHighlight(this.hoveredTile, this.offsetX, this.offsetY);
        }

        this.cropRenderer.drawGrid(this.farmGrid, this.offsetX, this.offsetY);

        this._drawFarmBorder();
        this._drawTileInfo();
    }

    _drawBackground() {
        const ctx = this.ctx;
        const seasonColors = {
            spring: '#a8e6cf',
            summer: '#87ceeb',
            fall: '#ffcc80',
            winter: '#e3f2fd'
        };
        ctx.fillStyle = seasonColors[this.time.season] || '#87ceeb';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.fillStyle = 'rgba(139, 105, 20, 0.1)';
        ctx.font = '80px serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.time.seasonName, this.canvas.width / 2, 70);
    }

    _drawFarmBorder() {
        const ctx = this.ctx;
        const w = this.farmGrid.cols * this.tileSize;
        const h = this.farmGrid.rows * this.tileSize;
        ctx.strokeStyle = '#5d4037';
        ctx.lineWidth = 4;
        ctx.strokeRect(this.offsetX - 2, this.offsetY - 2, w + 4, h + 4);
    }

    _drawTileInfo() {
        if (!this.hoveredTile) return;
        const tile = this.hoveredTile;
        const ctx = this.ctx;

        ctx.fillStyle = 'rgba(93, 64, 55, 0.9)';
        ctx.fillRect(16, this.offsetY, 130, 160);
        ctx.strokeStyle = '#d4a574';
        ctx.lineWidth = 2;
        ctx.strokeRect(16, this.offsetY, 130, 160);

        ctx.fillStyle = '#fff8e7';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        let y = this.offsetY + 10;
        const lines = this._getTileInfoLines(tile);
        for (const line of lines) {
            ctx.fillText(line, 26, y);
            y += 18;
        }
    }

    _getTileInfoLines(tile) {
        const lines = [];
        lines.push(`位置: (${tile.x}, ${tile.y})`);
        lines.push(`状态: ${tile.state}`);

        if (tile.isGreenhouse) lines.push('🏡 温室');
        if (tile.watered) lines.push('💧 已浇水');
        if (tile.fertilized) lines.push('✨ 已施肥');

        if (tile.hasCrop()) {
            const crop = tile.getCropData();
            lines.push(`作物: ${crop.name}`);
            const pct = Math.round(CropInfo.getGrowthProgress(tile));
            lines.push(`进度: ${pct}%`);
            if (!tile.isMature()) {
                lines.push(`剩余: ${CropInfo.getEstimatedDays(tile)}天`);
            }
            lines.push(CropInfo.getStatusText(tile));
        }

        return lines;
    }
}
