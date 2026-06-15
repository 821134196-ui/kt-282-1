import { dataLoader } from './data.js';

export class UIManager {
    constructor(game) {
        this.game = game;
        this.activePanel = null;
        this.shopTab = 'seeds';
        this.questsTab = 'daily';
        this.facilitiesTab = 'buildings';
        this.toastContainer = null;
    }

    init() {
        this.toastContainer = document.getElementById('toast-container');
        this._bindStaticEvents();
    }

    _bindStaticEvents() {
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.game.currentTool = btn.dataset.tool;
            });
        });

        document.querySelectorAll('.panel-btn[data-panel]').forEach(btn => {
            btn.addEventListener('click', () => {
                const panelId = btn.dataset.panel;
                this.togglePanel(panelId);
            });
        });

        document.querySelectorAll('.close-btn[data-close]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closePanel(btn.dataset.close);
            });
        });

        document.querySelectorAll('.panel-tabs').forEach(tabContainer => {
            const parentPanel = tabContainer.closest('.panel');
            if (!parentPanel) return;
            const panelId = parentPanel.id.replace('panel-', '');

            tabContainer.querySelectorAll('.tab-btn').forEach(tab => {
                tab.addEventListener('click', () => {
                    tabContainer.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    this._setTab(panelId, tab.dataset.tab);
                    this.renderPanel(panelId);
                });
            });
        });

        document.getElementById('btn-save').addEventListener('click', () => {
            this.game.saveCurrentGame();
            this.showToast('游戏已保存', 'success');
        });

        document.getElementById('btn-menu').addEventListener('click', () => {
            this.game.backToMenu();
        });

        document.getElementById('btn-next-day').addEventListener('click', () => {
            this.game.nextDay();
        });

        document.getElementById('btn-close-report').addEventListener('click', () => {
            document.getElementById('daily-report').classList.add('hidden');
        });
    }

    _setTab(panelId, tab) {
        switch (panelId) {
            case 'shop': this.shopTab = tab; break;
            case 'quests': this.questsTab = tab; break;
            case 'facilities': this.facilitiesTab = tab; break;
        }
    }

    togglePanel(panelId) {
        const panel = document.getElementById(`panel-${panelId}`);
        if (!panel) return;

        if (this.activePanel === panelId) {
            this.closePanel(panelId);
        } else {
            if (this.activePanel) {
                this.closePanel(this.activePanel);
            }
            this.openPanel(panelId);
        }
    }

    openPanel(panelId) {
        const panel = document.getElementById(`panel-${panelId}`);
        if (!panel) return;
        panel.classList.remove('hidden');
        this.activePanel = panelId;
        this.renderPanel(panelId);
    }

    closePanel(panelId) {
        const panel = document.getElementById(`panel-${panelId}`);
        if (!panel) return;
        panel.classList.add('hidden');
        if (this.activePanel === panelId) {
            this.activePanel = null;
        }
    }

    renderPanel(panelId) {
        switch (panelId) {
            case 'shop': this.renderShop(); break;
            case 'warehouse': this.renderWarehouse(); break;
            case 'quests': this.renderQuests(); break;
            case 'facilities': this.renderFacilities(); break;
            case 'achievements': this.renderAchievements(); break;
        }
    }

    renderShop() {
        const container = document.getElementById('shop-content');
        const trend = document.getElementById('market-trend');
        trend.textContent = this.game.economy.getTrendText();

        const season = this.game.time.season;
        let html = '';

        if (this.shopTab === 'seeds') {
            const seeds = this.game.shop.getAvailableSeeds(season);
            html = seeds.map(crop => {
                const price = this.game.shop.getSeedPrice(crop.id);
                const canAfford = this.game.wallet.canAfford(price);
                return `
                    <div class="shop-item">
                        <div class="item-icon">${crop.seedIcon}</div>
                        <div class="item-info">
                            <div class="item-name">${crop.name}种子</div>
                            <div class="item-desc">${crop.description}</div>
                            <div class="item-desc">生长周期: ${crop.growthDays}天 | 产量: ${crop.yieldMin}-${crop.yieldMax}</div>
                            <div class="item-price">💰 ${price}</div>
                        </div>
                        <button class="buy-btn" data-action="buy-seed" data-id="${crop.id}" ${canAfford ? '' : 'disabled'}>购买</button>
                    </div>
                `;
            }).join('');
        } else if (this.shopTab === 'items') {
            const items = this.game.shop.getAvailableItems();
            html = items.map(item => {
                const price = this.game.shop.getItemPrice(item.id);
                const canAfford = this.game.wallet.canAfford(price);
                return `
                    <div class="shop-item">
                        <div class="item-icon">${item.icon}</div>
                        <div class="item-info">
                            <div class="item-name">${item.name}</div>
                            <div class="item-desc">${item.description}</div>
                            <div class="item-price">💰 ${price}</div>
                        </div>
                        <button class="buy-btn" data-action="buy-item" data-id="${item.id}" ${canAfford ? '' : 'disabled'}>购买</button>
                    </div>
                `;
            }).join('');
        } else if (this.shopTab === 'sell') {
            const sellable = Object.entries(this.game.warehouse.items).filter(([id]) => {
                const crop = dataLoader.getCrop(id);
                const item = dataLoader.getItem(id);
                return crop || (item && (item.type === 'processed' || item.type === 'animal_product'));
            });

            if (sellable.length === 0) {
                html = '<p style="text-align:center;color:#8b6914;padding:20px;">仓库中没有可出售的物品</p>';
            } else {
                html = sellable.map(([id, count]) => {
                    const crop = dataLoader.getCrop(id);
                    const item = dataLoader.getItem(id);
                    const name = crop ? crop.name : (item ? item.name : id);
                    const icon = crop ? crop.icon : (item ? item.icon : '📦');
                    const price = this.game.shop.getSellPrice(id);
                    return `
                        <div class="shop-item">
                            <div class="item-icon">${icon}</div>
                            <div class="item-info">
                                <div class="item-name">${name} x${count}</div>
                                <div class="item-price">💰 ${price} / 个</div>
                            </div>
                            <button class="sell-btn" data-action="sell-one" data-id="${id}">卖1</button>
                            <button class="sell-btn" data-action="sell-all" data-id="${id}">全卖</button>
                        </div>
                    `;
                }).join('');
            }
        }

        container.innerHTML = html || '<p style="text-align:center;color:#8b6914;padding:20px;">暂无商品</p>';

        container.querySelectorAll('button[data-action]').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                this._handleShopAction(action, id);
            });
        });
    }

    _handleShopAction(action, id) {
        let result;
        switch (action) {
            case 'buy-seed':
                result = this.game.shop.buySeed(id, 1);
                break;
            case 'buy-item':
                result = this.game.shop.buyItem(id, 1);
                break;
            case 'sell-one':
                result = this.game.shop.sellItem(id, 1);
                if (result.success) {
                    this.game.quests.updateProgress('sell', result.amount, id);
                    this.game.achievements.record('money', result.amount);
                }
                break;
            case 'sell-all':
                result = this.game.shop.sellAll(id);
                if (result.success) {
                    this.game.quests.updateProgress('sell', result.amount, id);
                    this.game.achievements.record('money', result.amount);
                }
                break;
        }

        if (result) {
            this.showToast(result.message, result.success ? 'success' : 'error');
            this.game.updateHUD();
            this.renderShop();
            if (this.activePanel) this.renderPanel(this.activePanel);
            this.game.checkAchievements();
        }
    }

    renderWarehouse() {
        const container = document.getElementById('warehouse-content');
        const capacityEl = document.getElementById('warehouse-capacity');
        const warehouse = this.game.warehouse;
        const total = warehouse.getTotalCount();
        capacityEl.textContent = `${total}/${warehouse.capacity}`;

        const entries = Object.entries(warehouse.items);
        if (entries.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:#8b6914;padding:20px;">仓库空空如也</p>';
            return;
        }

        let html = entries.map(([id, count]) => {
            let name, icon, desc, canProcess = false;
            const crop = dataLoader.getCrop(id);
            const item = dataLoader.getItem(id);

            if (crop) {
                name = crop.name;
                icon = crop.icon;
                desc = `生长周期${crop.growthDays}天，售价${this.game.economy.getCurrentPrice(id)}金币`;
                canProcess = crop.canProcess && warehouse.canProcess(id);
            } else if (item) {
                name = item.name;
                icon = item.icon;
                desc = item.description;
            } else {
                name = id;
                icon = '📦';
                desc = '未知物品';
            }

            const processBtn = canProcess ? `<button class="action-btn" data-action="process" data-id="${id}">加工</button>` : '';

            return `
                <div class="warehouse-item">
                    <div class="item-icon">${icon}</div>
                    <div class="item-info">
                        <div class="item-name">${name} x${count}</div>
                        <div class="item-desc">${desc}</div>
                    </div>
                    ${processBtn}
                </div>
            `;
        }).join('');

        container.innerHTML = html;

        container.querySelectorAll('button[data-action="process"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const result = this.game.warehouse.process(id);
                if (result) {
                    const processed = dataLoader.getItem(result);
                    this.showToast(`加工成功：${processed ? processed.name : result}`, 'success');
                    this.game.quests.stats.processCount++;
                    this.game.achievements.record('process', 1);
                    this.renderWarehouse();
                } else {
                    this.showToast('加工失败', 'error');
                }
            });
        });
    }

    renderQuests() {
        const container = document.getElementById('quests-content');
        let html = '';

        if (this.questsTab === 'daily') {
            html = this.game.quests.dailyQuests.map(q => {
                const pct = Math.min(100, (q.progress / q.target) * 100);
                let statusClass = 'active';
                let statusText = '进行中';
                if (q.claimed) { statusClass = 'claimed'; statusText = '已领取'; }
                else if (q.completed) { statusClass = 'completed'; statusText = '已完成'; }

                const claimBtn = (q.completed && !q.claimed)
                    ? `<button class="action-btn" data-action="claim-daily" data-id="${q.id}">领取</button>`
                    : '';

                return `
                    <div class="quest-item">
                        <div class="item-icon">📋</div>
                        <div class="item-info">
                            <div class="item-name">${q.name}</div>
                            <div class="item-desc">${q.description}</div>
                            <div class="item-desc">奖励：💰 ${q.reward.money}</div>
                            <div class="quest-progress"><div class="quest-progress-bar" style="width:${pct}%"></div></div>
                            <span class="quest-status ${statusClass}">${statusText} ${q.progress}/${q.target}</span>
                        </div>
                        ${claimBtn}
                    </div>
                `;
            }).join('');
        } else {
            html = this.game.quests.bountyQuests.map(q => {
                const pct = Math.min(100, (q.progress / q.target) * 100);
                let statusClass = 'active';
                let statusText = '进行中';
                if (q.claimed) { statusClass = 'claimed'; statusText = '已领取'; }
                else if (q.completed) { statusClass = 'completed'; statusText = '已完成'; }

                const claimBtn = (q.completed && !q.claimed)
                    ? `<button class="action-btn" data-action="claim-bounty" data-id="${q.id}">领取</button>`
                    : '';

                const rewardText = q.rewards.item
                    ? `💰 ${q.rewards.money} + ${dataLoader.getItem(q.rewards.item)?.name || ''} x${q.rewards.amount}`
                    : `💰 ${q.rewards.money}`;

                return `
                    <div class="quest-item">
                        <div class="item-icon">🏆</div>
                        <div class="item-info">
                            <div class="item-name">${q.name}</div>
                            <div class="item-desc">${q.description}</div>
                            <div class="item-desc">奖励：${rewardText}</div>
                            <div class="quest-progress"><div class="quest-progress-bar" style="width:${pct}%"></div></div>
                            <span class="quest-status ${statusClass}">${statusText} ${q.progress}/${q.target}</span>
                        </div>
                        ${claimBtn}
                    </div>
                `;
            }).join('');
        }

        container.innerHTML = html || '<p style="text-align:center;color:#8b6914;padding:20px;">暂无任务</p>';

        container.querySelectorAll('button[data-action="claim-daily"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const reward = this.game.quests.claimDailyQuest(btn.dataset.id);
                if (reward) {
                    this.game.wallet.earn(reward.money);
                    this.showToast(`领取奖励：${reward.money}金币`, 'success');
                    this.game.updateHUD();
                    this.renderQuests();
                    this.game.checkAchievements();
                }
            });
        });

        container.querySelectorAll('button[data-action="claim-bounty"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const reward = this.game.quests.claimBountyQuest(btn.dataset.id);
                if (reward) {
                    this.game.wallet.earn(reward.money);
                    if (reward.item) {
                        this.game.warehouse.addItem(reward.item, reward.amount || 1);
                    }
                    this.showToast(`领取悬赏奖励！`, 'success');
                    this.game.updateHUD();
                    this.renderQuests();
                    this.game.checkAchievements();
                }
            });
        });
    }

    renderFacilities() {
        const container = document.getElementById('facilities-content');
        let html = '';

        if (this.facilitiesTab === 'buildings') {
            const buildings = Object.values(dataLoader.facilities.buildings);
            html = buildings.map(b => {
                const bd = this.game.facilities.getBuildingData(b.id);
                const next = bd.nextLevelData;
                const canUpgrade = next && this.game.wallet.canAfford(next.cost);

                const nextDesc = next ? next.description : '已达最高级';
                const upgradeBtn = next
                    ? `<button class="action-btn" data-action="upgrade-building" data-id="${b.id}" ${canUpgrade ? '' : 'disabled'}>升级 💰${next.cost}</button>`
                    : '';

                return `
                    <div class="facility-item">
                        <div class="item-icon">${b.icon}</div>
                        <div class="item-info">
                            <div class="item-name">${b.name} <span class="facility-level">Lv.${bd.currentLevel}</span></div>
                            <div class="item-desc">${b.description}</div>
                            <div class="item-desc">下一级：${nextDesc}</div>
                        </div>
                        ${upgradeBtn}
                    </div>
                `;
            }).join('');
        } else if (this.facilitiesTab === 'machines') {
            const machines = Object.values(dataLoader.facilities.machines);
            html = machines.map(m => {
                const owned = this.game.facilities.hasMachine(m.id);
                const canBuy = !owned && this.game.wallet.canAfford(m.cost);

                const buyBtn = owned
                    ? '<span class="quest-status completed">已拥有</span>'
                    : `<button class="action-btn" data-action="buy-machine" data-id="${m.id}" ${canBuy ? '' : 'disabled'}>购买 💰${m.cost}</button>`;

                return `
                    <div class="facility-item">
                        <div class="item-icon">${m.icon}</div>
                        <div class="item-info">
                            <div class="item-name">${m.name}</div>
                            <div class="item-desc">${m.description}</div>
                        </div>
                        ${buyBtn}
                    </div>
                `;
            }).join('');
        } else if (this.facilitiesTab === 'livestock') {
            const livestock = Object.values(dataLoader.facilities.livestock);
            const capacity = this.game.facilities.getLivestockCapacity();
            const owned = this.game.livestock.getCount();

            html = `<p style="color:#5d4037;margin-bottom:12px;">围栏容量：${owned}/${capacity}</p>`;

            if (capacity === 0) {
                html += '<p style="text-align:center;color:#8b6914;padding:12px;">请先建造牲畜围栏</p>';
            } else {
                html += livestock.map(a => {
                    const canBuy = this.game.livestock.canBuyAnimal(a.id, capacity, this.game.wallet);
                    const count = this.game.livestock.animals.filter(x => x.id === a.id).length;

                    return `
                        <div class="facility-item">
                            <div class="item-icon">${a.icon}</div>
                            <div class="item-info">
                                <div class="item-name">${a.name} (已有${count}只)</div>
                                <div class="item-desc">${a.description}</div>
                            </div>
                            <button class="action-btn" data-action="buy-livestock" data-id="${a.id}" ${canBuy ? '' : 'disabled'}>购买 💰${a.cost}</button>
                        </div>
                    `;
                }).join('');
            }
        }

        container.innerHTML = html;

        container.querySelectorAll('button[data-action="upgrade-building"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const result = this.game.facilities.upgradeBuilding(btn.dataset.id, this.game.wallet);
                this.showToast(result.message, result.success ? 'success' : 'error');
                if (result.success) {
                    if (btn.dataset.id === 'warehouse') {
                        this.game.warehouse.upgradeCapacity(this.game.facilities.getWarehouseCapacity());
                    }
                    if (btn.dataset.id === 'processor') {
                        this.game.warehouse.maxProcessDaily = this.game.facilities.getProcessorDailyLimit();
                    }
                    this.game.updateHUD();
                }
                this.renderFacilities();
                this.game.checkAchievements();
            });
        });

        container.querySelectorAll('button[data-action="buy-machine"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const result = this.game.facilities.buyMachine(btn.dataset.id, this.game.wallet);
                this.showToast(result.message, result.success ? 'success' : 'error');
                this.game.updateHUD();
                this.renderFacilities();
            });
        });

        container.querySelectorAll('button[data-action="buy-livestock"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const capacity = this.game.facilities.getLivestockCapacity();
                const result = this.game.livestock.buyAnimal(btn.dataset.id, capacity, this.game.wallet, this.game.warehouse);
                this.showToast(result.message, result.success ? 'success' : 'error');
                if (result.success) {
                    this.game.achievements.record('livestock', 1);
                }
                this.game.updateHUD();
                this.renderFacilities();
                this.game.checkAchievements();
            });
        });
    }

    renderAchievements() {
        const container = document.getElementById('achievements-content');
        const achievements = this.game.achievements.getAll();

        let html = achievements.map(a => `
            <div class="achievement-item ${a.unlocked ? 'unlocked' : 'locked'}">
                <div class="item-icon">${a.icon}</div>
                <div class="item-info">
                    <div class="item-name">${a.name} ${a.unlocked ? '✅' : '🔒'}</div>
                    <div class="item-desc">${a.description}</div>
                    ${a.rewards.money ? `<div class="item-desc">奖励：💰 ${a.rewards.money}</div>` : ''}
                </div>
            </div>
        `).join('');

        container.innerHTML = html;
    }

    updateHUD() {
        document.getElementById('stat-money').textContent = this.game.wallet.money;
        document.getElementById('stat-date').textContent = this.game.time.dateString;
        document.getElementById('stat-time').textContent = this.game.time.timeString;
        const weather = this.game.weather.currentWeather;
        document.getElementById('stat-weather').textContent = weather ? `${weather.icon} ${weather.name}` : '--';
    }

    showToast(message, type = 'default') {
        if (!this.toastContainer) return;
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        this.toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    showEventPopup(event, onChoice) {
        const popup = document.getElementById('event-popup');
        document.getElementById('event-title').textContent = `${event.icon} ${event.name}`;
        document.getElementById('event-desc').textContent = event.description;

        const choicesContainer = document.getElementById('event-choices');
        choicesContainer.innerHTML = event.choices.map((choice, i) => `
            <button class="btn" data-choice="${i}">${choice.text}</button>
        `).join('');

        choicesContainer.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.choice);
                popup.classList.add('hidden');
                onChoice(event.choices[index]);
            });
        });

        popup.classList.remove('hidden');
    }

    showDailyReport(report) {
        const popup = document.getElementById('daily-report');
        const content = document.getElementById('report-content');

        let incomeHtml = '';
        let expenseHtml = '';
        let totalIncome = 0;
        let totalExpense = 0;

        for (const item of report.income) {
            incomeHtml += `<div class="report-row income"><span>${item.name}</span><span>+${item.amount}</span></div>`;
            totalIncome += item.amount;
        }
        for (const item of report.expense) {
            expenseHtml += `<div class="report-row expense"><span>${item.name}</span><span>-${item.amount}</span></div>`;
            totalExpense += item.amount;
        }

        content.innerHTML = `
            <div class="report-section">
                <h3>📊 ${report.date}</h3>
                <div class="report-row"><span>天气</span><span>${report.weather}</span></div>
                ${report.festival ? `<div class="report-row"><span>节日</span><span>${report.festival}</span></div>` : ''}
            </div>
            <div class="report-section">
                <h3>💰 收入</h3>
                ${incomeHtml || '<div class="report-row"><span>无</span><span>0</span></div>'}
            </div>
            <div class="report-section">
                <h3>💸 支出</h3>
                ${expenseHtml || '<div class="report-row"><span>无</span><span>0</span></div>'}
            </div>
            <div class="report-total">
                <span>今日净收入</span>
                <span style="color:${totalIncome - totalExpense >= 0 ? '#2e7d32' : '#c62828'}">${totalIncome - totalExpense >= 0 ? '+' : ''}${totalIncome - totalExpense}</span>
            </div>
        `;

        popup.classList.remove('hidden');
    }

    showGameOver() {
        document.getElementById('gameover').classList.remove('hidden');
    }

    hideGameOver() {
        document.getElementById('gameover').classList.add('hidden');
    }
}
