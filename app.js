
/* =========================================================
   SABEEL – MY JOURNEY
   Local-first personal Islamic growth application
   ========================================================= */

"use strict";

const STORAGE_KEY = "sabeel_my_journey_v2";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const dateLabel = value => {
  if (!value) return "";
  return new Date(value + "T12:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
};
const percent = (a,b) => b ? Math.min(100,Math.round((a/b)*100)) : 0;

const defaultState = () => ({
  version: 2,
  profile: { name:"", focus:"Build consistency", startDate:today() },
  theme:"dark",
  assessmentDone:false,
  journeyStarted:false,
  journeyStart:null,
  salah:{},
  quran:{ pages:0, target:2, surah:"", note:"" },
  adhkar:{ morning:false, evening:false },
  counters:{ istighfar:0, tasbeeh:0 },
  tahajjud:{},
  muhasaba:{},
  tasks:[],
  habits:[],
  routine:[],
  growth:{ study:0, studyTarget:60, exercise:0, exerciseTarget:30, sleep:8, screen:0 },
  journal:[],
  expenses:[],
  goals:[],
  ramadan:{ quran:false, salah:false, fasting:false, duas:false, sadaqah:false, habits:false, lastTen:false },
  settings:{ weeklyBackup:true, reminders:true },
  history:{}
});

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return defaultState();
    return { ...defaultState(), ...saved,
      profile:{...defaultState().profile,...saved.profile},
      growth:{...defaultState().growth,...saved.growth},
      counters:{...defaultState().counters,...saved.counters},
      settings:{...defaultState().settings,...saved.settings}
    };
  } catch (error) {
    console.warn("Sabeel data could not be read:",error);
    return defaultState();
  }
}

let state = loadState();
let currentPage = "dashboard";
let reportPeriod = "weekly";

function save() {
  try {
    localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    return true;
  } catch (error) {
    toast("Could not save. Your browser storage may be full.");
    console.error(error);
    return false;
  }
}
function toast(message) {
  const region = document.getElementById("toastRegion");
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.appendChild(item);
  setTimeout(()=>item.remove(),3000);
}
function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#10100e" : "#f5f3ed";
  document.getElementById("themeBtn").textContent = theme === "dark" ? "☼" : "☾";
  save();
}
function getTodayRecord() {
  if (!state.history[today()]) state.history[today()] = {};
  return state.history[today()];
}
function setTodayValue(key,value) {
  getTodayRecord()[key] = value;
  save();
  render();
}
function checked(value,label) {
  return `<label class="check-row ${value?"done":""}">
    <input type="checkbox" ${value?"checked":""} data-check="${esc(label)}">
    <span>${esc(label)}</span>
  </label>`;
}
function progress(value,target) {
  const p = percent(value,target);
  return `<div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
    <div class="progress-line"><span>${value} / ${target}</span><strong>${p}%</strong></div>`;
}
function card(title,content,subtitle="") {
  return `<section class="card"><div class="card-header"><div>
    <div class="card-title">${title}</div>${subtitle?`<div class="card-subtitle">${subtitle}</div>`:""}
    </div></div>${content}</section>`;
}
function section(title,subtitle="",right="") {
  return `<div class="section-heading"><div><h2>${title}</h2>${subtitle?`<p>${subtitle}</p>`:""}</div>${right}</div>`;
}
function pageHeader(eyebrow,title) {
  document.getElementById("topEyebrow").textContent = eyebrow;
  document.getElementById("pageTitle").textContent = title;
}
function go(page) {
  currentPage = page;
  document.querySelectorAll(".nav-link[data-page]").forEach(button=>{
    button.classList.toggle("active",button.dataset.page===page);
  });
  document.getElementById("sidebar").classList.remove("open");
  render();
  window.scrollTo({top:0,behavior:"smooth"});
}

function render() {
  const pages = {
    dashboard:renderDashboard,
    islamic:renderIslamic,
    journey:renderJourney,
    tasks:renderTasks,
    routine:renderRoutine,
    growth:renderGrowth,
    journal:renderJournal,
    finance:renderFinance,
    reports:renderReports,
    settings:renderSettings
  };
  const titles = {
    dashboard:["YOUR PERSONAL SPACE","Overview"],
    islamic:["FAITH & CONSISTENCY","Islamic Life"],
    journey:["A BETTER YOU, STEP BY STEP","90-Day Journey"],
    tasks:["PLAN WITH PURPOSE","Tasks & Habits"],
    routine:["BUILD YOUR DAY","Daily Routine"],
    growth:["INVEST IN YOURSELF","Personal Growth"],
    journal:["REFLECT & RESET","Journal"],
    finance:["BE MINDFUL WITH MONEY","Finance"],
    reports:["YOUR PROGRESS, IN PERSPECTIVE","Reports"],
    settings:["MAKE IT YOUR OWN","Settings"]
  };
  const [eyebrow,title] = titles[currentPage] || titles.dashboard;
  pageHeader(eyebrow,title);
  document.getElementById("pageContent").innerHTML = (pages[currentPage] || renderDashboard)();
}
function taskSummary() {
  const items = state.tasks.filter(t=>t.date===today());
  return {total:items.length,done:items.filter(t=>t.done).length};
}
function salahSummary() {
  const s = state.salah[today()] || {};
  const done = ["Fajr","Dhuhr","Asr","Maghrib","Isha"].filter(x=>s[x]).length;
  return {done,total:5};
}
function journeyDay() {
  if (!state.journeyStarted || !state.journeyStart) return 0;
  const start = new Date(state.journeyStart+"T12:00:00");
  const now = new Date(today()+"T12:00:00");
  return Math.max(1,Math.min(90,Math.floor((now-start)/86400000)+1));
}
function renderDashboard() {
  const salah = salahSummary(), tasks = taskSummary(), day = journeyDay();
  const quote = "Indeed, with hardship comes ease.";
  return `
    <div class="hero">
      <div class="eyebrow">A JOURNEY OF FAITH, DISCIPLINE & GROWTH</div>
      <h2>Assalamu Alaikum${state.profile.name?", "+esc(state.profile.name):""}.</h2>
      <p>Every new day is another opportunity to improve your relationship with Allah, strengthen your habits and become a better version of yourself.</p>
      <div class="hero-actions">
        <button class="btn btn-primary" data-go="islamic">Open Islamic Life</button>
        <button class="btn btn-ghost" data-go="journey">Your 90-day journey</button>
      </div>
    </div>

    <div class="grid grid-4">
      ${card("Today's Salah",`<div class="metric">${salah.done}<span class="muted">/5</span></div>${progress(salah.done,5)}`,"Daily prayer tracker")}
      ${card("Today's Tasks",`<div class="metric">${tasks.done}<span class="muted">/${tasks.total}</span></div>${progress(tasks.done,tasks.total)}`,"Your planned work")}
      ${card("Qur'an Pages",`<div class="metric">${state.quran.pages}</div><div class="metric-note">Today's recorded pages</div>${progress(state.quran.pages,state.quran.target)}`,"Daily reading target")}
      ${card("90-Day Journey",`<div class="metric">${day||"—"}<span class="muted">/90</span></div>${progress(day,90)}`,"Your personal growth plan")}
    </div>

    ${section("Today's focus","A gentle reminder to stay consistent.")}
    <div class="grid grid-2">
      ${card("Islamic reminder",`<div class="gold" style="font:18px 'Playfair Display',serif">“${quote}”</div>
        <p class="muted small">Qur'an · Surah Ash-Sharh 94:6</p>
        <p class="small muted">A reminder that difficulty is not the end of the story. Keep turning to Allah and keep taking sincere steps.</p>`,
        "A Qur'anic reminder")}
      ${card("Quick actions",`<div class="action-row">
        <button class="btn btn-primary" data-action="add-task">＋ Add task</button>
        <button class="btn" data-action="add-habit">＋ Add habit</button>
        <button class="btn" data-action="add-expense">＋ Add expense</button>
        <button class="btn" data-action="add-journal">✎ Write journal</button>
      </div><div class="divider"></div>
      <div class="stat-row"><span>Istighfar today</span><strong>${state.counters.istighfar}</strong></div>
      <div class="stat-row"><span>Tasbeeh today</span><strong>${state.counters.tasbeeh}</strong></div>`,"Your daily shortcuts")}
    </div>

    ${section("Today's tasks","Your next small steps.")}
    ${renderTaskList(true)}
    ${section("Your habits","Consistency matters more than perfection.")}
    ${renderHabitList(true)}
  `;
}

function renderIslamic() {
  const prayers = ["Fajr","Dhuhr","Asr","Maghrib","Isha"];
  const salah = state.salah[today()] || {};
  const adhkar = state.adhkar;
  const muhasaba = state.muhasaba[today()] || {};
  const q = state.quran;
  return `
    <div class="hero">
      <div class="eyebrow">YOUR CONNECTION WITH ALLAH</div>
      <h2>Strengthen your daily worship.</h2>
      <p>Track your efforts with honesty and compassion. A missed target is a chance to begin again, not a reason to lose hope.</p>
    </div>
    <div class="grid grid-2">
      ${card("Five daily Salah",`<div class="check-list">${prayers.map(p=>`
        <label class="check-row ${salah[p]?"done":""}">
          <input type="checkbox" data-salah="${p}" ${salah[p]?"checked":""}><span>${p}</span>
          ${salah[p]?'<span class="pill">Recorded</span>':""}
        </label>`).join("")}</div>
        <div class="progress-line"><span>Today's progress</span><strong>${prayers.filter(p=>salah[p]).length}/5</strong></div>
        ${progress(prayers.filter(p=>salah[p]).length,5)}`,"Daily prayer tracker")}
      ${card("Qur'an reading",`
        <div class="metric">${q.pages} <span class="muted small">pages today</span></div>
        <div class="field"><label>Pages read today</label><input type="number" min="0" id="quranPages" value="${q.pages}"></div>
        <div class="field"><label>Daily target (pages)</label><input type="number" min="1" id="quranTarget" value="${q.target}"></div>
        <div class="field"><label>Surah / reading note</label><input id="quranNote" value="${esc(q.note)}" placeholder="Optional note"></div>
        <button class="btn btn-primary" data-action="save-quran">Save reading</button>
        ${progress(q.pages,q.target)}`,"Record your reading")}
    </div>
    ${section("Daily Adhkar","Mark your morning and evening remembrance.")}
    <div class="grid grid-2">
      ${card("Morning Adhkar",`<label class="check-row ${adhkar.morning?"done":""}"><input type="checkbox" data-adhkar="morning" ${adhkar.morning?"checked":""}><span>Morning Adhkar completed</span></label>`)}
      ${card("Evening Adhkar",`<label class="check-row ${adhkar.evening?"done":""}"><input type="checkbox" data-adhkar="evening" ${adhkar.evening?"checked":""}><span>Evening Adhkar completed</span></label>`)}
    </div>
    ${section("Dhikr counters","Use the counters to record your remembrance.")}
    <div class="grid grid-2">
      ${renderCounterCard("Istighfar","istighfar")}
      ${renderCounterCard("Tasbeeh","tasbeeh")}
    </div>
    ${section("Tahajjud","Record the nights you make an effort.")}
    ${card("Tahajjud tracker",`<label class="check-row ${state.tahajjud[today()]?"done":""}">
      <input type="checkbox" data-tahajjud ${state.tahajjud[today()]?"checked":""}>
      <span>I prayed Tahajjud today</span></label>`)}
    ${section("Daily Muhasaba","A private, honest reflection on your choices.")}
    ${card("Personal accountability",`
      <div class="check-list">
        ${[
          ["avoided","I tried to avoid harmful content"],
          ["heart","I tried to protect my heart"],
          ["eyes","I tried to guard my eyes"],
          ["good","I made an effort towards good deeds"]
        ].map(([key,label])=>`<label class="check-row ${muhasaba[key]?"done":""}">
          <input type="checkbox" data-muhasaba="${key}" ${muhasaba[key]?"checked":""}><span>${label}</span></label>`).join("")}
      </div>
      <p class="muted small">This is a reflection tool, not a measure of your worth or faith. If you fall short, seek forgiveness and start again.</p>`)}
  `;
}
function renderCounterCard(title,key) {
  return card(title,`<div class="counter"><div><div class="counter-value">${state.counters[key]||0}</div><small class="muted">Recorded count</small></div>
    <div class="counter-actions">
      <button class="btn btn-primary" data-counter="${key}" data-step="1">＋</button>
      <button class="btn" data-counter="${key}" data-step="-1">−</button>
      <button class="btn btn-ghost" data-counter="${key}" data-step="0">Reset</button>
    </div></div>`);
}

function renderJourney() {
  const day = journeyDay();
  const completed = Object.values(state.ramadan).filter(Boolean).length;
  const items = [
    ["quran","Build a Qur'an reading routine"],
    ["salah","Strengthen Salah consistency"],
    ["fasting","Prepare for voluntary fasting and Ramadan"],
    ["duas","Learn and revise daily Duas"],
    ["sadaqah","Plan regular Sadaqah"],
    ["habits","Work on leaving harmful habits"],
    ["lastTen","Prepare for the last ten nights"]
  ];
  if (!state.assessmentDone) return `
    <div class="hero"><div class="eyebrow">BEFORE YOU BEGIN</div>
      <h2>Start with an honest assessment.</h2>
      <p>Your journey should begin from where you are today. There is no need to compare your progress with anyone else.</p></div>
    <div class="card">
      <h3 class="card-title">Your current routine</h3>
      <p class="muted small">Complete this short assessment. Your answers stay on this device.</p>
      <form id="assessmentForm">
        ${[
          ["salah","How consistent is your Salah?"],
          ["quran","How often do you read Qur'an?"],
          ["adhkar","How often do you do daily Adhkar?"],
          ["routine","How consistent is your daily routine?"],
          ["screen","How well do you manage screen time?"]
        ].map(([id,label])=>`<div class="field"><label>${label}</label><select name="${id}" required>
          <option value="">Choose one</option><option>Not consistent yet</option>
          <option>Sometimes</option><option>Most days</option><option>Consistent</option>
        </select></div>`).join("")}
        <div class="field"><label>What would you most like to improve?</label><textarea name="focus" placeholder="Write honestly..."></textarea></div>
        <button class="btn btn-primary" type="submit">Save assessment & start journey</button>
      </form>
    </div>`;
  return `
    <div class="hero">
      <div class="eyebrow">90 DAYS OF INTENTIONAL GROWTH</div>
      <h2>${state.journeyStarted?"Your journey is in progress.":"Your journey is ready."}</h2>
      <p>Build stronger habits gradually. The plan includes preparation for Ramadan, whenever it falls within your journey.</p>
      ${state.journeyStarted?`<div class="metric">${day} <span class="muted">/ 90 days</span></div>${progress(day,90)}`:
        `<button class="btn btn-primary" data-action="start-journey">Start my 90-day journey</button>`}
    </div>
    <div class="grid grid-3">
      ${card("Days completed",`<div class="metric">${day}</div><div class="metric-note">Journey day</div>`)}
      ${card("Ramadan preparation",`<div class="metric">${completed}/7</div>${progress(completed,7)}`)}
      ${card("Your focus",`<p class="gold">${esc(state.profile.focus||"Steady progress")}</p><p class="muted small">One step at a time.</p>`)}
    </div>
    ${section("Ramadan preparation","A set of goals to prepare your heart and routine.")}
    <div class="card"><div class="check-list">${items.map(([key,label])=>`
      <label class="check-row ${state.ramadan[key]?"done":""}">
        <input type="checkbox" data-ramadan="${key}" ${state.ramadan[key]?"checked":""}>
        <span>${label}</span></label>`).join("")}</div></div>
    ${section("Your journey milestones","Use these as gentle stages, not strict deadlines.")}
    <div class="grid grid-3">
      ${card("Days 1–30","<p class='muted small'>Build awareness, assess habits, and create a manageable daily routine.</p>")}
      ${card("Days 31–60","<p class='muted small'>Strengthen consistency, reduce distractions, and deepen learning.</p>")}
      ${card("Days 61–90","<p class='muted small'>Review progress, improve weak areas, and build sustainable habits.</p>")}
    </div>`;
}

function renderTaskList(compact=false) {
  const tasks = state.tasks.filter(t=>t.date===today());
  if (!tasks.length) return `<div class="card empty-state">No tasks added for today. Add one small task to get started.</div>`;
  return `<div class="card"><div class="item-list">${tasks.map(t=>`
    <div class="item-row">
      <input type="checkbox" data-task-done="${t.id}" ${t.done?"checked":""} aria-label="Complete task">
      <div class="item-main"><strong style="${t.done?"text-decoration:line-through;opacity:.6":""}">${esc(t.title)}</strong>
        <small>${esc(t.category||"Personal")} · ${dateLabel(t.date)}</small></div>
      <div class="item-actions"><button class="icon-mini" data-edit-task="${t.id}" title="Edit">✎</button>
      <button class="icon-mini" data-delete-task="${t.id}" title="Delete">×</button></div>
    </div>`).join("")}</div></div>`;
}
function renderHabitList() {
  if (!state.habits.length) return `<div class="card empty-state">No habits yet. Add a habit you want to build.</div>`;
  return `<div class="card"><div class="item-list">${state.habits.map(h=>{
    const done=(h.logs||[]).includes(today());
    return `<div class="item-row"><input type="checkbox" data-habit-done="${h.id}" ${done?"checked":""}>
      <div class="item-main"><strong>${esc(h.title)}</strong><small>${done?"Completed today":"Daily habit"}</small></div>
      <div class="item-actions"><button class="icon-mini" data-delete-habit="${h.id}">×</button></div></div>`;
  }).join("")}</div></div>`;
}
function renderTasks() {
  return `<div class="hero"><div class="eyebrow">MAKE YOUR INTENTIONS ACTIONABLE</div>
    <h2>Plan less. Complete what matters.</h2><p>Keep your daily tasks and habits visible. Small actions add up over time.</p>
    <div class="hero-actions"><button class="btn btn-primary" data-action="add-task">＋ Add task</button>
    <button class="btn" data-action="add-habit">＋ Add habit</button></div></div>
    ${section("Tasks for today",dateLabel(today()))}${renderTaskList()}
    ${section("All habits","Track your recurring habits.")}${renderHabitList()}`;
}

function renderRoutine() {
  const routine = state.routine;
  return `<div class="hero"><div class="eyebrow">DESIGN A BETTER DAY</div>
    <h2>Your day, with intention.</h2><p>Create a simple morning and evening routine that supports your faith, health and responsibilities.</p>
    <div class="hero-actions"><button class="btn btn-primary" data-action="add-routine">＋ Add routine item</button></div></div>
    <div class="grid grid-2">
      ${["Morning","Afternoon","Evening","Night"].map(period=>card(period,`
        <div class="item-list">${routine.filter(r=>r.period===period).map(r=>`
          <div class="item-row"><div class="item-main"><strong>${esc(r.title)}</strong><small>${esc(r.time||"Time not set")}</small></div>
          <button class="icon-mini" data-delete-routine="${r.id}">×</button></div>`).join("")||'<div class="empty-state">No routine items yet.</div>'}</div>`)).join("")}
    </div>`;
}

function renderGrowth() {
  const g = state.growth;
  return `<div class="hero"><div class="eyebrow">PERSONAL DEVELOPMENT</div>
    <h2>Grow in the areas that matter.</h2><p>Track learning, physical activity, rest and screen habits without turning your life into a competition.</p></div>
    <div class="grid grid-2">
      ${card("Study & learning",`<div class="metric">${g.study}<span class="muted small"> min</span></div>
        ${progress(g.study,g.studyTarget)}
        <div class="field"><label>Minutes studied today</label><input type="number" id="studyValue" min="0" value="${g.study}"></div>
        <div class="field"><label>Daily target (minutes)</label><input type="number" id="studyTarget" min="1" value="${g.studyTarget}"></div>
        <button class="btn btn-primary" data-action="save-study">Save study</button>`)}
      ${card("Exercise & walking",`<div class="metric">${g.exercise}<span class="muted small"> min</span></div>
        ${progress(g.exercise,g.exerciseTarget)}
        <div class="field"><label>Minutes active today</label><input type="number" id="exerciseValue" min="0" value="${g.exercise}"></div>
        <div class="field"><label>Daily target (minutes)</label><input type="number" id="exerciseTarget" min="1" value="${g.exerciseTarget}"></div>
        <button class="btn btn-primary" data-action="save-exercise">Save activity</button>`)}
      ${card("Sleep",`<div class="metric">${g.sleep}<span class="muted small"> hours</span></div>
        <div class="field"><label>Hours slept</label><input type="number" id="sleepValue" min="0" max="24" step=".5" value="${g.sleep}"></div>
        <button class="btn btn-primary" data-action="save-sleep">Save sleep</button>`)}
      ${card("Screen time",`<div class="metric">${g.screen}<span class="muted small"> hours</span></div>
        <div class="field"><label>Estimated screen time (hours)</label><input type="number" id="screenValue" min="0" max="24" step=".5" value="${g.screen}"></div>
        <button class="btn btn-primary" data-action="save-screen">Save screen time</button>`)}
    </div>`;
}

function renderJournal() {
  return `<div class="hero"><div class="eyebrow">PAUSE. REFLECT. BEGIN AGAIN.</div>
    <h2>Make space for reflection.</h2><p>Write freely about what you learned, what challenged you and what you want to improve.</p>
    <button class="btn btn-primary" data-action="add-journal">＋ New journal entry</button></div>
    ${section("Your entries","Your journal is stored only in this browser.")}
    <div class="card"><div class="item-list">${state.journal.slice().reverse().map(entry=>`
      <div class="item-row"><div class="item-main"><strong>${esc(entry.title||"Journal entry")}</strong>
        <small>${dateLabel(entry.date)} · ${esc(entry.mood||"Reflection")}</small>
        <p class="muted small">${esc(entry.body).slice(0,180)}${entry.body.length>180?"…":""}</p></div>
        <div class="item-actions"><button class="icon-mini" data-view-journal="${entry.id}">↗</button>
        <button class="icon-mini" data-delete-journal="${entry.id}">×</button></div></div>`).join("")||'<div class="empty-state">Your journal is waiting for its first entry.</div>'}</div></div>`;
}

function renderFinance() {
  const total = state.expenses.filter(e=>e.date.startsWith(today().slice(0,7))).reduce((sum,e)=>sum+Number(e.amount||0),0);
  return `<div class="hero"><div class="eyebrow">PERSONAL FINANCE</div><h2>Spend with awareness.</h2>
    <p>Keep a simple record of expenses and understand where your money goes.</p>
    <button class="btn btn-primary" data-action="add-expense">＋ Add expense</button></div>
    <div class="grid grid-2">
      ${card("This month's expenses",`<div class="metric">₹${total.toLocaleString("en-IN")}</div><div class="metric-note">Recorded expenses this month</div>`)}
      ${card("Total entries",`<div class="metric">${state.expenses.length}</div><div class="metric-note">All recorded transactions</div>`)}
    </div>
    ${section("Expense history","Your recorded expenses.")}
    <div class="card"><div class="item-list">${state.expenses.slice().reverse().map(e=>`
      <div class="item-row"><div class="item-main"><strong>${esc(e.title)}</strong><small>${dateLabel(e.date)} · ${esc(e.category)}</small></div>
        <strong>₹${Number(e.amount).toLocaleString("en-IN")}</strong>
        <button class="icon-mini" data-delete-expense="${e.id}">×</button></div>`).join("")||'<div class="empty-state">No expenses recorded yet.</div>'}</div></div>`;
}

function getReportData(period) {
  const now = new Date(today()+"T12:00:00");
  let start;
  if (period==="daily") start = new Date(now);
  else if (period==="weekly") start = new Date(now.getTime()-6*86400000);
  else start = new Date(now.getFullYear(),now.getMonth(),1,12);
  const dates=[];
  for(let d=new Date(start);d<=now;d.setDate(d.getDate()+1)) {
    dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`);
  }
  let salahDone=0,adhkarDone=0,muhasabaDone=0,quranPages=0,taskDone=0,taskTotal=0,study=0,exercise=0,tahajjud=0;
  dates.forEach(date=>{
    const s=state.salah[date]||{};
    salahDone += ["Fajr","Dhuhr","Asr","Maghrib","Isha"].filter(x=>s[x]).length;
    if(date===today()) {
      if(state.adhkar.morning) adhkarDone++;
      if(state.adhkar.evening) adhkarDone++;
      muhasabaDone += Object.values(state.muhasaba[date]||{}).filter(Boolean).length;
      quranPages += Number(state.quran.pages||0);
      study += Number(state.growth.study||0);
      exercise += Number(state.growth.exercise||0);
    } else {
      const h=state.history[date]||{};
      adhkarDone += Number(h.adhkarCount||0);
      muhasabaDone += Number(h.muhasabaCount||0);
      quranPages += Number(h.quranPages||0);
      study += Number(h.study||0);
      exercise += Number(h.exercise||0);
    }
    tahajjud += state.tahajjud[date]?1:0;
    const tasks=state.tasks.filter(t=>t.date===date);
    taskTotal += tasks.length;
    taskDone += tasks.filter(t=>t.done).length;
  });
  return {period,dates,salahDone,salahTotal:dates.length*5,adhkarDone,muhasabaDone,quranPages,taskDone,taskTotal,study,exercise,tahajjud};
}
function reportMarkup(data) {
  const label = data.period==="daily"?"Daily":data.period==="weekly"?"Weekly":"Monthly";
  const start = data.dates[0] || today();
  const end = data.dates[data.dates.length-1] || today();
  const kpis = [
    ["Salah",`${data.salahDone}/${data.salahTotal}`],
    ["Tasks",`${data.taskDone}/${data.taskTotal}`],
    ["Qur'an pages",data.quranPages],
    ["Study minutes",data.study],
    ["Exercise minutes",data.exercise],
    ["Tahajjud nights",data.tahajjud]
  ];
  return `<div class="report-sheet" id="printReport">
    <div class="eyebrow">SABEEL · PERSONAL PROGRESS REPORT</div>
    <h2>${label} Reflection</h2>
    <p class="muted small">${dateLabel(start)} – ${dateLabel(end)}</p>
    <div class="divider"></div>
    <p class="muted small">A record of your efforts. Progress is personal; this report is for reflection, not comparison.</p>
    <div class="report-kpis">${kpis.map(([name,value])=>`<div class="report-kpi"><strong>${value}</strong><small>${name}</small></div>`).join("")}</div>
    <h3>Progress overview</h3>
    <div class="stat-row"><span>Salah recorded</span><strong>${percent(data.salahDone,data.salahTotal)}%</strong></div>
    ${progress(data.salahDone,data.salahTotal)}
    <div class="stat-row"><span>Tasks completed</span><strong>${percent(data.taskDone,data.taskTotal)}%</strong></div>
    ${progress(data.taskDone,data.taskTotal)}
    <div class="divider"></div>
    <h3>Reflection</h3>
    <p class="muted small">What went well? What needs attention? What is one small action you can take next?</p>
    <p class="small">Generated by Sabeel – My Journey on ${dateLabel(today())}.</p>
  </div>`;
}
function renderReports() {
  const data=getReportData(reportPeriod);
  return `<div class="hero"><div class="eyebrow">LOOK BACK WITH KINDNESS</div>
    <h2>Your effort deserves reflection.</h2><p>Review your recorded activity and save a designed report as PDF.</p></div>
    <div class="tabs no-print">
      ${["daily","weekly","monthly"].map(p=>`<button class="tab ${reportPeriod===p?"active":""}" data-period="${p}">${p[0].toUpperCase()+p.slice(1)}</button>`).join("")}
    </div>
    ${reportMarkup(data)}
    <div class="action-row no-print" style="margin-top:14px">
      <button class="btn btn-primary" data-action="print-report">Download / Save PDF</button>
    </div>
    <p class="muted small no-print">Your browser's print window will open. Choose “Save as PDF” as the destination.</p>`;
}

function renderSettings() {
  const p=state.profile;
  return `<div class="hero"><div class="eyebrow">PERSONALISE YOUR SPACE</div><h2>Your Sabeel settings.</h2>
    <p>Manage your profile, appearance, reminders and private data.</p></div>
    <div class="grid grid-2">
      ${card("Personal profile",`
        <div class="field"><label>Your name</label><input id="profileName" value="${esc(p.name)}" placeholder="Your name"></div>
        <div class="field"><label>Your main focus</label><input id="profileFocus" value="${esc(p.focus)}"></div>
        <button class="btn btn-primary" data-action="save-profile">Save profile</button>`)}
      ${card("Appearance",`<p class="muted small">Choose the look that feels comfortable.</p>
        <div class="action-row"><button class="btn" data-set-theme="dark">Dark theme</button>
        <button class="btn" data-set-theme="light">Light theme</button></div>`)}
      ${card("Reminders",`
        <label class="check-row"><input type="checkbox" data-setting="reminders" ${state.settings.reminders?"checked":""}><span>Enable in-app reminder prompts</span></label>
        <label class="check-row"><input type="checkbox" data-setting="weeklyBackup" ${state.settings.weeklyBackup?"checked":""}><span>Show weekly backup reminder</span></label>
        <p class="muted small">Browser notifications may not run reliably when the app is closed or offline.</p>`)}
      ${card("Data & privacy",`
        <p class="muted small">Your entries are stored in this browser on this device. Clearing browser data may remove them. Export a backup regularly.</p>
        <div class="action-row"><button class="btn btn-primary" data-action="export-backup">Export JSON backup</button>
        <button class="btn" data-action="import-backup">Restore JSON backup</button></div>
        <div class="divider"></div>
        <button class="btn btn-danger" data-action="clear-data">Delete all app data</button>`)}
    </div>
    <div class="notice" style="margin-top:14px">Privacy note: Sabeel does not send your entries to a cloud server. Your browser and device remain responsible for protecting locally stored data.</div>`;
}

/* ------------------------- MODALS ------------------------- */

const backdrop=document.getElementById("modalBackdrop");
function openModal(title,html) {
  document.getElementById("modalTitle").textContent=title;
  document.getElementById("modalBody").innerHTML=html;
  backdrop.hidden=false;
}
function closeModal() { backdrop.hidden=true; }
function formField(label,name,type="text",value="",placeholder="") {
  return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${type==="number"?'min="0"':''}></div>`;
}
function openTaskForm(task=null) {
  openModal(task?"Edit task":"Add a task",`
    <form id="taskForm">
      ${formField("Task title","title","text",task?.title||"","What do you need to do?")}
      <div class="form-grid">
        ${formField("Date","date","date",task?.date||today())}
        <div class="field"><label>Category</label><select name="category">
          ${["Islamic","Work","Study","Health","Personal","Other"].map(x=>`<option ${task?.category===x?"selected":""}>${x}</option>`).join("")}
        </select></div>
      </div>
      <div class="action-row"><button class="btn btn-primary" type="submit">Save task</button><button class="btn" type="button" data-close-modal>Cancel</button></div>
    </form>`);
  document.getElementById("taskForm").addEventListener("submit",e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    const item={id:task?.id||uid(),title:fd.get("title").trim(),date:fd.get("date"),category:fd.get("category"),done:task?.done||false};
    if(!item.title) return toast("Please enter a task title.");
    if(task) state.tasks=state.tasks.map(t=>t.id===task.id?item:t);
    else state.tasks.push(item);
    save();closeModal();render();toast("Task saved.");
  });
}
function openHabitForm() {
  openModal("Add a habit",`<form id="habitForm">
    ${formField("Habit name","title","text","","e.g. Read for 15 minutes")}
    <div class="action-row"><button class="btn btn-primary" type="submit">Add habit</button></div></form>`);
  document.getElementById("habitForm").addEventListener("submit",e=>{
    e.preventDefault();const title=new FormData(e.currentTarget).get("title").trim();
    if(!title)return toast("Enter a habit name.");
    state.habits.push({id:uid(),title,logs:[]});save();closeModal();render();toast("Habit added.");
  });
}
function openRoutineForm() {
  openModal("Add routine item",`<form id="routineForm">
    ${formField("Activity","title","text","","e.g. Morning walk")}
    <div class="form-grid">
      <div class="field"><label>Period</label><select name="period">${["Morning","Afternoon","Evening","Night"].map(x=>`<option>${x}</option>`).join("")}</select></div>
      ${formField("Time (optional)","time","time")}
    </div><button class="btn btn-primary" type="submit">Save routine</button></form>`);
  document.getElementById("routineForm").addEventListener("submit",e=>{
    e.preventDefault();const fd=new FormData(e.currentTarget);
    if(!fd.get("title").trim())return toast("Enter an activity.");
    state.routine.push({id:uid(),title:fd.get("title").trim(),period:fd.get("period"),time:fd.get("time")});
    save();closeModal();render();toast("Routine item added.");
  });
}
function openJournalForm() {
  openModal("New journal entry",`<form id="journalForm">
    ${formField("Title","title","text","","A thought for today")}
    <div class="field"><label>How are you feeling?</label><select name="mood"><option>Reflection</option><option>Grateful</option><option>Hopeful</option><option>Challenged</option><option>Calm</option></select></div>
    <div class="field"><label>What did you learn, what challenged you, or what do you want to improve?</label><textarea name="body" required placeholder="Write freely..."></textarea></div>
    <button class="btn btn-primary" type="submit">Save entry</button></form>`);
  document.getElementById("journalForm").addEventListener("submit",e=>{
    e.preventDefault();const fd=new FormData(e.currentTarget);
    state.journal.push({id:uid(),date:today(),title:fd.get("title").trim(),mood:fd.get("mood"),body:fd.get("body").trim()});
    save();closeModal();render();toast("Journal entry saved.");
  });
}
function openExpenseForm() {
  openModal("Add an expense",`<form id="expenseForm">
    ${formField("Description","title","text","","What did you spend on?")}
    <div class="form-grid">
      ${formField("Amount (₹)","amount","number")}
      ${formField("Date","date","date",today())}
    </div>
    <div class="field"><label>Category</label><select name="category">${["Food","Travel","Shopping","Bills","Education","Health","Other"].map(x=>`<option>${x}</option>`).join("")}</select></div>
    <button class="btn btn-primary" type="submit">Save expense</button></form>`);
  document.getElementById("expenseForm").addEventListener("submit",e=>{
    e.preventDefault();const fd=new FormData(e.currentTarget);
    const amount=Number(fd.get("amount"));
    if(!fd.get("title").trim()||!Number.isFinite(amount)||amount<=0)return toast("Enter a description and valid amount.");
    state.expenses.push({id:uid(),title:fd.get("title").trim(),amount,date:fd.get("date"),category:fd.get("category")});
    save();closeModal();render();toast("Expense saved.");
  });
}
function viewJournal(id) {
  const entry=state.journal.find(x=>x.id===id);if(!entry)return;
  openModal(entry.title||"Journal entry",`<p class="muted small">${dateLabel(entry.date)} · ${esc(entry.mood)}</p><p style="white-space:pre-wrap;line-height:1.8">${esc(entry.body)}</p>`);
}

/* ------------------------- ACTIONS ------------------------- */

function action(name) {
  if(name==="add-task") return openTaskForm();
  if(name==="add-habit") return openHabitForm();
  if(name==="add-routine") return openRoutineForm();
  if(name==="add-journal") return openJournalForm();
  if(name==="add-expense") return openExpenseForm();
  if(name==="save-quran") {
    state.quran.pages=Math.max(0,Number(document.getElementById("quranPages").value)||0);
    state.quran.target=Math.max(1,Number(document.getElementById("quranTarget").value)||1);
    state.quran.note=document.getElementById("quranNote").value.trim();
    getTodayRecord().quranPages=state.quran.pages;save();render();toast("Qur'an reading saved.");return;
  }
  if(name==="save-study"||name==="save-exercise"||name==="save-sleep"||name==="save-screen") {
    const map={
      "save-study":["studyValue","study","studyTarget","studyTarget"],
      "save-exercise":["exerciseValue","exercise","exerciseTarget","exerciseTarget"],
      "save-sleep":["sleepValue","sleep",null,null],
      "save-screen":["screenValue","screen",null,null]
    }[name];
    state.growth[map[1]]=Math.max(0,Number(document.getElementById(map[0]).value)||0);
    if(map[2])state.growth[map[3]]=Math.max(1,Number(document.getElementById(map[2]).value)||1);
    const key=map[1];getTodayRecord()[key]=state.growth[key];
    save();render();toast("Progress saved.");return;
  }
  if(name==="save-profile") {
    state.profile.name=document.getElementById("profileName").value.trim();
    state.profile.focus=document.getElementById("profileFocus").value.trim();
    save();render();toast("Profile updated.");return;
  }
  if(name==="start-journey") {
    if(!confirm("Start your 90-day journey today?"))return;
    state.journeyStarted=true;state.journeyStart=today();save();render();toast("Your journey has started.");return;
  }
  if(name==="print-report") {
    const report=document.getElementById("printReport");
    if(!report)return;
    const win=window.open("","_blank");
    if(!win)return toast("Please allow pop-ups to create your PDF.");
    win.document.write(`<!DOCTYPE html><html><head><title>Sabeel Progress Report</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
      body{font:14px Arial,sans-serif;color:#222;margin:35px;line-height:1.6}
      h2{font: bold 28px Georgia,serif;margin:8px 0}
      h3{font: bold 17px Georgia,serif;margin-top:22px}
      .eyebrow{letter-spacing:2px;color:#99752f;font-size:10px;font-weight:bold}
      .muted{color:#666}.small{font-size:11px}
      .divider{border-top:1px solid #ddd;margin:16px 0}
      .report-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}
      .report-kpi{background:#f7f3e9;padding:13px;border-radius:8px}
      .report-kpi strong{display:block;font: bold 22px Georgia;color:#94702d}
      .report-kpi small{font-size:10px;color:#666}
      .stat-row{display:flex;justify-content:space-between;margin:12px 0}
      .progress-track{height:8px;background:#eee;border-radius:10px;overflow:hidden}
      .progress-fill{height:8px;background:#b18a38}
      @media print{body{margin:15mm}}
      </style></head><body>${report.innerHTML}</body></html>`);
    win.document.close();win.focus();
    setTimeout(()=>win.print(),400);
    return;
  }
  if(name==="export-backup") return exportBackup();
  if(name==="import-backup") return importBackup();
  if(name==="clear-data") {
    if(!confirm("Delete all Sabeel data from this browser? This cannot be undone. Export a backup first if you need one."))return;
    if(!confirm("Are you absolutely sure? All saved entries will be deleted."))return;
    localStorage.removeItem(STORAGE_KEY);state=defaultState();save();setTheme("dark");go("dashboard");toast("App data cleared.");return;
  }
}

function exportBackup() {
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");
  a.href=url;a.download=`sabeel-backup-${today()}.json`;a.click();
  URL.revokeObjectURL(url);toast("JSON backup downloaded.");
}
function importBackup() {
  openModal("Restore backup",`<div class="notice">Restoring a backup replaces the data currently saved in this browser. Export your current data first if you may need it.</div>
    <div class="field" style="margin-top:14px"><label>Select Sabeel JSON backup</label><input type="file" id="backupFile" accept=".json,application/json"></div>
    <button class="btn btn-primary" id="restoreBtn">Restore selected backup</button>`);
  document.getElementById("restoreBtn").addEventListener("click",async()=>{
    const file=document.getElementById("backupFile").files[0];if(!file)return toast("Choose a backup file first.");
    try {
      const parsed=JSON.parse(await file.text());
      if(!parsed||typeof parsed!=="object"||!parsed.profile||!parsed.tasks||!parsed.history)throw new Error("Invalid Sabeel backup");
      if(!confirm("Replace your current Sabeel data with this backup?"))return;
      state={...defaultState(),...parsed};save();closeModal();setTheme(state.theme||"dark");render();toast("Backup restored.");
    } catch(e){toast("This file is not a valid Sabeel backup.");}
  });
}

/* ------------------------- EVENT HANDLING ------------------------- */

document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]");
  if(nav){go(nav.dataset.page);return;}
  const goButton=e.target.closest("[data-go]");
  if(goButton){go(goButton.dataset.go);return;}
  const act=e.target.closest("[data-action]");
  if(act){action(act.dataset.action);return;}
  const period=e.target.closest("[data-period]");
  if(period){reportPeriod=period.dataset.period;render();return;}
  const theme=e.target.closest("[data-set-theme]");
  if(theme){setTheme(theme.dataset.setTheme);render();return;}
  if(e.target.closest("[data-close-modal]")){closeModal();return;}
  const edit=e.target.closest("[data-edit-task]");
  if(edit){const t=state.tasks.find(x=>x.id===edit.dataset.editTask);if(t)openTaskForm(t);return;}
  const delTask=e.target.closest("[data-delete-task]");
  if(delTask){if(confirm("Delete this task?")){state.tasks=state.tasks.filter(t=>t.id!==delTask.dataset.deleteTask);save();render();}return;}
  const delHabit=e.target.closest("[data-delete-habit]");
  if(delHabit){if(confirm("Delete this habit and its logs?")){state.habits=state.habits.filter(h=>h.id!==delHabit.dataset.deleteHabit);save();render();}return;}
  const delRoutine=e.target.closest("[data-delete-routine]");
  if(delRoutine){if(confirm("Delete this routine item?")){state.routine=state.routine.filter(r=>r.id!==delRoutine.dataset.deleteRoutine);save();render();}return;}
  const delJournal=e.target.closest("[data-delete-journal]");
  if(delJournal){if(confirm("Delete this journal entry?")){state.journal=state.journal.filter(j=>j.id!==delJournal.dataset.deleteJournal);save();render();}return;}
  const view=e.target.closest("[data-view-journal]");
  if(view){viewJournal(view.dataset.viewJournal);return;}
  const delExpense=e.target.closest("[data-delete-expense]");
  if(delExpense){if(confirm("Delete this expense?")){state.expenses=state.expenses.filter(x=>x.id!==delExpense.dataset.deleteExpense);save();render();}return;}
  const counter=e.target.closest("[data-counter]");
  if(counter){
    const key=counter.dataset.counter,step=Number(counter.dataset.step);
    state.counters[key]=step===0?0:Math.max(0,(state.counters[key]||0)+step);
    save();render();return;
  }
});
document.addEventListener("change",e=>{
  if(e.target.matches("[data-salah]")) {
    const key=e.target.dataset.salah;if(!state.salah[today()])state.salah[today()]={};
    state.salah[today()][key]=e.target.checked;save();render();return;
  }
  if(e.target.matches("[data-adhkar]")) {
    state.adhkar[e.target.dataset.adhkar]=e.target.checked;
    const record=getTodayRecord();record.adhkarCount=Number(state.adhkar.morning)+Number(state.adhkar.evening);
    save();render();return;
  }
  if(e.target.matches("[data-tahajjud]")) {
    state.tahajjud[today()]=e.target.checked;save();render();return;
  }
  if(e.target.matches("[data-muhasaba]")) {
    const key=e.target.dataset.muhasaba;
    if(!state.muhasaba[today()])state.muhasaba[today()]={};
    state.muhasaba[today()][key]=e.target.checked;
    getTodayRecord().muhasabaCount=Object.values(state.muhasaba[today()]).filter(Boolean).length;
    save();render();return;
  }
  if(e.target.matches("[data-ramadan]")) {
    state.ramadan[e.target.dataset.ramadan]=e.target.checked;save();render();return;
  }
  if(e.target.matches("[data-task-done]")) {
    const t=state.tasks.find(x=>x.id===e.target.dataset.taskDone);if(t)t.done=e.target.checked;
    save();render();return;
  }
  if(e.target.matches("[data-habit-done]")) {
    const h=state.habits.find(x=>x.id===e.target.dataset.habitDone);if(h){
      h.logs=h.logs||[];
      h.logs=e.target.checked?[...new Set([...h.logs,today()])]:h.logs.filter(d=>d!==today());
    }
    save();render();return;
  }
  if(e.target.matches("[data-setting]")) {
    state.settings[e.target.dataset.setting]=e.target.checked;save();toast("Setting updated.");return;
  }
});
document.addEventListener("submit",e=>{
  if(e.target.id!=="assessmentForm")return;
  e.preventDefault();
  const fd=new FormData(e.target);
  state.assessment={salah:fd.get("salah"),quran:fd.get("quran"),adhkar:fd.get("adhkar"),routine:fd.get("routine"),screen:fd.get("screen"),focus:fd.get("focus")};
  state.profile.focus=fd.get("focus")?.trim()||"Build consistency";
  state.assessmentDone=true;
  state.journeyStarted=true;
  state.journeyStart=today();
  save();render();toast("Assessment saved. Your journey begins today.");
});

document.getElementById("themeBtn").addEventListener("click",()=>{
  setTheme(state.theme==="dark"?"light":"dark");render();
});
document.getElementById("menuBtn").addEventListener("click",()=>{
  document.getElementById("sidebar").classList.toggle("open");
});
document.getElementById("modalClose").addEventListener("click",closeModal);
backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal();});
document.getElementById("profileShortcut").addEventListener("click",()=>go("settings"));

/* ------------------------- DAILY ROLLOVER ------------------------- */

function rolloverDailyData() {
  const last=localStorage.getItem("sabeel_last_open_date");
  if(last && last!==today()) {
    const record=state.history[last]||{};
    if(state.quran.pages)record.quranPages=state.quran.pages;
    if(state.growth.study)record.study=state.growth.study;
    if(state.growth.exercise)record.exercise=state.growth.exercise;
    if(state.adhkar.morning||state.adhkar.evening)record.adhkarCount=Number(state.adhkar.morning)+Number(state.adhkar.evening);
    record.muhasabaCount=Object.values(state.muhasaba[last]||{}).filter(Boolean).length;
    state.history[last]=record;
    state.quran.pages=0;
    state.adhkar={morning:false,evening:false};
    state.counters={istighfar:0,tasbeeh:0};
    state.growth.study=0;state.growth.exercise=0;
    save();
  }
  localStorage.setItem("sabeel_last_open_date",today());
}
function init() {
  rolloverDailyData();
  setTheme(state.theme||"dark");
  document.getElementById("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
  render();
  if("serviceWorker" in navigator && location.protocol!=="file:") {
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Service worker:",err)));
  }
  if(state.settings.weeklyBackup) {
    const last=localStorage.getItem("sabeel_backup_reminder");
    const now=Date.now();
    if(!last || now-Number(last)>7*86400000) {
      setTimeout(()=>{
        toast("Friendly reminder: export a JSON backup of your Sabeel data.");
        localStorage.setItem("sabeel_backup_reminder",String(now));
      },1800);
    }
  }
}
init();
