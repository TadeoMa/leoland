/**
 * MINIMINE - Inventory System
 */

const Inventory = {
    slots: [],           // Array of { id, name, icon, count, type }
    hotbar: [],          // References to slots (indices)
    selectedSlot: 0,
    maxSlots: 20,
    houseStorage: [],    // Items stored in house

    _defaultHotbar() {
        return [0, 1, 2, 3, 4, 5, 6, 7, 8];
    },

    _normalizeHotbar() {
        if (!Array.isArray(this.hotbar) || this.hotbar.length !== 9) {
            this.hotbar = this._defaultHotbar();
        }

        this.selectedSlot = Utils.clamp(this.selectedSlot, 0, this.hotbar.length - 1);
    },

    init() {
        this.slots = [];
        this.hotbar = this._defaultHotbar();
        this.selectedSlot = 0;
        this.houseStorage = [];

        // Starting inventory
        this.addItem('axe', 1);
        this.addItem('sword', 1);
        this.addItem('shovel', 1);
        this.addItem('pickaxe', 1);
        this._syncAdventItems();
    },

    _syncAdventItems() {
        const hasXmasSword = Boolean(window.LeoAdvent && window.LeoAdvent.hasReward('minimine_cane_wings'));
        if (hasXmasSword) {
            const owned = this.slots.some(s => s && s.id === 'xmas_cane_sword') ||
                          this.houseStorage.some(s => s && s.id === 'xmas_cane_sword');
            if (!owned) this.addItem('xmas_cane_sword', 1);
        } else {
            this.slots = this.slots.filter(s => s && s.id !== 'xmas_cane_sword');
            this.houseStorage = this.houseStorage.filter(s => s && s.id !== 'xmas_cane_sword');
        }
    },

    addItem(id, count = 1) {
        // Resources (mined materials) are tracked in Player.materials, not in inventory
        const isResource = CONFIG.BLOCKS[id] !== undefined;
        if (isResource) return false;

        // Check for tool/weapon duplicates
        const isTool = CONFIG.TOOLS[id] || CONFIG.ENCHANTED[id];
        if (isTool) {
            const existing = this.slots.find(s => s.id === id);
            if (existing) return true; // Already have it
        }

        if (this.slots.length >= this.maxSlots) return false;

        const toolDef = CONFIG.TOOLS[id] || CONFIG.ENCHANTED[id];
        const blockDef = CONFIG.BLOCKS[id];

        let item;
        if (toolDef) {
            item = {
                id,
                name: toolDef.name,
                icon: toolDef.icon,
                count: 1,
                type: toolDef.type || 'tool',
            };
        } else if (blockDef) {
            const icons = {
                wood: '🪵', sand: '🟡', stone: '🪨', hardstone: '⬛',
                iron: '🟤', gold: '🟡', diamond: '💎', emerald: '🟢',
                dirt: '🟫', grass: '🟩',
            };
            item = {
                id,
                name: id.charAt(0).toUpperCase() + id.slice(1),
                icon: icons[id] || '📦',
                count,
                type: 'resource',
            };
        } else {
            item = { id, name: id, icon: '📦', count, type: 'item' };
        }

        this.slots.push(item);
        return true;
    },

    removeItem(id, count = 1) {
        const idx = this.slots.findIndex(s => s.id === id);
        if (idx === -1) return false;
        
        this.slots[idx].count -= count;
        if (this.slots[idx].count <= 0) {
            this.slots.splice(idx, 1);
        }
        return true;
    },

    hasItem(id) {
        return this.slots.some(s => s.id === id);
    },

    getHotbarItem(index) {
        const hotbarIndex = this.hotbar[index];
        if (hotbarIndex === undefined) return null;
        return this.slots[hotbarIndex] || null;
    },

    getEquipped() {
        return this.getHotbarItem(this.selectedSlot);
    },

    selectSlot(index) {
        this._normalizeHotbar();
        this.selectedSlot = Utils.clamp(index, 0, this.hotbar.length - 1);
    },

    onDeath() {
        // Lose non-stored equipped items
        // Keep items that are in house storage
        const keptIds = new Set(this.houseStorage.map(s => s.id));
        
        // Keep basic tools always
        const alwaysKeep = ['axe', 'sword', 'shovel', 'pickaxe'];
        if (window.LeoAdvent && window.LeoAdvent.hasReward('minimine_cane_wings')) {
            alwaysKeep.push('xmas_cane_sword');
        }
        
        this.slots = this.slots.filter(item => {
            return alwaysKeep.includes(item.id) || keptIds.has(item.id);
        });
    },

    storeInHouse(id) {
        const item = this.slots.find(s => s.id === id);
        if (item) {
            const existing = this.houseStorage.find(s => s.id === id);
            if (existing) {
                existing.count += item.count;
            } else {
                this.houseStorage.push({ ...item });
            }
        }
    },

    toSaveData() {
        return {
            slots: this.slots,
            hotbar: this.hotbar,
            selectedSlot: this.selectedSlot,
            houseStorage: this.houseStorage,
        };
    },

    fromSaveData(data) {
        this.slots = data.slots || [];
        this.hotbar = Array.isArray(data.hotbar) && data.hotbar.length ? data.hotbar.slice(0, 9) : this._defaultHotbar();
        this.selectedSlot = Number.isInteger(data.selectedSlot) ? data.selectedSlot : 0;
        this.houseStorage = (data.houseStorage || []).filter(Boolean);
        this.slots = (this.slots || []).filter(Boolean);
        this._syncAdventItems();
        this._normalizeHotbar();
    },
};
