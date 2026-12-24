const STORE_KEY='reborn_v2_data';
const defaultData={
  startDate:null, startWeight:null, targetWeight:null, shift:'night',
  tasks:{}, foods:[], workouts:[], weights:[], remindersEnabled:false,
  customQuotes:0, mealOverrides:{}, mealRotations:{}, scheduleOverrides:{}, reminderStamp:{}, sleepLogs:{}
};
let data=loadData(), currentPlan='A', toastTimer=null;
const $=id=>document.getElementById(id);
const quotes=[
 '你不需要一次改变全部，只需要今天比昨天前进一步。',
 '不要等有动力才开始。先做一点，动力会慢慢跟上。',
 '真正的改变不是某一天很努力，而是普通日子也没有放弃。',
 '今天可以慢一点，但不要忘记照顾自己。',
 '你不是在和别人比赛，你是在为未来的自己积累力量。',
 '如果今天很难，就把目标缩小。完成一点，也算前进。'
];
const stories=[
 '有个刚开始训练的人把目标从每天练满一小时，改成先到健身房、完成自己能承受的小任务。几周后，他发现最难的不是训练动作，而是每天重新开始的勇气。',
 '一位夜班工作者曾觉得自己总在错过别人的生活。后来他坚持为睡眠和吃饭预留时间，不再用一天的完成率评价自己。慢慢地，生活有了自己的节奏。',
 '一个人在记录本上写下三个词：吃饭、休息、行动。状态不好时，他只完成一项。没有什么惊天动地的变化，但每一次照顾自己都值得被记录。',
 '有人第一次尝试新习惯时连续成功三天，第四天没做到。他没有清零重来，而是第五天重新开始。坚持不代表从不间断，而是中断后愿意回来。'
];
const scheduleNight=[
 ['08:30','早餐','下班后吃一顿温热、容易耐受的早餐'],
 ['09:00','睡觉','尽量保证连续睡眠，睡眠优先'],
 ['16:30','起床','补水、简单活动，观察身体状态'],
 ['17:00','正餐','主食 + 蛋白质 + 熟蔬菜，按耐受调整'],
 ['17:45','训练前评估','训练日先确认精神和身体状态；不舒服就休息'],
 ['18:00','训练 / 恢复','仅在医生确认运动安全后进行低强度训练'],
 ['19:00','晚餐','补充正餐，不必强迫吃撑'],
 ['21:30','加餐','选择温热、肠胃能耐受的食物'],
 ['23:00','上班准备','准备水和工作餐，避免空腹硬撑'],
 ['03:30','工作加餐','按身体感受选择便于携带的温热食物']
];
const scheduleEvening=[
 ['08:30','早餐','温热早餐，规律进食'],
 ['10:00','轻活动','散步或日常活动，身体不适则休息'],
 ['12:00','午餐','主食 + 蛋白质 + 熟蔬菜'],
 ['13:00','休息','午休或安静休息'],
 ['14:30','训练 / 恢复','仅在医生确认运动安全后按低强度计划执行'],
 ['15:15','加餐','训练后或上班前补充食物'],
 ['16:00','上班','准备水和工作餐'],
 ['20:00','晚餐','按胃肠耐受选择温热食物'],
 ['23:30','下班准备','结束工作，减少临睡前刺激'],
 ['22:30','工作加餐','按身体感受选择便于携带的温热食物']
];

function hydrate(raw){const fresh=JSON.parse(JSON.stringify(defaultData));const merged={...fresh,...(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{})};for(const k of ['foods','workouts','weights'])if(!Array.isArray(merged[k]))merged[k]=[];for(const k of ['tasks','mealOverrides','mealRotations','scheduleOverrides','reminderStamp','sleepLogs'])if(!merged[k]||typeof merged[k]!=='object'||Array.isArray(merged[k]))merged[k]={};merged.weights=merged.weights.filter(x=>x&&Number.isFinite(Number(x.value))&&Number(x.value)>=20&&Number(x.value)<=300&&typeof x.date==='string').map(x=>({...x,value:Number(x.value)}));merged.foods=merged.foods.filter(x=>x&&typeof x.date==='string');merged.workouts=merged.workouts.filter(x=>x&&typeof x.date==='string');merged.shift=merged.shift==='evening'?'evening':'night';return merged}
function loadData(){try{return hydrate(JSON.parse(localStorage.getItem(STORE_KEY)||'{}'))}catch(e){return hydrate({})}}
function save(){localStorage.setItem(STORE_KEY,JSON.stringify(data));}
function dateKey(d=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
function nowTime(d=new Date()){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)}
function todayTasks(){return data.tasks[dateKey()]||{}}
function getSchedule(){const base=data.shift==='evening'?scheduleEvening:scheduleNight;const overrides=data.scheduleOverrides?.[data.shift]||{};return base.map((x,i)=>[validTime(overrides[i]?.time)?overrides[i].time:x[0],x[1],x[2],i,overrides[i]?.enabled!==false])}
function validTime(t){return typeof t==='string'&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)}
function getReminders(){return getSchedule().filter(x=>x[4]).sort((a,b)=>a[0].localeCompare(b[0]))}
function shiftMeals(){return data.shift==='evening'?[['早餐',0],['午餐',2],['加餐1',5],['晚餐',7],['加餐2',9]]:[['加餐2',9],['早餐',0],['午餐',3],['晚餐',6],['加餐1',7]]}
function dayCount(){if(!data.startDate)return 1;const start=new Date(data.startDate+'T12:00:00+08:00');const now=new Date(dateKey()+'T12:00:00+08:00');return Math.max(1,Math.floor((now-start)/86400000)+1)}
function showToast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2300)}
function nav(view){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===view));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));window.scrollTo(0,0);if(view==='progressView')drawChart()}
function renderHome(){
 const d=dayCount();$('dayNumber').textContent=`DAY ${String(d).padStart(2,'0')}`;
 $('todayDate').textContent=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'long',day:'numeric',weekday:'long'}).format(new Date());
 $('dailyQuote').textContent=quotes[(d-1+Math.floor(d/6))%quotes.length];$('dailyStory').textContent=stories[(d-1)%stories.length];
 const tasks=todayTasks(), schedule=getSchedule();let done=0;
 $('taskList').innerHTML=schedule.slice().sort((a,b)=>a[0].localeCompare(b[0])).map(item=>{const i=item[3];const checked=!!tasks[i];if(checked)done++;return `<div class="task ${checked?'done':''}" data-task="${i}"><button class="task-check" aria-label="${checked?'取消完成':'标记完成'}" aria-pressed="${checked}">${checked?'✓':''}</button><div class="task-main"><strong>${item[1]}</strong><small>${item[2]}</small></div><span class="task-time">${item[0]}</span></div>`}).join('');
 $('taskList').querySelectorAll('.task').forEach(el=>el.addEventListener('click',()=>{const i=el.dataset.task;const t=todayTasks();t[i]=!t[i];data.tasks[dateKey()]=t;save();renderHome()}));
 const pct=Math.round(done/schedule.length*100);$('dailyProgress').style.width=pct+'%';$('progressText').textContent=pct+'%';
 $('streakNum').textContent=calcStreak();$('quickWeight').textContent=data.weights.length?Number(data.weights[data.weights.length-1].value).toFixed(1)+' kg':'-- kg';
 const todaysFoods=data.foods.filter(x=>x.date===dateKey());const recorded=new Set(todaysFoods.map(x=>x.type));$('quickMeals').textContent=shiftMeals().filter(x=>recorded.has(x[0])).length+'/5 餐';
 $('quickWorkout').textContent=data.workouts.some(x=>x.date===dateKey())?'已记录':'待记录';
 const sleep=data.sleepLogs[dateKey()];$('quickSleep').textContent=sleep&&Number.isFinite(Number(sleep.hours))&&Number(sleep.hours)>=0&&Number(sleep.hours)<=24?Number(sleep.hours).toFixed(1)+' h':'未记录';
 $('taskCountText').textContent=done+'/'+schedule.length+' 项';
 const upcoming=schedule.slice().sort((a,b)=>a[0].localeCompare(b[0])).find(x=>!tasks[x[3]]&&x[0]>=nowTime());
 $('nextTaskText').textContent=upcoming?upcoming[0]+' · '+upcoming[1]:(done===schedule.length?'今日任务已完成':'查看今日任务');
 const meals=plannedMeals();const meal=meals.find(x=>x.type==='午餐')||meals[0];
 $('homeMealTitle').textContent=meal?meal.time+' · '+meal.type+' · 餐食示意图':'查看今日餐单';
 $('homeMealDetail').textContent=meal?meal.name:'按耐受调整每日饮食';
 $('homeMealMeta').textContent=meal?'约 '+Math.round(meal.calories)+' 千卡 · 蛋白质 '+Math.round(meal.protein)+' g':'';
 $('coachMessage').textContent=pct===100?'今天的计划完成了。给自己一点肯定，接下来好好休息。':pct>=50?'你已经完成一半以上。继续按自己的节奏来，不必追求完美。':'今天先从一件小事开始。规律不是靠一次冲刺建立的。';
}
function calcStreak(){let n=0;for(let i=0;i<365;i++){const dt=new Date(Date.now()-i*86400000);const k=dateKey(dt);const t=data.tasks[k]||{};const count=Object.values(t).filter(Boolean).length;if(count>0)n++;else if(i>0)break;}return n}
function renderFood(){
 const list=data.foods.filter(x=>x.date===dateKey());renderMeals();const cal=list.reduce((s,x)=>s+(Number(x.calories)||0),0),pro=list.reduce((s,x)=>s+(Number(x.protein)||0),0);
 $('foodMealsStat').textContent=list.length;$('foodCaloriesStat').innerHTML=`${cal} <em>kcal</em>`;$('foodProteinStat').innerHTML=`${pro} <em>g</em>`;
 $('foodEntries').classList.toggle('empty-state',!list.length);
 $('foodEntries').innerHTML=list.length?list.slice().reverse().map(x=>`<div class="entry"><div><strong>${esc(x.name)} · ${esc(x.type)}</strong><small>${esc(x.time)} · 肠胃：${esc(x.tolerance)}</small></div><div class="entry-value">${Number(x.calories)?Number(x.calories)+' kcal':'已记录'}</div></div>`).join():'还没有饮食记录，先记下第一餐吧。';
}
function planMarkup(plan){
 const plans={
 A:[['坐姿推胸','先从非常轻的阻力开始；动作平稳，不憋气。','1组 × 8–10次（仅医生允许后）'],['坐姿划船','肩膀放松，避免借力。','1组 × 8–10次'],['轻阻力腿部动作','是否做腿部训练需结合医生意见和症状评估。','暂不设固定组数'],['侧平举','轻重量，动作可控。','1组 × 8次']],
 B:[['上斜推胸','轻阻力，保持自然呼吸。','1组 × 8–10次（仅医生允许后）'],['高位下拉','不要猛拉或憋气。','1组 × 8–10次'],['坐姿肩部动作','如有不适立即停止。','1组 × 8次'],['轻松活动','仅做医生认可且不会诱发症状的活动。','按耐受调整']],
 REST:[['恢复日','休息不是偷懒。睡眠、规律进食和补水优先。','不安排力量训练'],['身体观察','记录皮肤反应、恶心、头晕、肠胃症状。','有异常及时停止活动并寻求医疗建议'],['轻松活动','只有在身体状态良好且医生允许时才进行。','不追求步数或强度']]
 };
 return plans[plan].map(x=>`<div class="exercise"><strong>${x[0]}</strong><small>${x[1]}<br>${x[2]}</small></div>`).join('');
}
function renderWorkout(){ $('workoutPlan').innerHTML=planMarkup(currentPlan);$('workoutHistory').innerHTML=data.workouts.length?data.workouts.slice(-7).reverse().map(x=>`<div class="entry"><div><strong>${esc(x.type)}</strong><small>${esc(x.date)} · ${esc(x.feeling)}${x.note?' · '+esc(x.note):''}</small></div><span class="entry-value">已保存</span></div>`).join(''):'还没有训练记录。';}
function renderProgress(){
 $('totalCheckins').innerHTML=`${Object.keys(data.tasks).filter(k=>Object.values(data.tasks[k]||{}).some(Boolean)).length} <em>天</em>`;
 $('totalWorkouts').innerHTML=`${data.workouts.length} <em>次</em>`;$('totalWeights').innerHTML=`${data.weights.length} <em>次</em>`;
 $('currentWeight').textContent=data.weights.length?data.weights[data.weights.length-1].value.toFixed(1)+' kg':'--';
 $('goalWeightLabel').textContent=data.targetWeight?data.targetWeight+' kg':'未设置';
 $('weightHistory').innerHTML=data.weights.length?data.weights.slice().reverse().slice(0,10).map(x=>`<div class="entry"><div><strong>${x.value.toFixed(1)} kg</strong><small>${esc(x.date)}</small></div><span class="entry-value">体重</span></div>`).join(''):'暂无体重记录。';
 drawChart();
}
function drawChart(){
 const c=$('weightChart');if(!c)return;const ctx=c.getContext('2d'),w=c.clientWidth||320,h=190,dpr=window.devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
 const vals=data.weights.slice(-12);$('chartEmpty').style.display=vals.length<2?'grid':'none';if(vals.length<2)return;
 const min=Math.min(...vals.map(x=>x.value))-1,max=Math.max(...vals.map(x=>x.value))+1, pad=22;
 ctx.strokeStyle='#d7e3d6';ctx.lineWidth=1;for(let i=0;i<4;i++){let y=pad+i*(h-pad*2)/3;ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke()}
 const pts=vals.map((x,i)=>({x:pad+i*(w-pad*2)/(vals.length-1),y:h-pad-(x.value-min)/(max-min||1)*(h-pad*2)}));
 ctx.strokeStyle='#347650';ctx.lineWidth=2.5;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
 pts.forEach(p=>{ctx.fillStyle='#347650';ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fill()});
}
const mealSets=[
{早餐:['鸡蛋 1个 · 小米粥 250g · 蒸馒头 70g',330,13],午餐:['米饭 180g · 清蒸鸡肉 100g · 熟胡萝卜 80g',440,34],晚餐:['软面条 200g · 清蒸鱼 100g · 熟南瓜 100g',420,30],加餐1:['蒸南瓜 150g · 鸡蛋 1个',130,7],加餐2:['软面包 60g · 温豆浆 200ml（如能耐受）',235,11]},
{早餐:['软米饭 150g · 鸡蛋 1个 · 熟青菜 70g',270,11],午餐:['米饭 200g · 瘦猪肉 100g · 熟南瓜 100g',475,31],晚餐:['软米饭 180g · 嫩豆腐 150g · 鸡蛋 1个',410,22],加餐1:['蒸馒头 80g · 温水',180,6],加餐2:['蒸红薯 120g · 温奶 200ml（如能耐受）',230,8]},
{早餐:['燕麦粥 200g（如能耐受） · 鸡蛋 1个 · 吐司 50g',330,13],午餐:['软米饭 180g · 清蒸鱼 120g · 熟冬瓜 100g',400,30],晚餐:['土豆 180g · 米饭 120g · 鸡肉 100g',480,34],加餐1:['软面包 50g · 蒸鸡蛋羹 100g',200,10],加餐2:['小米粥 220g · 馒头 60g',210,6]}
];
function mealKey(){return dateKey()+':'+data.shift}
function plannedMeals(){const key=mealKey(),rotation=Number(data.mealRotations[key])||0,day=Math.floor(new Date(dateKey()+'T00:00:00+08:00').getTime()/86400000),set=mealSets[((day+rotation)%mealSets.length+mealSets.length)%mealSets.length],schedule=getSchedule();return shiftMeals().map(([type,i])=>{const [name,calories,protein]=set[type];const o=data.mealOverrides[key]?.[type];return {type,time:schedule[i][0],name:typeof o?.name==='string'?o.name:name,calories:o&&Number.isFinite(Number(o.calories))?Math.max(0,Number(o.calories)):calories,protein:o&&Number.isFinite(Number(o.protein))?Math.max(0,Number(o.protein)):protein}}).sort((a,b)=>a.time.localeCompare(b.time))}
function renderMeals(){const list=plannedMeals();const recorded=new Set(data.foods.filter(x=>x.date===dateKey()).map(x=>x.type));$('mealPlanList').innerHTML=list.map(m=>`<article class="meal-plan-card"><div class="meal-plan-header"><strong>${esc(m.type)}</strong><time>${esc(m.time)}</time></div><p>${esc(m.name)}</p><div class="meal-meta">约 ${Number(m.calories)||0} kcal · 蛋白质 ${Number(m.protein)||0} g</div><div class="meal-actions"><button class="outline-btn" data-editmeal="${esc(m.type)}">编辑</button>${recorded.has(m.type)?'<span class="meal-status">已记录</span>':''}<button class="primary-btn ${recorded.has(m.type)?'recorded':''}" data-logmeal="${esc(m.type)}">${recorded.has(m.type)?'再记一餐':'记录这餐'}</button></div></article>`).join('');
 $('mealPlanList').querySelectorAll('[data-editmeal]').forEach(b=>b.addEventListener('click',()=>editMeal(b.dataset.editmeal)));
 $('mealPlanList').querySelectorAll('[data-logmeal]').forEach(b=>b.addEventListener('click',()=>{const m=plannedMeals().find(x=>x.type===b.dataset.logmeal);if(!m)return;$('mealType').value=m.type;$('foodName').value=m.name;$('foodCalories').value=m.calories||'';$('foodProtein').value=m.protein||'';$('foodEntryPanel').scrollIntoView({behavior:'smooth',block:'start'});showToast('请核对实际吃了多少，再保存记录')}));
}
let editingMeal=null;
function editMeal(type){const m=plannedMeals().find(x=>x.type===type);if(!m)return;editingMeal={key:mealKey(),type};$('mealDialogTitle').textContent='编辑 '+type;$('mealEditName').value=m.name;$('mealEditCal').value=m.calories;$('mealEditPro').value=m.protein;$('mealDialog').showModal()}
$('mealEditForm').addEventListener('submit',e=>{e.preventDefault();if(!editingMeal)return;const name=$('mealEditName').value.trim();if(!name)return;const {key,type}=editingMeal;const overrides=data.mealOverrides[key]??={};overrides[type]={name,calories:Number($('mealEditCal').value)||0,protein:Number($('mealEditPro').value)||0};save();$('mealDialog').close();renderFood();renderHome();showToast('这餐的计划已更新')});
$('mealEditCancel').addEventListener('click',()=>$('mealDialog').close());
$('rotateMealsBtn').addEventListener('click',()=>{const key=mealKey();if(Object.keys(data.mealOverrides[key]||{}).length&&!confirm('换套餐会重置今天编辑过的餐单，但不影响实际饮食记录。继续吗？'))return;delete data.mealOverrides[key];data.mealRotations[key]=((Number(data.mealRotations[key])||0)+1)%mealSets.length;save();renderFood();renderHome();showToast('已换一套今日餐单')});
function renderSettings(){
 $('startDate').value=data.startDate||dateKey();$('startingWeight').value=data.startWeight??'';$('targetWeight').value=data.targetWeight??'';$('shiftPreset').value=data.shift||'night';$('notifyToggle').checked=!!data.remindersEnabled;
 $('reminderList').innerHTML=getSchedule().slice().sort((a,b)=>a[0].localeCompare(b[0])).map(r=>`<div class="reminder"><label><input type="checkbox" data-reminder-toggle="${r[3]}" ${r[4]?'checked':''}><span>${esc(r[1])}</span></label><input type="time" aria-label="${esc(r[1])}时间" data-reminder-time="${r[3]}" value="${r[0]}"></div>`).join('');
 $('reminderList').querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{const i=el.dataset.reminderToggle??el.dataset.reminderTime;const entries=data.scheduleOverrides[data.shift]??={};const item=entries[i]??={};if(el.type==='checkbox')item.enabled=el.checked;else if(validTime(el.value))item.time=el.value;else return;save();renderHome();renderFood();showToast('提醒设置已保存')}));
}
$('resetScheduleBtn').addEventListener('click',()=>{if(confirm('恢复当前班次的默认提醒时间和开关？')){delete data.scheduleOverrides[data.shift];save();renderAll();showToast('已恢复默认提醒')}});
function icsEscape(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([;,])/g,'\\$1')}
function icsDate(d){return d.toISOString().replace(/[-:]/g,'').replace(/\.[0-9]+Z$/,'Z')}
function foldIcs(line){const enc=new TextEncoder();let out='',part='',max=75;for(const ch of line){if(enc.encode(part+ch).length>max){out+=part+'\r\n ';part=ch;max=74}else part+=ch}return out+part}
function calendarContent(now=new Date()){const stamp=icsDate(now),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//REBORN//Schedule 2.3//ZH-CN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:REBORN 每日提醒'];for(const r of getReminders()){let start=new Date(dateKey(now)+'T'+r[0]+':00+08:00');if(start<now)start=new Date(start.getTime()+86400000);const uid='reborn-'+data.shift+'-'+r[3]+'-'+r[0].replace(':','')+'@reborn.local';const title='REBORN · '+r[1];lines.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp,'DTSTART:'+icsDate(start),'DURATION:PT5M','RRULE:FREQ=DAILY','SUMMARY:'+icsEscape(title),'DESCRIPTION:'+icsEscape('打开 REBORN 查看今日计划。'),'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+icsEscape(title),'END:VALARM','END:VEVENT')}lines.push('END:VCALENDAR');return lines.map(foldIcs).join('\r\n')+'\r\n'}
$('calendarExportBtn').addEventListener('click',()=>{if(!getReminders().length){showToast('请先勾选至少一项提醒');return}const blob=new Blob([calendarContent()],{type:'text/calendar;charset=utf-8'});const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='REBORN-每日提醒.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);showToast('已导出日历文件，请导入系统日历')});
function renderAll(){renderHome();renderFood();renderWorkout();renderProgress();renderSettings()}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

$('sleepShortcut').addEventListener('click',()=>{const saved=data.sleepLogs[dateKey()];$('sleepHours').value=saved?.hours??'';$('sleepFeeling').value=saved?.feeling??'良好';$('sleepDialog').showModal()});
$('sleepCancel').addEventListener('click',()=>$('sleepDialog').close());
$('sleepForm').addEventListener('submit',e=>{e.preventDefault();const raw=$('sleepHours').value,hours=Number(raw);if(!raw||!Number.isFinite(hours)||hours<0||hours>24)return;data.sleepLogs[dateKey()]={hours,feeling:$('sleepFeeling').value};save();$('sleepDialog').close();renderHome();showToast('睡眠记录已保存')});
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.view)));document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.jump)));
$('settingsShortcut').addEventListener('click',()=>nav('settingsView'));
$('editScheduleBtn').addEventListener('click',()=>nav('settingsView'));
$('foodForm').addEventListener('submit',e=>{e.preventDefault();const name=$('foodName').value.trim();if(!name)return;data.foods.push({id:Date.now(),date:dateKey(),time:new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'}).format(new Date()),type:$('mealType').value,name,calories:Number($('foodCalories').value)||0,protein:Number($('foodProtein').value)||0,tolerance:$('foodTolerance').value});save();e.target.reset();renderFood();renderHome();showToast('饮食记录已保存')});
$('clearFoodBtn').addEventListener('click',()=>{if(confirm('确定清空今天的饮食记录吗？')){data.foods=data.foods.filter(x=>x.date!==dateKey());save();renderFood();renderHome()}});
document.querySelectorAll('.seg').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.seg').forEach(x=>x.classList.remove('active'));b.classList.add('active');currentPlan=b.dataset.plan;renderWorkout()}));
$('workoutForm').addEventListener('submit',e=>{e.preventDefault();data.workouts.push({date:dateKey(),type:$('workoutType').value,feeling:$('workoutFeeling').value,note:$('workoutNote').value.trim()});save();e.target.reset();renderWorkout();renderProgress();renderHome();showToast('训练记录已保存')});
$('weightForm').addEventListener('submit',e=>{e.preventDefault();const v=Number($('weightInput').value);if(v<20||v>300)return;data.weights.push({date:dateKey(),value:v});data.weights.sort((a,b)=>a.date.localeCompare(b.date));save();$('weightInput').value='';renderProgress();renderHome();showToast('体重已记录')});
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();data.startDate=$('startDate').value||dateKey();data.startWeight=Number($('startingWeight').value)||null;data.targetWeight=Number($('targetWeight').value)||null;data.shift=$('shiftPreset').value==='evening'?'evening':'night';save();renderAll();showToast('个人计划已保存')});
$('notifyToggle').addEventListener('change',async e=>{if(!e.target.checked){data.remindersEnabled=false;save();renderHome();return}if(!('Notification'in window)){e.target.checked=false;showToast('当前浏览器不支持通知，请使用日历提醒');return}const p=await Notification.requestPermission();data.remindersEnabled=p==='granted';e.target.checked=data.remindersEnabled;save();renderHome();showToast(data.remindersEnabled?'通知权限已开启':'未获得通知权限')});
$('testNotifyBtn').addEventListener('click',async()=>{if(!('Notification'in window)||Notification.permission!=='granted'){showToast('请先开启通知权限，或使用日历提醒');return}try{await sendNotice('REBORN 提醒','你可以先完成一件小事。');showToast('已请求系统展示测试通知')}catch(e){showToast('系统暂不能展示通知，请使用日历提醒')}});
$('exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='reborn-backup-'+dateKey()+'.json';a.click();URL.revokeObjectURL(a.href);showToast('备份文件已导出')});
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const incoming=JSON.parse(await f.text());if(!incoming||typeof incoming!=='object'||!Array.isArray(incoming.foods)||!Array.isArray(incoming.weights))throw Error();data=hydrate(incoming);save();renderAll();showToast('备份恢复成功')}catch(err){showToast('文件格式不正确，无法导入')}e.target.value=''});
$('resetBtn').addEventListener('click',()=>{if(confirm('这会清空本机所有 REBORN 数据，且无法撤销。确定继续吗？')){localStorage.removeItem(STORE_KEY);data=hydrate({});save();renderAll();showToast('本机数据已清空')}});
$('weeklyReviewBtn').addEventListener('click',()=>{const since=new Date(Date.now()-6*86400000);const start=dateKey(since);const checks=Object.entries(data.tasks).filter(([k,v])=>k>=start&&k<=dateKey()&&Object.values(v||{}).some(Boolean)).length;const workouts=data.workouts.filter(x=>x.date>=start&&x.date<=dateKey()).length;const foods=data.foods.filter(x=>x.date>=start&&x.date<=dateKey()).length;const weights=data.weights.filter(x=>x.date>=start&&x.date<=dateKey());let trend='这周还没有足够的体重记录，先持续记录，不急着下结论。';if(weights.length>=2){const diff=weights[weights.length-1].value-weights[0].value;trend=`本周记录体重变化 ${diff>0?'+':''}${diff.toFixed(1)} kg。单周波动受水分和进食影响，建议看多周平均趋势。`}
const out=`过去7天复盘\n• 有任务完成记录的天数：${checks}/7\n• 训练记录：${workouts} 次\n• 饮食记录：${foods} 餐\n• ${trend}\n\n下周建议：优先保证睡眠和规律进食；运动只在医生确认安全且身体状态允许时进行。不要因为漏掉一天就放弃整周。`;$('reviewOutput').textContent=out;$('reviewOutput').classList.remove('hidden')});
const dialog=$('motivationDialog');
$('motivationBtn').addEventListener('click',()=>{const msgs=[['先别急着放弃','你已经为改变付出过努力。今天不需要证明什么，只需要做一个不会伤害自己的小选择。'],['把目标缩小','如果完整训练太难，今天可以只整理训练包、记录一餐，或者早点休息。最小的一步也算继续。'],['休息也是计划的一部分','如果你疲劳、睡眠不足或身体不舒服，休息不是失败。尤其不要带着不适强行训练。']];const m=msgs[Math.floor(Math.random()*msgs.length)];$('motivationTitle').textContent=m[0];$('motivationText').textContent=m[1];dialog.showModal()});
$('closeMotivation').addEventListener('click',()=>dialog.close());
$('tinyTaskBtn').addEventListener('click',()=>{dialog.close();showToast('选一个最小任务：喝点温水、记录一餐或整理明天计划。')});
$('restBtn').addEventListener('click',()=>{dialog.close();showToast('今天允许自己休息，身体安全优先。')});
async function sendNotice(title,body){const worker='serviceWorker'in navigator?await navigator.serviceWorker.getRegistration():null;if(worker?.active&&worker.showNotification){await worker.showNotification(title,{body,icon:'./icon.svg',tag:'reborn-'+title});return}new Notification(title,{body})}
async function checkReminder(){if(!data.remindersEnabled||!('Notification'in window)||Notification.permission!=='granted'||document.hidden)return;const now=nowTime(),day=dateKey();for(const item of getReminders().filter(x=>x[0]===now)){const key=day+'-'+data.shift+'-'+item[3]+'-'+now;if(data.reminderStamp[key])continue;try{await sendNotice('REBORN · '+item[1],item[2]);data.reminderStamp[key]=true;for(const k of Object.keys(data.reminderStamp))if(!k.startsWith(day))delete data.reminderStamp[k];save()}catch(e){showToast('前台通知不可用，可导出日历提醒')}}}
if(!data.startDate){data.startDate=dateKey();save()}
renderAll();setInterval(checkReminder,30000);window.addEventListener('resize',()=>{if($('progressView').classList.contains('active'))drawChart()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});window.addEventListener('focus',()=>{renderHome();renderFood();checkReminder()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderHome();renderFood();checkReminder()}});
