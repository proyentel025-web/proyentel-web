'use strict';
// Expediente privado: el servidor aplica los permisos; no se generan facturas ni transferencias.
window.PY_CF=(()=>{
 const kinds={rut:'RUT',contrato:'Contrato / orden de servicio',bancaria:'Certificación bancaria',pila:'Seguridad social (PILA)',arl:'Afiliación / soporte ARL',factura:'Factura electrónica del técnico',cuenta_cobro:'Cuenta de cobro',documento_soporte:'Documento soporte DIAN (emitido por PROYENTEL)',justificacion:'Justificación documentada de que no aplica DS',comprobante:'Comprobante bancario / constancia de saldo cero',otro:'Otro soporte'};
 const regimes={obligado:'Obligado a facturar',no_obligado:'No obligado a facturar'};
 const bucket='proyentel-expedientes';
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=v=>Number(v??0).toLocaleString('es-CO',{style:'currency',currency:'COP'});
 const dt=v=>v?new Date(v).toLocaleString('es-CO',{timeZone:'America/Bogota'}):'—';
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const opts=(list,placeholder='Selecciona…')=>'<option value="">'+e(placeholder)+'</option>'+list.map(o=>'<option value="'+e(o[0])+'">'+e(o[1])+'</option>').join('');
 const check=r=>{if(r.error)throw Error(r.error.message||'Error de conexión');return r.data};
 const kindTask=['factura','cuenta_cobro','documento_soporte','justificacion','comprobante'];
 const docTypes=admin=>Object.entries(kinds).filter(([k])=>admin||!['documento_soporte','justificacion','comprobante'].includes(k));
 const input=(label,name,other='required')=>'<label>'+e(label)+'<input name="'+name+'" '+other+'></label>';
 const area=(label,name)=>'<label>'+e(label)+'<textarea name="'+name+'" required minlength="3" maxlength="1000"></textarea></label>';
 const labelSelect=(label,name,list,placeholder,required=true)=>'<label>'+e(label)+'<select name="'+name+'" '+(required?'required':'')+'>'+opts(list,placeholder)+'</select></label>';
 const form=(title,id,content,button)=>'<div class="cf-box"><h3>'+e(title)+'</h3><form data-form="'+id+'"><div class="cf-grid">'+content+'</div><button type="submit" class="primary">'+e(button)+'</button></form></div>';
 const status=(s)=>'<span class="cf-state '+(['Validado','Vigente'].includes(s)?'cf-ok':['Observado','Vencido','Por vencer'].includes(s)?'cf-warn':'')+'">'+e(s)+'</span>';
 const style='<style>.cf-box{padding:16px;border:1px solid #d5e0e6;border-radius:12px;background:#f0f5f7;margin:14px 0}.cf-box h3{margin:0 0 12px;color:#12344a}.cf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:12px}.cf-grid [hidden]{display:none!important}.cf-grid label{display:block;font-weight:500}.cf-grid input,.cf-grid select,.cf-grid textarea{width:100%;max-width:100%}.cf-state{display:inline-block;border-radius:20px;background:#e9edf0;padding:5px 10px;font-size:.86rem;color:#304a57}.cf-ok{background:#d9f0e2;color:#125843}.cf-warn{background:#fae7d7;color:#8a3d12}.cf-doc{background:white;border:1px solid #d4dfe4;padding:13px;border-radius:10px;margin:10px 0;overflow-wrap:anywhere}.cf-doc p{margin:6px 0}.cf-note{font-size:.92rem;color:#50636f}.cf-amounts{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}.cf-amounts>div{flex:1;min-width:120px;padding:12px;background:white;border:1px solid #d3dfe5;border-radius:10px}.cf-amounts strong{display:block;margin-top:5px;font-size:1.15rem}.cf-msg{padding:10px;border-radius:8px;background:#e5f1f4;color:#163a4e;margin:10px 0;white-space:pre-wrap}.cf-doc button{margin:4px 6px 0 0}.cf-box input[type=checkbox]{width:auto}.cf-box textarea{min-height:65px}.cf-box .cf-note{margin-top:0}</style>';
 function validateFile(file) {
  const extension={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'}[file?.type];
  if(!extension||!file.size||file.size>10485760)throw Error('Selecciona PDF, JPG o PNG de hasta 10 MB.');
  return extension;
 }
 async function mount({root,db,admin=false,owner,people=[],initialTask='',onClose,onChanged}){
  let generation=crypto.randomUUID(), selected=owner||'', taskId=initialTask, query='', filter='todos', feedback='', busy=false;
  root.dataset.cfGeneration=generation;
  const live=()=>root.isConnected&&root.dataset.cfGeneration===generation;
  const rpc=async(n,p={})=>check(await db.rpc(n,p));
  root.innerHTML=style+(onClose?'<button data-cf-close>Volver a mi agenda</button>':'')+
   '<p class="cf-note">Información privada. Carga únicamente documentos auténticos; este módulo no genera facturas, documento soporte DIAN ni transferencias.</p>'+
   (admin?'<div class="cf-box"><label>Contratista<select data-cf-owner>'+opts(people.map(p=>[p.id,p.name+(p.active?'':' · Inactivo')+' · '+(regimes[p.regime]||'Pendiente de clasificación')]))+'</select></label></div>':'')+
   '<div class="cf-msg" role="status" data-cf-msg hidden></div><div data-cf-content></div>';
  const q=s=>root.querySelector(s), content=q('[data-cf-content]'), msg=q('[data-cf-msg]');
  const tell=t=>{if(live()){msg.hidden=!t;msg.textContent=t}};
  if(onClose)q('[data-cf-close]').onclick=()=>{root.dataset.cfGeneration='';onClose()};
  if(admin){q('[data-cf-owner]').value=selected;q('[data-cf-owner]').onchange=()=>{if(busy){q('[data-cf-owner]').value=selected;return}selected=q('[data-cf-owner]').value;taskId='';query='';filter='todos';load()} }
  let docs=[],tasks=[],profile=null,settlements=[],compliance=null,req=0;
  const run=async(button,fn)=>{if(busy||!live())return;busy=true;if(button)button.disabled=true;try{await fn()}catch(err){tell('No completado: '+err.message)}finally{busy=false;if(button?.isConnected)button.disabled=false}};
  async function load(){
   const token=++req, id=selected;if(!live())return;
   if(!id){content.innerHTML='<p>Selecciona un contratista para consultar su expediente.</p>';return}
   content.textContent='Cargando expediente privado…';tell(feedback);
   try{
    const data=await Promise.all([
     db.from('py_cf_profiles').select('*').eq('id',id).maybeSingle().then(check),
     db.from('py_cf_docs').select('*').eq('contractor_id',id).order('created_at',{ascending:false}).limit(500).then(check),
     rpc('py_cf_tasks',{p_owner:id,p_search:query}),
     db.from('py_cf_settlements').select('*').eq('contractor_id',id).order('updated_at',{ascending:false}).limit(500).then(check),rpc('py_cf_compliance',{p_owner:id})
    ]);
    if(!live()||token!==req||id!==selected)return;
    [profile,docs,tasks,settlements,compliance]=data;docs=docs||[];tasks=tasks||[];settlements=settlements||[];
    if(!tasks.some(t=>t.id===taskId))taskId='';
    render();if(onChanged)onChanged();
   }catch(err){if(live()&&token===req)content.textContent='No se pudo cargar el expediente: '+err.message}
  }
  function render(){
   if(!live())return;
   const task=tasks.find(t=>t.id===taskId), settle=settlements.find(s=>s.id===taskId), docsView=docs.filter(d=>filter==='todos'||(filter==='general'?!d.task_id:d.task_id===taskId));
   const taskOptions=tasks.map(t=>[t.id,t.service+' · '+dt(t.scheduled_at)+' · '+t.status]);
   const checklist=(compliance?.checks||[]).map(c=>'<p><b>'+e(kinds[c.kind])+'</b> · '+status(c.state)+(c.valid_until?' · Hasta '+e(c.valid_until):'')+(c.days_left!=null?' · '+e(c.days_left<0?'Vencido hace '+Math.abs(c.days_left)+' días':c.days_left+' días restantes'):'')+(c.contribution_period?' · Periodo '+e(c.contribution_period.slice(0,7)):'')+'</p>').join('');
   content.innerHTML='<div class="cf-box"><h3>Expediente general y habilitación operativa</h3><p><b>'+ (compliance?.eligible?'Habilitado para recibir e iniciar órdenes':'Bloqueado para nuevas órdenes y nuevas visitas')+'</b></p><p class="cf-note">Alertas desde 30 días antes. El acceso al expediente sigue disponible para renovar soportes.</p><p>Condición tributaria: <b>'+e(regimes[profile?.regime]||'Pendiente de verificación')+'</b></p>'+
    (profile?'<p class="cf-note">Última revisión: '+e(dt(profile.updated_at))+' · '+e(profile.notes)+'</p>':'<p class="cf-note">Contabilidad verifica el RUT y las condiciones aplicables; no basta la declaración del contratista.</p>')+checklist+'<p class="cf-note">Verifica vigencia y cobertura antes de cada trabajo. La presencia del archivo no acredita por sí sola cumplimiento.</p></div>'+
    (admin?form('Clasificación tributaria','profile',labelSelect('Condición verificada','regime',Object.entries(regimes))+area('Fundamento (sin datos confidenciales innecesarios)','notes'),'Guardar clasificación'):'')+
    '<div class="cf-box"><h3>Órdenes y soportes</h3><form data-form="search"><div class="cf-grid">'+input('Buscar servicio o ID','q','maxlength="150" placeholder="Ej. instalación"')+'</div><button>Buscar</button></form><p class="cf-note">Hasta 100 órdenes recientes por búsqueda. Elige una para consultar su liquidación.</p><label>Orden técnica<select data-cf-task>'+opts(taskOptions,'Sin orden seleccionada')+'</select></label>'+
    (task?'<p><b>'+e(task.service)+'</b> · '+e(task.status)+' · Honorarios acordados: '+e(money(task.approved_amount))+'</p>'+
      (settle?'<div class="cf-amounts"><div>Bruto<strong>'+e(money(settle.gross))+'</strong></div><div>Retenciones<strong>'+e(money(settle.withholding))+'</strong></div><div>Neto<strong>'+e(money(settle.net))+'</strong></div></div><p class="cf-note">Liquidación preparada por Contabilidad: '+e(dt(settle.updated_at))+' · '+e(settle.notes)+'</p>':'<p class="cf-note">Sin liquidación fiscal registrada.</p>')+
      (task.status==='Pago registrado'?'<p><b>Pago registrado:</b> '+e(task.paid_net===null||task.paid_net===undefined?'Histórico: neto no verificado aquí':money(task.paid_net))+'</p>':''):'')+'</div>'+
    form('Cargar documento','upload',labelSelect('Tipo de documento','kind',docTypes(admin))+labelSelect('Relacionado con','task',taskOptions,'Expediente general (sin orden)',false)+input('Referencia / número de documento','reference','required maxlength="180"')+'<label data-cf-code hidden>CUFE (factura) / CUDS (documento soporte)<input name="code" maxlength="180" minlength="20"></label>'+input('Fecha del documento','date','required type="date" min="2000-01-01" max="'+today()+'"')+input('Archivo (PDF, JPG o PNG · máximo 10 MB)','file','required type="file" accept="application/pdf,image/jpeg,image/png"')+'<label><input type="checkbox" name="real" required> Confirmo que es un soporte auténtico y que tengo autorización de tratar estos datos.</label>','Cargar para revisión')+
    (admin&&task&&task.status==='Aprobada'&&task.authorization_at?form('Liquidación fiscal de esta orden','settlement',labelSelect('Documento fiscal validado','support',docs.filter(d=>d.task_id===task.id&&d.status==='Validado'&&(profile?.regime==='obligado'?d.kind==='factura':profile?.regime==='no_obligado'?['documento_soporte','justificacion'].includes(d.kind):false)).map(d=>[d.id,kinds[d.kind]+' · '+d.reference]))+input('Retenciones totales COP (0 si no aplican)','withholding','required type="number" min="0" max="'+Number(task.approved_amount)+'" step="0.01"')+area('Revisión: impuestos/retenciones, PILA y ARL si aplican; motivo de no DS si se eligió justificación','notes')+'<label><input type="checkbox" name="verified" required> Verifiqué el soporte, valor, requisitos y cálculo. La liquidación no mueve dinero.</label>','Guardar liquidación'):'')+
    '<h3>Documentos registrados ('+docsView.length+')</h3><p class="cf-note">Últimos 500 documentos del contratista. Se conserva el historial. Contabilidad puede retirar la validación de un soporte general o revisar una versión nueva.</p><label>Filtrar<select data-cf-filter><option value="todos">Todos</option><option value="general">Expediente general</option><option value="orden">Orden seleccionada</option></select></label>'+
    (docsView.length?docsView.map(d=>'<article class="cf-doc"><b>'+e(kinds[d.kind]||d.kind)+'</b> · '+status(d.status)+'<p>Referencia: '+e(d.reference)+' · Fecha: '+e(d.document_date)+(d.valid_until?' · Válido hasta '+e(d.valid_until):'')+(d.contribution_period?' · Periodo '+e(d.contribution_period.slice(0,7)):'')+'</p>'+(d.fiscal_code?'<p>CUFE / CUDS: '+e(d.fiscal_code)+'</p>':'')+'<p class="cf-note">'+e(d.task_id?(tasks.find(t=>t.id===d.task_id)?.service||'Orden '+d.task_id):'Expediente general')+'</p>'+
     (d.review_note?'<p>'+e(d.review_note)+'</p>':'')+'<button type="button" data-download="'+e(d.id)+'">Descargar archivo</button>'+
     (admin&&(d.status==='Pendiente'||(d.status==='Validado'&&!d.task_id))?'<form data-review="'+e(d.id)+'" data-kind="'+e(d.kind)+'"><div class="cf-grid">'+labelSelect('Resultado','state',d.status==='Validado'?[['Observado','Retirar validación (bloquea si ya no hay soporte vigente)']]:[['Validado','Validado'],['Observado','Observado / corregir']])+ (['rut','contrato','bancaria','pila','arl'].includes(d.kind)?input(d.kind==='pila'?'Próxima revisión / fecha límite verificada':'Vigencia o próxima revisión','until','type="date"'):'')+(d.kind==='pila'?input('Periodo de aportes (mes vencido verificado)','period','type="month"'):'')+area('Nota de revisión','note')+'</div><button type="submit">Registrar revisión</button></form>':'')+'</article>').join(''):'<p>No hay documentos en este filtro.</p>');
   const pf=q('[data-form="profile"]');if(pf&&profile){pf.elements.regime.value=profile.regime;pf.elements.notes.value=profile.notes}
   const sf=q('[data-form="settlement"]');if(sf&&settle){sf.elements.support.value=settle.support_id;sf.elements.withholding.value=settle.withholding;sf.elements.notes.value=settle.notes}
   q('[data-form="search"]').elements.q.value=query;
   q('[data-cf-task]').value=taskId;q('[data-cf-task]').onchange=event=>{if(busy){event.target.value=taskId;return}taskId=event.target.value;render()};
   q('[data-cf-filter]').value=filter;q('[data-cf-filter]').onchange=event=>{if(busy){event.target.value=filter;return}filter=event.target.value;render()};
   const up=q('[data-form="upload"]');up.elements.date.value=today();up.elements.task.value=taskId;
   up.elements.kind.onchange=()=>{const k=up.elements.kind.value;if(['rut','bancaria'].includes(k))up.elements.task.value='';up.elements.task.required=kindTask.includes(k);const hasCode=['factura','documento_soporte'].includes(k);up.querySelector('[data-cf-code]').hidden=!hasCode;up.elements.code.required=hasCode;if(!hasCode)up.elements.code.value=''};
   const bind=(name,fn)=>{let f=q('[data-form="'+name+'"]');if(f)f.onsubmit=ev=>{ev.preventDefault();run(f.querySelector('button[type="submit"]')||f.querySelector('button'),()=>fn(new FormData(f),f))}};
   bind('search',async fd=>{query=String(fd.get('q')).trim();await load()});
   bind('profile',async fd=>{await rpc('py_cf_set_profile',{p_owner:selected,p_regime:fd.get('regime'),p_notes:fd.get('notes')});feedback='Clasificación guardada.';await load()});
   bind('upload',async(fd,f)=>{
    const id=selected,k=fd.get('kind'),t=fd.get('task')||null,ref=String(fd.get('reference')).trim(),date=fd.get('date'),code=String(fd.get('code')||'').trim(),file=fd.get('file'),extension=validateFile(file);
    if(!fd.has('real')||!ref||!date||!k||kindTask.includes(k)&&!t||['rut','bancaria'].includes(k)&&t)throw Error('Revisa referencia, autorización, tipo y orden asociada.');
    if(['factura','documento_soporte'].includes(k)&&code.length<20)throw Error('Registra el CUFE o CUDS real.');
    if(t&&!tasks.some(x=>x.id===t))throw Error('Orden no encontrada en esta búsqueda.');
    const prev=f.dataset.pendingPath;
    const fileKey=[file.name,file.size,file.lastModified,k,t,ref,date,code].join('|');
    let path=prev&&f.dataset.pendingKey===fileKey?prev:id+'/'+crypto.randomUUID()+'.'+extension;
    if(path!==prev){check(await db.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false}));f.dataset.pendingPath=path;f.dataset.pendingKey=fileKey}
    await rpc('py_cf_register_doc',{p_owner:id,p_task:t,p_kind:k,p_path:path,p_reference:ref,p_date:date,p_fiscal_code:code||null});
    feedback='Documento cargado; pendiente de revisión.';await load();
   });
   bind('settlement',async fd=>{
    if(!fd.has('verified')||fd.get('withholding')==='')throw Error('Confirma revisión y retenciones.');
    await rpc('py_cf_settlement',{p_task:taskId,p_support:fd.get('support'),p_withholding:Number(fd.get('withholding')),p_notes:fd.get('notes')});
    feedback='Liquidación registrada. Verifica el neto antes de transferir. Después carga y valida el comprobante.';await load();
   });
   content.querySelectorAll('[data-review]').forEach(f=>{
    f.elements.state.onchange=()=>{const yes=f.elements.state.value==='Validado';if(f.elements.until)f.elements.until.required=yes&&['contrato','pila','arl'].includes(f.dataset.kind);if(f.elements.period)f.elements.period.required=yes};
    f.elements.state.onchange();
    f.onsubmit=ev=>{ev.preventDefault();run(f.querySelector('button'),async()=>{const fd=new FormData(f);await rpc('py_cf_review_doc',{p_doc:f.dataset.review,p_status:fd.get('state'),p_note:fd.get('note'),p_valid_until:fd.get('until')||null,p_period:fd.get('period')?fd.get('period')+'-01':null});feedback='Revisión registrada. Se recalculó la habilitación del técnico.';await load()})}
   });
   content.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>run(b,async()=>{
    const d=docs.find(x=>x.id===b.dataset.download);if(!d)throw Error('Documento no disponible.');
    const blob=check(await db.storage.from(bucket).download(d.object_path));if(!live())return;
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='PROYENTEL-'+d.kind+'-'+d.id+'.'+d.object_path.split('.').pop();a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
   }));
  }
  await load();
 }
 return {mount,validateFile,kinds,regimes};
})();
