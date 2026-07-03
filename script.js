  /* ---------- starfield ---------- */
  (function generateStars(){
    const container = document.getElementById('stars');
    const count = 60;
    for(let i=0;i<count;i++){
      const s = document.createElement('div');
      s.className = 'star';
      s.style.top = Math.random()*100 + 'vh';
      s.style.left = Math.random()*100 + 'vw';
      const size = Math.random()*1.5 + 1;
      s.style.width = size+'px';
      s.style.height = size+'px';
      s.style.animationDelay = (Math.random()*4)+'s';
      s.style.animationDuration = (3+Math.random()*4)+'s';
      container.appendChild(s);
    }
  })();

  /* ---------- theme toggle ---------- */
  (function initTheme(){
    const toggle = document.getElementById('theme-toggle');
    const root = document.documentElement;
    let saved = null;
    try{ saved = localStorage.getItem('akashic-theme'); }catch(e){}
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const initial = saved || (prefersLight ? 'light' : 'dark');
    root.setAttribute('data-theme', initial);
    toggle.setAttribute('aria-pressed', String(initial === 'light'));

    toggle.addEventListener('click', ()=>{
      const current = root.getAttribute('data-theme');
      const next = current === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      toggle.setAttribute('aria-pressed', String(next === 'light'));
      try{ localStorage.setItem('akashic-theme', next); }catch(e){}
    });
  })();

  /* ---------- tab switching ---------- */
  const modeButtons = document.querySelectorAll('nav.modes button');
  const sections = {
    clock: document.getElementById('clock-section'),
    stopwatch: document.getElementById('stopwatch-section'),
    pomodoro: document.getElementById('pomodoro-section'),
  };
  modeButtons.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      modeButtons.forEach(b=>{ b.classList.remove('active'); b.setAttribute('aria-selected','false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected','true');
      Object.values(sections).forEach(s=>s.classList.remove('active'));
      sections[btn.dataset.mode].classList.add('active');
    });
  });

  /* ---------- CLOCK ---------- */
  const clockDigits = document.getElementById('clock-digits');
  const clockDate = document.getElementById('clock-date');
  const formatSwitch = document.getElementById('format-switch');
  let is24h = false;

  formatSwitch.addEventListener('click', ()=>{
    is24h = !is24h;
    formatSwitch.classList.toggle('on', is24h);
    formatSwitch.setAttribute('aria-checked', String(is24h));
    updateClock();
  });

  function pad(n){ return String(n).padStart(2,'0'); }

  function updateClock(){
    const now = new Date();
    let h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    let suffix = '';
    if(!is24h){
      suffix = h >= 12 ? ' PM' : ' AM';
      h = h % 12;
      if(h === 0) h = 12;
    }
    clockDigits.innerHTML = `${pad(h)}:${pad(m)}:${pad(s)}` + (suffix ? `<span class="unit">${suffix}</span>` : '');
    clockDate.textContent = now.toLocaleDateString(undefined, { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* ---------- STOPWATCH ---------- */
  const swDigits = document.getElementById('sw-digits');
  const swStart = document.getElementById('sw-start');
  const swLap = document.getElementById('sw-lap');
  const swReset = document.getElementById('sw-reset');
  const swLaps = document.getElementById('sw-laps');

  let swRunning = false;
  let swStartTime = 0;
  let swElapsed = 0;
  let swInterval = null;
  let lapCount = 0;

  function formatStopwatch(ms){
    const totalCs = Math.floor(ms/10);
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs/100);
    const sec = totalSec % 60;
    const min = Math.floor(totalSec/60);
    return `${pad(min)}:${pad(sec)}<span class="unit">.${pad(cs)}</span>`;
  }

  function renderSW(){
    swDigits.innerHTML = formatStopwatch(swElapsed);
  }

  swStart.addEventListener('click', ()=>{
    if(!swRunning){
      swRunning = true;
      swStartTime = performance.now() - swElapsed;
      swInterval = setInterval(()=>{
        swElapsed = performance.now() - swStartTime;
        renderSW();
      }, 10);
      swStart.textContent = 'Pause';
      swLap.disabled = false;
      swReset.disabled = false;
    } else {
      swRunning = false;
      clearInterval(swInterval);
      swStart.textContent = 'Resume';
    }
  });

  swLap.addEventListener('click', ()=>{
    lapCount++;
    const li = document.createElement('li');
    li.innerHTML = `<span>Lap ${lapCount}</span><span>${formatStopwatch(swElapsed).replace(/<[^>]+>/g,'')}</span>`;
    swLaps.prepend(li);
  });

  swReset.addEventListener('click', ()=>{
    swRunning = false;
    clearInterval(swInterval);
    swElapsed = 0;
    lapCount = 0;
    renderSW();
    swLaps.innerHTML = '';
    swStart.textContent = 'Start';
    swLap.disabled = true;
    swReset.disabled = true;
  });

  renderSW();

  /* ---------- POMODORO ---------- */
  const pomoDigits = document.getElementById('pomo-digits');
  const pomoMode = document.getElementById('pomo-mode');
  const pomoRing = document.getElementById('pomo-ring');
  const pomoStart = document.getElementById('pomo-start');
  const pomoReset = document.getElementById('pomo-reset');
  const pomoSkip = document.getElementById('pomo-skip');
  const pomoFocusInput = document.getElementById('pomo-focus-input');
  const pomoBreakInput = document.getElementById('pomo-break-input');
  const pomoCount = document.getElementById('pomo-count');

  const CIRCUMFERENCE = 2 * Math.PI * 54;

  let pomoFocusMin = 25;
  let pomoBreakMin = 5;
  let pomoIsBreak = false;
  let pomoTotalSeconds = pomoFocusMin * 60;
  let pomoRemaining = pomoTotalSeconds;
  let pomoRunning = false;
  let pomoInterval = null;
  let sessionsCompleted = 0;

  function renderPomo(){
    const m = Math.floor(pomoRemaining/60);
    const s = pomoRemaining%60;
    pomoDigits.textContent = `${pad(m)}:${pad(s)}`;
    const fraction = pomoRemaining / pomoTotalSeconds;
    const offset = CIRCUMFERENCE * (1 - fraction);
    pomoRing.style.strokeDashoffset = offset;
    pomoRing.classList.toggle('break', pomoIsBreak);
    pomoMode.classList.toggle('break', pomoIsBreak);
    pomoMode.textContent = pomoIsBreak ? 'Break' : 'Focus';
  }

  function switchPomoMode(){
    pomoIsBreak = !pomoIsBreak;
    if(!pomoIsBreak){
      pomoTotalSeconds = pomoFocusMin * 60;
    } else {
      pomoTotalSeconds = pomoBreakMin * 60;
    }
    pomoRemaining = pomoTotalSeconds;
    renderPomo();
  }

  function tickPomo(){
    pomoRemaining--;
    if(pomoRemaining <= 0){
      if(!pomoIsBreak){
        sessionsCompleted++;
        pomoCount.textContent = sessionsCompleted;
      }
      switchPomoMode();
    }
    renderPomo();
  }

  pomoStart.addEventListener('click', ()=>{
    if(!pomoRunning){
      pomoRunning = true;
      pomoStart.textContent = 'Pause';
      pomoFocusInput.disabled = true;
      pomoBreakInput.disabled = true;
      pomoInterval = setInterval(tickPomo, 1000);
    } else {
      pomoRunning = false;
      pomoStart.textContent = 'Resume';
      clearInterval(pomoInterval);
    }
  });

  pomoReset.addEventListener('click', ()=>{
    pomoRunning = false;
    clearInterval(pomoInterval);
    pomoIsBreak = false;
    pomoFocusMin = Math.min(120, Math.max(1, parseInt(pomoFocusInput.value) || 25));
    pomoBreakMin = Math.min(60, Math.max(1, parseInt(pomoBreakInput.value) || 5));
    pomoTotalSeconds = pomoFocusMin * 60;
    pomoRemaining = pomoTotalSeconds;
    pomoStart.textContent = 'Start';
    pomoFocusInput.disabled = false;
    pomoBreakInput.disabled = false;
    renderPomo();
  });

  pomoSkip.addEventListener('click', ()=>{
    if(!pomoIsBreak){
      sessionsCompleted++;
      pomoCount.textContent = sessionsCompleted;
    }
    switchPomoMode();
  });

  pomoFocusInput.addEventListener('change', ()=>{
    pomoFocusMin = Math.min(120, Math.max(1, parseInt(pomoFocusInput.value) || 25));
    pomoFocusInput.value = pomoFocusMin;
    if(!pomoIsBreak && !pomoRunning){
      pomoTotalSeconds = pomoFocusMin * 60;
      pomoRemaining = pomoTotalSeconds;
      renderPomo();
    }
  });

  pomoBreakInput.addEventListener('change', ()=>{
    pomoBreakMin = Math.min(60, Math.max(1, parseInt(pomoBreakInput.value) || 5));
    pomoBreakInput.value = pomoBreakMin;
    if(pomoIsBreak && !pomoRunning){
      pomoTotalSeconds = pomoBreakMin * 60;
      pomoRemaining = pomoTotalSeconds;
      renderPomo();
    }
  });

  renderPomo();
