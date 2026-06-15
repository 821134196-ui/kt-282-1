import { dataLoader } from './data.js';

export class Warehouse {
    constructor(capacity = 50) {
        this.capacity = capacity;
        this.items = {};
        this.processedToday = 0;
        this.maxProcessDaily = 0;
    }

    getTotalCount() {
        return Object.values(this.items).reduce((sum, count) => sum + count, 0);
    }

    hasSpace(amount = 1) {
        return this.getTotalCount() + amount <= this.capacity;
    }

    getItemCount(id) {
        return this.items[id] || 0;
    }

    addItem(id, amount = 1) {
        if (!this.hasSpace(amount)) return false;
        this.items[id] = (this.items[id] || 0) + amount;
        return true;
    }

    removeItem(id, amount = 1) {
        const current = this.items[id] || 0;
        if (current < amount) return false;
        this.items[id] = current - amount;
        if (this.items[id] <= 0) {
            delete this.items[id];
        }
        return true;
    }

    hasItem(id, amount = 1) {
        return this.getItemCount(id) >= amount;
    }

    upgradeCapacity(newCapacity) {
        this.capacity = newCapacity;
        return true;
    }

    canProcess(itemId) {
        const item = dataLoader.getItem(itemId);
        if (!item) return false;
        const crop = dataLoader.getCrop(itemId);
        if (!crop || !crop.canProcess) return false;
        if (!this.hasItem(itemId)) return false;
        if (this.maxProcessDaily > 0 && this.processedToday >= this.maxProcessDaily) return false;
        if (!this.hasSpace()) return false;
        return true;
    }

    process(itemId) {
        if (!this.canProcess(itemId)) return null;
        const crop = dataLoader.getCrop(itemId);
        if (!crop) return null;

        const processedId = crop.processedItem;
        if (!processedId) return null;

        this.removeItem(itemId, 1);
        this.addItem(processedId, 1);
        this.processedToday++;

        return processedId;
    }

    resetDaily() {
        this.processedToday = 0;
    }

    getCropItems() {
        const result = {};
        for (const [id, count] of Object.entries(this.items)) {
            if (dataLoader.getCrop(id)) {
                result[id] = count;
            }
        }
        return result;
    }

    getToolItems() {
        const result = {};
        for (const [id, count] of Object.entries(this.items)) {
            const item = dataLoader.getItem(id);
            if (item && (item.type === 'fertilizer' || item.type === 'pesticide' || item.type === 'fungicide')) {
                result[id] = count;
            }
        }
        return result;
    }

    toJSON() {
        return {
            capacity: this.capacity,
            items: this.items,
            processedToday: this.processedToday,
            maxProcessDaily: this.maxProcessDaily
        };
    }

    static fromJSON(data) {
        const warehouse = new Warehouse(data.capacity);
        warehouse.items = data.items || {};
        warehouse.processedToday = data.processedToday || 0;
        warehouse.maxProcessDaily = data.maxProcessDaily || 0;
        return warehouse;
    }
}
