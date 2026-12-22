const STORE_KEY='reborn_v2_data';
const defaultData={
  startDate:null, startWeight:57, targetWeight:72, shift:'night',
  tasks:{}, foods:[], workouts:[], weights:[], remindersEnabled:false,
  customQuotes:0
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
const scheduleNight=[
 ['08:30','早餐','下班后吃一顿温热、容易耐受的早餐'],
 ['09:00','睡觉','尽量保证连续睡眠，睡眠优先'],
 ['16:30','起床','补水、简单活动，观察身体状态'],
 ['17:00','正餐','主食 + 蛋白质 + 熟蔬菜，按耐受调整'],
 ['17:45','训练前评估','训练日先确认精神和身体状态；不舒服就休息'],
 ['18:00','训练 / 恢复','仅在医生确认运动安全后进行低强度训练'],
 ['19:00','晚餐','补充正餐，不必强迫吃撑'],
 ['21:30','加餐','选择温热、肠胃能耐受的食物'],
 ['23:00','上班准备','准备水和工作餐，避免空腹硬撑']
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
 ['23:30','下班准备','结束工作，减少临睡前刺激']
];
const reminders=[['08:30','早餐'],['09:00','睡觉'],['16:30','起床'],['17:00','正餐'],['18:00','训练/恢复'],['21:30','加餐'],['23:00','上班准备']];
function loadData(){try{return {...defaultData,...JSON.parse(localStorage.getItem(STORE_KEY)||'{}')}}catch(e){return {...defaultData}}}
function save(){localStorage.setItem(STORE_KEY,JSON.stringify(data));}
function dateKey(d=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
function todayTasks(){return data.tasks[dateKey()]||{}}
function getSchedule(){return data.shift==='evening'?scheduleEvening:scheduleNight}
function dayCount(){if(!data.startDate)return 1;const start=new Date(data.startDate+'T12:00:00+08:00');const now=new Date(dateKey()+'T12:00:00+08:00');return Math.max(1,Math.floor((now-start)/86400000)+1)}
function showToast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2300)}
function nav(view){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===view));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));window.scrollTo(0,0);if(view==='progressView')drawChart()}
function renderHome(){
 const d=dayCount();$('dayNumber').innerHTML=`DAY ${String(d).padStart(2,'0')} <span>/ 30</span>`;
 $('todayDate').textContent=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'long',day:'numeric',weekday:'long'}).format(new Date());
 $('dailyQuote').textContent=quotes[(d-1+Math.floor(d/6))%quotes.length];
 const tasks=todayTasks(), schedule=getSchedule();let done=0;
 $('taskList').innerHTML=schedule.map((item,i)=>{const checked=!!tasks[i];if(checked)done++;return `<div class="task ${checked?'done':''}" data-task="${i}"><button class="task-check" aria-label="完成">${checked?'✓':''}</button><div class="task-main"><strong>${item[1]}</strong><small>${item[2]}</small></div><span class="task-time">${item[0]}</span></div>`}).join('');
 $('taskList').querySelectorAll('.task').forEach(el=>el.addEventListener('click',()=>{const i=el.dataset.task;const t=todayTasks();t[i]=!t[i];data.tasks[dateKey()]=t;save();renderHome()}));
 const pct=Math.round(done/schedule.length*100);$('dailyProgress').style.width=pct+'%';$('progressText').textContent=pct+'%';
 $('streakNum').textContent=calcStreak();$('latestWeight').textContent=data.weights.length?`${data.weights[data.weights.length-1].value.toFixed(1)} kg`:'-- kg';
 $('weightChange').textContent=data.weights.length?`共记录 ${data.weights.length} 次`:'记录你的第一次体重';
 const todaysFoods=data.foods.filter(x=>x.date===dateKey());$('mealCount').textContent=todaysFoods.length+' 餐';
 $('coachMessage').textContent=pct===100?'今天的计划完成了。给自己一点肯定，接下来好好休息。':pct>=50?'你已经完成一半以上。继续按自己的节奏来，不必追求完美。':'今天先从一件小事开始。规律不是靠一次冲刺建立的。';
}
function calcStreak(){let n=0;for(let i=0;i<365;i++){const dt=new Date(Date.now()-i*86400000);const k=dateKey(dt);const t=data.tasks[k]||{};const count=Object.values(t).filter(Boolean).length;if(count>0)n++;else if(i>0)break;}return n}
function renderFood(){
 const list=data.foods.filter(x=>x.date===dateKey());const cal=list.reduce((s,x)=>s+x.calories,0),pro=list.reduce((s,x)=>s+x.protein,0);
 $('foodMealsStat').textContent=list.length;$('foodCaloriesStat').innerHTML=`${cal} <em>kcal</em>`;$('foodProteinStat').innerHTML=`${pro} <em>g</em>`;
 $('foodEntries').classList.toggle('empty-state',!list.length);
 $('foodEntries').innerHTML=list.length?list.slice().reverse().map(x=>`<div class="entry"><div><strong>${esc(x.name)} · ${esc(x.type)}</strong><small>${x.time} · 肠胃：${esc(x.tolerance)}</small></div><div class="entry-value">${x.calories?x.calories+' kcal':'已记录'}</div></div>`).join():'还没有饮食记录，先记下第一餐吧。';
}
function planMarkup(plan){
 const plans={
 A:[['坐姿推胸','先从非常轻的阻力开始；动作平稳，不憋气。','1组 × 8–10次（仅医生允许后）'],['坐姿划船','肩膀放松，避免借力。','1组 × 8–10次'],['轻阻力腿部动作','是否做腿部训练需结合医生意见和症状评估。','暂不设固定组数'],['侧平举','轻重量，动作可控。','1组 × 8次']],
 B:[['上斜推胸','轻阻力，保持自然呼吸。','1组 × 8–10次（仅医生允许后）'],['高位下拉','不要猛拉或憋气。','1组 × 8–10次'],['坐姿肩部动作','如有不适立即停止。','1组 × 8次'],['轻松活动','仅做医生认可且不会诱发症状的活动。','按耐受调整']],
 REST:[['恢复日','休息不是偷懒。睡眠、规律进食和补水优先。','不安排力量训练'],['身体观察','记录皮肤反应、恶心、头晕、肠胃症状。','有异常及时停止活动并寻求医疗建议'],['轻松活动','只有在身体状态良好且医生允许时才进行。','不追求步数或强度']]
 };
 return plans[plan].map(x=>`<div class="exercise"><strong>${x[0]}</strong><small>${x[1]}<br>${x[2]}</small></div>`).join('');
}
function renderWorkout(){ $('workoutPlan').innerHTML=planMarkup(currentPlan);$('workoutHistory').innerHTML=data.workouts.length?data.workouts.slice(-7).reverse().map(x=>`<div class="entry"><div><strong>${esc(x.type)}</strong><small>${x.date} · ${esc(x.feeling)}${x.note?' · '+esc(x.note):''}</small></div><span class="entry-value">已保存</span></div>`).join(''):'还没有训练记录。';}
function renderProgress(){
 $('totalCheckins').innerHTML=`${Object.keys(data.tasks).filter(k=>Object.values(data.tasks[k]||{}).some(Boolean)).length} <em>天</em>`;
 $('totalWorkouts').innerHTML=`${data.workouts.length} <em>次</em>`;$('totalWeights').innerHTML=`${data.weights.length} <em>次</em>`;
 $('currentWeight').textContent=data.weights.length?data.weights[data.weights.length-1].value.toFixed(1)+' kg':'--';
 $('goalWeightLabel').textContent=(data.targetWeight||72)+' kg';
 $('weightHistory').innerHTML=data.weights.length?data.weights.slice().reverse().slice(0,10).map(x=>`<div class="entry"><div><strong>${x.value.toFixed(1)} kg</strong><small>${x.date}</small></div><span class="entry-value">体重</span></div>`).join(''):'暂无体重记录。';
 drawChart();
}
function drawChart(){
 const c=$('weightChart');if(!c)return;const ctx=c.getContext('2d'),w=c.clientWidth||320,h=190,dpr=window.devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
 const vals=data.weights.slice(-12);$('chartEmpty').style.display=vals.length<2?'grid':'none';if(vals.length<2)return;
 const min=Math.min(...vals.map(x=>x.value))-1,max=Math.max(...vals.map(x=>x.value))+1, pad=22;
 ctx.strokeStyle='#344154';ctx.lineWidth=1;for(let i=0;i<4;i++){let y=pad+i*(h-pad*2)/3;ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke()}
 const pts=vals.map((x,i)=>({x:pad+i*(w-pad*2)/(vals.length-1),y:h-pad-(x.value-min)/(max-min||1)*(h-pad*2)}));
 ctx.strokeStyle='#b6f36b';ctx.lineWidth=2.5;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
 pts.forEach(p=>{ctx.fillStyle='#b6f36b';ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fill()});
}
function renderSettings(){
 $('startDate').value=data.startDate||dateKey();$('startingWeight').value=data.startWeight||57;$('targetWeight').value=data.targetWeight||72;$('shiftPreset').value=data.shift||'night';$('notifyToggle').checked=!!data.remindersEnabled;
 $('reminderList').innerHTML=reminders.map(r=>`<div class="reminder"><span>${r[1]}</span><strong>${r[0]}</strong></div>`).join('');
}
function renderAll(){renderHome();renderFood();renderWorkout();renderProgress();renderSettings()}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.view)));
$('settingsShortcut').addEventListener('click',()=>nav('settingsView'));
$('editScheduleBtn').addEventListener('click',()=>nav('settingsView'));
$('foodForm').addEventListener('submit',e=>{e.preventDefault();const name=$('foodName').value.trim();if(!name)return;data.foods.push({id:Date.now(),date:dateKey(),time:new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'}).format(new Date()),type:$('mealType').value,name,calories:Number($('foodCalories').value)||0,protein:Number($('foodProtein').value)||0,tolerance:$('foodTolerance').value});save();e.target.reset();renderFood();renderHome();showToast('饮食记录已保存')});
$('clearFoodBtn').addEventListener('click',()=>{if(confirm('确定清空今天的饮食记录吗？')){data.foods=data.foods.filter(x=>x.date!==dateKey());save();renderFood();renderHome()}});
document.querySelectorAll('.seg').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.seg').forEach(x=>x.classList.remove('active'));b.classList.add('active');currentPlan=b.dataset.plan;renderWorkout()}));
$('workoutForm').addEventListener('submit',e=>{e.preventDefault();data.workouts.push({date:dateKey(),type:$('workoutType').value,feeling:$('workoutFeeling').value,note:$('workoutNote').value.trim()});save();e.target.reset();renderWorkout();renderProgress();showToast('训练记录已保存')});
$('weightForm').addEventListener('submit',e=>{e.preventDefault();const v=Number($('weightInput').value);if(v<20||v>300)return;data.weights.push({date:dateKey(),value:v});data.weights.sort((a,b)=>a.date.localeCompare(b.date));save();$('weightInput').value='';renderProgress();renderHome();showToast('体重已记录')});
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();data.startDate=$('startDate').value||dateKey();data.startWeight=Number($('startingWeight').value)||57;data.targetWeight=Number($('targetWeight').value)||72;data.shift=$('shiftPreset').value==='evening'?'evening':'night';save();renderAll();showToast('个人计划已保存')});
$('notifyToggle').addEventListener('change',async e=>{if(!e.target.checked){data.remindersEnabled=false;save();return}if(!('Notification'in window)){e.target.checked=false;showToast('当前浏览器不支持通知');return}const p=await Notification.requestPermission();data.remindersEnabled=p==='granted';e.target.checked=data.remindersEnabled;save();showToast(data.remindersEnabled?'通知权限已开启':'未获得通知权限')});
$('testNotifyBtn').addEventListener('click',()=>{if('Notification'in window&&Notification.permission==='granted'){new Notification('REBORN 提醒',{body:'你可以先完成一件小事。'});showToast('测试通知已发送')}else showToast('请先开启通知权限')});
$('exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='reborn-backup-'+dateKey()+'.json';a.click();URL.revokeObjectURL(a.href);showToast('备份文件已导出')});
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const incoming=JSON.parse(await f.text());if(!incoming||typeof incoming!=='object'||!Array.isArray(incoming.foods)||!Array.isArray(incoming.weights))throw Error();data={...defaultData,...incoming};save();renderAll();showToast('备份恢复成功')}catch(err){showToast('文件格式不正确，无法导入')}e.target.value=''});
$('resetBtn').addEventListener('click',()=>{if(confirm('这会清空本机所有 REBORN 数据，且无法撤销。确定继续吗？')){localStorage.removeItem(STORE_KEY);data={...defaultData};save();renderAll();showToast('本机数据已清空')}});
$('weeklyReviewBtn').addEventListener('click',()=>{const since=new Date(Date.now()-6*86400000);const start=dateKey(since);const checks=Object.entries(data.tasks).filter(([k,v])=>k>=start&&k<=dateKey()&&Object.values(v||{}).some(Boolean)).length;const workouts=data.workouts.filter(x=>x.date>=start&&x.date<=dateKey()).length;const foods=data.foods.filter(x=>x.date>=start&&x.date<=dateKey()).length;const weights=data.weights.filter(x=>x.date>=start&&x.date<=dateKey());let trend='这周还没有足够的体重记录，先持续记录，不急着下结论。';if(weights.length>=2){const diff=weights[weights.length-1].value-weights[0].value;trend=`本周记录体重变化 ${diff>0?'+':''}${diff.toFixed(1)} kg。单周波动受水分和进食影响，建议看多周平均趋势。`}
const out=`过去7天复盘\n• 有任务完成记录的天数：${checks}/7\n• 训练记录：${workouts} 次\n• 饮食记录：${foods} 餐\n• ${trend}\n\n下周建议：优先保证睡眠和规律进食；运动只在医生确认安全且身体状态允许时进行。不要因为漏掉一天就放弃整周。`;$('reviewOutput').textContent=out;$('reviewOutput').classList.remove('hidden')});
const dialog=$('motivationDialog');
$('motivationBtn').addEventListener('click',()=>{const msgs=[['先别急着放弃','你已经为改变付出过努力。今天不需要证明什么，只需要做一个不会伤害自己的小选择。'],['把目标缩小','如果完整训练太难，今天可以只整理训练包、记录一餐，或者早点休息。最小的一步也算继续。'],['休息也是计划的一部分','如果你疲劳、睡眠不足或身体不舒服，休息不是失败。尤其不要带着不适强行训练。']];const m=msgs[Math.floor(Math.random()*msgs.length)];$('motivationTitle').textContent=m[0];$('motivationText').textContent=m[1];dialog.showModal()});
$('closeMotivation').addEventListener('click',()=>dialog.close());
$('tinyTaskBtn').addEventListener('click',()=>{dialog.close();showToast('选一个最小任务：喝点温水、记录一餐或整理明天计划。')});
$('restBtn').addEventListener('click',()=>{dialog.close();showToast('今天允许自己休息，身体安全优先。')});
function checkReminder(){if(!data.remindersEnabled||!('Notification'in window)||Notification.permission!=='granted')return;const now=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());const item=reminders.find(x=>x[0]===now);if(item){const key='reborn_reminded_'+dateKey()+'_'+now;if(!sessionStorage.getItem(key)){new Notification('REBORN · '+item[1],{body:'打开 REBORN，看看现在适合完成什么。'});sessionStorage.setItem(key,'1')}}}
if(!data.startDate){data.startDate=dateKey();save()}
renderAll();setInterval(checkReminder,30000);window.addEventListener('resize',()=>{if($('progressView').classList.contains('active'))drawChart()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
