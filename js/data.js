export class DataLoader {
    constructor() {
        this.crops = {};
        this.items = {};
        this.events = {};
        this.quests = {};
        this.achievements = [];
        this.facilities = {};
        this.loaded = false;
    }

    async loadAll() {
        const [crops, items, events, quests, achievements, facilities] = await Promise.all([
            this._loadJson('data/crops.json'),
            this._loadJson('data/items.json'),
            this._loadJson('data/events.json'),
            this._loadJson('data/quests.json'),
            this._loadJson('data/achievements.json'),
            this._loadJson('data/facilities.json')
        ]);

        this.crops = crops.crops;
        this.items = items.items;
        this.events = events;
        this.quests = quests;
        this.achievements = achievements.achievements;
        this.facilities = facilities;
        this.loaded = true;
    }

    async _loadJson(path) {
        const response = await fetch(path);
        if (!response.ok) {
            throw new Error(`Failed to load ${path}`);
        }
        return response.json();
    }

    getCrop(id) {
        return this.crops[id] || null;
    }

    getItem(id) {
        return this.items[id] || null;
    }

    getCropsBySeason(season) {
        return Object.values(this.crops).filter(c => c.seasons.includes(season));
    }

    getItemsByType(type) {
        return Object.values(this.items).filter(i => i.type === type);
    }
}

export const dataLoader = new DataLoader();
