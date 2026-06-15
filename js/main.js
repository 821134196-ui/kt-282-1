import { Game } from './game.js';
import { dataLoader } from './data.js';
import { saveManager } from './save.js';

async function main() {
    await dataLoader.loadAll();

    const canvas = document.getElementById('game-canvas');
    let game = null;

    function showMenu() {
        document.getElementById('main-menu').classList.remove('hidden');
        document.getElementById('load-menu').classList.add('hidden');
        document.getElementById('top-bar').classList.add('hidden');
        document.getElementById('bottom-bar').classList.add('hidden');
        document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
        document.getElementById('gameover').classList.add('hidden');
        document.getElementById('daily-report').classList.add('hidden');
    }

    function startNewGame() {
        game = new Game(canvas);
        game.initNewGame();
    }

    function loadGame(slotIndex) {
        game = new Game(canvas);
        if (game.loadGame(slotIndex)) {
            document.getElementById('load-menu').classList.add('hidden');
        } else {
            alert('存档加载失败');
        }
    }

    function renderSaveSlots() {
        const container = document.getElementById('save-slots');
        const saves = saveManager.listSaves();
        let html = '';

        for (let i = 0; i < 5; i++) {
            const save = saves[i];
            if (save) {
                const state = save.data;
                const timeInfo = state.time
                    ? `${state.time.year ? '第' + state.time.year + '年 ' : ''}${state.time.seasonIndex !== undefined
                        ? ['春', '夏', '秋', '冬'][state.time.seasonIndex] : ''}季 第${state.time.day || 1}天`
                    : '未知进度';

                html += `
                    <div class="save-slot" data-slot="${i}">
                        <div class="save-slot-name">${save.name}</div>
                        <div class="save-slot-info">💰 ${state.wallet?.money || 0} | ${timeInfo}</div>
                        <div class="save-slot-info">保存时间：${saveManager.formatDate(save.timestamp)}</div>
                        <div class="save-slot-actions">
                            <button class="btn btn-primary" data-load="${i}">读取</button>
                            <button class="btn" data-delete="${i}">删除</button>
                        </div>
                    </div>
                `;
            } else {
                html += `
                    <div class="save-slot empty">
                        <div class="save-slot-name">存档 ${i + 1}（空）</div>
                        <div class="save-slot-info">暂无存档数据</div>
                    </div>
                `;
            }
        }

        container.innerHTML = html;

        container.querySelectorAll('button[data-load]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                loadGame(parseInt(btn.dataset.load));
            });
        });

        container.querySelectorAll('button[data-delete]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.delete);
                if (confirm('确定要删除这个存档吗？')) {
                    saveManager.deleteSave(idx);
                    renderSaveSlots();
                }
            });
        });
    }

    document.getElementById('btn-new-game').addEventListener('click', () => {
        if (confirm('开始新游戏？当前未保存的进度将丢失。')) {
            startNewGame();
        }
    });

    document.getElementById('btn-load-game').addEventListener('click', () => {
        renderSaveSlots();
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('load-menu').classList.remove('hidden');
    });

    document.getElementById('btn-back-menu').addEventListener('click', showMenu);

    document.getElementById('btn-about').addEventListener('click', () => {
        alert('🌾 田园物语 - 农场种植经营游戏\n\n' +
            '玩法：开垦土地→播种→浇水→施肥→收获→出售\n' +
            '注意天气变化、四季轮替和病虫害\n' +
            '升级设施、完成任务、积累财富！');
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        document.getElementById('gameover').classList.add('hidden');
        startNewGame();
    });

    document.getElementById('btn-gameover-menu').addEventListener('click', showMenu);

    showMenu();
}

main().catch(err => {
    console.error('Failed to start game:', err);
    alert('游戏加载失败：' + err.message);
});
