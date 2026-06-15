import { dataLoader } from './data.js';

export const TileState = {
    GRASS: 'grass',
    TILLED: 'tilled',
    PLANTED: 'planted',
    WATERED: 'watered'
};

export class Tile {
    constructor(x, y, isGreenhouse = false) {
        this.x = x;
        this.y = y;
        this.state = TileState.GRASS;
        this.cropId = null;
        this.growthDays = 0;
        this.actualGrowth = 0;
        this.watered = false;
        this.fertilized = false;
        this.fertilizerLevel = 0;
        this.fertilizerGrowthBoost = 0;
        this.fertilizerYieldBoost = 0;
        this.hasDisease = false;
        this.hasPest = false;
        this.witherProgress = 0;
        this.isGreenhouse = isGreenhouse;
        this.upgradeLevel = 0;
        this.yieldBoost = 0;
        this.pestImmuneDays = 0;
        this.diseaseImmuneDays = 0;
        this.regrowth = false;
        this.harvestedCount = 0;
    }

    isEmpty() {
        return this.state === TileState.GRASS;
    }

    isTilled() {
        return this.state === TileState.TILLED;
    }

    hasCrop() {
        return this.cropId !== null;
    }

    getCropData() {
        return this.cropId ? dataLoader.getCrop(this.cropId) : null;
    }

    getCurrentStage() {
        const crop = this.getCropData();
        if (!crop) return 0;

        const totalGrowth = this.actualGrowth;
        let stage = 0;
        for (let i = crop.stages.length - 1; i >= 0; i--) {
            if (totalGrowth >= crop.stages[i].day) {
                stage = i;
                break;
            }
        }
        return stage;
    }

    isMature() {
        const crop = this.getCropData();
        if (!crop) return false;
        return this.actualGrowth >= crop.growthDays;
    }

    isWithered() {
        return this.witherProgress >= 100;
    }

    hoe() {
        if (this.state === TileState.GRASS) {
            this.state = TileState.TILLED;
            return true;
        }
        return false;
    }

    plant(cropId) {
        const crop = dataLoader.getCrop(cropId);
        if (!crop) return false;
        if (this.state !== TileState.TILLED) return false;
        if (this.hasCrop()) return false;

        this.cropId = cropId;
        this.growthDays = 0;
        this.actualGrowth = 0;
        this.state = TileState.PLANTED;
        this.witherProgress = 0;
        this.harvestedCount = 0;
        this.regrowth = !!crop.regrowDays;
        return true;
    }

    water() {
        if (!this.hasCrop() && this.state !== TileState.TILLED) return false;
        this.watered = true;
        this.state = this.hasCrop() ? TileState.PLANTED : TileState.TILLED;
        return true;
    }

    fertilize(fertilizer) {
        if (!fertilizer) return false;
        this.fertilized = true;
        this.fertilizerLevel = fertilizer.quality || 'basic';
        this.fertilizerGrowthBoost = fertilizer.growthBoost || 0;
        this.fertilizerYieldBoost = fertilizer.yieldBoost || 0;
        if (fertilizer.pestImmune) this.pestImmuneDays = 999;
        if (fertilizer.diseaseImmune) this.diseaseImmuneDays = 999;
        return true;
    }

    applyPesticide(effectDays) {
        this.hasPest = false;
        this.pestImmuneDays = effectDays;
    }

    applyFungicide(effectDays) {
        this.hasDisease = false;
        this.diseaseImmuneDays = effectDays;
    }

    upgrade(yieldBoost) {
        this.upgradeLevel++;
        this.yieldBoost += yieldBoost;
    }

    dailyUpdate(weather, season, hasIrrigation = false) {
        if (!this.hasCrop()) {
            this.watered = hasIrrigation ? true : this.watered;
            return;
        }

        const crop = this.getCropData();
        const weatherData = weather;

        let shouldAutoWater = weatherData && weatherData.autoWater;
        if (hasIrrigation) shouldAutoWater = true;

        if (this.pestImmuneDays > 0) this.pestImmuneDays--;
        if (this.diseaseImmuneDays > 0) this.diseaseImmuneDays--;

        const canGrowOutsideGreenhouse = !weatherData || weatherData.growthMod > 0 || this.isGreenhouse;
        const isCorrectSeason = crop.seasons.includes(season) || this.isGreenhouse;

        if (this.watered || shouldAutoWater) {
            if (canGrowOutsideGreenhouse && isCorrectSeason) {
                const baseGrowth = 1;
                const weatherMod = weatherData ? weatherData.growthMod : 1.0;
                const fertMod = 1 + this.fertilizerGrowthBoost;
                const diseaseMod = this.hasDisease ? 0.5 : 1.0;
                const pestMod = this.hasPest ? 0.6 : 1.0;

                this.actualGrowth += baseGrowth * weatherMod * fertMod * diseaseMod * pestMod;
            }
        }

        if (!this.watered && !shouldAutoWater) {
            const waterMod = weatherData ? weatherData.waterMod : 1.0;
            const witherIncrease = (20 / crop.witherDays) * (weatherData && weatherData.witherMod ? weatherData.witherMod : 1) * waterMod;
            if (!this.isMature()) {
                this.witherProgress += witherIncrease;
            }
        }

        this.watered = shouldAutoWater;

        if (this.isMature()) {
            if (this.regrowth && this.harvestedCount > 0) {
                this.actualGrowth = crop.growthDays - crop.regrowDays;
            }
            this.witherProgress += 100 / crop.witherDays;
        }

        if (this.pestImmuneDays <= 0) {
            const pestChance = crop.pestChance * (weatherData && weatherData.diseaseMod ? weatherData.diseaseMod : 1);
            if (Math.random() < pestChance / 10) {
                this.hasPest = true;
            }
        }

        if (this.diseaseImmuneDays <= 0) {
            const diseaseChance = crop.diseaseChance * (weatherData && weatherData.diseaseMod ? weatherData.diseaseMod : 1);
            if (Math.random() < diseaseChance / 10) {
                this.hasDisease = true;
            }
        }
    }

    harvest() {
        if (!this.isMature() || this.isWithered()) return null;

        const crop = this.getCropData();
        const baseYield = crop.yieldMin + Math.floor(Math.random() * (crop.yieldMax - crop.yieldMin + 1));
        const fertBonus = Math.floor(baseYield * this.fertilizerYieldBoost);
        const upgradeBonus = Math.floor(baseYield * this.yieldBoost);
        const totalYield = Math.max(1, baseYield + fertBonus + upgradeBonus);

        const qualityBonus = (this.fertilized ? 1.1 : 1.0) * (this.hasDisease || this.hasPest ? 0.8 : 1.0);

        this.harvestedCount++;

        if (this.regrowth) {
            this.actualGrowth = crop.growthDays - (crop.regrowDays || 0);
            this.witherProgress = 0;
        } else {
            this.clear();
        }

        this.fertilized = false;
        this.fertilizerGrowthBoost = 0;
        this.fertilizerYieldBoost = 0;

        return {
            cropId: crop.id,
            amount: totalYield,
            quality: qualityBonus,
            isProcessable: crop.canProcess,
            processedItem: crop.processedItem
        };
    }

    clear() {
        this.cropId = null;
        this.growthDays = 0;
        this.actualGrowth = 0;
        this.watered = false;
        this.fertilized = false;
        this.fertilizerLevel = 0;
        this.hasDisease = false;
        this.hasPest = false;
        this.witherProgress = 0;
        this.state = TileState.TILLED;
        this.regrowth = false;
        this.harvestedCount = 0;
    }

    toJSON() {
        return {
            x: this.x,
            y: this.y,
            state: this.state,
            cropId: this.cropId,
            growthDays: this.growthDays,
            actualGrowth: this.actualGrowth,
            watered: this.watered,
            fertilized: this.fertilized,
            fertilizerLevel: this.fertilizerLevel,
            fertilizerGrowthBoost: this.fertilizerGrowthBoost,
            fertilizerYieldBoost: this.fertilizerYieldBoost,
            hasDisease: this.hasDisease,
            hasPest: this.hasPest,
            witherProgress: this.witherProgress,
            isGreenhouse: this.isGreenhouse,
            upgradeLevel: this.upgradeLevel,
            yieldBoost: this.yieldBoost,
            pestImmuneDays: this.pestImmuneDays,
            diseaseImmuneDays: this.diseaseImmuneDays,
            regrowth: this.regrowth,
            harvestedCount: this.harvestedCount
        };
    }

    static fromJSON(data) {
        const tile = new Tile(data.x, data.y, data.isGreenhouse);
        Object.assign(tile, data);
        return tile;
    }
}

export class FarmGrid {
    constructor(rows = 6, cols = 10) {
        this.rows = rows;
        this.cols = cols;
        this.tiles = [];
        this.greenhouseTiles = [];
        this.init();
    }

    init() {
        this.tiles = [];
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                this.tiles.push(new Tile(x, y, false));
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return null;
        return this.tiles[y * this.cols + x];
    }

    getTilesInRange(cx, cy, range = 1) {
        const tiles = [];
        for (let dy = -range; dy <= range; dy++) {
            for (let dx = -range; dx <= range; dx++) {
                const tile = this.getTile(cx + dx, cy + dy);
                if (tile) tiles.push(tile);
            }
        }
        return tiles;
    }

    getPlantedTiles() {
        return this.tiles.filter(t => t.hasCrop());
    }

    getMatureTiles() {
        return this.tiles.filter(t => t.isMature() && !t.isWithered());
    }

    getWaterNeededTiles() {
        return this.tiles.filter(t => t.hasCrop() && !t.watered);
    }

    expandGreenhouse(tileCount) {
        const existingGreenhouse = this.tiles.filter(t => t.isGreenhouse).length;
        let added = 0;
        for (let tile of this.tiles) {
            if (added >= tileCount - existingGreenhouse) break;
            if (!tile.isGreenhouse && tile.isEmpty()) {
                tile.isGreenhouse = true;
                added++;
            }
        }
        return added;
    }

    dailyUpdate(weather, season, autoWaterTiles = 0) {
        let wateredCount = 0;
        const tilesToWater = this.getWaterNeededTiles();

        for (let tile of tilesToWater) {
            if (wateredCount >= autoWaterTiles) break;
            tile.water();
            wateredCount++;
        }

        const hasIrrigation = autoWaterTiles > 0;
        for (let tile of this.tiles) {
            tile.dailyUpdate(weather, season, hasIrrigation);
        }
    }

    autoHarvest(count) {
        const mature = this.getMatureTiles();
        const results = [];
        for (let i = 0; i < Math.min(count, mature.length); i++) {
            const result = mature[i].harvest();
            if (result) results.push(result);
        }
        return results;
    }

    toJSON() {
        return {
            rows: this.rows,
            cols: this.cols,
            tiles: this.tiles.map(t => t.toJSON())
        };
    }

    static fromJSON(data) {
        const grid = new FarmGrid(data.rows, data.cols);
        grid.tiles = data.tiles.map(t => Tile.fromJSON(t));
        return grid;
    }
}
