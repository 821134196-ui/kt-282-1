import { dataLoader } from './data.js';

export class QuestManager {
    constructor() {
        this.dailyQuests = [];
        this.bountyQuests = [];
        this.claimedBounties = [];
        this.stats = {
            harvestCount: 0,
            plantCount: 0,
            waterCount: 0,
            sellValue: 0,
            uniqueCrops: new Set(),
            processCount: 0,
            moneyEarned: 0
        };
    }

    init() {
        this._initBountyQuests();
        this.generateDailyQuests();
    }

    _initBountyQuests() {
        this.bountyQuests = dataLoader.quests.bounty_quests.map(q => ({
            ...q,
            progress: 0,
            claimed: false,
            completed: false,
            startDay: 0
        }));
    }

    generateDailyQuests(season = 'spring') {
        const templates = dataLoader.quests.daily_quest_templates;
        this.dailyQuests = [];

        const shuffled = [...templates].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 3);

        for (const template of selected) {
            const quest = this._instantiateQuest(template, season);
            if (quest) this.dailyQuests.push(quest);
        }
    }

    _instantiateQuest(template, season) {
        const paramIndex = Math.floor(Math.random() * template.params.amount.length);
        const amount = template.params.amount[paramIndex];
        const reward = template.rewards.money[paramIndex];

        let quest = {
            id: `${template.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            templateId: template.id,
            name: template.name,
            description: template.description,
            type: template.type,
            target: amount,
            progress: 0,
            reward: { money: reward },
            claimed: false,
            completed: false
        };

        if (template.type === 'harvest_specific') {
            const available = template.cropPool.filter(cid => {
                const crop = dataLoader.getCrop(cid);
                return crop && crop.seasons.includes(season);
            });
            if (available.length === 0) return null;

            const cropId = available[Math.floor(Math.random() * available.length)];
            const crop = dataLoader.getCrop(cropId);
            quest.cropId = cropId;
            quest.name = quest.name.replace('{crop}', crop.name);
            quest.description = quest.description
                .replace('{amount}', amount)
                .replace('{crop_name}', crop.name);
        } else {
            quest.description = quest.description.replace('{amount}', amount);
        }

        return quest;
    }

    updateProgress(type, value, cropId = null) {
        this._updateStats(type, value, cropId);

        for (const quest of this.dailyQuests) {
            if (quest.claimed || quest.completed) continue;

            let matched = false;
            if (quest.type === type) {
                if (type === 'harvest_specific') {
                    if (quest.cropId === cropId) matched = true;
                } else {
                    matched = true;
                }
            }

            if (matched) {
                quest.progress = Math.min(quest.target, quest.progress + value);
                if (quest.progress >= quest.target) {
                    quest.completed = true;
                }
            }
        }

        this._updateBountyProgress();
    }

    _updateStats(type, value, cropId) {
        switch (type) {
            case 'harvest':
                this.stats.harvestCount += value;
                if (cropId) this.stats.uniqueCrops.add(cropId);
                break;
            case 'plant':
                this.stats.plantCount += value;
                break;
            case 'water':
                this.stats.waterCount += value;
                break;
            case 'sell':
                this.stats.sellValue += value;
                break;
        }
    }

    _updateBountyProgress() {
        for (const quest of this.bountyQuests) {
            if (quest.claimed || quest.completed) continue;

            switch (quest.type) {
                case 'money_target':
                    quest.progress = this.stats.moneyEarned;
                    break;
                case 'harvest_total':
                    quest.progress = this.stats.harvestCount;
                    break;
                case 'unlock_crops':
                    quest.progress = this.stats.uniqueCrops.size;
                    break;
                case 'money_total':
                    quest.progress = this.stats.moneyEarned;
                    break;
            }

            if (quest.progress >= quest.target) {
                quest.completed = true;
            }
        }
    }

    claimDailyQuest(questId) {
        const quest = this.dailyQuests.find(q => q.id === questId);
        if (!quest || !quest.completed || quest.claimed) return null;
        quest.claimed = true;
        return quest.reward;
    }

    claimBountyQuest(questId) {
        const quest = this.bountyQuests.find(q => q.id === questId);
        if (!quest || !quest.completed || quest.claimed) return null;
        quest.claimed = true;
        this.claimedBounties.push(questId);
        return quest.reward;
    }

    dailyUpdate() {
        this.dailyQuests = this.dailyQuests.filter(q => !q.claimed);
        this.stats.processCount = 0;
    }

    toJSON() {
        return {
            dailyQuests: this.dailyQuests,
            bountyQuests: this.bountyQuests,
            claimedBounties: this.claimedBounties,
            stats: {
                harvestCount: this.stats.harvestCount,
                plantCount: this.stats.plantCount,
                waterCount: this.stats.waterCount,
                sellValue: this.stats.sellValue,
                uniqueCrops: Array.from(this.stats.uniqueCrops),
                processCount: this.stats.processCount,
                moneyEarned: this.stats.moneyEarned
            }
        };
    }

    static fromJSON(data) {
        const qm = new QuestManager();
        qm.dailyQuests = data.dailyQuests || [];
        qm.bountyQuests = data.bountyQuests || [];
        qm.claimedBounties = data.claimedBounties || [];
        if (data.stats) {
            qm.stats = {
                harvestCount: data.stats.harvestCount || 0,
                plantCount: data.stats.plantCount || 0,
                waterCount: data.stats.waterCount || 0,
                sellValue: data.stats.sellValue || 0,
                uniqueCrops: new Set(data.stats.uniqueCrops || []),
                processCount: data.stats.processCount || 0,
                moneyEarned: data.stats.moneyEarned || 0
            };
        }
        return qm;
    }
}
