const ArchiveComponent = {
    template: `
    <div class="space-y-4 animate-fade-in">
        <div class="card">
            <h2 class="text-base font-semibold mb-1">时间归档</h2>
            <p class="text-xs text-gray-500 dark:text-gray-400 mb-4">根据文件的修改/创建时间将文件归档到按年月命名的子文件夹中</p>
            <div class="space-y-3">
                <div class="flex items-center gap-3">
                    <label class="text-sm font-medium w-20 shrink-0">来源目录</label>
                    <input type="text" v-model="srcDir" class="input-field" placeholder="选择要归档的目录" readonly>
                    <button @click="browseSrc" class="btn-secondary whitespace-nowrap">浏览</button>
                </div>
                <div class="flex items-center gap-3">
                    <label class="text-sm font-medium w-20 shrink-0">目标目录</label>
                    <input type="text" v-model="dstDir" class="input-field" placeholder="选择归档目标目录" readonly>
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
                    <span class="text-sm text-gray-600 dark:text-gray-400">周期:</span>
                    <select v-model="period" class="input-field w-28">
                        <option value="year">按年</option>
                        <option value="year_month">按年月</option>
                        <option value="year_month_day">按年月日</option>
                    </select>
                    <span class="tooltip-trigger">?<span class="tooltip-text">归档子目录的命名粒度：按年=2024/，按年月=2024/01/，按年月日=2024/01/15/</span></span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-gray-600 dark:text-gray-400">时间:</span>
                    <select v-model="timeAttr" class="input-field w-28">
                        <option value="mtime">修改时间</option>
                        <option value="ctime">创建时间</option>
                    </select>
                </div>
                <label class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" v-model="compress" class="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500">
                    归档后压缩为zip
                    <span class="tooltip-trigger">?<span class="tooltip-text">勾选后，每个时间周期的文件将打包为一个 zip 文件，而非创建子文件夹</span></span>
                </label>
            </div>
        </div>

        <div v-if="stats.willDo > 0 || stats.skip > 0" class="flex items-center gap-4 text-sm">
            <span class="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">📦 将归档 {{ stats.willDo }} 个</span>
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
            <button @click="doPreview" :disabled="!srcDir || !dstDir || loading" class="btn-secondary">🔍 预览</button>
            <button @click="doExecute" :disabled="!srcDir || !dstDir || !previewResults.length || loading" class="btn-primary">▶ 执行</button>
            <button @click="doUndo" :disabled="loading" class="btn-secondary">↩ 撤销</button>
            <button v-if="lastTargetDir" @click="openTargetFolder" class="btn-secondary">📂 打开文件夹</button>
            <span v-if="loading" class="text-sm text-gray-500">处理中...</span>
        </div>
    </div>
    `,
    data() { return { srcDir:'',dstDir:'',lastTargetDir:'',recursive:false,period:'year_month',timeAttr:'mtime',compress:false,previewResults:[],stats:{willDo:0,skip:0,conflict:0},loading:false }; },
    methods: {
        async browseSrc(){try{const p=await pywebview.api.select_folder();if(p)this.srcDir=p;}catch(e){}},
        async browseDst(){try{const p=await pywebview.api.select_folder();if(p)this.dstDir=p;}catch(e){}},
        getFileName(path){return path.split(/[/\\]/).pop();},
        getRelativePath(item){const sp=item.src.split(/[/\\]/);const spp=sp.slice(0,-1).join('/');if(item.dst.startsWith(spp))return item.dst.substring(spp.length+1);return item.dst.split(/[/\\]/).slice(-3).join('/');},
        async doPreview(){if(!this.srcDir||!this.dstDir)return;this.lastTargetDir='';this.loading=true;this.previewResults=[];this.stats={willDo:0,skip:0,conflict:0};try{const r=await pywebview.api.archive_preview(this.srcDir,this.dstDir,this.recursive,this.period,this.timeAttr,this.compress);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}this.previewResults=r;this.calcStats(r);}catch(e){this.$root.showToast('error','预览失败: '+e.message);}finally{this.loading=false;}},
        async doExecute(){if(!this.srcDir||!this.dstDir)return;const ok=await this.$root.showConfirm('确认执行',`即将归档 ${this.stats.willDo} 个文件，是否继续？`);if(!ok)return;this.loading=true;try{const r=await pywebview.api.archive_execute(this.srcDir,this.dstDir,this.recursive,this.period,this.timeAttr,this.compress);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length,k=r.filter(x=>x.status==='skipped').length;this.$root.showToast(f===0?'success':'error',`归档完成：成功 ${s}，失败 ${f}，跳过 ${k}`);this.lastTargetDir=this.dstDir;this.previewResults=[];this.stats={willDo:0,skip:0,conflict:0};}catch(e){this.$root.showToast('error','执行失败: '+e.message);}finally{this.loading=false;}},
        async doUndo(){const ok=await this.$root.showConfirm('确认撤销','确定要撤销上次操作吗？');if(!ok)return;this.loading=true;try{const r=await pywebview.api.undo_last();const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length;this.$root.showToast(s>0?'success':'warning',`撤销完成：成功 ${s}，失败 ${f}`);}catch(e){this.$root.showToast('error','撤销失败: '+e.message);}finally{this.loading=false;}},
        async openTargetFolder() { try { await pywebview.api.open_folder(this.lastTargetDir); } catch(e){} },
        calcStats(r){let w=0,s=0,c=0;for(const i of r){if(i.action==='skip')s++;else{w++;if(i.reason&&i.reason.includes('冲突'))c++;}}this.stats={willDo:w,skip:s,conflict:c};},
    },
};
