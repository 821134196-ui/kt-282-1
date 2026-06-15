import { dataLoader } from './data.js';

export class FacilityManager {
    constructor() {
        this.buildingLevels = {
            warehouse: 1,
            greenhouse: 0,
            irrigation: 1,
            processor: 0,
            livestock_pen: 0
        };
        this.machines = {};
        this.tileUpgrades = {};
    }

    getBuildingLevel(buildingId) {
        return this.buildingLevels[buildingId] || 0;
    }

    getBuildingData(buildingId) {
        const building = dataLoader.facilities.buildings[buildingId];
        if (!building) return null;
        const level = this.getBuildingLevel(buildingId);
        return {
            ...building,
            currentLevel: level,
            currentLevelData: building.levels.find(l => l.level === level) || building.levels[0],
            nextLevelData: building.levels.find(l => l.level === level + 1) || null
        };
    }

    canUpgradeBuilding(buildingId, wallet) {
        const data = this.getBuildingData(buildingId);
        if (!data || !data.nextLevelData) return false;
        return wallet.canAfford(data.nextLevelData.cost);
    }

    upgradeBuilding(buildingId, wallet) {
        const data = this.getBuildingData(buildingId);
        if (!data || !data.nextLevelData) return { success: false, message: '已达最高级' };
        if (!wallet.canAfford(data.nextLevelData.cost)) {
            return { success: false, message: '金币不足' };
        }

        wallet.spend(data.nextLevelData.cost);
        this.buildingLevels[buildingId] = data.nextLevelData.level;

        return {
            success: true,
            message: `${data.name}升级到${data.nextLevelData.level}级`,
            level: data.nextLevelData.level
        };
    }

    getMachineData(machineId) {
        return dataLoader.facilities.machines[machineId] || null;
    }

    hasMachine(machineId) {
        return !!this.machines[machineId];
    }

    canBuyMachine(machineId, wallet) {
        const machine = this.getMachineData(machineId);
        if (!machine) return false;
        if (this.hasMachine(machineId)) return false;
        return wallet.canAfford(machine.cost);
    }

    buyMachine(machineId, wallet) {
        const machine = this.getMachineData(machineId);
        if (!machine) return { success: false, message: '未知机械' };
        if (this.hasMachine(machineId)) return { success: false, message: '已拥有' };
        if (!wallet.canAfford(machine.cost)) return { success: false, message: '金币不足' };

        wallet.spend(machine.cost);
        this.machines[machineId] = { purchased: true };
        return { success: true, message: `购买了${machine.name}` };
    }

    getWarehouseCapacity() {
        const data = this.getBuildingData('warehouse');
        return data ? data.currentLevelData.capacity : 50;
    }

    getGreenhouseTiles() {
        const data = this.getBuildingData('greenhouse');
        return data && data.currentLevel > 0 ? data.currentLevelData.tiles : 0;
    }

    getIrrigationTiles() {
        const data = this.getBuildingData('irrigation');
        return data ? data.currentLevelData.autoTiles : 0;
    }

    getProcessorDailyLimit() {
        const data = this.getBuildingData('processor');
        return data && data.currentLevel > 0 ? data.currentLevelData.dailyProcess : 0;
    }

    getProcessorPriceBoost() {
        const data = this.getBuildingData('processor');
        return data && data.currentLevelData.priceBoost ? data.currentLevelData.priceBoost : 1.0;
    }

    getLivestockCapacity() {
        const data = this.getBuildingData('livestock_pen');
        return data && data.currentLevel > 0 ? data.currentLevelData.capacity : 0;
    }

    toJSON() {
        return {
            buildingLevels: this.buildingLevels,
            machines: this.machines,
            tileUpgrades: this.tileUpgrades
        };
    }

    static fromJSON(data) {
        const fm = new FacilityManager();
        fm.buildingLevels = data.buildingLevels || fm.buildingLevels;
        fm.machines = data.machines || {};
        fm.tileUpgrades = data.tileUpgrades || {};
        return fm;
    }
}
