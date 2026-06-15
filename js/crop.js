import { dataLoader } from './data.js';

export class CropRenderer {
    constructor(ctx, tileSize = 64) {
        this.ctx = ctx;
        this.tileSize = tileSize;
    }

    drawTile(tile, offsetX = 0, offsetY = 0) {
        const x = offsetX + tile.x * this.tileSize;
        const y = offsetY + tile.y * this.tileSize;

        this._drawSoil(tile, x, y);

        if (tile.watered) {
            this._drawWatered(x, y);
        }

        if (tile.hasCrop()) {
            this._drawCrop(tile, x, y);
        }

        if (tile.hasPest) {
            this._drawOverlay(x, y, '🦗', '#ff5722');
        } else if (tile.hasDisease) {
            this._drawOverlay(x, y, '🦠', '#9c27b0');
        }

        if (tile.isWithered()) {
            this._drawOverlay(x, y, '💀', '#424242');
        }

        if (tile.isGreenhouse) {
            this._drawGreenhouseBorder(x, y);
        }

        if (tile.fertilized) {
            this._drawFertilizerIndicator(x, y);
        }
    }

    _drawSoil(tile, x, y) {
        const ctx = this.ctx;
        const size = this.tileSize;

        if (tile.state === 'grass') {
            ctx.fillStyle = tile.isGreenhouse ? '#7cb342' : '#8bc34a';
        } else {
            ctx.fillStyle = tile.watered ? '#6d4c41' : '#8d6e63';
        }
        ctx.fillRect(x, y, size, size);

        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

        if (tile.state === 'tilled' || tile.state === 'planted') {
            ctx.strokeStyle = 'rgba(0,0,0,0.1)';
            ctx.lineWidth = 1;
            for (let i = 1; i < 4; i++) {
                const ly = y + (size / 4) * i;
                ctx.beginPath();
                ctx.moveTo(x + 4, ly);
                ctx.lineTo(x + size - 4, ly);
                ctx.stroke();
            }
        }

        if (tile.state === 'grass') {
            ctx.font = `${size * 0.25}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(46, 125, 50, 0.4)';
            const dots = [[0.2, 0.3], [0.7, 0.6], [0.4, 0.8], [0.8, 0.2]];
            dots.forEach(([dx, dy]) => {
                ctx.fillText('·', x + size * dx, y + size * dy);
            });
        }
    }

    _drawWatered(x, y) {
        const ctx = this.ctx;
        const size = this.tileSize;
        ctx.fillStyle = 'rgba(33, 150, 243, 0.15)';
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
    }

    _drawCrop(tile, x, y) {
        const crop = tile.getCropData();
        if (!crop) return;

        const stage = tile.getCurrentStage();
        const stageData = crop.stages[Math.min(stage, crop.stages.length - 1)];
        const icon = stageData.icon;

        const ctx = this.ctx;
        const size = this.tileSize;

        ctx.font = `${size * 0.7}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const cx = x + size / 2;
        const cy = y + size / 2;

        if (tile.isMature() && !tile.isWithered()) {
            ctx.shadowColor = '#ffd54f';
            ctx.shadowBlur = 10;
        }

        ctx.fillText(icon, cx, cy);
        ctx.shadowBlur = 0;

        if (tile.regrowth && tile.harvestedCount > 0 && !tile.isMature()) {
            ctx.font = `${size * 0.18}px sans-serif`;
            ctx.fillStyle = '#ff9800';
            ctx.fillText('再生中', cx, y + size - 8);
        }
    }

    _drawOverlay(x, y, icon, color) {
        const ctx = this.ctx;
        const size = this.tileSize;
        ctx.font = `${size * 0.35}px serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(icon, x + size - 4, y + 2);
    }

    _drawGreenhouseBorder(x, y) {
        const ctx = this.ctx;
        const size = this.tileSize;
        ctx.strokeStyle = '#00bcd4';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
    }

    _drawFertilizerIndicator(x, y) {
        const ctx = this.ctx;
        const size = this.tileSize;
        ctx.font = `${size * 0.25}px serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('✨', x + 2, y + 2);
    }

    drawTileHighlight(tile, offsetX, offsetY, color = 'rgba(255, 213, 79, 0.4)') {
        const ctx = this.ctx;
        const x = offsetX + tile.x * this.tileSize;
        const y = offsetY + tile.y * this.tileSize;
        const size = this.tileSize;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, size, size);
    }

    drawGrid(farmGrid, offsetX = 0, offsetY = 0) {
        for (let tile of farmGrid.tiles) {
            this.drawTile(tile, offsetX, offsetY);
        }
    }
}

export class CropInfo {
    static getGrowthProgress(tile) {
        const crop = tile.getCropData();
        if (!crop) return 0;
        return Math.min(100, (tile.actualGrowth / crop.growthDays) * 100);
    }

    static getEstimatedDays(tile) {
        const crop = tile.getCropData();
        if (!crop) return 0;
        if (tile.isMature()) return 0;
        const remaining = crop.growthDays - tile.actualGrowth;
        return Math.ceil(remaining);
    }

    static getStatusText(tile) {
        if (tile.isEmpty()) return '空地';
        if (!tile.hasCrop()) return '已开垦';
        if (tile.isWithered()) return '已枯萎';
        if (tile.isMature()) return '可收获';

        const crop = tile.getCropData();
        const stage = tile.getCurrentStage();
        const stageName = crop.stages[stage] ? crop.stages[stage].name : '生长中';

        let status = stageName;
        if (tile.hasPest) status += ' · 虫害';
        if (tile.hasDisease) status += ' · 病害';
        if (!tile.watered) status += ' · 缺水';

        return status;
    }
}
