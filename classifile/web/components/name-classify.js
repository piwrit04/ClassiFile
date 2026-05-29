const NameClassifyComponent = {
    template: `
    <div class="space-y-4 animate-fade-in">
        <div class="card">
            <h2 class="text-base font-semibold mb-1">关键词分类</h2>
            <p class="text-xs text-gray-500 dark:text-gray-400 mb-4">根据文件名中的关键词或正则表达式将文件分类到对应文件夹</p>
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
            <div class="flex flex-wrap items-center gap-4 mb-4">
                <label class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" v-model="recursive" class="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500">
                    递归扫描
                    <span class="tooltip-trigger">?<span class="tooltip-text">勾选后，将同时扫描来源目录下所有子目录中的文件</span></span>
                </label>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-gray-600 dark:text-gray-400">未匹配:</span>
                    <select v-model="unmatchedAction" class="input-field w-32">
                        <option value="move_to_unclassified">移入未分类</option>
                        <option value="keep">保持原处</option>
                    </select>
                </div>
            </div>

            <div class="space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-sm font-medium">映射规则</span>
                    <button @click="addRule" class="text-xs text-brand-500 hover:text-brand-600 font-medium">+ 添加规则</button>
                </div>
                <div v-for="(rule, i) in rules" :key="i" class="flex items-center gap-2">
                    <input type="text" v-model="rule.pattern" class="input-field flex-1" placeholder="关键词或正则表达式">
                    <span class="text-gray-400 text-sm">→</span>
                    <input type="text" v-model="rule.folder" class="input-field w-28" placeholder="文件夹名">
                    <label class="flex items-center gap-1 text-xs text-gray-500 whitespace-nowrap cursor-pointer">
                        <input type="checkbox" v-model="rule.is_regex" class="w-3.5 h-3.5 rounded border-gray-300 text-brand-500">
                        正则
                        <span class="tooltip-trigger">?<span class="tooltip-text">启用后，关键词将作为正则表达式匹配文件名。例如：report|周报|月报 可同时匹配多种关键词</span></span>
                    </label>
                    <button @click="removeRule(i)" class="text-gray-400 hover:text-danger text-sm p-1">✕</button>
                </div>
                <p v-if="!rules.length" class="text-xs text-gray-400 py-2 text-center">暂无规则，点击上方添加</p>
            </div>
        </div>

        <div v-if="stats.willDo > 0 || stats.skip > 0" class="flex items-center gap-4 text-sm">
            <span class="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">📦 将操作 {{ stats.willDo }} 个</span>
            <span v-if="stats.skip > 0" class="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">⏭ 跳过 {{ stats.skip }} 个</span>
        </div>

        <div v-if="previewResults.length" class="card !p-0 overflow-hidden">
            <div class="preview-split">
                <div class="preview-col">
                    <div class="preview-col-header">📄 修改前</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'s'+i" :class="['preview-row', item.action==='skip'?'preview-row-skip':'preview-row-move']">{{ getFileName(item.src) }}</div>
                    </div>
                </div>
                <div class="preview-col">
                    <div class="preview-col-header">📁 修改后</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'d'+i" :class="['preview-row', item.action==='skip'?'preview-row-skip':'preview-row-move']">{{ item.dst ? getRelativePath(item) : '('+item.reason+')' }}</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="flex items-center gap-3">
            <button @click="doPreview" :disabled="!srcDir || !rules.length || loading" class="btn-secondary">🔍 预览</button>
            <button @click="doExecute" :disabled="!srcDir || !previewResults.length || loading" class="btn-primary">▶ 执行</button>
            <button @click="doUndo" :disabled="loading" class="btn-secondary">↩ 撤销</button>
            <button v-if="lastTargetDir" @click="openTargetFolder" class="btn-secondary">📂 打开文件夹</button>
            <span v-if="loading" class="text-sm text-gray-500">处理中...</span>
        </div>
    </div>
    `,
    data() { return { srcDir:'',dstDir:'',lastTargetDir:'',recursive:false,unmatchedAction:'move_to_unclassified',rules:[],previewResults:[],stats:{willDo:0,skip:0,conflict:0},loading:false }; },
    mounted() { this.loadDefaultRules(); },
    methods: {
        loadDefaultRules() { const c=this.$root.config||{}; const nr=c.name_rules||[{pattern:'发票',folder:'财务',is_regex:false},{pattern:'report|周报|月报',folder:'报告',is_regex:true}]; this.rules=nr.map(r=>({pattern:r.pattern,folder:r.folder,is_regex:r.is_regex||false})); },
        async browseSrc() { try{const p=await pywebview.api.select_folder();if(p)this.srcDir=p;}catch(e){} },
        async browseDst() { try{const p=await pywebview.api.select_folder();if(p)this.dstDir=p;}catch(e){} },
        addRule() { this.rules.push({pattern:'',folder:'',is_regex:false}); },
        removeRule(i) { this.rules.splice(i,1); },
        getFileName(path) { return path.split(/[/\\]/).pop(); },
        getRelativePath(item) { const sp=item.src.split(/[/\\]/);const spp=sp.slice(0,-1).join('/');if(item.dst.startsWith(spp))return item.dst.substring(spp.length+1);return item.dst.split(/[/\\]/).slice(-2).join('/'); },
        async doPreview() { if(!this.srcDir||!this.rules.length)return;this.lastTargetDir='';this.loading=true;this.previewResults=[];this.stats={willDo:0,skip:0,conflict:0};try{const rj=JSON.stringify(this.rules);const r=await pywebview.api.name_classify_preview(this.srcDir,this.dstDir||null,this.recursive,rj,this.unmatchedAction);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}this.previewResults=r;this.calcStats(r);}catch(e){this.$root.showToast('error','预览失败: '+e.message);}finally{this.loading=false;} },
        async doExecute() { if(!this.srcDir)return;const ok=await this.$root.showConfirm('确认执行',`即将操作 ${this.stats.willDo} 个文件，是否继续？`);if(!ok)return;this.loading=true;try{const rj=JSON.stringify(this.rules);const r=await pywebview.api.name_classify_execute(this.srcDir,this.dstDir||null,this.recursive,rj,this.unmatchedAction);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length,k=r.filter(x=>x.status==='skipped').length;this.$root.showToast(f===0?'success':'error',`分类完成：成功 ${s}，失败 ${f}，跳过 ${k}`);this.lastTargetDir=this.dstDir||this.srcDir;this.previewResults=[];this.stats={willDo:0,skip:0,conflict:0};}catch(e){this.$root.showToast('error','执行失败: '+e.message);}finally{this.loading=false;} },
        async doUndo() { const ok=await this.$root.showConfirm('确认撤销','确定要撤销上次操作吗？');if(!ok)return;this.loading=true;try{const r=await pywebview.api.undo_last();const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length;this.$root.showToast(s>0?'success':'warning',`撤销完成：成功 ${s}，失败 ${f}`);}catch(e){this.$root.showToast('error','撤销失败: '+e.message);}finally{this.loading=false;} },
        async openTargetFolder() { try { await pywebview.api.open_folder(this.lastTargetDir); } catch(e){} },
        calcStats(r) { let w=0,s=0,c=0;for(const i of r){if(i.action==='skip')s++;else{w++;if(i.reason&&i.reason.includes('冲突'))c++;}}this.stats={willDo:w,skip:s,conflict:c}; },
    },
};
