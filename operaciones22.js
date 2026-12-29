'use strict';
window.PY22=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const check=r=>{if(r.error)throw r.error;return r.data},rpc=(db,n,p={})=>db.rpc(n,p).then(check);
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const day=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')};
 const daysLeft=d=>d?Math.round((Date.parse(d.slice(0,10))-Date.parse(day()))/864e5):null;
 const cash=v=>Number(v||0).toLocaleString('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
 const opts=a=>a.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(v)+'">'+esc(l)+'</option>'}).join('');
 const inp=(name,label,type='text',attrs='required')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+attrs+'></label>';
 const select=(name,label,options,placeholder=false)=>'<label>'+esc(label)+'<select name="'+name+'" required>'+(placeholder?'<option value="">Selecciona…</option>':'')+opts(options)+'</select></label>';
 const area=(name,label,attrs='required maxlength="1000"')=>'<label>'+esc(label)+'<textarea name="'+name+'" '+attrs+'></textarea></label>';
 const form=(id,title,fields,button)=>'<form id="'+id+'" class="py22-panel"><h3>'+esc(title)+'</h3><div class="py22-grid">'+fields+'</div><button class="primary" type="submit">'+esc(button)+'</button></form>';
 const table=(headers,rows)=>'<div class="py22-scroll"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const status=(d)=>{const n=daysLeft(d);return n===null?'Sin fecha':n<0?'Vencido ('+(-n)+' d)':n===0?'Vence hoy':n<=30?'Por vencer ('+n+' d)':'Vigente'};
 const head=(title,desc)=>'<div class="py22-head"><div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div><button data-py22-refresh type="button">Actualizar</button></div><p role="status" class="py22-status"></p>';
 const val=(f,n)=>String(new FormData(f).get(n)||'').trim();
 const labels={induccion:'Inducción SST',epp:'Entrega / inspección EPP',alturas:'Formación / reentrenamiento alturas',electrico:'Competencia para riesgo eléctrico',concepto_medico:'Concepto ocupacional (sin historia clínica)',otro:'Otro soporte SST'};
 const risks={general:'General (sin alturas ni riesgo eléctrico)',alturas:'Trabajo en alturas',electrico:'Riesgo eléctrico',mixto:'Alturas y riesgo eléctrico'};
 const limits='required type="checkbox"';
 const group=(title,html)=>'<div class="py22-panel"><h3>'+esc(title)+'</h3>'+html+'</div>';
 const msg=(root,s,ok=false)=>{const el=root.querySelector('.py22-status');if(el){el.textContent=s;el.dataset.ok=ok?'yes':'no'}};
 function bind(root,id,fn){const el=root.querySelector('#'+id);if(!el)return;el.onsubmit=async e=>{e.preventDefault();if(el.dataset.busy)return;el.dataset.busy='1';const b=e.submitter;if(b)b.disabled=true;msg(root,'Procesando…');try{await fn(el)}catch(err){msg(root,err.message||String(err))}finally{delete el.dataset.busy;if(b)b.disabled=false}}}
 function click(root,id,fn){const el=root.querySelector('#'+id);if(el)el.onclick=async()=>{if(el.disabled)return;el.disabled=true;try{await fn()}catch(err){msg(root,err.message||String(err))}finally{el.disabled=false}}}
 function stable(root,html,refresh){if(!root.isConnected||root.hidden)return false;root.innerHTML=html;root.querySelector('[data-py22-refresh]')?.addEventListener('click',refresh);return true}
 const requirementText='Valida con el responsable SST. Las fechas son de próxima revisión o vencimiento comprobado; la plataforma no certifica competencia ni sustituye permisos, procedimientos o controles de campo.';
 async function mountSST({root,db,owner=null,admin=false,onClose,people=null}) {
  const generation=crypto.randomUUID();root.dataset.py22=generation;
  const alerts=admin?await rpc(db,'py22_sst_alerts'):[], validPeople=admin?(people||await rpc(db,'py_cf_people')):null;
  if(!owner && admin && validPeople?.length)owner=validPeople[0].id;
  const docs=owner?await rpc(db,'py22_sst_list',{p_owner:owner}):[];
  if(root.dataset.py22!==generation||root.hidden||!root.isConnected||root.closest('[hidden]'))return;
  const refresh=()=>mountSST({root,db,owner,admin,onClose,people:validPeople}).catch(e=>msg(root,e.message));
  const summary=admin?group('Alertas SST · próximos 30 días',table(['Contratista','Requisitos generales pendientes','Soportes por revisar o vencer'],alerts.map(a=>[a.name,a.missing.map(k=>labels[k]).join(', ')||'Al día',a.alerts.map(x=>(labels[x.kind]||x.kind)+' · '+(x.state==='Pendiente'?'Pendiente':status(x.until))).join('; ')||'Sin alertas']))):'';
  let html=head('Seguridad y salud en el trabajo',requirementText)+(onClose?'<button type="button" id="py22Back">Volver a mi agenda</button>':'')+summary;
  if(admin)html+=group('Contratista','<label>Selecciona el expediente<select id="py22Owner">'+opts(validPeople.map(p=>[p.id,p.name]))+'</select></label>');
  if(!owner){stable(root,html+'<p>No hay contratistas.</p>',refresh);return}
  html+=group('Requisitos según riesgo','<p>Para cualquier trabajo: inducción y EPP. Para alturas y riesgo eléctrico: soportes específicos y concepto ocupacional, según evaluación del responsable SST. No cargues diagnósticos ni historia clínica.</p>');
  html+=form('py22Upload','Cargar soporte',select('kind','Tipo de soporte',Object.entries(labels),true)+inp('ref','Referencia / entidad emisora','text','required maxlength="180"')+inp('date','Fecha del documento','date','required max="'+day()+'" value="'+day()+'"')+inp('file','Archivo PDF, JPG o PNG (máx. 10 MB)','file','required accept=".pdf,.jpg,.jpeg,.png"')+'<label><input style="width:auto" name="consent" '+limits+'> Confirmo autenticidad y autorización para tratar estos datos. No incluye historia clínica.</label>','Cargar para revisión');
  html+='<h3>Documentos registrados ('+docs.length+')</h3>'+docs.map((d,i)=>'<article class="py22-panel"><h4>'+esc(labels[d.kind]||d.kind)+' · '+esc(d.status==='Validado'?status(d.valid_until):d.status)+'</h4><p>'+esc(d.reference)+' · '+esc(d.document_date)+(d.valid_until?' · Revisión/vencimiento '+esc(d.valid_until):'')+'</p>'+(d.review_note?'<p>'+esc(d.review_note)+'</p>':'')+'<button data-doc="'+i+'" type="button">Descargar soporte privado</button>'+((admin&&d.status!=='Observado')?form('review'+i,'Resultado de revisión',select('state','Estado',d.status==='Validado'?['Observado']:['Validado','Observado'])+inp('until','Fecha de revisión / vencimiento','date','')+area('note','Fundamento (no incluir datos clínicos)'),'Guardar revisión'):'')+'</article>').join('');
  if(!stable(root,html,refresh))return;
  if(onClose)click(root,'py22Back',onClose);
  if(admin){const s=root.querySelector('#py22Owner');s.value=owner;s.onchange=()=>mountSST({root,db,owner:s.value,admin,onClose,people:validPeople}).catch(e=>msg(root,e.message))}
  bind(root,'py22Upload',async f=>{
   const file=f.elements.file.files[0],ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'}[file?.type];
   if(!file||!ext||file.size>10485760||file.size<8)throw Error('Archivo inválido. Usa PDF, JPG o PNG, máximo 10 MB.');
   const b=new Uint8Array(await file.slice(0,8).arrayBuffer());
   if(!((ext==='pdf'&&[37,80,68,70,45].every((x,i)=>b[i]===x))||(ext==='jpg'&&b[0]===255&&b[1]===216&&b[2]===255)||(ext==='png'&&[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x))))throw Error('Contenido de archivo no válido');
   const path=owner+'/'+crypto.randomUUID()+'.'+ext;
   check(await db.storage.from('proyentel-sst').upload(path,file,{contentType:file.type,upsert:false}));
   await rpc(db,'py22_sst_register',{p_owner:owner,p_kind:val(f,'kind'),p_path:path,p_reference:val(f,'ref'),p_date:val(f,'date')});await refresh();
  });
  root.querySelectorAll('[data-doc]').forEach(button=>button.onclick=async()=>{try{const d=docs[Number(button.dataset.doc)];const blob=check(await db.storage.from('proyentel-sst').download(d.object_path));const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=d.object_path.split('/').pop();a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){msg(root,e.message)}});
  docs.forEach((d,i)=>bind(root,'review'+i,async f=>{await rpc(db,'py22_sst_review',{p_id:d.id,p_status:val(f,'state'),p_until:val(f,'until')||null,p_note:val(f,'note')});await refresh()}));
 }
 function csv(name,headers,rows){const cell=x=>{const s=String(x??'');return '"'+(/^[=+\-@\t\r\n]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"'};const blob=new Blob(['\ufeff'+[headers,...rows].map(r=>r.map(cell).join(';')).join('\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const agendaHeaders=['Obligación','Área','Responsable','Vencimiento','Periodicidad','Estado','Soporte'];
 const agendaRows=rows=>rows.map(a=>[a.title,a.area,a.responsible,a.due_date,a.recurrence,a.status==='Completada'?a.status:status(a.due_date),a.proof||'']);
 async function mountAgenda(root,db,refresh){
  const rows=await rpc(db,'py22_list',{p_module:'agenda'});const dispatch=await rpc(db,'py22_dispatch_status').catch(()=>null);const pending=rows.filter(a=>a.status==='Pendiente'),due=pending.filter(a=>daysLeft(a.due_date)<=30);
  const summary=due.length?due.map(a=>a.due_date+' · '+a.title+' · '+a.responsible).join('\n'):'Sin vencimientos próximos.';
  let html=head('Agenda empresarial','Fechas registradas y confirmadas por los responsables. Alertas al abrir o actualizar el panel; sin envío externo automático todavía.');
  if(dispatch!==null)html+=group('Envíos externos · historial opcional',dispatch.length?table(['Fecha','Canal','Estado'],dispatch.map(d=>[d.day,d.channel,d.status])):'<p>Sin intentos registrados. Requiere instalación de la función y configuración de correo/WhatsApp.</p>');
  html+=group('Vencimientos próximos (30 días)',(due.length?table(agendaHeaders,agendaRows(due)):'<p>No hay vencimientos próximos.</p>')+'<button id="py22Export" type="button">Exportar agenda CSV</button> <button id="py22Copy" type="button">Copiar resumen para correo o WhatsApp</button>');
  html+=form('py22AgendaAdd','Nueva obligación',inp('title','Obligación','text','required maxlength="160"')+select('area','Área',['Contabilidad','Seguridad y salud','Gerencia','Operaciones','Legal','Otro'])+inp('person','Responsable','text','required maxlength="120"')+inp('due','Fecha confirmada','date')+select('cycle','Periodicidad',['Única','Mensual','Trimestral','Anual','Otra']),'Registrar');
  html+='<h3>Por cumplir ('+pending.length+')</h3>'+pending.map((a,i)=>'<details class="py22-panel"><summary>'+esc(a.title)+' · '+esc(a.due_date)+' · '+esc(status(a.due_date))+'</summary><p>'+esc(a.area)+' · '+esc(a.responsible)+' · '+esc(a.recurrence)+'</p>'+form('close'+i,'Cerrar con soporte',inp('proof','Referencia del soporte','text','required maxlength="300"')+(a.recurrence!=='Única'?inp('next','Próxima fecha confirmada','date','required min="'+day()+'"'):''),'Completar')+'</details>').join('')+group('Historial de cumplimientos',table(agendaHeaders,agendaRows(rows.filter(a=>a.status==='Completada'))));
  if(!stable(root,html,refresh))return;
  click(root,'py22Export',()=>csv('PROYENTEL_agenda',agendaHeaders,agendaRows(rows)));
  click(root,'py22Copy',async()=>{await navigator.clipboard.writeText('PROYENTEL · vencimientos próximos\n'+summary);msg(root,'Resumen copiado. Compártelo solo con el responsable.',true)});
  bind(root,'py22AgendaAdd',async f=>{await rpc(db,'py22_agenda_add',{p_title:val(f,'title'),p_area:val(f,'area'),p_responsible:val(f,'person'),p_due:val(f,'due'),p_cycle:val(f,'cycle')});await refresh()});
  pending.forEach((a,i)=>bind(root,'close'+i,async f=>{await rpc(db,'py22_agenda_close',{p_id:a.id,p_proof:val(f,'proof'),p_next:val(f,'next')||null});await refresh()}));
 }
 async function mountProjects(root,db,refresh){
  const rows=await rpc(db,'py22_list',{p_module:'projects'});
  let html=head('Proyectos, presupuesto y costos','Control gerencial. Los costos son de seguimiento, no se contabilizan ni se pagan desde este módulo. El margen es estimado, no utilidad contable.');
  html+=form('py22ProjectAdd','Nuevo proyecto',inp('name','Proyecto','text','required maxlength="160"')+inp('client','Cliente o referencia','text','required maxlength="160"')+inp('revenue','Ingreso estimado COP','number','required min="0" max="99999999999999" step="1"'),'Crear proyecto');
  html+='<button id="py22ProjectCSV">Exportar resumen CSV</button><h3>Proyectos ('+rows.length+')</h3>';
  const sum=(p,k)=>p.lines.reduce((s,l)=>s+Number(l[k]),0);
  rows.forEach((p,i)=>{
   const planned=sum(p,'planned'),actual=sum(p,'actual'),open=['Planeado','En ejecución'].includes(p.status);
   html+='<details class="py22-panel"><summary><b>'+esc(p.name)+'</b> · '+esc(p.status)+' · '+esc(p.client)+'</summary><div class="py22-grid">'+[['Ingreso estimado',p.estimated_revenue],['Costo presupuestado',planned],['Costo ejecutado registrado',actual],['Margen presupuestado',Number(p.estimated_revenue)-planned],['Diferencia presupuesto / ejecutado',planned-actual]].map(([k,v])=>'<div class="py22-metric">'+esc(k)+'<strong>'+esc(cash(v))+'</strong></div>').join('')+'</div>'+table(['Categoría','Concepto','Plan COP','Real COP','Soporte'],p.lines.map(l=>[l.category,l.concept,cash(l.planned),cash(l.actual),l.proof||'']))+group('Vínculos',p.links.length?table(['Pedido ID','Orden técnica ID'],p.links.map(l=>[l.order_id||'—',l.task_id||'—'])):'<p>Sin vínculos.</p>');
   if(open)html+=form('line'+i,'Agregar partida de costo (no duplicar)',select('category','Categoría',['Materiales','Mano de obra','Logística','Equipos','Otros'])+inp('concept','Concepto','text','required maxlength="160"')+inp('planned','Costo presupuestado COP','number','required min="0" step="1"')+inp('actual','Costo ejecutado adicional COP','number','required min="0" step="1" value="0"')+inp('proof','Referencia del soporte real','text','maxlength="200"'),'Agregar partida')+form('link'+i,'Vincular operación real',inp('order','Número numérico del pedido (sin prefijo)','number','min="1" step="1"')+inp('task','Alternativamente UUID de orden técnica V22','text','maxlength="36"'),'Vincular')+form('projectStatus'+i,'Cambiar estado',select('status','Estado',['En ejecución','Cerrado','Cancelado']),'Guardar estado');
   html+='</details>';
  });
  if(!stable(root,html,refresh))return;
  click(root,'py22ProjectCSV',()=>csv('PROYENTEL_proyectos',['Proyecto','Cliente','Estado','Ingreso estimado','Costo presupuestado','Costo ejecutado'],rows.map(p=>[p.name,p.client,p.status,p.estimated_revenue,sum(p,'planned'),sum(p,'actual')])));
  bind(root,'py22ProjectAdd',async f=>{await rpc(db,'py22_project_add',{p_name:val(f,'name'),p_client:val(f,'client'),p_revenue:Number(val(f,'revenue'))});await refresh()});
  rows.forEach((p,i)=>{
   bind(root,'line'+i,async f=>{await rpc(db,'py22_project_line',{p_project:p.id,p_category:val(f,'category'),p_concept:val(f,'concept'),p_planned:Number(val(f,'planned')),p_actual:Number(val(f,'actual')),p_proof:val(f,'proof')});await refresh()});
   bind(root,'link'+i,async f=>{await rpc(db,'py22_project_link',{p_project:p.id,p_order_number:val(f,'order')||null,p_task:val(f,'task')||null});await refresh()});
   bind(root,'projectStatus'+i,async f=>{if(['Cerrado','Cancelado'].includes(val(f,'status'))&&!confirm('Este proyecto dejará de admitir nuevas partidas. ¿Continuar?'))return;await rpc(db,'py22_project_status',{p_project:p.id,p_status:val(f,'status')});await refresh()});
  });
 }
 async function mountCases(root,db,refresh){
  const r=await rpc(db,'py22_list',{p_module:'cases'}),rows=r.cases;
  let html=head('Postventa y portal del cliente','Solicitudes, garantías, PQR y devoluciones. El enlace privado permite consultar el estado del pedido y sus solicitudes. No emite facturas ni ejecuta devoluciones de dinero.');
  html+=form('py22Issue','Compartir portal privado',inp('order','Número numérico de pedido real','number','required min="1" step="1"')+inp('days','Días de vigencia','number','required min="1" max="30" value="15"'),'Generar enlace (revoca el anterior)')+'<div id="py22Link"></div>';
  html+=group('Enlaces generados',r.links.map((l,i)=>'<p>Pedido '+esc(l.order_number)+' · '+esc(l.revoked_at?'Revocado':new Date(l.expires_at)<new Date()?'Vencido':'Válido')+' · '+esc(new Date(l.expires_at).toLocaleString('es-CO',{timeZone:'America/Bogota'}))+(l.revoked_at?'':' <button id="revoke'+i+'">Revocar</button>')+'</p>').join('')||'<p>Sin enlaces.</p>');
  html+=form('py22ManualCase','Radicar solicitud recibida por otro canal',inp('order','Número de pedido real','number','required min="1" step="1"')+select('category','Tipo',['Garantía','Petición','Queja','Reclamo','Devolución','Consulta'])+inp('subject','Asunto','text','required minlength="3" maxlength="120"')+area('description','Descripción (sin datos sensibles)','required minlength="10" maxlength="2000"')+inp('due','Fecha de respuesta confirmada','date',''),'Radicar solicitud');
  html+='<h3>Solicitudes ('+rows.length+')</h3>'+rows.map((c,i)=>'<details class="py22-panel"><summary>'+esc(c.category)+' · '+esc(c.subject)+' · '+esc(c.status)+' · Pedido '+esc(c.order_number)+'</summary><p style="white-space:pre-wrap">'+esc(c.description)+'</p><p>'+esc(c.id)+' · '+esc(c.due_date?status(c.due_date):'Fecha por definir')+'</p>'+form('case'+i,'Seguimiento',select('state','Estado',['Recibida','En gestión','Respondida','Cerrada'])+inp('due','Fecha de respuesta acordada / verificada','date','')+area('reply','Respuesta visible para el cliente (sin información privada)','maxlength="2000"'),'Guardar respuesta')+'</details>').join('');
  if(!stable(root,html,refresh))return;
  bind(root,'py22Issue',async f=>{if(!confirm('Confirma que verificaste la identidad del cliente antes de compartir el acceso. El enlace previo dejará de funcionar.'))return;const token=await rpc(db,'py22_issue_link',{p_order_number:val(f,'order'),p_days:Number(val(f,'days'))});const link=new URL('customer.html',location.href);link.search='';link.hash='token='+token;
   const div=root.querySelector('#py22Link');div.innerHTML='<p>Enlace privado: copia y comparte únicamente con el cliente verificado. No se podrá volver a recuperar este enlace.</p><input readonly aria-label="Enlace privado"><button type="button" id="py22CopyLink">Copiar enlace privado</button><p>Actualiza para ver la lista de enlaces.</p>';div.querySelector('input').value=link.href;click(root,'py22CopyLink',async()=>{await navigator.clipboard.writeText(link.href);msg(root,'Enlace copiado.',true)})});
  bind(root,'py22ManualCase',async f=>{await rpc(db,'py22_case_add',{p_order_number:val(f,'order'),p_category:val(f,'category'),p_subject:val(f,'subject'),p_description:val(f,'description'),p_due:val(f,'due')||null});await refresh()});
  r.links.forEach((l,i)=>click(root,'revoke'+i,async()=>{if(!confirm('¿Revocar el acceso al pedido?'))return;await rpc(db,'py22_revoke_link',{p_id:l.id});await refresh()}));
  rows.forEach((c,i)=>{const f=root.querySelector('#case'+i);f.elements.state.value=c.status;f.elements.due.value=c.due_date||'';f.elements.reply.value=c.reply||'';bind(root,'case'+i,async f=>{await rpc(db,'py22_case_update',{p_id:c.id,p_status:val(f,'state'),p_reply:val(f,'reply'),p_due:val(f,'due')||null});await refresh()})});
 }
 const launchItems={backup:'Copia completa de Supabase y Storage + versión del código',restore:'Restauración verificada en ambiente separado',privacy:'Política de privacidad y tratamiento de datos revisada',sst:'Responsable SST, requisitos y procedimientos revisados',fiscal:'Contabilidad confirma manejo DIAN, soportes y numeración',roles:'Pruebas de aislamiento por rol y acceso de clientes',real_test:'Pruebas de aceptación controladas, incluido bloqueo de vigencias',practice_cleanup:'Inventario, respaldo y limpieza selectiva aprobada de registros de práctica',go_live:'Acta de autorización de salida formal'};
 async function mountLaunch(root,db,refresh){
  const data=await rpc(db,'py22_list',{p_module:'launch'}),rows=data.checks;
  let html=head('Preparación para lanzamiento','Lista de verificación manual. No elimina datos ni sustituye las comprobaciones. Conserva registros legales reales y auditoría.');
  html+=group('Inventario previo a limpieza','<p>Pedidos marcados como práctica o con pagos sandbox: <b>'+esc(data.practice_orders)+'</b>. Órdenes técnicas anteriores a V22: <b>'+esc(data.legacy_tasks)+'</b>; estas últimas requieren revisión individual, no se consideran automáticamente ficticias.</p>');
  html+='<p><b>'+rows.filter(r=>r.status).length+' de '+Object.keys(launchItems).length+' controles confirmados.</b></p>';
  Object.entries(launchItems).forEach(([k,label])=>{const r=rows.find(x=>x.id===k);html+=form('launch_'+k,label,select('status','Estado',[['false','Pendiente'],['true','Verificado']])+area('note','Evidencia / referencia y responsable','required maxlength="500"'),'Guardar control')});
  if(!stable(root,html,refresh))return;
  Object.keys(launchItems).forEach(k=>{const f=root.querySelector('#launch_'+k),r=rows.find(x=>x.id===k);f.elements.status.value=String(!!r?.status);f.elements.note.value=r?.note||'';bind(root,'launch_'+k,async f=>{await rpc(db,'py22_launch_set',{p_id:k,p_status:val(f,'status')==='true',p_note:val(f,'note')});await refresh()})});
 }
 async function mount({root,db,view}) {
  // Evita renderizar respuestas tardías tras cambio de sesión o de vista.
  const generation=crypto.randomUUID();root.dataset.py22=generation;
  const refresh=async()=>{if(root.hidden||!root.isConnected||root.closest('[hidden]'))return;try{await mount({root,db,view})}catch(e){msg(root,e.message)}};
  if(view==='sst21')return mountSST({root,db,admin:true});
  const bridge=document.createElement('div');root.replaceChildren(bridge);bridge.innerHTML=head('Cargando…','Consultando registros.')+'<p>Espera un momento.</p>';
  // render functions require connected bridge; replaced on switching views.
  const draw={agenda21:mountAgenda,proyectos21:mountProjects,postventa21:mountCases,lanzamiento21:mountLaunch}[view];
  if(!draw)throw Error('Módulo no reconocido');await draw(bridge,db,refresh);
 }
 return {mount,mountSST,risks,labels,day};
})();
