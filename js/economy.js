import { dataLoader } from './data.js';

export class Economy {
    constructor() {
        this.basePrices = {};
        this.priceModifiers = {};
        this.priceHistory = {};
        this.trend = 'stable';
    }

    init() {
        this._initBasePrices();
        this._rollDailyPrices();
    }

    _initBasePrices() {
        for (const [id, crop] of Object.entries(dataLoader.crops)) {
            this.basePrices[id] = crop.basePrice;
            this.priceHistory[id] = [crop.basePrice];
        }
        for (const [id, item] of Object.entries(dataLoader.items)) {
            if (item.basePrice) {
                this.basePrices[id] = item.basePrice;
                this.priceHistory[id] = [item.basePrice];
            }
        }
    }

    _rollDailyPrices() {
        this.priceModifiers = {};
        const trends = ['up', 'up', 'stable', 'stable', 'stable', 'down', 'down'];
        this.trend = trends[Math.floor(Math.random() * trends.length)];

        for (const id of Object.keys(this.basePrices)) {
            let mod = 1.0;
            switch (this.trend) {
                case 'up':
                    mod = 1.1 + Math.random() * 0.2;
                    break;
                case 'down':
                    mod = 0.8 + Math.random() * 0.1;
                    break;
                case 'stable':
                default:
                    mod = 0.9 + Math.random() * 0.2;
                    break;
            }
            mod = Math.round(mod * 100) / 100;
            this.priceModifiers[id] = mod;
            this.priceHistory[id].push(this.getCurrentPrice(id));
            if (this.priceHistory[id].length > 30) {
                this.priceHistory[id].shift();
            }
        }
    }

    getCurrentPrice(id) {
        const base = this.basePrices[id];
        if (!base) return 0;
        const mod = this.priceModifiers[id] || 1.0;
        return Math.round(base * mod);
    }

    getTrendText() {
        switch (this.trend) {
            case 'up': return '📈 上涨';
            case 'down': return '📉 下跌';
            default: return '➡️ 平稳';
        }
    }

    applyPriceBoost(multiplier, days) {
        for (const id of Object.keys(this.priceModifiers)) {
            this.priceModifiers[id] *= multiplier;
        }
        this._priceBoostDays = days;
    }

    dailyUpdate() {
        if (this._priceBoostDays && this._priceBoostDays > 0) {
            this._priceBoostDays--;
        } else {
            this._rollDailyPrices();
        }
    }

    toJSON() {
        return {
            basePrices: this.basePrices,
            priceModifiers: this.priceModifiers,
            priceHistory: this.priceHistory,
            trend: this.trend
        };
    }

    static fromJSON(data) {
        const economy = new Economy();
        Object.assign(economy, data);
        return economy;
    }
}

export class Wallet {
    constructor(initialMoney = 500) {
        this.money = initialMoney;
        this.totalEarned = 0;
        this.totalSpent = 0;
        this.dailyIncome = 0;
        this.dailyExpense = 0;
    }

    canAfford(amount) {
        return this.money >= amount;
    }

    earn(amount) {
        if (amount <= 0) return false;
        this.money += amount;
        this.totalEarned += amount;
        this.dailyIncome += amount;
        return true;
    }

    spend(amount) {
        if (amount <= 0) return false;
        if (!this.canAfford(amount)) return false;
        this.money -= amount;
        this.totalSpent += amount;
        this.dailyExpense += amount;
        return true;
    }

    resetDaily() {
        this.dailyIncome = 0;
        this.dailyExpense = 0;
    }

    isBankrupt() {
        return this.money < 0;
    }

    toJSON() {
        return {
            money: this.money,
            totalEarned: this.totalEarned,
            totalSpent: this.totalSpent,
            dailyIncome: this.dailyIncome,
            dailyExpense: this.dailyExpense
        };
    }

    static fromJSON(data) {
        const wallet = new Wallet();
        Object.assign(wallet, data);
        return wallet;
    }
}
