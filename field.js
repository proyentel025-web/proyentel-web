'use strict';
const $=id=>document.getElementById(id),db=supabase.createClient(PROY_CONFIG.url,PROY_CONFIG.key,{auth:{storageKey:"proyentel-field-auth"}}),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),check=r=>{if(r.error)throw r.error;return r.data},rpc=async(n,p)=>check(await db.rpc(n,p)),date=v=>new Date(v).toLocaleString('es-CO',{timeZone:'America/Bogota'}),cash=v=>Number(v).toLocaleString('es-CO',{style:'currency',currency:'COP'});
let user=null,task=null,busy=false,epoch=0,attempt=0,signatureDirty=false;
const show=(t,ok=false)=>{$('notice').textContent=t;$('notice').className=ok?'ok':'';if($('formStatus')){$('formStatus').textContent=t;$('formStatus').className=ok?'status-ok':'status-text'};if($('toast')&&!$('detail').hidden){$('toast').textContent=t;$('toast').className=ok?'toast ok':'toast';$('toast').hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>{$('toast').hidden=true},6500)}};
const action=async(fn,b)=>{if(busy)return;busy=true;if(b)b.disabled=true;try{await fn()}catch(e){show('No completado: '+e.message)}finally{busy=false;if(b)b.disabled=false}};
async function guard(){
 const session=check(await db.auth.getSession()).session;user=null;task=null;epoch++;$('detail').hidden=$('agenda').hidden=true;$('detail').replaceChildren();$('tasks').replaceChildren();$('login').hidden=!!session;
 if(!session){show('Inicia sesión para ver las órdenes asignadas.');return}
 if(await rpc('py_role',{})!=='contratista'){await db.auth.signOut();$('login').hidden=false;show('Perfil sin acceso técnico. Solicita habilitación a PROYENTEL.');return}
 user=session.user;let p=check(await db.from('py_staff').select('display_name').eq('id',user.id).single());$('profile').textContent=p.display_name;$('agenda').hidden=false;show('Conectado',true);await db.rpc('py_log_session',{p_action:'Entrada al panel'});await agenda();
}
async function agenda(){let t=++epoch;task=null;$('detail').hidden=true;$('detail').replaceChildren();let rows=check(await db.from('py_tasks').select('*').eq('technician_id',user.id).order('scheduled_at').limit(100));if(t!==epoch||!user)return;$('tasks').innerHTML=rows.length?rows.map(r=>'<article class="task"><span class="badge">'+esc(r.status)+'</span><h3>'+esc(r.service)+'</h3><p>'+esc(date(r.scheduled_at))+' · '+esc(r.city)+'</p><small>'+esc(r.customer_name)+'</small><p><button data-task="'+esc(r.id)+'" class="full">Ver orden</button></p></article>').join(''):'<p>No tienes órdenes asignadas.</p>';$('tasks').onclick=e=>{let r=rows.find(r=>r.id===e.target.dataset.task);if(r)action(()=>open(r.id),e.target)}}
$('loginForm').onsubmit=e=>{e.preventDefault();action(async()=>{let fd=new FormData(e.target);check(await db.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')}));e.target.reset();await guard()},e.submitter)};
$('refresh').onclick=()=>action(agenda,$('refresh'));$('logout').onclick=()=>action(async()=>{await db.rpc('py_log_session',{p_action:'Salida del panel'});check(await db.auth.signOut());await guard()},$('logout'));
function locate(){return new Promise((resolve,reject)=>{if(!navigator.geolocation)return reject(Error('El dispositivo no permite geolocalización'));navigator.geolocation.getCurrentPosition(resolve,e=>reject(Error('Activa permiso de ubicación y GPS: '+e.message)),{enableHighAccuracy:true,timeout:20000,maximumAge:0})})}
async function upload(kind,file,note,position,declared=false){
 if(!task||!user)throw Error('Abre una orden');if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)throw Error('Usa JPG, PNG o WebP de máximo 5 MB.');if(!position)throw Error('Captura la ubicación.');
 let path=task.id+'/'+kind+'/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);
 check(await db.storage.from('proyentel-evidencias').upload(path,file,{contentType:file.type,upsert:false}));
 let c=position.coords;await rpc('py_attach_evidence_v211',{p_task:task.id,p_kind:kind,p_path:path,p_lat:c.latitude,p_lon:c.longitude,p_accuracy:c.accuracy,p_note:note||'',p_timestamp_declared:declared});
}
function setupCanvas(){let canvas=$('signature'),ctx=canvas.getContext('2d'),down=false;signatureDirty=false;
 canvas.width=900;canvas.height=300;ctx.strokeStyle='#102e49';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';
 const point=e=>{let r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};
 canvas.onpointerdown=e=>{down=true;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));};
 canvas.onpointermove=e=>{if(!down)return;ctx.lineTo(...point(e));ctx.stroke();signatureDirty=true};
 canvas.onpointerup=canvas.onpointercancel=()=>{down=false};
 $('clearSign').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);signatureDirty=false};
}
const phases={antes:'Antes del servicio',proceso:'Durante el servicio',despues:'Después del servicio',firma:'Firma del cliente',novedad:'Novedad o daño'};
const requiredKinds=['antes','proceso','despues','firma'];
const allKinds=[...requiredKinds,'novedad'];
let currentEvidence=[];
function evidencePanel(){
 let count=requiredKinds.filter(k=>currentEvidence.some(e=>e.kind===k)).length;
 $('evidenceProgress').textContent='Evidencias obligatorias '+count+'/4';
 for(let kind of allKinds){
  let n=currentEvidence.filter(e=>e.kind===kind).length, el=$('count-'+kind);
  if(el){el.textContent=n?(kind==='firma'?'Guardada':n+' foto'+(n===1?'':'s')):(kind==='novedad'?'Opcional':'Pendiente');el.className='badge '+(n?'done':'')}
 }
 let list=$('evidenceList');list.replaceChildren();
 if(!currentEvidence.length){list.textContent='Aún no hay evidencias.';return}
 for(let kind of allKinds){
  for(let e of currentEvidence.filter(e=>e.kind===kind)){
   let p=document.createElement('div'),b=document.createElement('button'),meta=document.createElement('p');
   p.className='evidence-entry';meta.textContent=phases[kind]+' · '+date(e.created_at)+' · ± '+Math.round(e.accuracy)+' m'+(e.note?' · '+e.note:'');
   if(kind!=='firma'){let info=document.createElement('small');info.textContent=e.timestamp_declared?'Timestamp Camera declarado por el técnico':'Evidencia previa: sin declaración Timestamp';p.append(info)}
   b.textContent='Ver evidencia';b.onclick=()=>action(async()=>{let x=check(await db.storage.from('proyentel-evidencias').createSignedUrl(e.object_path,120)),a=document.createElement('a');a.href=x.signedUrl;a.target='_blank';a.rel='noopener';a.textContent=' Abrir imagen (2 min)';p.querySelector('a')?.remove();p.append(a)},b);p.prepend(meta);p.append(b);list.append(p)
  }
 }
}
async function refreshEvidence(id){
 let ev=check(await db.from('py_evidence').select('*').eq('task_id',id).order('created_at'));
 if(task?.id!==id)return;
 currentEvidence=ev;evidencePanel();
}
function photoForm(kind,desc){
 let novelty=kind==='novedad';
 return '<details class="photo-step" id="step-'+kind+'" '+(!novelty&&!currentEvidence.some(e=>e.kind===kind)?'open':'')+'><summary><span>'+phases[kind]+'</span><span class="badge" id="count-'+kind+'"></span></summary><p>'+desc+'</p><form id="photo-'+kind+'"><label>Foto de Timestamp Camera<input name="picture" type="file" accept="image/jpeg,image/png,image/webp" required></label><label>'+(novelty?'Describe el daño o novedad (obligatorio)':'Observación de la foto (opcional)')+'<textarea name="note" maxlength="300" '+(novelty?'required minlength="3"':'')+'></textarea></label><label class="check-label"><input name="stamp" type="checkbox" required> Confirmo que la foto fue tomada con Timestamp Camera durante este servicio y muestra la fecha, hora y ubicación.</label><button class="primary full">Subir foto y ubicación</button></form></details>';
}
function ratingMarkup(rating){
 return '<fieldset class="rating"><legend>Calificación del cliente (opcional)</legend><div class="stars" role="radiogroup" aria-label="Calificación de uno a cinco">'+[1,2,3,4,5].map(n=>'<label class="star" data-star="'+n+'"><input type="radio" name="rating" value="'+n+'" '+(Number(rating)===n?'checked':'')+' aria-label="'+n+' de 5 estrellas"><span aria-hidden="true">★</span></label>').join('')+'</div><p id="ratingText" role="status"></p><button type="button" id="clearRating" class="subtle">Dejar sin calificar</button></fieldset>';
}
function setupRating(){
 const radios=[...$('reportForm').querySelectorAll('input[name="rating"]')];
 const sync=()=>{let value=Number(radios.find(x=>x.checked)?.value||0);for(let x of radios)x.closest('label').classList.toggle('selected',Number(x.value)<=value);$('ratingText').textContent=value?value+' de 5 estrellas':'Sin calificar'};
 radios.forEach(x=>x.onchange=sync);$('clearRating').onclick=()=>{radios.forEach(x=>x.checked=false);sync()};sync();
}
async function open(id){
 let token=++epoch;let [t,ev]=await Promise.all([db.from('py_tasks').select('*').eq('id',id).single(),db.from('py_evidence').select('*').eq('task_id',id).order('created_at')]);
 let r=check(t),evidence=check(ev);if(token!==epoch||!user)return;task=r;currentEvidence=evidence;const badge=[...$('tasks').querySelectorAll('[data-task]')].find(b=>b.dataset.task===id)?.closest('article')?.querySelector('.badge');if(badge)badge.textContent=r.status;
 let active=r.status==='En curso'&&!!r.arrival_at,needsArrival=['Asignada','Corrección'].includes(r.status)||(r.status==='En curso'&&!r.arrival_at);
 $('detail').hidden=false;$('detail').innerHTML='<div class="row"><h2>'+esc(r.service)+'</h2><span class="badge">'+esc(r.status)+'</span></div><p><b>Cliente:</b> '+esc(r.customer_name)+'<br><b>Teléfono:</b> '+esc(r.customer_phone)+'<br><b>Dirección:</b> '+esc(r.address)+', '+esc(r.city)+'<br><b>Agenda:</b> '+esc(date(r.scheduled_at))+'<br><b>Valor autorizado:</b> '+esc(cash(r.approved_amount))+'</p><p>'+esc(r.description)+'</p>';
 if(r.review_note)$('detail').insertAdjacentHTML('beforeend','<p class="notice">'+esc(r.review_note)+'</p>');
 if(needsArrival)$('detail').insertAdjacentHTML('beforeend','<div class="arrival"><h3>1. Registrar llegada</h3><p>Cuando estés en la dirección del servicio, permite el acceso a la ubicación del celular para '+(r.status==='Corrección'?'retomar el trabajo':'iniciar el trabajo')+'.</p><p><small>Se guardará la hora del servidor y la ubicación reportada por el dispositivo. No se realiza seguimiento continuo.</small></p><button id="start" class="primary full">'+(r.status==='Corrección'?'Registrar ubicación y retomar corrección':'Enviar ubicación e iniciar')+'</button></div>');
 if(r.arrival_at)$('detail').insertAdjacentHTML('beforeend','<div class="arrival done-panel"><b>✓ Primera llegada registrada</b><p>'+esc(date(r.arrival_at))+' · Precisión aproximada ± '+esc(Math.round(r.arrival_accuracy))+' m</p></div>');
 $('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3 id="evidenceProgress"></h3><p><small>Registra únicamente evidencias del servicio con autorización del cliente. La ubicación es la que reporta el dispositivo en el momento del registro.</small></p><div id="evidenceList"></div></div>');
 if($('start'))$('start').onclick=()=>action(async()=>{show('Solicitando ubicación de llegada…');let p=await locate();let c=p.coords;await rpc('py_register_arrival',{p_task:id,p_lat:c.latitude,p_lon:c.longitude,p_accuracy:c.accuracy});await open(id);show('Llegada registrada. Ya puedes trabajar.',true)},$('start'));
 if(active){
 $('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3>2. Evidencias del servicio</h3><div class="notice"><b>Usa Timestamp Camera</b><p>Toma las fotos en esa aplicación con fecha, hora y ubicación visibles. Luego selecciónalas desde la galería. JPG, PNG o WebP, hasta 5 MB por foto. PROYENTEL revisará el sello visual; el sistema no certifica qué aplicación creó la imagen.</p></div>'+photoForm('antes','Fotografía el equipo y su estado antes de comenzar.')+photoForm('proceso','Fotografía la ejecución del mantenimiento o instalación.')+photoForm('despues','Fotografía el resultado final del trabajo.')+'</div><div class="divider"><h3>3. Novedades o daños</h3>'+photoForm('novedad','Si identificas tapas rotas, piezas faltantes, fallas u otros daños, registra una foto y explica qué encontraste. Puedes subir varias.')+'</div><div class="divider"><h3>4. Firma del cliente <span class="badge" id="count-firma"></span></h3><p>Presenta el trabajo terminado al cliente. El cliente firma directamente en la pantalla.</p><label class="check-label"><input type="checkbox" id="signConsent"> El cliente autoriza guardar su firma y la ubicación del servicio.</label><canvas id="signature" aria-label="Área para firma del cliente"></canvas><div class="row"><button id="clearSign">Limpiar firma</button><button class="primary" id="saveSign">Guardar firma y ubicación</button></div></div><div class="divider"><h3>5. Cerrar informe</h3><form id="reportForm"><label>Informe y observaciones del trabajo<textarea name="report" maxlength="3000" required>'+esc(r.report||'')+'</textarea></label><label>¿Encontraste novedades o daños?<select name="novelty" required><option value="">Selecciona una opción</option><option value="no" '+(r.has_novelty===false?'selected':'')+'>No, sin novedades</option><option value="yes" '+(r.has_novelty===true||evidence.some(e=>e.kind==='novedad')?'selected':'')+'>Sí, con novedades y fotos</option></select></label><label>Nombre de la persona que recibe<input name="client" maxlength="150" required value="'+esc(r.client_name||'')+'"></label>'+ratingMarkup(r.rating)+'<label class="check-label"><input type="checkbox" name="consent" required> El cliente autoriza el registro de su firma y confirma la conformidad del trabajo descrito.</label><p><small>El informe quedará en revisión. El pago solo se autoriza después de aprobarlo.</small></p><button class="primary full">Enviar a revisión</button><p id="formStatus" role="status"></p></form></div>');
 setupCanvas();setupRating();
 for(let kind of ['antes','proceso','despues','novedad']){
  let form=$('photo-'+kind);
  form.onsubmit=ev=>{ev.preventDefault();let f=new FormData(form);action(async()=>{
   if(!f.has('stamp'))throw Error('Confirma el uso de Timestamp Camera antes de subir.');
   if(kind==='novedad'&&String(f.get('note')||'').trim().length<3)throw Error('Describe la novedad.');
   show('Obteniendo ubicación…');let p=await locate();show('Subiendo evidencia…');await upload(kind,f.get('picture'),f.get('note'),p,true);
   form.reset();await refreshEvidence(id);if(kind==='novedad')$('reportForm').elements.novelty.value='yes';$('step-'+kind).open=false;
   let next=['antes','proceso','despues'].find(k=>!currentEvidence.some(e=>e.kind===k));if(next)$('step-'+next).open=true;
   show('Foto y ubicación registradas',true);
  },ev.submitter)};
 }
 $('saveSign').onclick=()=>action(async()=>{if(!$('signConsent').checked)throw Error('Solicita la autorización del cliente antes de guardar la firma.');if(!signatureDirty)throw Error('El cliente debe firmar en el espacio.');let blob=await new Promise(resolve=>$('signature').toBlob(resolve,'image/png'));let p=await locate();await upload('firma',blob,'Firma capturada en pantalla',p,false);await refreshEvidence(id);$('clearSign').click();$('signConsent').checked=false;show('Firma registrada',true)},$('saveSign'));
 $('reportForm').onsubmit=ev=>{ev.preventDefault();let f=new FormData(ev.target);action(async()=>{
  let missing=requiredKinds.filter(k=>!currentEvidence.some(e=>e.kind===k));if(missing.length)throw Error('Faltan evidencias: '+missing.map(k=>phases[k]).join(', '));
  const novelty=f.get('novelty')==='yes';if(!f.get('novelty'))throw Error('Declara si hubo novedades.');
  if(novelty!==currentEvidence.some(e=>e.kind==='novedad'))throw Error('La declaración de novedades debe coincidir con las fotos de novedades.');
  if(!confirm('¿Enviar el informe y cerrar el trabajo para revisión?'))return;
  await rpc('py_submit_task_v211',{p_task:id,p_report:f.get('report'),p_client:f.get('client'),p_consent:f.has('consent'),p_rating:f.get('rating')?Number(f.get('rating')):null,p_novelty:novelty});await open(id);show('✓ Informe enviado a revisión',true)
 },ev.submitter)};
 }else if(r.report)$('detail').insertAdjacentHTML('beforeend','<h3>Informe</h3><p>'+esc(r.report)+'</p><p>Calificación: '+esc(r.rating?('★'.repeat(r.rating)+'☆'.repeat(5-r.rating)+' · '+r.rating+'/5'):'Sin calificar')+'</p><p>Novedades: '+(r.has_novelty===null||r.has_novelty===undefined?'Sin declaración':r.has_novelty?'Sí':'No')+'</p>');
 evidencePanel();
 $('detail').scrollIntoView({behavior:'smooth'});
}
guard().catch(e=>show('No se pudo conectar: '+e.message));
