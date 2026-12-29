'use strict';
const $=id=>document.getElementById(id),db=supabase.createClient(PROY_CONFIG.url,PROY_CONFIG.key,{auth:{storageKey:"proyentel-field-auth"}}),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),check=r=>{if(r.error)throw r.error;return r.data},rpc=async(n,p)=>check(await db.rpc(n,p)),date=v=>new Date(v).toLocaleString('es-CO',{timeZone:'America/Bogota'}),cash=v=>Number(v).toLocaleString('es-CO',{style:'currency',currency:'COP'});
let eligibility=null,user=null,task=null,busy=false,epoch=0,signatureDirty=false,agendaBucket='active',agendaPage=0,agendaQuery='';
const tech=window.PY_TECH;
const show=(t,ok=false)=>{$('notice').textContent=t;$('notice').className=ok?'ok':'';if($('formStatus')){$('formStatus').textContent=t;$('formStatus').className=ok?'status-ok':'status-text'};if($('toast')&&!$('detail').hidden){$('toast').textContent=t;$('toast').className=ok?'toast ok':'toast';$('toast').hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>{$('toast').hidden=true},6500)}};
const action=async(fn,b)=>{if(busy)return;busy=true;if(b)b.disabled=true;try{await fn()}catch(e){show('No completado: '+e.message)}finally{busy=false;if(b)b.disabled=false}};
async function guard(){
 const session=check(await db.auth.getSession()).session;user=null;task=null;eligibility=null;epoch++;agendaBucket='active';agendaPage=0;agendaQuery='';$('taskQuery').value='';$('detail').hidden=$('agenda').hidden=$('cfField').hidden=$('sstField').hidden=true;$('sstField').dataset.py22='';$('sstField').replaceChildren();$('cfField').dataset.cfGeneration='';$('cfField').replaceChildren();$('detail').replaceChildren();$('tasks').replaceChildren();$('login').hidden=!!session;
 if(!session){show('Inicia sesión para ver las órdenes asignadas.');return}
 if(await rpc('py_role',{})!=='contratista'){await db.auth.signOut();$('login').hidden=false;show('Perfil sin acceso técnico. Solicita habilitación a PROYENTEL.');return}
 user=session.user;let p=check(await db.from('py_staff').select('display_name').eq('id',user.id).single());$('profile').textContent=p.display_name;$('agenda').hidden=false;show('Conectado',true);await db.rpc('py_log_session',{p_action:'Entrada al panel'});await agenda();
}
async function agenda(){
 let t=++epoch;task=null;$('sstField').hidden=true;$('sstField').dataset.py22='';$('sstField').replaceChildren();$('cfField').hidden=true;$('cfField').dataset.cfGeneration='';$('cfField').replaceChildren();$('agenda').hidden=false;$('detail').hidden=true;$('detail').replaceChildren();
 const [result,c]=await Promise.all([rpc('py_list_tasks_v212',{p_bucket:agendaBucket,p_search:agendaQuery,p_page:agendaPage}),rpc('py_cf_compliance',{p_owner:user.id}).catch(()=>null)]);if(t!==epoch||!user)return;
 eligibility=c;const box=$('cfEligibility');box.textContent=c?(c.eligible?'Habilitado'+(c.attention?' · revisa los próximos vencimientos':' para recibir trabajos'):'Bloqueado para nuevas órdenes y visitas · renueva tus soportes en Mi expediente.'):'No se pudo consultar la habilitación. Actualiza antes de iniciar trabajos.';box.className=c?.eligible?'status-ok':'status-text';
 let rows=result.rows||[],total=Number(result.total||0);if(agendaPage>0&&!rows.length){agendaPage=Math.max(0,Math.ceil(total/25)-1);return agenda()}
 $('taskTabs').innerHTML=tech.buckets.map(([k,label])=>'<button type="button" data-bucket="'+k+'" aria-pressed="'+(k===agendaBucket)+'" class="'+(k===agendaBucket?'selected':'')+'">'+label+'</button>').join('');
 $('taskTabs').onclick=e=>{if(e.target.dataset.bucket)action(async()=>{agendaBucket=e.target.dataset.bucket;agendaPage=0;await agenda()},e.target)};
 $('tasks').innerHTML=rows.length?rows.map(r=>'<article class="task"><span class="badge '+(r.status==='Pago registrado'?'done':'')+'">'+esc(r.status)+'</span><h3>'+esc(r.service)+'</h3><p>'+esc(date(r.scheduled_at))+' · '+esc(r.city)+'</p><small>'+esc(r.customer_name)+' · '+(r.status==='Pago registrado'?(r.paid_net==null?'Honorarios históricos: ':'Neto pagado: '):'Mano de obra acordada: ')+esc(cash(r.status==='Pago registrado'&&r.paid_net!=null?r.paid_net:r.approved_amount))+'</small><p><button data-task="'+esc(r.id)+'" class="full">Ver orden</button></p></article>').join(''):'<p>No hay órdenes en esta categoría.</p>';
 $('tasks').onclick=e=>{let r=rows.find(r=>r.id===e.target.dataset.task);if(r)action(()=>open(r.id),e.target)};
 $('taskPager').innerHTML='<button id="taskPrev" '+(agendaPage===0?'disabled':'')+'>Anterior</button><small>Página '+(agendaPage+1)+' de '+Math.max(1,Math.ceil(total/25))+' · '+total+' órdenes</small><button id="taskNext" '+((agendaPage+1)*25>=total?'disabled':'')+'>Siguiente</button>';
 $('taskPrev').onclick=()=>action(async()=>{agendaPage--;await agenda()},$('taskPrev'));$('taskNext').onclick=()=>action(async()=>{agendaPage++;await agenda()},$('taskNext'));
}
$('taskSearch').onsubmit=e=>{e.preventDefault();action(async()=>{agendaQuery=$('taskQuery').value.trim();agendaPage=0;await agenda()},e.submitter)};
async function moveAfter(id,status){agendaBucket=tech.bucketFor(status);agendaPage=0;agendaQuery='';$('taskQuery').value='';await agenda();await open(id)}
$('loginForm').onsubmit=e=>{e.preventDefault();action(async()=>{let fd=new FormData(e.target);check(await db.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')}));e.target.reset();await guard()},e.submitter)};
$('openCf').onclick=()=>action(async()=>{if(!user)return;epoch++;task=null;$('agenda').hidden=$('detail').hidden=true;$('detail').replaceChildren();$('cfField').hidden=false;await window.PY_CF.mount({root:$('cfField'),db,owner:user.id,onClose:()=>action(agenda)});},$('openCf'));
$('openSST').onclick=()=>action(async()=>{if(!user)return;epoch++;task=null;$('agenda').hidden=$('detail').hidden=$('cfField').hidden=true;$('detail').replaceChildren();$('sstField').hidden=false;await window.PY22.mountSST({root:$('sstField'),db,owner:user.id,onClose:()=>action(agenda)});},$('openSST'));
$('refresh').onclick=()=>action(agenda,$('refresh'));$('logout').onclick=()=>action(async()=>{await db.rpc('py_log_session',{p_action:'Salida del panel'});check(await db.auth.signOut());await guard()},$('logout'));
function locate(){return new Promise((resolve,reject)=>{if(!navigator.geolocation)return reject(Error('El dispositivo no permite geolocalización'));navigator.geolocation.getCurrentPosition(resolve,e=>reject(Error('Activa permiso de ubicación y GPS: '+e.message)),{enableHighAccuracy:true,timeout:20000,maximumAge:0})})}
async function upload(kind,file,note,position,declared=false,ref=null){
 if(!task||!user)throw Error('Abre una orden');if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)throw Error('Usa JPG, PNG o WebP de máximo 5 MB.');if(!position)throw Error('Captura la ubicación.');
 let path=task.id+'/'+kind+'/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);
 check(await db.storage.from('proyentel-evidencias').upload(path,file,{contentType:file.type,upsert:false}));
 let c=position.coords;await rpc('py_attach_evidence_v212',{p_task:task.id,p_kind:kind,p_path:path,p_lat:c.latitude,p_lon:c.longitude,p_accuracy:c.accuracy,p_note:note||'',p_timestamp_declared:declared,p_element_ref:ref});
}
function setupCanvas(){let canvas=$('signature'),ctx=canvas.getContext('2d'),down=false;signatureDirty=false;
 canvas.width=900;canvas.height=300;ctx.strokeStyle='#102e49';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';
 const point=e=>{let r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};
 canvas.onpointerdown=e=>{down=true;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));};
 canvas.onpointermove=e=>{if(!down)return;ctx.lineTo(...point(e));ctx.stroke();signatureDirty=true};
 canvas.onpointerup=canvas.onpointercancel=()=>{down=false};
 $('clearSign').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);signatureDirty=false};
}
const satisfaction='Recibo a satisfacción la entrega del servicio prestado por el técnico.';
let currentEvidence=[],currentCorrections=[];
async function allEvidence(id){
 let result=[];for(let i=0;;i+=200){let rows=check(await db.from('py_evidence').select('*').eq('task_id',id).order('created_at').order('id').range(i,i+199));result.push(...rows);if(rows.length<200)return result}
}
const special={firma:'Firma del cliente',novedad:'Novedad o daño',correccion:'Evidencia de corrección'};
function evidencePanel(){
 let correcting=task.status==='Corrección',pending=currentCorrections.find(c=>!c.responded_at),stages=tech.plan(task),done=stages.filter(s=>tech.count(s,currentEvidence)>=s.minimum).length+(currentEvidence.some(e=>e.kind==='firma')?1:0),total=stages.length+1;
 $('evidenceProgress').textContent=correcting?'Evidencias de la corrección solicitada':'Etapas obligatorias y firma '+done+'/'+total;
 for(let s of stages){let el=$('count-'+s.kind),n=tech.count(s,currentEvidence);if(el){el.textContent=n+'/'+s.minimum+(s.reference_required?' elementos':' fotos');el.className='badge '+(n>=s.minimum?'done':'')}}
 for(let k of ['firma','novedad','correccion']){let el=$('count-'+k),n=currentEvidence.filter(e=>e.kind===k&&(k!=='correccion'||e.correction_id===pending?.id)).length;if(el){el.textContent=n?(k==='firma'?'Guardada':n+' foto(s)'):k==='firma'?'Pendiente':'Sin fotos';el.className='badge '+(n?'done':'')}}
 let list=$('evidenceList');list.replaceChildren();let visible=correcting?currentEvidence.filter(e=>e.kind==='correccion'&&e.correction_id===pending?.id):currentEvidence;
 if(!visible.length){list.textContent='Aún no hay evidencias en esta sección.';return}
 for(let e of visible){
  let p=document.createElement('div'),b=document.createElement('button'),meta=document.createElement('p');p.className='evidence-entry';
  meta.textContent=(stages.find(s=>s.kind===e.kind)?.label||special[e.kind]||e.kind)+(e.element_ref?' · '+e.element_ref:'')+' · '+date(e.created_at)+' · ± '+Math.round(e.accuracy)+' m'+(e.note?' · '+e.note:'');
  if(e.kind!=='firma'){let info=document.createElement('small');info.textContent=e.timestamp_declared?'Timestamp Camera declarado por el técnico':'Evidencia previa: sin declaración Timestamp';p.append(info)}
  b.textContent='Ver evidencia';b.onclick=()=>action(async()=>{let x=check(await db.storage.from('proyentel-evidencias').createSignedUrl(e.object_path,120)),a=document.createElement('a');a.href=x.signedUrl;a.target='_blank';a.rel='noopener';a.textContent=' Abrir imagen (2 min)';p.querySelector('a')?.remove();p.append(a)},b);p.prepend(meta);p.append(b);list.append(p)
 }
}
async function refreshEvidence(id){let ev=await allEvidence(id);if(task?.id!==id)return;currentEvidence=ev;evidencePanel()}
function photoForm(s){
 let kind=s.kind,requiredNote=['novedad','correccion'].includes(kind),isStage=Number(s.minimum)>0;
 return '<details class="photo-step" id="step-'+kind+'" '+((isStage&&tech.count(s,currentEvidence)<s.minimum)||kind==='correccion'?'open':'')+'><summary><span>'+esc(s.label)+'</span><span class="badge" id="count-'+kind+'"></span></summary><p>'+esc(s.instructions)+'</p>'+ (isStage?'<p><small>Mínimo: '+s.minimum+(s.reference_required?' elementos distintos, identifica cada uno.':' fotos.')+'</small></p>':'')+'<form id="photo-'+kind+'">'+(s.reference_required?'<label>Identificación del elemento / poste y abscisa / código<input name="ref" maxlength="120" required placeholder="Ej. poste 12 · abscisa 0+250"></label>':'')+'<label>Foto de Timestamp Camera<input name="picture" type="file" accept="image/jpeg,image/png,image/webp" required></label><label>'+(requiredNote?'Describe la novedad o corrección (obligatorio)':'Observación de la foto (opcional)')+'<textarea name="note" maxlength="300" '+(requiredNote?'required minlength="3"':'')+'></textarea></label><label class="check-label"><input name="stamp" type="checkbox" required> Confirmo que la foto fue tomada con Timestamp Camera durante este servicio y muestra fecha, hora y ubicación.</label><button class="primary full">Subir foto y ubicación</button></form></details>';
}
function bindPhoto(s,id){
 let kind=s.kind,form=$('photo-'+kind);form.onsubmit=ev=>{ev.preventDefault();let f=new FormData(form);action(async()=>{
  if(!f.has('stamp'))throw Error('Confirma el uso de Timestamp Camera.');if(s.reference_required&&!String(f.get('ref')||'').trim())throw Error('Identifica el elemento.');
  if(['novedad','correccion'].includes(kind)&&String(f.get('note')||'').trim().length<3)throw Error('Describe la evidencia.');
  show('Obteniendo ubicación…');let p=await locate();show('Subiendo evidencia…');await upload(kind,f.get('picture'),f.get('note'),p,true,String(f.get('ref')||'').trim()||null);form.reset();await refreshEvidence(id);
  if(kind==='novedad'&&$('reportForm'))$('reportForm').elements.novelty.value='yes';
  if(s.minimum&&tech.count(s,currentEvidence)>=s.minimum)$('step-'+kind).open=false;
  show('Foto y ubicación registradas',true)
 },ev.submitter)};
}
function signatureSaved(){if($('signatureSection'))$('signatureSection').innerHTML='<h3>4. Firma del cliente</h3><p class="arrival done-panel">✓ Firma original guardada. No se requiere otra firma.</p>'}
function ratingMarkup(rating){
 return '<fieldset class="rating"><legend>Calificación del cliente (opcional)</legend><div class="stars" role="radiogroup" aria-label="Calificación de uno a cinco">'+[1,2,3,4,5].map(n=>'<label class="star" data-star="'+n+'"><input type="radio" name="rating" value="'+n+'" '+(Number(rating)===n?'checked':'')+' aria-label="'+n+' de 5 estrellas"><span aria-hidden="true">★</span></label>').join('')+'</div><p id="ratingText" role="status"></p><button type="button" id="clearRating" class="subtle">Dejar sin calificar</button></fieldset>';
}
function setupRating(){
 const radios=[...$('reportForm').querySelectorAll('input[name="rating"]')];
 const sync=()=>{let value=Number(radios.find(x=>x.checked)?.value||0);for(let x of radios)x.closest('label').classList.toggle('selected',Number(x.value)<=value);$('ratingText').textContent=value?value+' de 5 estrellas':'Sin calificar'};
 radios.forEach(x=>x.onchange=sync);$('clearRating').onclick=()=>{radios.forEach(x=>x.checked=false);sync()};sync();
}
async function open(id){
 let token=++epoch;let [t,evidence,co]=await Promise.all([db.rpc('py_get_my_task_v213',{p_task:id}),allEvidence(id),db.from('py_task_corrections').select('*').eq('task_id',id).order('requested_at')]);
 let r=check(t);if(token!==epoch||!user)return;task=r;currentEvidence=evidence;currentCorrections=check(co);const badge=[...$('tasks').querySelectorAll('[data-task]')].find(b=>b.dataset.task===id)?.closest('article')?.querySelector('.badge');if(badge)badge.textContent=r.status;
 let active=r.status==='En curso'&&!!r.arrival_at&&!r.report,needsArrival=r.status==='Asignada'||(r.status==='En curso'&&!r.arrival_at);
 $('detail').hidden=false;$('detail').innerHTML='<div class="row"><h2>'+esc(r.service)+'</h2><span class="badge">'+esc(r.status)+'</span></div><p><b>Cliente:</b> '+esc(r.customer_name)+'<br><b>Teléfono:</b> '+esc(r.customer_phone)+'<br><b>Dirección:</b> '+esc(r.address)+', '+esc(r.city)+'<br><b>Agenda:</b> '+esc(date(r.scheduled_at))+'<br><b>'+(r.status==='Pago registrado'?(r.paid_net==null?'Honorarios históricos (neto no verificado)':'Neto pagado por tu mano de obra'):'Valor acordado de tu mano de obra')+':</b> '+esc(cash(r.status==='Pago registrado'&&r.paid_net!=null?r.paid_net:r.approved_amount))+'</p><p>'+esc(r.description)+'</p>';
 if(r.status==='En revisión'&&r.technical_review_at)$('detail').insertAdjacentHTML('beforeend','<p class="notice">Revisión técnica registrada. Pendiente de aval de Gerencia.</p>');
 if(r.review_note&&r.status!=='Corrección')$('detail').insertAdjacentHTML('beforeend','<p class="notice">'+esc(r.review_note)+'</p>');
 if(!eligibility?.eligible&&['Asignada','En curso','Corrección'].includes(r.status))$('detail').insertAdjacentHTML('beforeend','<p class="notice">Habilitación no vigente: no inicies ni realices nuevas visitas. Conserva las evidencias de trabajos ya realizados y renueva los soportes en Mi expediente.</p>');
 if(r.sst_required&&needsArrival)$('detail').insertAdjacentHTML('beforeend','<div class="py22-panel"><h3>Antes de iniciar · SST</h3><p>Riesgo: '+esc(window.PY22.risks[r.sst_risk]||r.sst_risk)+'</p><p>Plan/permiso de referencia: '+esc(r.sst_plan)+'</p><p>No inicies si hay condiciones inseguras, falta un permiso aplicable, controles, EPP o autorización del responsable SST.</p><label><input id="sstAck" type="checkbox" style="width:auto"> Confirmo que revisé las condiciones, el análisis de riesgos, los EPP y los permisos aplicables para esta visita; si no son seguros, detengo el trabajo.</label></div>');
 if(needsArrival&&eligibility?.eligible)$('detail').insertAdjacentHTML('beforeend','<div class="arrival"><h3>1. Registrar llegada</h3><p>Cuando estés en la dirección del servicio, permite el acceso a la ubicación del celular para '+(r.status==='Corrección'?'retomar el trabajo':'iniciar el trabajo')+'.</p><p><small>Se guardará la hora del servidor y la ubicación reportada por el dispositivo. No se realiza seguimiento continuo.</small></p><button id="start" class="primary full">'+(r.status==='Corrección'?'Registrar ubicación y retomar corrección':'Enviar ubicación e iniciar')+'</button></div>');
 if(r.arrival_at)$('detail').insertAdjacentHTML('beforeend','<div class="arrival done-panel"><b>✓ Primera llegada registrada</b><p>'+esc(date(r.arrival_at))+' · Precisión aproximada ± '+esc(Math.round(r.arrival_accuracy))+' m</p></div>');
 $('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3 id="evidenceProgress"></h3><p><small>Registra únicamente evidencias del servicio con autorización del cliente. La ubicación es la que reporta el dispositivo en el momento del registro.</small></p><div id="evidenceList"></div></div>');
 if($('start'))$('start').onclick=()=>action(async()=>{if(r.sst_required){if(!$('sstAck')?.checked)throw Error('Revisa y confirma las condiciones SST. No inicies si hay condiciones inseguras.');await rpc('py22_sst_ack',{p_task:id})}show('Solicitando ubicación de llegada…');let p=await locate();let c=p.coords;await rpc('py_register_arrival',{p_task:id,p_lat:c.latitude,p_lon:c.longitude,p_accuracy:c.accuracy});await open(id);show('Llegada registrada. Ya puedes trabajar.',true)},$('start'));
 if(r.status==='Corrección'){
  let c=currentCorrections.find(x=>!x.responded_at);
  if(!c)throw Error('No se encontró la solicitud de corrección. Contacta a PROYENTEL.');
  let s={kind:'correccion',label:'Adjuntar evidencia de corrección',instructions:c.require_photo?'El revisor exige una foto.':'Adjunta fotos si ayudan a explicar la corrección.'};
  $('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3>Corrección solicitada</h3><p class="notice">'+esc(c.request_note)+'</p><p>La firma, la calificación y el informe original se conservan. Este envío solo responde a la revisión.</p>'+photoForm(s)+'<form id="correctionForm"><label>Respuesta a la corrección<textarea name="response" minlength="5" maxlength="3000" required></textarea></label><button class="primary full">Enviar corrección a revisión</button><p id="formStatus" role="status"></p></form></div>');
  bindPhoto(s,id);$('correctionForm').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);action(async()=>{if(c.require_photo&&!currentEvidence.some(e=>e.kind==='correccion'&&e.correction_id===c.id))throw Error('Falta la foto de corrección solicitada.');await rpc('py_submit_correction_v212',{p_task:id,p_response:f.get('response')});await moveAfter(id,'En revisión');show('Corrección enviada. Firma original conservada.',true)},e.submitter)};
 }else if(active){
 $('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3>2. Evidencias del servicio</h3><div class="notice"><b>Usa Timestamp Camera</b><p>Toma las fotos en esa aplicación con fecha, hora y ubicación visibles. Luego selecciónalas desde la galería. JPG, PNG o WebP, hasta 5 MB por foto. PROYENTEL revisará el sello visual; el sistema no certifica qué aplicación creó la imagen.</p></div>'+tech.plan(r).map(photoForm).join('')+'</div><div class="divider"><h3>3. Novedades o daños</h3>'+photoForm({kind:'novedad',label:'Novedad o daño',instructions:'Registra daños, fallas, problemas u otras novedades. Puedes subir varias fotos.'})+'</div><div class="divider" id="signatureSection"><h3>4. Firma del cliente <span class="badge" id="count-firma"></span></h3><p>Presenta el trabajo terminado al cliente. El cliente firma directamente en la pantalla.</p><label class="check-label"><input type="checkbox" id="signConsent"> '+satisfaction+' Autorizo el registro de mi firma y la ubicación del servicio.</label><canvas id="signature" aria-label="Área para firma del cliente"></canvas><div class="row"><button id="clearSign">Limpiar firma</button><button class="primary" id="saveSign">Guardar firma y ubicación</button></div></div><div class="divider"><h3>5. Cerrar informe</h3><form id="reportForm"><label>Informe y observaciones del trabajo<textarea name="report" maxlength="3000" required>'+esc(r.report||'')+'</textarea></label><label>¿Encontraste novedades o daños?<select name="novelty" required><option value="">Selecciona una opción</option><option value="no" '+(r.has_novelty===false?'selected':'')+'>No, sin novedades</option><option value="yes" '+(r.has_novelty===true||evidence.some(e=>e.kind==='novedad')?'selected':'')+'>Sí, con novedades y fotos</option></select></label><label>Nombre de la persona que recibe<input name="client" maxlength="150" required value="'+esc(r.client_name||'')+'"></label>'+ratingMarkup(r.rating)+'<label class="check-label"><input type="checkbox" name="consent" required> '+satisfaction+'</label><p><small>El informe quedará en revisión. El pago solo se autoriza después de aprobarlo.</small></p><button class="primary full">Enviar a revisión</button><p id="formStatus" role="status"></p></form></div>');
 setupRating();
 for(let stage of [...tech.plan(r),{kind:'novedad'}])bindPhoto(stage,id);
 if(evidence.some(e=>e.kind==='firma'))signatureSaved();else{
  setupCanvas();
  $('saveSign').onclick=()=>action(async()=>{
   if(!tech.plan(r).every(s=>tech.count(s,currentEvidence)>=s.minimum))throw Error('Completa las evidencias de las etapas antes de solicitar la firma.');
   if(!$('signConsent').checked)throw Error('Solicita la confirmación y autorización del cliente.');if(!signatureDirty)throw Error('El cliente debe firmar en el espacio.');
   let blob=await new Promise(resolve=>$('signature').toBlob(resolve,'image/png')),p=await locate();
   await upload('firma',blob,satisfaction+' Autorización de registro de firma y ubicación.',p,false);await refreshEvidence(id);signatureSaved();show('Firma registrada',true)
  },$('saveSign'));
 }
 $('reportForm').onsubmit=ev=>{ev.preventDefault();let f=new FormData(ev.target);action(async()=>{
  if(!tech.complete(r,currentEvidence))throw Error('Completa las cantidades exigidas en cada etapa y la firma.');
  const novelty=f.get('novelty')==='yes';if(!f.get('novelty'))throw Error('Declara si hubo novedades.');
  if(novelty!==currentEvidence.some(e=>e.kind==='novedad'))throw Error('La declaración de novedades debe coincidir con las fotos de novedades.');
  if(!confirm('¿Enviar el informe y cerrar el trabajo para revisión?'))return;
  await rpc('py_submit_task_v212',{p_task:id,p_report:f.get('report'),p_client:f.get('client'),p_consent:f.has('consent'),p_rating:f.get('rating')?Number(f.get('rating')):null,p_novelty:novelty});await moveAfter(id,'En revisión');show('✓ Informe enviado a revisión',true)
 },ev.submitter)};
 }else if(r.report)$('detail').insertAdjacentHTML('beforeend','<h3>Informe</h3><p>'+esc(r.report)+'</p><p>Calificación: '+esc(r.rating?('★'.repeat(r.rating)+'☆'.repeat(5-r.rating)+' · '+r.rating+'/5'):'Sin calificar')+'</p><p>Novedades: '+(r.has_novelty===null||r.has_novelty===undefined?'Sin declaración':r.has_novelty?'Sí':'No')+'</p>');
 if(r.status!=='Corrección'&&currentCorrections.length){$('detail').insertAdjacentHTML('beforeend','<div class="divider"><h3>Historial de correcciones</h3>'+currentCorrections.map(c=>'<p><b>Solicitud:</b> '+esc(c.request_note)+'<br><b>Respuesta:</b> '+esc(c.response||'Pendiente')+'</p>').join('')+'</div>')}
 if(r.status==='Pago registrado'&&r.payment_reference)$('detail').insertAdjacentHTML('beforeend','<p><b>Referencia del pago:</b> '+esc(r.payment_reference)+'</p>');
 evidencePanel();
 $('detail').scrollIntoView({behavior:'smooth'});
}
guard().catch(e=>show('No se pudo conectar: '+e.message));
