const { createApp, ref, computed, onMounted, nextTick } = Vue;

const app = createApp({
    data() {
        return {
            activeTab: 'ext',
            isDark: false,
            isMaximized: false,
            sidebarCollapsed: false,
            config: {},
            statusText: '就绪',
            toasts: [],
            confirmDialog: {
                show: false,
                title: '',
                message: '',
                onConfirm: null,
                onCancel: null,
            },
            tabs: [
                { id: 'ext', label: '扩展名分类', icon: '📁' },
                { id: 'name', label: '关键词分类', icon: '🏷️' },
                { id: 'rename', label: '批量重命名', icon: '✏️' },
                { id: 'archive', label: '时间归档', icon: '📦' },
            ],
        };
    },
    computed: {
        currentComponent() {
            const map = { ext: 'ext-classify', name: 'name-classify', rename: 'rename-page', archive: 'archive-page' };
            return map[this.activeTab] || 'ext-classify';
        },
        currentTabLabel() {
            const tab = this.tabs.find(t => t.id === this.activeTab);
            return tab ? tab.label : '';
        },
    },
    methods: {
        toggleTheme() {
            this.isDark = !this.isDark;
            document.documentElement.classList.toggle('dark', this.isDark);
        },
        toggleSidebar() {
            this.sidebarCollapsed = !this.sidebarCollapsed;
        },
        async minimizeWindow() {
            try { await pywebview.api.minimize(); } catch(e) {}
        },
        async toggleMaximize() {
            try {
                if (this.isMaximized) {
                    await pywebview.api.restore_window();
                    this.isMaximized = false;
                } else {
                    const w = screen.availWidth;
                    const h = screen.availHeight;
                    await pywebview.api.maximize_window(w, h);
                    this.isMaximized = true;
                }
            } catch(e) { console.error('toggleMaximize error:', e); }
        },
        async closeWindow() {
            try { await pywebview.api.close(); } catch(e) { window.close(); }
        },
        showToast(type, message, duration = 4000) {
            const id = Date.now() + Math.random();
            this.toasts.push({ id, type, message });
            setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, duration);
        },
        showConfirm(title, message) {
            return new Promise((resolve) => {
                this.confirmDialog = { show: true, title, message, onConfirm: () => resolve(true), onCancel: () => resolve(false) };
            });
        },
        async loadConfig() {
            try { this.config = await pywebview.api.get_config(); } catch (e) { this.config = {}; }
        },
    },
    mounted() {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        this.isDark = prefersDark;
        document.documentElement.classList.toggle('dark', prefersDark);
        this.loadConfig();

        window.__classifile_progress = function(current, total, pct) {
            const event = new CustomEvent('classifile-progress', { detail: { current, total, pct } });
            window.dispatchEvent(event);
        };

        document.addEventListener('mouseenter', function(e) {
            const trigger = e.target.closest('.tooltip-trigger');
            if (!trigger) return;
            const tip = trigger.querySelector('.tooltip-text');
            if (!tip) return;
            const rect = trigger.getBoundingClientRect();
            const tipRect = tip.getBoundingClientRect();
            let left = rect.left + rect.width / 2 - Math.min(tip.scrollWidth, 260) / 2;
            let top = rect.top - tip.scrollHeight - 8;
            if (top < 4) top = rect.bottom + 8;
            if (left < 4) left = 4;
            if (left + Math.min(tip.scrollWidth, 260) > window.innerWidth - 4) {
                left = window.innerWidth - Math.min(tip.scrollWidth, 260) - 4;
            }
            tip.style.left = left + 'px';
            tip.style.top = top + 'px';
        }, true);
    },
});

app.component('ext-classify', ExtClassifyComponent);
app.component('name-classify', NameClassifyComponent);
app.component('rename-page', RenameComponent);
app.component('archive-page', ArchiveComponent);

app.mount('#app');
