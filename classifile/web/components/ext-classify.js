const ExtClassifyComponent = {
    template: `
    <div class="space-y-4 animate-fade-in">
        <div class="card">
            <h2 class="text-base font-semibold mb-1">扩展名分类</h2>
            <p class="text-xs text-gray-500 dark:text-gray-400 mb-4">根据文件扩展名自动将文件分类到对应文件夹</p>
            <div class="space-y-3">
                <div class="flex items-center gap-3">
                    <label class="text-sm font-medium w-20 shrink-0">来源目录</label>
                    <input type="text" v-model="srcDir" class="input-field" placeholder="选择要整理的目录" readonly>
                    <button @click="browseSrc" class="btn-secondary whitespace-nowrap">浏览</button>
                </div>
                <div class="flex items-center gap-3">
                    <label class="text-sm font-medium w-20 shrink-0">目标目录</label>
                    <input type="text" v-model="dstDir" class="input-field" placeholder="默认与来源目录相同" readonly>
                    <button @click="browseDst" class="btn-secondary whitespace-nowrap">浏览</button>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="flex flex-wrap items-center gap-4">
                <label class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" v-model="recursive" class="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500">
                    递归扫描
                    <span class="tooltip-trigger">?<span class="tooltip-text">勾选后，将同时扫描来源目录下所有子目录中的文件</span></span>
                </label>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-gray-600 dark:text-gray-400">冲突策略:</span>
                    <select v-model="conflictStrategy" class="input-field w-32">
                        <option value="suffix">添加后缀</option>
                        <option value="skip">跳过</option>
                        <option value="overwrite">覆盖</option>
                    </select>
                    <span class="tooltip-trigger">?<span class="tooltip-text">当目标位置已有同名文件时的处理方式：添加后缀会在文件名后加 _1、_2；跳过则保留原文件不动；覆盖会替换目标文件</span></span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-gray-600 dark:text-gray-400">未匹配:</span>
                    <select v-model="unmatchedAction" class="input-field w-32">
                        <option value="move_to_unclassified">移入未分类</option>
                        <option value="keep">保持原处</option>
                    </select>
                    <span class="tooltip-trigger">?<span class="tooltip-text">扩展名不在分类规则中的文件如何处理：移入"未分类"文件夹，或保持在原位置不动</span></span>
                </div>
            </div>
        </div>

        <div v-if="stats.willDo > 0 || stats.skip > 0" class="flex items-center gap-4 text-sm">
            <span class="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">📦 将操作 {{ stats.willDo }} 个</span>
            <span v-if="stats.skip > 0" class="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">⏭ 跳过 {{ stats.skip }} 个</span>
            <span v-if="stats.conflict > 0" class="px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300">⚠️ 冲突 {{ stats.conflict }} 个</span>
        </div>

        <div v-if="previewResults.length" class="card !p-0 overflow-hidden">
            <div class="preview-split">
                <div class="preview-col">
                    <div class="preview-col-header">📄 修改前</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'s'+i"
                             :class="['preview-row', item.action === 'skip' ? 'preview-row-skip' : 'preview-row-move']">
                            {{ getFileName(item.src) }}
                        </div>
                    </div>
                </div>
                <div class="preview-col">
                    <div class="preview-col-header">📁 修改后</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'d'+i"
                             :class="['preview-row', item.action === 'skip' ? 'preview-row-skip' : item.reason && item.reason.includes('冲突') ? 'preview-row-conflict' : 'preview-row-move']">
                            {{ item.dst ? getRelativePath(item) : '(' + item.reason + ')' }}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="flex items-center gap-3">
            <button @click="doPreview" :disabled="!srcDir || loading" class="btn-secondary">🔍 预览</button>
            <button @click="doExecute" :disabled="!srcDir || !previewResults.length || loading" class="btn-primary">▶ 执行</button>
            <button @click="doUndo" :disabled="loading" class="btn-secondary">↩ 撤销</button>
            <button v-if="lastTargetDir" @click="openTargetFolder" class="btn-secondary">📂 打开文件夹</button>
            <span v-if="loading" class="text-sm text-gray-500">处理中...</span>
        </div>
    </div>
    `,
    data() {
        return { srcDir:'', dstDir:'', lastTargetDir:'', recursive:false, conflictStrategy:'suffix', unmatchedAction:'move_to_unclassified', previewResults:[], stats:{willDo:0,skip:0,conflict:0}, loading:false };
    },
    methods: {
        async browseSrc() { try { const p = await pywebview.api.select_folder(); if(p) this.srcDir=p; } catch(e){} },
        async browseDst() { try { const p = await pywebview.api.select_folder(); if(p) this.dstDir=p; } catch(e){} },
        getFileName(path) { return path.split(/[/\\]/).pop(); },
        getRelativePath(item) {
            const srcParts = item.src.split(/[/\\]/); const srcParent = srcParts.slice(0,-1).join('/');
            if(item.dst.startsWith(srcParent)) return item.dst.substring(srcParent.length+1);
            return item.dst.split(/[/\\]/).slice(-2).join('/');
        },
        async doPreview() {
            if(!this.srcDir) return; this.lastTargetDir=''; this.loading=true; this.previewResults=[]; this.stats={willDo:0,skip:0,conflict:0};
            try {
                const r = await pywebview.api.ext_classify_preview(this.srcDir,this.dstDir||null,this.recursive,this.conflictStrategy,this.unmatchedAction);
                if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}
                this.previewResults=r; this.calcStats(r);
            } catch(e){this.$root.showToast('error','预览失败: '+e.message);} finally{this.loading=false;}
        },
        async doExecute() {
            if(!this.srcDir) return; const ok=await this.$root.showConfirm('确认执行',`即将操作 ${this.stats.willDo} 个文件，是否继续？`); if(!ok) return; this.loading=true;
            try {
                const r=await pywebview.api.ext_classify_execute(this.srcDir,this.dstDir||null,this.recursive,this.conflictStrategy,this.unmatchedAction);
                if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}
                const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length,k=r.filter(x=>x.status==='skipped').length;
                this.$root.showToast(f===0?'success':'error',`分类完成：成功 ${s}，失败 ${f}，跳过 ${k}`); this.lastTargetDir=this.dstDir||this.srcDir;
                this.previewResults=[]; this.stats={willDo:0,skip:0,conflict:0};
            } catch(e){this.$root.showToast('error','执行失败: '+e.message);} finally{this.loading=false;}
        },
        async doUndo() {
            const ok=await this.$root.showConfirm('确认撤销','确定要撤销上次操作吗？'); if(!ok) return; this.loading=true;
            try { const r=await pywebview.api.undo_last(); const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length; this.$root.showToast(s>0?'success':'warning',`撤销完成：成功 ${s}，失败 ${f}`); } catch(e){this.$root.showToast('error','撤销失败: '+e.message);} finally{this.loading=false;}
        },
        async openTargetFolder() { try { await pywebview.api.open_folder(this.lastTargetDir); } catch(e){} },
        calcStats(r) { let w=0,s=0,c=0; for(const i of r){if(i.action==='skip')s++;else{w++;if(i.reason&&i.reason.includes('冲突'))c++;}} this.stats={willDo:w,skip:s,conflict:c}; },
    },
};
