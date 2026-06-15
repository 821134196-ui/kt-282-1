const SAVE_KEY = 'farm_game_saves_v1';
const MAX_SLOTS = 5;

export class SaveManager {
    constructor() {
        this.autoSaveSlot = 0;
    }

    listSaves() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return [];
            const data = JSON.parse(raw);
            return Array.isArray(data) ? data : [];
        } catch (e) {
            console.error('Failed to load saves:', e);
            return [];
        }
    }

    saveGame(slotIndex, gameState, slotName = null) {
        const saves = this.listSaves();
        while (saves.length <= slotIndex) saves.push(null);

        const saveData = {
            name: slotName || `存档 ${slotIndex + 1}`,
            timestamp: Date.now(),
            data: gameState
        };

        saves[slotIndex] = saveData;

        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
            return true;
        } catch (e) {
            console.error('Failed to save:', e);
            return false;
        }
    }

    autoSave(gameState) {
        return this.saveGame(this.autoSaveSlot, gameState, '自动存档');
    }

    loadGame(slotIndex) {
        const saves = this.listSaves();
        if (slotIndex < 0 || slotIndex >= saves.length || !saves[slotIndex]) {
            return null;
        }
        return saves[slotIndex];
    }

    deleteSave(slotIndex) {
        const saves = this.listSaves();
        if (slotIndex < 0 || slotIndex >= saves.length) return false;
        saves[slotIndex] = null;
        localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
        return true;
    }

    hasSave(slotIndex) {
        const saves = this.listSaves();
        return slotIndex < saves.length && saves[slotIndex] !== null;
    }

    formatDate(timestamp) {
        const d = new Date(timestamp);
        return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    }
}

export const saveManager = new SaveManager();
