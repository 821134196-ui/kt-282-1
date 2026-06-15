import { dataLoader } from './data.js';

export class LivestockManager {
    constructor() {
        this.animals = [];
    }

    getCount() {
        return this.animals.length;
    }

    canBuyAnimal(animalId, capacity, wallet) {
        const animal = dataLoader.facilities.livestock[animalId];
        if (!animal) return false;
        if (this.getCount() >= capacity) return false;
        return wallet.canAfford(animal.cost);
    }

    buyAnimal(animalId, capacity, wallet, warehouse) {
        const animal = dataLoader.facilities.livestock[animalId];
        if (!animal) return { success: false, message: '未知牲畜' };
        if (this.getCount() >= capacity) return { success: false, message: '围栏已满' };
        if (!wallet.canAfford(animal.cost)) return { success: false, message: '金币不足' };

        wallet.spend(animal.cost);
        this.animals.push({
            id: animalId,
            age: 0,
            daysSinceProduct: 0,
            fed: false
        });
        return { success: true, message: `购买了${animal.name}` };
    }

    dailyUpdate(warehouse) {
        const produced = [];

        for (const animal of this.animals) {
            const data = dataLoader.facilities.livestock[animal.id];
            animal.age++;
            animal.fed = false;

            const feedItem = data.feedItem;
            const feedNeeded = data.feedPerDay;
            if (warehouse.hasItem(feedItem, feedNeeded)) {
                warehouse.removeItem(feedItem, feedNeeded);
                animal.fed = true;
            }

            if (animal.fed) {
                animal.daysSinceProduct++;
                if (animal.daysSinceProduct >= data.productDays) {
                    animal.daysSinceProduct = 0;
                    if (warehouse.hasSpace()) {
                        warehouse.addItem(data.product, 1);
                        produced.push({ animalId: animal.id, product: data.product });
                    }
                }
            }
        }

        return produced;
    }

    toJSON() {
        return {
            animals: this.animals
        };
    }

    static fromJSON(data) {
        const lm = new LivestockManager();
        lm.animals = data.animals || [];
        return lm;
    }
}
