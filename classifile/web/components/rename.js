const RenameComponent = {
    template: `
    <div class="space-y-4 animate-fade-in">
        <div class="card">
            <h2 class="text-base font-semibold mb-1">批量重命名</h2>
            <p class="text-xs text-gray-500 dark:text-gray-400 mb-4">批量修改文件名，支持替换、添加前后缀、序号、大小写等多种规则</p>
            <div class="flex items-center gap-3 mb-3">
                <label class="text-sm font-medium w-16 shrink-0">目录</label>
                <input type="text" v-model="srcDir" class="input-field" placeholder="选择要重命名文件的目录" readonly>
                <button @click="browseSrc" class="btn-secondary whitespace-nowrap">浏览</button>
            </div>
            <div class="flex flex-wrap items-center gap-4">
                <label class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" v-model="recursive" class="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500">
                    递归扫描
                    <span class="tooltip-trigger">?<span class="tooltip-text">勾选后，将同时扫描目录下所有子目录中的文件</span></span>
                </label>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-gray-600 dark:text-gray-400">扩展名过滤:</span>
                    <input type="text" v-model="extFilter" class="input-field w-36" placeholder=".jpg,.png">
                    <span class="tooltip-trigger">?<span class="tooltip-text">只重命名指定扩展名的文件，多个扩展名用逗号分隔。留空则处理所有文件</span></span>
                </div>
            </div>
        </div>

        <div class="card">
            <h3 class="text-sm font-semibold mb-3">重命名模式</h3>
            <div class="space-y-2 mb-4">
                <label v-for="m in modes" :key="m.id" class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="radio" :value="m.id" v-model="renameMode" class="w-4 h-4 border-gray-300 text-brand-500 focus:ring-brand-500" :disabled="m.disabled">
                    <span :class="m.disabled ? 'text-gray-400' : ''">{{ m.label }}</span>
                    <span v-if="m.disabled" class="text-xs text-gray-400">(依赖不可用)</span>
                </label>
            </div>

            <div class="border-t border-gray-200 dark:border-gray-700 pt-4">
                <div v-if="renameMode === 'replace'" class="space-y-3">
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">查找</label><input type="text" v-model="replaceParams.find" class="input-field" placeholder="输入要查找的文本"></div>
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">替换为</label><input type="text" v-model="replaceParams.replace" class="input-field" placeholder="替换后的文本"></div>
                    <div class="example-box">示例：查找 <code>photo_trip_</code>，替换为 <code>vacation_</code><br>结果：<code>photo_trip_beach.jpg</code> → <code>vacation_beach.jpg</code></div>
                </div>

                <div v-if="renameMode === 'prefix_suffix'" class="space-y-3">
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">前缀</label><input type="text" v-model="prefixSuffixParams.prefix" class="input-field" placeholder="添加到文件名前面"></div>
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">后缀</label><input type="text" v-model="prefixSuffixParams.suffix" class="input-field" placeholder="添加到扩展名前"></div>
                    <div class="example-box">示例：前缀 <code>2024_</code>，后缀留空<br>结果：<code>DSC_0001.png</code> → <code>2024_DSC_0001.png</code></div>
                </div>

                <div v-if="renameMode === 'sequential'" class="space-y-3">
                    <div class="flex items-center gap-3">
                        <label class="text-sm w-16 shrink-0">模板</label>
                        <input type="text" v-model="seqParams.template" class="input-field" placeholder="{name}_{idx}">
                        <span class="tooltip-trigger">?<span class="tooltip-text">模板中可用变量：{name} 原文件名（不含扩展名）、{idx} 序号、{ext} 扩展名</span></span>
                    </div>
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">起始序号</label><input type="number" v-model.number="seqParams.start" class="input-field w-24" min="0"></div>
                    <div class="flex items-center gap-3">
                        <label class="text-sm w-16 shrink-0">位数</label>
                        <input type="number" v-model.number="seqParams.digits" class="input-field w-24" min="1" max="10">
                        <span class="tooltip-trigger">?<span class="tooltip-text">序号的位数，不足时前补零。例如位数=3，序号1显示为001</span></span>
                    </div>
                    <div class="example-box">示例：模板 <code>{name}_{idx}</code>，起始序号 <code>1</code>，位数 <code>3</code><br>结果：<code>photo.jpg</code> → <code>photo_001.jpg</code>，<code>photo.jpg</code> → <code>photo_002.jpg</code></div>
                </div>

                <div v-if="renameMode === 'case'" class="flex items-center gap-3">
                    <label class="text-sm w-16 shrink-0">大小写</label>
                    <select v-model="caseParams.mode" class="input-field w-36">
                        <option value="lower">全部小写</option>
                        <option value="upper">全部大写</option>
                        <option value="capitalize">首字母大写</option>
                        <option value="title">标题格式</option>
                    </select>
                    <div class="example-box" style="display:inline-flex">示例：<code>UPPERCASE_FILE.txt</code> → <code>uppercase_file.txt</code></div>
                </div>

                <div v-if="renameMode === 'delete'" class="space-y-3">
                    <div class="flex items-center gap-3"><label class="text-sm w-16 shrink-0">删除文本</label><input type="text" v-model="deleteParams.text" class="input-field" placeholder="输入要从文件名中删除的文本"></div>
                    <div class="example-box">示例：删除 <code>_v2</code><br>结果：<code>document_v2.pdf</code> → <code>document.pdf</code></div>
                </div>

                <div v-if="renameMode === 'metadata'" class="flex items-center gap-3">
                    <label class="text-sm w-16 shrink-0">元数据</label>
                    <select v-model="metadataParams.mode" class="input-field w-36">
                        <option value="exif_date" :disabled="!metaAvail.exif_date">EXIF 日期</option>
                        <option value="audio_title" :disabled="!metaAvail.audio_title">音频标题</option>
                    </select>
                    <span class="tooltip-trigger">?<span class="tooltip-text">使用文件内嵌的元数据重命名。EXIF日期从照片中提取拍摄时间，音频标题从音乐文件中提取标题。需要安装 Pillow/mutagen 库</span></span>
                </div>
            </div>
        </div>

        <div v-if="stats.willDo > 0 || stats.skip > 0" class="flex items-center gap-4 text-sm">
            <span class="px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">✏️ 将重命名 {{ stats.willDo }} 个</span>
            <span v-if="stats.skip > 0" class="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">⏭ 跳过 {{ stats.skip }} 个</span>
        </div>

        <div v-if="previewResults.length" class="card !p-0 overflow-hidden">
            <div class="preview-split">
                <div class="preview-col">
                    <div class="preview-col-header">📄 修改前</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'s'+i" :class="['preview-row', item.action==='skip'?'preview-row-skip':'preview-row-rename']">{{ getFileName(item.src) }}</div>
                    </div>
                </div>
                <div class="preview-col">
                    <div class="preview-col-header">✏️ 修改后</div>
                    <div class="preview-col-body">
                        <div v-for="(item, i) in previewResults" :key="'d'+i" :class="['preview-row', item.action==='skip'?'preview-row-skip':'preview-row-rename']">{{ item.new_name || getFileName(item.dst) || '('+item.reason+')' }}</div>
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
    data() { return { srcDir:'',lastTargetDir:'',recursive:false,extFilter:'',renameMode:'replace',replaceParams:{find:'',replace:''},prefixSuffixParams:{prefix:'',suffix:''},seqParams:{template:'{name}_{idx}',start:1,digits:3},caseParams:{mode:'lower'},deleteParams:{text:''},metadataParams:{mode:'exif_date'},metaAvail:{exif_date:false,audio_title:false},previewResults:[],stats:{willDo:0,skip:0},loading:false }; },
    computed: { modes(){return[{id:'replace',label:'替换文本',disabled:false},{id:'prefix_suffix',label:'添加前缀/后缀',disabled:false},{id:'sequential',label:'按序号重命名',disabled:false},{id:'case',label:'大小写转换',disabled:false},{id:'delete',label:'删除文本',disabled:false},{id:'metadata',label:'元数据重命名',disabled:!this.metaAvail.exif_date&&!this.metaAvail.audio_title}];} },
    async mounted() { try{this.metaAvail=await pywebview.api.check_metadata_available();}catch(e){this.metaAvail={exif_date:false,audio_title:false};} },
    methods: {
        async browseSrc(){try{const p=await pywebview.api.select_folder();if(p)this.srcDir=p;}catch(e){}},
        getFileName(path){return path.split(/[/\\]/).pop();},
        getParams(){switch(this.renameMode){case'replace':return this.replaceParams;case'prefix_suffix':return this.prefixSuffixParams;case'sequential':return this.seqParams;case'case':return this.caseParams;case'delete':return this.deleteParams;case'metadata':return this.metadataParams;default:return{};}},
        getExtFilterList(){if(!this.extFilter.trim())return null;return this.extFilter.split(',').map(e=>{e=e.trim();return e.startsWith('.')?e:'.'+e;}).filter(e=>e.length>1);},
        async doPreview(){if(!this.srcDir)return;this.lastTargetDir='';this.loading=true;this.previewResults=[];this.stats={willDo:0,skip:0};try{const pj=JSON.stringify(this.getParams());const ej=JSON.stringify(this.getExtFilterList());const r=await pywebview.api.rename_preview(this.srcDir,this.renameMode,pj,this.recursive,ej);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}this.previewResults=r;this.calcStats(r);}catch(e){this.$root.showToast('error','预览失败: '+e.message);}finally{this.loading=false;}},
        async doExecute(){if(!this.srcDir)return;const ok=await this.$root.showConfirm('确认执行',`即将重命名 ${this.stats.willDo} 个文件，是否继续？`);if(!ok)return;this.loading=true;try{const pj=JSON.stringify(this.getParams());const ej=JSON.stringify(this.getExtFilterList());const r=await pywebview.api.rename_execute(this.srcDir,this.renameMode,pj,this.recursive,ej);if(r.length&&r[0].error){this.$root.showToast('error',r[0].error);return;}const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length,k=r.filter(x=>x.status==='skipped').length;this.$root.showToast(f===0?'success':'error',`重命名完成：成功 ${s}，失败 ${f}，跳过 ${k}`);this.lastTargetDir=this.srcDir;this.previewResults=[];this.stats={willDo:0,skip:0};}catch(e){this.$root.showToast('error','执行失败: '+e.message);}finally{this.loading=false;}},
        async doUndo(){const ok=await this.$root.showConfirm('确认撤销','确定要撤销上次操作吗？');if(!ok)return;this.loading=true;try{const r=await pywebview.api.undo_last();const s=r.filter(x=>x.status==='success').length,f=r.filter(x=>x.status==='failed').length;this.$root.showToast(s>0?'success':'warning',`撤销完成：成功 ${s}，失败 ${f}`);}catch(e){this.$root.showToast('error','撤销失败: '+e.message);}finally{this.loading=false;}},
        async openTargetFolder() { try { await pywebview.api.open_folder(this.lastTargetDir); } catch(e){} },
        calcStats(r){let w=0,s=0;for(const i of r){if(i.action==='skip')s++;else w++;}this.stats={willDo:w,skip:s};},
    },
};
