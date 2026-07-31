/* ---------- Data layer (localStorage) ---------- */
const STORE_KEY = 'berry_tracker_v1';

const FOOD_LIBRARY = [
  { name:'Oatmeal & Banana', emoji:'🥣', cals:310, protein:9, carb:58, fat:5, meal:'breakfast' },
  { name:'Greek Yogurt Bowl', emoji:'🍓', cals:220, protein:18, carb:24, fat:6, meal:'breakfast' },
  { name:'Avocado Toast', emoji:'🥑', cals:280, protein:7, carb:30, fat:16, meal:'breakfast' },
  { name:'Grilled Chicken Salad', emoji:'🥗', cals:390, protein:35, carb:18, fat:18, meal:'lunch' },
  { name:'Tofu Buddha Bowl', emoji:'🥙', cals:410, protein:22, carb:44, fat:16, meal:'dinner' },
  { name:'Veggie Stir Fry', emoji:'🥦', cals:340, protein:14, carb:40, fat:12, meal:'dinner' },
  { name:'Protein Shake', emoji:'🥤', cals:180, protein:25, carb:12, fat:3, meal:'snack' },
  { name:'Almonds (handful)', emoji:'🌰', cals:160, protein:6, carb:6, fat:14, meal:'snack' },
  { name:'Apple', emoji:'🍎', cals:95, protein:0, carb:25, fat:0, meal:'snack' },
  { name:'Peanut Butter Toast', emoji:'🍞', cals:260, protein:9, carb:28, fat:12, meal:'breakfast' },
  { name:'Turkey Sandwich', emoji:'🥪', cals:410, protein:26, carb:42, fat:14, meal:'lunch' },
  { name:'Pasta Bolognese', emoji:'🍝', cals:560, protein:24, carb:65, fat:18, meal:'dinner' },
];

function todayKey(d = new Date()){
  return d.toISOString().slice(0,10);
}

function uid(){
  return Date.now().toString(36) + Math.random().toString(16).slice(2);
}

function defaultState(){
  return {
    goals: { calories: 2000, protein: 120, carb: 220, fat: 65, weight: 70, targetWeight: 65, height: 170 },
    logs: {}, // date -> [{id,name,emoji,cals,protein,carb,fat,meal,time}]
    profile: { name: 'New User', joined: todayKey() },
    foodLibrary: FOOD_LIBRARY.map(f => ({ id: uid(), ...f }))
  };
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) { const s = defaultState(); saveState(s); return s; }
    const parsed = JSON.parse(raw);
    // backfill defaults for safety
    const base = defaultState();
    const merged = { ...base, ...parsed, goals: { ...base.goals, ...(parsed.goals||{}) } };
    if(!merged.foodLibrary || merged.foodLibrary.length === 0){
      merged.foodLibrary = base.foodLibrary;
      saveState(merged);
    }
    return merged;
  }catch(e){
    const s = defaultState(); saveState(s); return s;
  }
}

function saveState(state){
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function getTodayLogs(state, dateKey = todayKey()){
  return state.logs[dateKey] || [];
}

function addFood(state, item, dateKey = todayKey()){
  if(!state.logs[dateKey]) state.logs[dateKey] = [];
  state.logs[dateKey].push({
    id: Date.now() + Math.random().toString(16).slice(2),
    time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}),
    ...item
  });
  saveState(state);
}

function removeFood(state, id, dateKey = todayKey()){
  if(!state.logs[dateKey]) return;
  state.logs[dateKey] = state.logs[dateKey].filter(f => f.id !== id);
  saveState(state);
}

function sumLogs(logs){
  return logs.reduce((acc, f) => {
    acc.cals += f.cals; acc.protein += f.protein; acc.carb += f.carb; acc.fat += f.fat;
    return acc;
  }, { cals:0, protein:0, carb:0, fat:0 });
}

function lastNDays(n){
  const days = [];
  for(let i = n-1; i >= 0; i--){
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

function streakCount(state){
  let streak = 0;
  const days = lastNDays(30).reverse();
  for(const d of days){
    const key = todayKey(d);
    const logs = state.logs[key];
    if(logs && logs.length > 0){ streak++; } else { if(key === todayKey()) continue; break; }
  }
  return streak;
}

/* ---------- Quick Add library (editable, persisted) ---------- */
function addLibraryFood(state, item){
  state.foodLibrary.push({ id: uid(), ...item });
  saveState(state);
}

function updateLibraryFood(state, id, item){
  const idx = state.foodLibrary.findIndex(f => f.id === id);
  if(idx === -1) return;
  state.foodLibrary[idx] = { ...state.foodLibrary[idx], ...item };
  saveState(state);
}

function removeLibraryFood(state, id){
  state.foodLibrary = state.foodLibrary.filter(f => f.id !== id);
  saveState(state);
}

/* ---------- Mascot expression ---------- */
function mascotFace(pct){
  // pct = consumed / goal
  if(pct < 0.05) return '🍓';       // just starting, cute plain berry
  if(pct < 0.4)  return '😊';
  if(pct < 0.75) return '🙂';
  if(pct < 0.95) return '😋';
  if(pct <= 1.05) return '😌';
  return '🥴';
}

function mascotMessage(pct){
  if(pct < 0.05) return "Let's log your first bite today!";
  if(pct < 0.4)  return "Off to a great start!";
  if(pct < 0.75) return "Nice and steady, keep going!";
  if(pct < 0.95) return "Almost at your goal for today!";
  if(pct <= 1.05) return "Right on target — well done!";
  return "A little over today, that's okay — tomorrow's a fresh start.";
}

/* ---------- SVG ring ---------- */
function renderRing(pct, size=180, stroke=16){
  const clamped = Math.min(pct, 1);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped);
  const over = pct > 1;
  return `
  <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#F5E9EF" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none"
      stroke="${over ? '#F2984F' : 'url(#grad)'}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"
      transform="rotate(-90 ${size/2} ${size/2})" style="transition: stroke-dashoffset .6s ease"/>
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFC2DA"/>
        <stop offset="100%" stop-color="#8B5FA3"/>
      </linearGradient>
    </defs>
  </svg>`;
}

function toast(msg){
  let el = document.querySelector('.toast');
  if(!el){
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 1800);
}

function renderBottomNav(active){
  const items = [
    {id:'index', href:'index.html', icon:'🏠', label:'Home'},
    {id:'log', href:'log.html', icon:'🍽️', label:'Log'},
    {id:'progress', href:'progress.html', icon:'📈', label:'Progress'},
    {id:'profile', href:'profile.html', icon:'🐻', label:'Profile'},
  ];
  return `<nav class="bottom-nav">
    ${items.map(it => `
      <a class="nav-item ${it.id===active?'active':''}" href="${it.href}">
        <span class="nav-icon">${it.icon}</span>
        <span>${it.label}</span>
      </a>`).join('')}
  </nav>`;
}
