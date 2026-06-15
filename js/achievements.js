import { dataLoader } from './data.js';

export class AchievementManager {
    constructor() {
        this.unlocked = new Set();
        this.stats = {
            plantCount: 0,
            harvestCount: 0,
            moneyEarned: 0,
            processCount: 0,
            livestockCount: 0,
            uniqueCrops: new Set(),
            seasonCycle: 0,
            daysSurvived: 0,
            bankruptCount: 0
        };
    }

    checkAchievements(gameState, onUnlock) {
        for (const ach of dataLoader.achievements) {
            if (this.unlocked.has(ach.id)) continue;
            if (this._isAchieved(ach, gameState)) {
                this.unlocked.add(ach.id);
                onUnlock && onUnlock(ach);
            }
        }
    }

    _isAchieved(ach, gameState) {
        switch (ach.type) {
            case 'plant_count':
                return this.stats.plantCount >= ach.target;
            case 'harvest_count':
                return this.stats.harvestCount >= ach.target;
            case 'money_earned':
                return this.stats.moneyEarned >= ach.target;
            case 'season_cycle':
                return this.stats.seasonCycle >= ach.target;
            case 'process_count':
                return this.stats.processCount >= ach.target;
            case 'livestock_count':
                return this.stats.livestockCount >= ach.target;
            case 'building_level':
                const level = gameState.facilities.getBuildingLevel(ach.building);
                return level >= ach.target;
            case 'unique_crops':
                return this.stats.uniqueCrops.size >= ach.target;
            case 'days_survived':
                return this.stats.daysSurvived >= ach.target;
            case 'bankrupt_count':
                return this.stats.bankruptCount >= ach.target;
            default:
                return false;
        }
    }

    record(type, value, extra = null) {
        switch (type) {
            case 'plant':
                this.stats.plantCount += value;
                break;
            case 'harvest':
                this.stats.harvestCount += value;
                if (extra) this.stats.uniqueCrops.add(extra);
                break;
            case 'money':
                this.stats.moneyEarned += value;
                break;
            case 'process':
                this.stats.processCount += value;
                break;
            case 'livestock':
                this.stats.livestockCount += value;
                break;
            case 'season':
                this.stats.seasonCycle += value;
                break;
            case 'day':
                this.stats.daysSurvived += value;
                break;
            case 'bankrupt':
                this.stats.bankruptCount += value;
                break;
        }
    }

    isUnlocked(id) {
        return this.unlocked.has(id);
    }

    getAll() {
        return dataLoader.achievements.map(a => ({
            ...a,
            unlocked: this.unlocked.has(a.id)
        }));
    }

    toJSON() {
        return {
            unlocked: Array.from(this.unlocked),
            stats: {
                plantCount: this.stats.plantCount,
                harvestCount: this.stats.harvestCount,
                moneyEarned: this.stats.moneyEarned,
                processCount: this.stats.processCount,
                livestockCount: this.stats.livestockCount,
                uniqueCrops: Array.from(this.stats.uniqueCrops),
                seasonCycle: this.stats.seasonCycle,
                daysSurvived: this.stats.daysSurvived,
                bankruptCount: this.stats.bankruptCount
            }
        };
    }

    static fromJSON(data) {
        const am = new AchievementManager();
        am.unlocked = new Set(data.unlocked || []);
        if (data.stats) {
            am.stats = {
                plantCount: data.stats.plantCount || 0,
                harvestCount: data.stats.harvestCount || 0,
                moneyEarned: data.stats.moneyEarned || 0,
                processCount: data.stats.processCount || 0,
                livestockCount: data.stats.livestockCount || 0,
                uniqueCrops: new Set(data.stats.uniqueCrops || []),
                seasonCycle: data.stats.seasonCycle || 0,
                daysSurvived: data.stats.daysSurvived || 0,
                bankruptCount: data.stats.bankruptCount || 0
            };
        }
        return am;
    }
}
