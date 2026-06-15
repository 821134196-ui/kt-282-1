import { dataLoader } from './data.js';

export class Shop {
    constructor(economy, warehouse, wallet) {
        this.economy = economy;
        this.warehouse = warehouse;
        this.wallet = wallet;
        this.shopDiscount = 1.0;
    }

    getSeedPrice(cropId) {
        const crop = dataLoader.getCrop(cropId);
        if (!crop) return 0;
        return Math.round(crop.seedPrice * this.shopDiscount);
    }

    getItemPrice(itemId) {
        const item = dataLoader.getItem(itemId);
        if (!item || !item.price) return 0;
        return Math.round(item.price * this.shopDiscount);
    }

    getSellPrice(id) {
        return this.economy.getCurrentPrice(id);
    }

    buySeed(cropId, amount = 1) {
        const crop = dataLoader.getCrop(cropId);
        if (!crop) return { success: false, message: '未知作物' };

        const totalPrice = this.getSeedPrice(cropId) * amount;
        if (!this.wallet.canAfford(totalPrice)) {
            return { success: false, message: '金币不足' };
        }
        if (!this.warehouse.hasSpace(amount)) {
            return { success: false, message: '仓库空间不足' };
        }

        this.wallet.spend(totalPrice);
        const seedId = this._getSeedId(cropId);
        this.warehouse.addItem(seedId, amount);
        return { success: true, message: `购买了${amount}个${crop.name}种子` };
    }

    buyItem(itemId, amount = 1) {
        const item = dataLoader.getItem(itemId);
        if (!item) return { success: false, message: '未知物品' };

        const totalPrice = this.getItemPrice(itemId) * amount;
        if (!this.wallet.canAfford(totalPrice)) {
            return { success: false, message: '金币不足' };
        }
        if (!this.warehouse.hasSpace(amount)) {
            return { success: false, message: '仓库空间不足' };
        }

        this.wallet.spend(totalPrice);
        this.warehouse.addItem(itemId, amount);
        return { success: true, message: `购买了${amount}个${item.name}` };
    }

    sellItem(id, amount = 1) {
        if (!this.warehouse.hasItem(id, amount)) {
            return { success: false, message: '物品数量不足' };
        }

        const price = this.getSellPrice(id) * amount;
        this.warehouse.removeItem(id, amount);
        this.wallet.earn(price);

        const crop = dataLoader.getCrop(id);
        const item = dataLoader.getItem(id);
        const name = crop ? crop.name : (item ? item.name : id);

        return { success: true, message: `出售了${amount}个${name}，获得${price}金币`, amount: price };
    }

    sellAll(id) {
        const amount = this.warehouse.getItemCount(id);
        if (amount <= 0) return { success: false, message: '没有该物品' };
        return this.sellItem(id, amount);
    }

    _getSeedId(cropId) {
        return `seed_${cropId}`;
    }

    getSeedIdFromWarehouseId(warehouseId) {
        if (warehouseId.startsWith('seed_')) {
            return warehouseId.substring(5);
        }
        return null;
    }

    getAvailableSeeds(season) {
        return dataLoader.getCropsBySeason(season);
    }

    getAvailableItems() {
        return dataLoader.getItemsByType('fertilizer')
            .concat(dataLoader.getItemsByType('pesticide'))
            .concat(dataLoader.getItemsByType('fungicide'))
            .concat(dataLoader.getItemsByType('feed'));
    }

    applyDiscount(discount) {
        this.shopDiscount = Math.max(0.1, Math.min(1.0, discount));
    }

    toJSON() {
        return {
            shopDiscount: this.shopDiscount
        };
    }

    static fromJSON(data, economy, warehouse, wallet) {
        const shop = new Shop(economy, warehouse, wallet);
        shop.shopDiscount = data.shopDiscount || 1.0;
        return shop;
    }
}
