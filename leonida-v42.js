/* LEONIDA v4.2 — account, cloud sync and game-aware catalog */
(() => {
  const CONFIG = window.LEONIDA_SUPABASE_CONFIG || {};
  let client = null, user = null, cloudTimer = null, game = 'gtav';
  const FAV_KEY = 'leonida_root_shell_favorites_v1';
  const favorites = () => { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (_) { return []; } };
  const saveFavorites = (ids) => { localStorage.setItem(FAV_KEY, JSON.stringify(ids)); scheduleCloud(); };
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
  function addAccountUI() {
    const nav = document.querySelector('nav .grid');
    if (nav && !document.querySelector('[data-tab=cuenta]')) { const b=document.createElement('button'); b.dataset.tab='cuenta'; b.className='nav-btn'; b.innerHTML='<span class=\"text-lg\">◉</span><span>CUENTA</span>'; b.onclick=()=>window.switchTab('cuenta'); nav.insertBefore(b, nav.lastElementChild); }
    const main=document.querySelector('main');
    if (main && !document.getElementById('tab-cuenta')) {
      const sec=document.createElement('section'); sec.id='tab-cuenta'; sec.className='tab-panel hidden space-y-3.5';
      sec.innerHTML='<div class=\"rounded-2xl border border-neonCyan/30 bg-bgCard p-4 space-y-3\"><div class=\"flex items-center justify-between\"><h2 class=\"font-mono-tech text-sm font-bold\">CUENTA LEONIDA</h2><span id=\"cloud-status\" class=\"text-[10px] text-amber-300\">NUBE SIN CONFIGURAR</span></div><p class=\"text-xs text-slate-300\">Accede con correo y sincroniza favoritos, progreso y registros entre tus dispositivos. LEONIDA no almacena tu contraseña.</p><div id=\"auth-warning\" class=\"rounded-lg border border-amber-400/30 p-3 text-[11px] text-amber-200\">Falta configurar Supabase. La app sigue funcionando localmente. Para activar la nube, añade la URL y la clave pública en supabase-config.js.</div><div id=\"auth-form\" class=\"space-y-2\"><input id=\"account-email\" type=\"email\" autocomplete=\"email\" placeholder=\"Tu correo electrónico\" class=\"w-full bg-[#05080f] border border-slate-700 rounded-lg px-3 py-2.5 text-xs text-white\"><button id=\"auth-submit\" class=\"w-full py-2.5 rounded-lg bg-neonCyan/15 border border-neonCyan/50 text-neonCyan text-xs font-bold\">ENVIAR ENLACE DE ACCESO</button></div><div id=\"account-session\" class=\"hidden space-y-2\"><p id=\"account-identity\" class=\"text-xs text-neonGreen\"></p><div class=\"flex gap-2\"><button id=\"sync-button\" class=\"flex-1 py-2 rounded-lg border border-neonGreen/40 text-neonGreen text-xs font-bold\">SINCRONIZAR AHORA</button><button id=\"signout-button\" class=\"px-3 py-2 rounded-lg border border-slate-700 text-slate-300 text-xs font-bold\">SALIR</button></div></div><p id=\"auth-message\" aria-live=\"polite\" class=\"text-[11px] text-slate-400\"></p></div><div class=\"rounded-2xl border border-neonPink/30 bg-neonPink/5 p-4 space-y-2.5\"><h2 class=\"font-mono-tech text-sm font-bold\">ROCKSTAR / PLAYSTATION</h2><p class=\"text-xs text-slate-300\">Vincula tu cuenta desde el sitio oficial. La autorización ocurre fuera de LEONIDA; nunca introduzcas aquí tu contraseña, PIN ni códigos de verificación.</p><a href=\"https://www.rockstargames.com/account/connections\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"block text-center py-2.5 rounded-lg border border-neonPink/50 text-neonPink text-xs font-bold\">ABRIR VINCULACIÓN OFICIAL ↗</a><p class=\"text-[10px] text-slate-400\">LEONIDA no puede leer datos privados de PSN/Rockstar ni enviar códigos directamente a la PS5.</p></div>';
      const footer=main.querySelector('footer'); main.insertBefore(sec, footer);
    }
    const cheats=document.getElementById('tab-trucos');
    if (cheats && !document.getElementById('leonida-game-filter')) { const wrap=document.createElement('div'); wrap.id='leonida-game-filter'; wrap.className='grid grid-cols-2 gap-2'; wrap.innerHTML='<button data-game=\"gtav\" class=\"rounded-lg border border-neonCyan bg-neonCyan/15 text-neonCyan py-2 text-xs font-bold\">GTA V</button><button data-game=\"gtavi\" class=\"rounded-lg border border-slate-800 bg-bgPanel text-slate-400 py-2 text-xs font-bold\">GTA VI</button><p id=\"game-catalog-note\" class=\"col-span-2 text-[10px] text-slate-400\">Catálogo clásico para GTA V · PS5 · Modo Historia.</p>'; const search=cheats.querySelector('#cheat-search'); cheats.insertBefore(wrap, search.parentElement); wrap.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{game=btn.dataset.game;wrap.querySelectorAll('button').forEach(x=>x.className=x===btn?'rounded-lg border border-neonCyan bg-neonCyan/15 text-neonCyan py-2 text-xs font-bold':'rounded-lg border border-slate-800 bg-bgPanel text-slate-400 py-2 text-xs font-bold');document.getElementById('game-catalog-note').textContent=game==='gtav'?'Catálogo clásico para GTA V · PS5 · Modo Historia.':'GTA VI · PS5 · Modo Historia. Aún no hay códigos confirmados cargados; no se mostrarán códigos de GTA V como si fueran de GTA VI.';window.renderCheats();})); }
    const old=window.switchTab; window.switchTab=function(tab){ if(old) old(tab); if(tab==='cuenta') document.querySelectorAll('.nav-btn').forEach(x=>x.classList.toggle('active-tab',x.dataset.tab==='cuenta')); };
  }
  const GTA6_CODES = [
    ["Dinero $250,000","↑ → ↓ ← ↑ ← ↓ →","Termina la historia principal.","Jugador"],
    ["Modo borracho","↑ ← → ↑ ↑ ← → ↑ ← →","Gasta $2,500 en alcohol.","Jugador"],
    ["Aumentar Heat","← ↓ → ↓ ↑ ↓ ↑","Escapa de un nivel de búsqueda de 3 estrellas 25 veces.","Jugador"],
    ["Aumentar búsqueda","← ↓ → ↓ ↑ → ↑","Escapa de un nivel de búsqueda de 3 estrellas 50 veces.","Jugador"],
    ["Enfoque ilimitado","↓ ↑ ↑ ↓ ↑ ↓ ↑ ↓ ↑ →","Consigue 100 bajas con disparos a la cabeza.","Jugador"],
    ["Sin daño por caída","↓ ↑ ↑ ↑ ↑ ↑ ↑ ↑ ↓","Sobrevive 20 caídas libres de 12 metros.","Jugador"],
    ["Paracaídas","→ ↑ ← ↑ → ↑ ← ↑ →","Completa 50 saltos en paracaídas o BASE desde 91.5 m.","Jugador"],
    ["Blindaje corporal","↓ ↑ ← ↑ ↑ ↑ ↑ ↑ ↓ ↓","Completa 100 entrenamientos.","Jugador"],
    ["Reparar vehículo","→ ↓ ↓ → ↓ → → ↓","Gana 10 carreras en los circuitos indicados.","Vehículos"],
    ["Nitro ilimitado","→ ↓ ↓ → ↓ → → ←","Completa 50 saltos acrobáticos.","Vehículos"],
    ["Munición máxima","↓ ↑ → ↓ ← ← ↑ ↑ ↓ ←","Gana 25 medallas de bronce en campos de tiro.","Combate"],
    ["Munición infinita","↓ ↑ → ↓ ← ← ↑ ↓ ↓ ↓","Gana 25 medallas de plata en campos de tiro.","Combate"],
    ["Sin recarga","↓ ↑ → ↓ ← ← ↑ ↓ ↓ ↑","Gana 25 medallas de oro en campos de tiro.","Combate"],
    ["Armas explosivas","→ ↑ ← ↑ → ↑ ← ↑ ←","Lanza 100 granadas.","Combate"],
    ["Munición incendiaria","↓ ↑ → ↓ ← ↓ ↑ → ↓ ↓","Quema 100 enemigos.","Combate"],
    ["Botellas explosivas","↓ ↑ ← ← → ↓ ↓ ↑ ←","Lanza 100 cócteles molotov.","Combate"],
    ["Escopeta explosiva","↓ ↑ → ↓ ← ↓ ↑ → ↓ ←","Impacta a 100 enemigos con daño explosivo.","Combate"],
    ["Hauners H-AT","→ ↑ ← ↑ → ↑ ← ↑ ↑","Destruye 100 vehículos.","Combate"],
    ["Attack Force","↓ ↑ ← ← → ↓ ↓ ↑ ↓","Derriba o elimina a 100 enemigos cuerpo a cuerpo.","Combate"],
    ["Pelotas explosivas","↓ ↑ ← ← → ↓ ↓ ↑ →","Golpea a 20 enemigos con daño explosivo.","Combate"],
    ["Vehicle Force","↓ ↑ ← ← → ↓ ← ↑ ↓","Elimina a 25 enemigos con un vehículo.","Combate"],
    ["Ambulancia Interstate","← ↑ → ↓ ← → → →","Descubre la ambulancia en el menú Progreso.","Vehículos"],
    ["Airboat 09","← ↑ → ↓ ← ↓ ↑ →","Completa 5 desafíos de supervivencia.","Vehículos"],
    ["Bravado Banshee","← ↑ → ↓ ← → ↑ ←","Completa todos los desafíos de combate.","Vehículos"],
    ["Tuff BMX","← ↑ → ↓ ← ← ↑ →","Completa 5 desafíos de fitness.","Vehículos"],
    ["Maibatsu Boomazoom","← ↑ → ↓ ← ← ↑ ←","Completa 5 desafíos de compras.","Vehículos"],
    ["Nagasaki Carbon RS","← ↑ → ↓ ← ← ↑ ↑","Completa los desafíos de exploración.","Vehículos"],
    ["Vapid Dominator 1965","← ↑ → ↓ ← → ← →","Completa los desafíos de fitness.","Vehículos"],
    ["Progen Emerus","← ↑ → ↓ ← → ↑ →","Completa los desafíos de vehículos.","Vehículos"],
    ["Flamenco inflable","← ↑ → ↓ ← ↓ ↑ ↓","Destruye 50 flamencos de cocaína.","Vehículos"],
    ["MTL Pumper","← ↑ → ↓ ← → → ↑","Descubre el MTL Pumper en Progreso.","Vehículos"],
    ["Taxi Vapid Stanier G2","← ↑ → ↓ ← → → ←","Completa 5 desafíos deportivos.","Vehículos"],
    ["Hauners P-996 Lazer","← ↑ → ↓ ← ↑ ↑ ↓","Completa todos los desafíos.","Vehículos"],
    ["HVY Bulldozer","← ↑ → ↓ ← → → ↓","Descubre el bulldozer en Progreso.","Vehículos"],
    ["Lapwing Mallard","← ↑ → ↓ ← ↑ ↑ ↑","Completa 5 desafíos de vehículos.","Vehículos"],
    ["Brimstone Golfer","← ↑ → ↓ ← → ↑ ↓","Completa todos los desafíos deportivos.","Vehículos"],
    ["Hauners Rhino Tank","← ↑ → ↓ ← → ← ↑","Completa todos los desafíos de supervivencia.","Vehículos"],
    ["Maibatsu Sanchez","← ↑ → ↓ ← ← → ↑","Completa 5 desafíos criminales.","Vehículos"],
    ["Nagasaki Sea Sparrow","← ↑ → ↓ ← ↑ ↑ →","Completa 5 desafíos de exploración.","Vehículos"],
    ["Speeder 700 GT","← ↑ → ↓ ← ↓ ↑ ↑","Completa 5 desafíos de combate.","Vehículos"],
    ["Truffade Thrax","← ↑ → ↓ ← → ↑ ↑","Completa todos los desafíos de compras.","Vehículos"],
    ["Western Zombie Bobber","← ↑ → ↓ ← ← ↑ ↓","Completa todos los desafíos criminales.","Vehículos"],
    ["Avanzar hora","↓ → ↑ ↓ → ↑ ↑","Encuentra 10 relojes coleccionables.","Entorno"],
    ["Pausar hora","↓ → ↑ ↓ → ↑ ←","Encuentra 20 relojes coleccionables.","Entorno"],
    ["Cambiar clima","↓ → ↑ ↓ → ↑ →","Revela todo el mapa.","Entorno"],
    ["Golden Hour","↓ ↓ ↑ → → ↑ ← ← ↑ ↑","Pasa 4 horas tomado de la mano.","Filtros"],
    ["Powdered Sugar","↓ ↓ ↑ → → ↑ ← ← ↑ →","Escanea todos los restos espaciales con WAiNK.","Filtros"],
    ["Pinhole","↓ ↓ ↑ → → ↑ ← ← ↑ ↓","Completa 25 operaciones de bandas con tu pareja.","Filtros"],
    ["Neon Jungle","↓ ↓ ↑ → → ↑ ← ← ↑ ←","Descubre los 16 vehículos Girlypop.","Filtros"],
    ["Yesteryear","↓ ↓ ↑ → → ↑ ← ← → ↑","Descubre el Ridgway.","Filtros"],
    ["Cataclysm","↓ ↓ ↑ → → ↑ ← ← → →","Descubre Martha's Vamos en Progreso.","Filtros"],
    ["Videotape","↓ ↓ ↑ → → ↑ ← ← → ↓","Completa 50 actividades con tu pareja.","Filtros"],
    ["Dark Mirror","↓ ↓ ↑ → → ↑ ← ← → ←","Gana $500,000 vendiendo vehículos.","Filtros"],
    ["Migraine","↓ ↓ ↑ → → ↑ ← ← ↓ ↑","Sobrevive 6 minutos con búsqueda de 6 estrellas.","Filtros"],
    ["Dollhouse","↓ ↓ ↑ → → ↑ ← ← ↓ →","Pasa 8 horas con tu pareja.","Filtros"],
    ["Bubblegum","↓ ↓ ↑ → → ↑ ← ← ↓ ↓","Encuentra las 24 tarjetas Flamingos de Vice City.","Filtros"],
    ["Fast Forward","↓ ↓ ↑ → → ↑ ← ← ↓ ←","Completa 50 meditaciones.","Filtros"],
    ["Fisheye","↓ ↓ ↑ → → ↑ ← ← ← ↑","Atrapa 100 peces.","Filtros"],
    ["Faded Glory","↓ ↓ ↑ → → ↑ ← ← ← →","Asalta 50 tiendas con tu pareja.","Filtros"],
    ["Pixel Art","↓ ↓ ↑ → → ↑ ← ← ← ↓","Vende coleccionables por $250,000.","Filtros"],
    ["Hellscape","↓ ↓ ↑ → → ↑ ← ← ← ←","Roba 100 vehículos policiales.","Filtros"]
  ];
  const GTAV_PHONE = {
    v1:"1-999-724-654-5537",v2:"1-999-887-853",w1:"1-999-866-587",
    p1:"1-999-5299-3787",v4:"1-999-467-8648",a1:"1-999-266-38"
  };
  function openCheatGuide(name, combo, unlock, isSix, phone) {
    const prior=document.getElementById('cheat-guide-modal'); if(prior)prior.remove();
    const modal=document.createElement('div');modal.id='cheat-guide-modal';modal.className='fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-3';
    const steps=combo.split(' ');
    modal.innerHTML='<div class="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-neonCyan/40 bg-[#0a101d] p-4 space-y-3"><div class="flex justify-between items-center"><h2 class="font-mono-tech text-sm font-bold text-neonGreen">'+esc(name)+'</h2><button id="close-cheat-guide" class="text-slate-300 px-2">CERRAR ✕</button></div><p class="text-[11px] text-slate-300">'+(isSix?'GTA VI: abre el teléfono con ↑, mantén L1 y pulsa R1; conserva L1 mientras introduces el código con la cruceta.':'GTA V: durante el modo Historia introduce la secuencia rápidamente con la cruceta, no con el stick.')+'</p>'+(unlock?'<p class="text-[10px] text-amber-300">Desbloqueo: '+esc(unlock)+'</p>':'')+'<div class="grid grid-cols-5 gap-2" id="cheat-step-chips">'+steps.map((x,i)=>'<span class="ps-btn justify-center" data-step="'+i+'">'+esc(x)+'</span>').join('')+'</div><p id="cheat-step-count" class="text-xs text-neonCyan">Paso 1 de '+steps.length+'</p><div class="flex gap-2"><button id="cheat-prev" class="flex-1 py-2 border border-slate-700 rounded-lg text-xs">ANTERIOR</button><button id="cheat-next" class="flex-1 py-2 bg-neonCyan/15 border border-neonCyan/50 rounded-lg text-neonCyan text-xs font-bold">SIGUIENTE</button></div>'+(phone?'<div class="rounded-lg bg-black/30 p-3"><p class="text-[10px] text-slate-400">Alternativa: número del teléfono del juego</p><p class="font-mono-tech text-neonGreen text-sm">'+phone+'</p></div>':'')+'<button id="cheat-done" class="w-full py-2 rounded-lg bg-neonGreen/10 border border-neonGreen/40 text-neonGreen text-xs font-bold">REGISTRAR COMO UTILIZADO</button><p class="text-[10px] text-slate-500">LEONIDA guía la secuencia; no envía pulsaciones a la consola.</p></div>';
    document.body.appendChild(modal);let pos=0;const paint=()=>{modal.querySelectorAll('[data-step]').forEach((el,i)=>el.className='ps-btn justify-center '+(i===pos?'border-neonGreen text-neonGreen bg-neonGreen/15':i<pos?'opacity-40':''));modal.querySelector('#cheat-step-count').textContent='Paso '+(pos+1)+' de '+steps.length;};modal.querySelector('#cheat-next').onclick=()=>{pos=Math.min(steps.length-1,pos+1);paint();};modal.querySelector('#cheat-prev').onclick=()=>{pos=Math.max(0,pos-1);paint();};modal.querySelector('#close-cheat-guide').onclick=()=>modal.remove();modal.querySelector('#cheat-done').onclick=()=>{if(typeof addLog==='function')addLog('Truco usado/registrado: '+name);modal.remove();if(typeof showToast==='function')showToast('Truco registrado');};paint();
  }
  function renderCatalog() {
    const grid=document.getElementById('cheats-grid'); if(!grid || !Array.isArray(CHEATS)) return;
    const q=(document.getElementById('cheat-search')?.value || '').toLowerCase(); const cat=typeof activeCheatCat==='string'?activeCheatCat:'Todos';
    const six=game==='gtavi';
    if(six){
      const list=GTA6_CODES.filter(c=>!q||c[0].toLowerCase().includes(q)||c[3].toLowerCase().includes(q));
      grid.innerHTML=list.map((c,i)=>'<div class="rounded-xl border border-slate-800 bg-bgCard p-3 space-y-2"><div class="flex justify-between gap-2"><h3 class="text-xs font-bold text-white">'+esc(c[0])+'</h3><span class="text-[9px] text-neonCyan">'+esc(c[3])+'</span></div><div class="flex flex-wrap gap-1">'+c[1].split(' ').map(x=>'<span class="ps-btn">'+esc(x)+'</span>').join('')+'</div><p class="text-[10px] text-amber-300">Desbloqueo: '+esc(c[2])+'</p><button data-six="'+i+'" class="w-full py-2 rounded-lg bg-neonGreen/10 border border-neonGreen/40 text-neonGreen text-[11px] font-bold">GUIAR ACTIVACIÓN</button></div>').join('')||'<div class="text-center text-xs text-slate-500 py-6">Sin resultados.</div>';
      grid.querySelectorAll('[data-six]').forEach(b=>b.onclick=()=>{const c=GTA6_CODES[Number(b.dataset.six)];openCheatGuide(c[0],c[1],c[2],true,null);});return;
    }
    const list=CHEATS.filter(c=>(cat==='Todos'||c.cat===cat)&&(!q||c.name.toLowerCase().includes(q)||c.cat.toLowerCase().includes(q)));
    if(!list.length){grid.innerHTML='<div class="col-span-full text-center py-6 text-xs text-slate-500">Sin resultados para esa búsqueda.</div>';return;}
    grid.innerHTML=list.map(c=>'<div class="rounded-xl border border-slate-800 bg-bgCard p-3 space-y-2.5"><div class="flex items-start justify-between gap-2"><h3 class="text-xs font-bold text-white">'+esc(c.name)+'</h3><span class="text-[9px] text-neonCyan">'+esc(c.cat.split(' ')[0])+'</span></div><div class="flex flex-wrap gap-1">'+c.combo.map(s=>'<span class="ps-btn">'+esc(s)+'</span>').join('')+'</div><div class="flex gap-2"><button data-guide="'+esc(c.id)+'" class="flex-1 py-1.5 rounded-lg bg-neonGreen/10 border border-neonGreen/40 text-neonGreen text-[11px] font-bold">GUIAR ACTIVACIÓN</button><button data-fav="'+esc(c.id)+'" class="px-3 py-1.5 rounded-lg border border-amber-400/40 text-amber-300">'+(favorites().includes(c.id)?'★':'☆')+'</button></div></div>').join('');
    grid.querySelectorAll('[data-guide]').forEach(b=>{const c=CHEATS.find(x=>x.id===b.dataset.guide);b.onclick=()=>c&&openCheatGuide(c.name,c.combo.join(' '),'',false,GTAV_PHONE[c.id]);});
    grid.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const id=b.dataset.fav,arr=favorites();saveFavorites(arr.includes(id)?arr.filter(x=>x!==id):arr.concat(id));renderCatalog();});
  }
  async function initCloud() { if(!CONFIG.url||!CONFIG.anonKey||CONFIG.url.includes('TU_')||CONFIG.anonKey.includes('TU_')||!window.supabase?.createClient)return; client=window.supabase.createClient(CONFIG.url,CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});document.getElementById('auth-warning').classList.add('hidden');client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;showSession();if(user)syncCloud(true);});const {data}=await client.auth.getSession();user=data.session?.user||null;showSession();if(user)await syncCloud(true); }
  function showSession(){const logged=!!user;document.getElementById('auth-form').classList.toggle('hidden',logged);document.getElementById('account-session').classList.toggle('hidden',!logged);document.getElementById('account-identity').textContent=logged?'Sesión activa: '+user.email:'';document.getElementById('cloud-status').textContent=logged?'CUENTA CONECTADA':(client?'SIN SESIÓN':'NUBE SIN CONFIGURAR');}
  async function signIn(){if(!client){document.getElementById('auth-message').textContent='La nube no está configurada todavía.';return;}const email=document.getElementById('account-email').value.trim();if(!email){document.getElementById('auth-message').textContent='Escribe un correo válido.';return;}const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});document.getElementById('auth-message').textContent=error?'Error: '+error.message:'Enlace enviado. Revisa tu correo y abre el enlace en este dispositivo.';}
  function payload(){return {appState:state,favorites:favorites()};}
  async function syncCloud(pull){if(!client||!user)return;document.getElementById('cloud-status').textContent='SINCRONIZANDO…';const {data,error}=await client.from('leonida_user_data').select('payload').eq('user_id',user.id).maybeSingle();if(error){document.getElementById('auth-message').textContent=error.message;document.getElementById('cloud-status').textContent='ERROR DE NUBE';return;}if(pull&&data?.payload){state={...state,...data.payload.appState};saveFavorites(data.payload.favorites||[]);localStorage.setItem('leonida_root_shell_v4',JSON.stringify(state));window.renderMissions();window.renderRadarNodes();window.renderLogs();window.updateProgress();renderCatalog();}else{const {error:writeError}=await client.from('leonida_user_data').upsert({user_id:user.id,payload:payload(),updated_at:new Date().toISOString()},{onConflict:'user_id'});if(writeError){document.getElementById('auth-message').textContent=writeError.message;document.getElementById('cloud-status').textContent='ERROR AL GUARDAR';return;}}document.getElementById('cloud-status').textContent='SINCRONIZADO';}
  async function signOut(){if(client)await client.auth.signOut();user=null;showSession();}
  function scheduleCloud(){if(!client||!user)return;clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),1000);}
  const boot=()=>{addAccountUI();window.renderCheats=renderCatalog;document.getElementById('cheat-search')?.addEventListener('input',renderCatalog);document.getElementById('auth-submit').onclick=signIn;document.getElementById('sync-button').onclick=()=>syncCloud(false);document.getElementById('signout-button').onclick=signOut;initCloud();renderCatalog();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  const originalSave=window.saveState; window.saveState=function(){if(originalSave)originalSave();scheduleCloud();};
})();