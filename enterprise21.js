'use strict';
let pyRole='',pyEpoch=0,pyActive='',pyFieldBucket='active',pyFieldPage=0,pyFieldQuery='',pyMonth='',pyFinPage=0,pyFinSearch='';
const pyTech=window.PY_TECH;
const pyScopes={gerente:['*'],tecnico_comercial:['catalog','supplier','orders_read','orders_write','customers_read','customers_write','rewards','network','logistics','field'],catalogo:['catalog','supplier'],comercial:['orders_read','orders_write','customers_read','customers_write','rewards'],operaciones:['orders_read','network','logistics','field'],contabilidad:['orders_read','customers_read','finance','payout']};
const pyViews={management21:'management',catalog11:'catalog',finance11:'catalog',network11:'network',suppliers13:'supplier',quotes14:'supplier',orders15:'orders_read',customers16:'customers_write',control21:'users',payments21:'finance',finance21:'finance',logistics21:'logistics',campaigns21:'catalog',rewards21:'rewards',field21:['field','payout']};
const pyRoleNames={gerente:'Gerencia',tecnico_comercial:'Técnico Comercial',catalogo:'Catálogo y compras',comercial:'Comercial',operaciones:'Operaciones',contabilidad:'Contabilidad',contratista:'Contratista'};
const pyCan=s=>!!(pyScopes[pyRole]?.includes('*')||pyScopes[pyRole]?.includes(s));
const pyViewAllowed=v=>[pyViews[v]].flat().some(pyCan);
function pyClear(){pyEpoch++;pyCampaignEdit216=null;pyCampaignFeedback216='';pyLogHistory=false;pyLogMonth='';pyLogSearch='';pyLogPage=0;pyLogFeedback='';if($('detail12').open)$('detail12').close();pyRole='';pyActive='';pyFieldBucket='active';pyFieldPage=0;pyFieldQuery='';pyMonth='';pyFinPage=0;pyFinSearch='';for(const id of Object.keys(pyViews).filter(k=>k.endsWith('21')))$(id).replaceChildren();$('pyProfile').hidden=$('pyLogout').hidden=true}
$('pyLogout').onclick=()=>$('logout').click();
async function pyGuard(){
 const session=check(await db.auth.getSession()).session;$('app').hidden=true;$('login').hidden=!!session;
 if(!session){pyClear();$('bell12').hidden=true;msg('Inicia sesión con tu cuenta autorizada.');return}
 pyRole=check(await db.rpc('py_role'))||'';
 if(!pyScopes[pyRole]){await db.auth.signOut();pyClear();$('login').hidden=false;msg('Cuenta sin acceso administrativo. Si eres contratista, entra en field.html.');return}
 const staff=check(await db.from('py_staff').select('display_name,role').eq('id',session.user.id).single());
 $('pyProfile').textContent=staff.display_name+' · '+(pyRoleNames[staff.role]||staff.role);$('pyProfile').hidden=$('pyLogout').hidden=false;
 $('bell12').hidden=!pyCan('network');$('app').hidden=false;
 for(const b of $('nav11').querySelectorAll('button[data-view]')){b.hidden=!pyViewAllowed(b.dataset.view);if(b.dataset.view==='field21')b.textContent=pyCan('field')?'Órdenes técnicas':'Honorarios y pagos';}
 if(pyCan('catalog'))await load();else{items=[];costs={};msg('Conectado · '+(pyRoleNames[staff.role]||staff.role))}
 await db.rpc('py_log_session',{p_action:'Entrada al panel'});
 $('nav11').querySelector('button[data-view]:not([hidden])')?.click();
 if(pyCan('network'))await networkLoad11();await o15BadgeCount();await c16BadgeCount();
}
const pyRpc=async(n,p)=>check(await db.rpc(n,p));
const pyRows=async(t,cols='*',sort='created_at',limit=100)=>check(await db.from(t).select(cols).order(sort,{ascending:false}).limit(limit));
const pyDate=v=>v?new Date(v).toLocaleString('es-CO',{timeZone:'America/Bogota'}):'—';
const pyToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Bogota'});
const pyCode=v=>'PY-'+String(v).padStart(6,'0');
const pyVal=(f,k)=>String(new FormData(f).get(k)??'').trim();
const pyNum=(f,k)=>Number(pyVal(f,k));
const pyCopWhole=(f,k)=>{let raw=pyVal(f,k);if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw))throw Error('Escribe el valor en pesos enteros, por ejemplo 85000 o 85.000.');let n=Number(raw.replaceAll('.',''));if(!Number.isSafeInteger(n)||n>999999999999)throw Error('Valor COP inválido.');return n};
const pyBool=(f,k)=>new FormData(f).has(k);
const pyOpt=arr=>arr.map(x=>Array.isArray(x)?'<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>':'<option>'+esc(x)+'</option>').join('');
const pySelect=(n,l,o,blank='Selecciona…')=>'<label>'+l+'<select name="'+n+'" '+(blank===null?'':'required')+'>'+ (blank===null?'':'<option value="">'+esc(blank)+'</option>')+pyOpt(o)+'</select></label>';
const pyInput=(n,l,type='text',attrs='required maxlength="150"')=>'<label>'+l+'<input name="'+n+'" type="'+type+'" '+attrs+'></label>';
const pyArea=(n,l,attrs='required maxlength="500"')=>'<label>'+l+'<textarea name="'+n+'" '+attrs+'></textarea></label>';
const pyCheck=(n,l)=>'<label><input name="'+n+'" type="checkbox" style="width:auto"> '+l+'</label>';
const pyForm=(id,title,fields,action,extra='')=>'<div class="py-box"><h3>'+title+'</h3><form class="py-form" id="'+id+'"><div class="py-grid">'+fields+'</div>'+extra+'<button class="primary" type="submit">'+action+'</button><div class="py-info" role="status" hidden></div></form></div>';
const pyTable=(heads,rows)=>'<div class="py-table"><table><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(x=>'<tr>'+x.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+(rows.length?'':'<tr><td colspan="'+heads.length+'">Sin registros.</td></tr>')+'</tbody></table></div>';
const pyStatus=(f,t)=>{let el=f.querySelector('[role=status]');el.hidden=false;el.textContent=t};
const pyBind=(id,fn)=>{const f=$(id);if(!f)return;f.onsubmit=async e=>{e.preventDefault();let btn=f.querySelector('button[type=submit]');btn.disabled=true;try{await fn(f)}catch(err){pyStatus(f,'No guardado: '+(err.message||'Error de conexión'))}finally{btn.disabled=false}}};
const pyHead=(title,desc)=>'<div class="row"><h2>'+esc(title)+'</h2><button data-py-refresh>↻ Actualizar</button></div><p>'+esc(desc)+'</p>';
function pyShow(v,token,html){if(token!==pyEpoch||pyActive!==v||$('app').hidden)return false;$(v).innerHTML=html;$(v).querySelector('[data-py-refresh]').onclick=()=>pyOpen(v);return true}
async function pyOrders(statuses){return check(await db.from('store_orders').select('id,order_number,status,quoted_total,customer_name,customer_phone,department,city').in('status',statuses).order('created_at',{ascending:false}).limit(200))}
const pyConfirmed=()=>pyOrders(['Confirmado','En preparación','Despachado','Entregado']);
const pyOptsOrders=rows=>rows.map(o=>[o.id,pyCode(o.order_number)+' · '+o.status+' · '+money(o.quoted_total)]);
const pyOrderLabel=(rows,id)=>{let o=rows.find(r=>r.id===id);return o?pyCode(o.order_number):id};
const pyOrderChoice=(rows)=>pySelect('order','Pedido',pyOptsOrders(rows));
const pyExport=(v,heads,rows)=>{const b=$(v).querySelector('[data-py-export]');if(b)b.onclick=()=>download11('proyentel-'+v+'.csv',[heads,...rows])};
// Service-specific templates; every order gets its own immutable plan.
const pyPlanRows=()=>[...$('pyPlanEdit').querySelectorAll('[data-stage-row]')].map(row=>({label:row.querySelector('[data-label]').value.trim(),instructions:row.querySelector('[data-instructions]').value.trim(),minimum:Number(row.querySelector('[data-min]').value),reference_required:row.querySelector('[data-ref]').checked}));
function pyRenderPlan(plan){
 $('pyPlanEdit').innerHTML=plan.map((s,i)=>'<div class="py-stage-row" data-stage-row><div class="py-stage-head"><b>Etapa '+(i+1)+'</b><button type="button" data-remove="'+i+'" '+(plan.length<=1?'disabled':'')+'>Quitar</button></div><div class="py-grid"><label>Nombre de etapa<input data-label value="'+esc(s.label)+'" required maxlength="100"></label><label>Mínimo de fotos / elementos<input data-min type="number" min="1" max="200" step="1" required value="'+esc(s.minimum||1)+'"></label><label><input type="checkbox" data-ref '+(s.reference_required?'checked':'')+' style="width:auto"> Exigir identificación distinta por elemento</label><label>Instrucciones<textarea data-instructions maxlength="300">'+esc(s.instructions||'')+'</textarea></label></div></div>').join('');
 $('pyPlanEdit').onclick=e=>{if(e.target.dataset.remove!==undefined&&plan.length>1){let p=pyPlanRows();p.splice(Number(e.target.dataset.remove),1);pyRenderPlan(p)}};
 $('pyAddStage').disabled=plan.length>=12;
}
function pyReadPlan(){
 let plan=pyPlanRows();if(plan.length<1||plan.length>12||plan.some(s=>s.label.length<2||s.label.length>100||!Number.isInteger(s.minimum)||s.minimum<1||s.minimum>200))throw Error('Completa los nombres y el mínimo de 1 a 200 por etapa.');
 if(plan.reduce((n,s)=>n+s.minimum,0)>500)throw Error('Máximo 500 elementos por orden; divide un proyecto grande en tramos.');
 return plan
}
async function pyFieldEvidence(id){
 let result=[];for(let i=0;;i+=200){let r=check(await db.from('py_evidence').select('*').eq('task_id',id).order('created_at').order('id').range(i,i+199));result.push(...r);if(r.length<200)return result}
}
async function pyOpen(v){
 if(!pyViewAllowed(v)||$('app').hidden)return;pyActive=v;const token=++pyEpoch;$(v).textContent='Cargando…';
 try{
 if(v==='management21'){
  await pyManagement(v,token);
 }else if(v==='control21'){
  const [staff,audit,apps]=await Promise.all([pyRows('py_staff'),pyRows('py_audit','*','happened_at'),check(await db.from('contractor_applications').select('id,name,email').eq('status','Aprobada').limit(200))]);
  const heads=['Fecha','Usuario','Perfil','Acción','Registro','Campos','Antes','Después'];
  const rows=audit.map(a=>[pyDate(a.happened_at),a.actor_name,a.actor_role,a.action,a.entity+' '+(a.entity_id||''),(a.changed_fields||[]).join(', '),JSON.stringify(a.before_values||{}),JSON.stringify(a.after_values||{})]);
  if(!pyShow(v,token,pyHead('Usuarios y auditoría','Cuentas individuales, permisos por área y registro de cambios. Crea primero la cuenta en Supabase Authentication; no compartas contraseñas.')+
   pyForm('pyStaffForm','Asignar o actualizar perfil',pyInput('email','Correo de la cuenta','email')+pyInput('name','Nombre')+pySelect('role','Perfil',Object.entries(pyRoleNames))+pySelect('app','Postulación aprobada (solo técnico)',[['','No aplica'],...apps.map(a=>[a.id,a.name+' · '+a.email])],null)+pySelect('active','Acceso',[['true','Activo'],['false','Inactivo']],null),'Guardar perfil')+
   '<h3>Perfiles existentes</h3>'+pyTable(['Nombre','Perfil','Acceso','ID usuario'],staff.map(s=>[s.display_name,pyRoleNames[s.role]||s.role,s.active?'Activo':'Inactivo',s.id]))+'<h3>Últimos 100 movimientos</h3><button data-py-export>Exportar CSV</button>'+pyTable(heads,rows)))return;
  pyBind('pyStaffForm',async f=>{await pyRpc('py_set_staff',{p_email:pyVal(f,'email'),p_name:pyVal(f,'name'),p_role:pyVal(f,'role'),p_active:pyVal(f,'active')==='true',p_application:pyVal(f,'app')||null});await pyOpen(v)});pyExport(v,heads,rows);
 }else if(v==='payments21'){
  const [orders,pay]=await Promise.all([pyConfirmed(),pyRows('py_payments')]);
  let h=['Pedido','Proveedor','Ambiente','Valor','Estado','Referencia','Fecha'],r=pay.map(p=>[pyOrderLabel(orders,p.order_id),p.provider,p.environment,money(p.amount),p.status,p.bank_reference||p.reference,pyDate(p.updated_at)]);
  if(!pyShow(v,token,pyHead('Pagos y conciliación','Genera un enlace de pago para un pedido confirmado. Solo el webhook verificado o una transferencia conciliada registra pago real. Ambiente sandbox no equivale a dinero recibido.')+
   pyForm('pyCheckout','Enlace Wompi',pyOrderChoice(orders),'Generar enlace')+
   pyForm('pyManual','Transferencia confirmada',pyOrderChoice(orders)+pyInput('ref','Referencia bancaria')+pyArea('note','Soporte o descripción de la verificación'),'Registrar pago',pyCheck('verified','Confirmo que el valor completo ingresó a la cuenta de PROYENTEL.'))+
   '<h3>Últimos pagos</h3><button data-py-export>Exportar CSV</button>'+pyTable(h,r)))return;
  pyBind('pyCheckout',async f=>{let r=check(await db.functions.invoke('wompi-checkout',{body:{order_id:pyVal(f,'order')}}));let el=f.querySelector('[role=status]');el.hidden=false;el.replaceChildren(document.createTextNode((r.environment==='sandbox'?'PRUEBA SIN DINERO REAL':'ENLACE DE PAGO REAL')+' · '+r.reference+' '));let a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir enlace';el.append(a,document.createElement('br'),document.createTextNode(r.url));});
  pyBind('pyManual',async f=>{if(!pyBool(f,'verified')||!confirm('¿Registrar pago completo y real?'))throw Error('Debes confirmar la conciliación bancaria.');await pyRpc('py_manual_payment',{p_order:pyVal(f,'order'),p_reference:pyVal(f,'ref'),p_note:pyVal(f,'note')});await pyOpen(v)});pyExport(v,h,r);
 }else if(v==='finance21'){
  const [orders,inv,ex,pay]=await Promise.all([pyConfirmed(),pyRows('py_invoice_queue'),pyRows('py_accounting_expenses'),pyRows('py_payments')]);
  let h=['Pedido','Estado fiscal','Valor','Proveedor','Número','CUFE','Fecha'],r=inv.map(i=>[pyOrderLabel(orders,i.order_id),i.status,money(i.amount),i.provider,i.invoice_number,i.cufe,pyDate(i.updated_at)]);
  let eh=['Fecha','Concepto','Proveedor','Documento','Valor','Pedido'],er=ex.map(e=>[e.expense_date,e.category,e.supplier,e.document_reference,e.amount,pyOrderLabel(orders,e.order_id)]);
  if(!pyShow(v,token,pyHead('Contabilidad y facturación electrónica','Prepara los datos fiscales y concilia ingresos y gastos. El registro interno no es una factura DIAN. La emisión automática requiere un proveedor habilitado y configuración fiscal.')+
   '<div class="py-box"><h3>Conexión Siigo</h3><button id="pySiigo">Comprobar configuración del proveedor</button><pre class="py-info" id="pySiigoResult">Pendiente de activar y probar.</pre></div>'+
   pyForm('pyInvoice','Registro fiscal del pedido',pyOrderChoice(orders)+pySelect('state','Estado',['Por emitir','En revisión','Validada','Incidencia'])+pyInput('name','Razón social / nombre')+pyInput('doc','NIT / identificación','text','required maxlength="40"')+pyInput('provider','Proveedor fiscal','text','maxlength="80"')+pyInput('number','Número de factura real','text','maxlength="100"')+pyInput('cufe','CUFE real (96 caracteres)','text','maxlength="96"')+pyArea('note','Observación','maxlength="500"'),'Guardar registro')+
   '<h3>Facturas / pendientes</h3><button data-py-export>Exportar registros fiscales CSV</button>'+pyTable(h,r)+
   pyForm('pyExpense','Registrar gasto soportado',pySelect('order','Pedido relacionado',[['','Sin pedido'],...pyOptsOrders(orders)],null)+pySelect('category','Concepto',['Compra proveedor','Transporte','Servicio contratista','Comisión','Otro'])+pyInput('supplier','Proveedor / beneficiario')+pyInput('document','Documento soporte')+pyInput('amount','Valor COP','number','required min="0.01" step="0.01"')+pyInput('date','Fecha','date')+pyArea('note','Observaciones','maxlength="500"'),'Registrar gasto')+
   '<h3>Gastos (últimos 100)</h3><button id="pyExpenseCsv">Exportar gastos CSV</button>'+pyTable(eh,er)+'<h3>Conciliación (últimos 100 registros)</h3>'+pyTable(['Pedido','Medio','Ambiente','Estado','Valor COP'],pay.map(p=>[pyOrderLabel(orders,p.order_id),p.provider,p.environment,p.status,p.amount]))+'<div class="py-box"><h3>Costos y utilidad bruta por producto</h3><p><small>Precios y costos actuales, por unidad. No equivalen al resultado contable histórico ni incluyen otros gastos.</small></p><form id="pyFinSearch" class="py-field-search"><input name="q" maxlength="150" value="'+esc(pyFinSearch)+'" placeholder="Buscar por nombre, marca o categoría" aria-label="Buscar producto"><button>Buscar</button></form><div id="pyFinRows">Cargando…</div></div>'))return;
  $('pySiigo').onclick=async()=>{let b=$('pySiigo');b.disabled=true;try{$('pySiigoResult').textContent=JSON.stringify(check(await db.functions.invoke('siigo-config',{body:{}})),null,2)}catch(e){$('pySiigoResult').textContent='No configurado o error: '+e.message}finally{b.disabled=false}};
  pyBind('pyInvoice',async f=>{if(pyVal(f,'state')==='Validada'&&!confirm('¿La factura fue validada realmente por el proveedor fiscal?'))return;await pyRpc('py_invoice_record',{p_order:pyVal(f,'order'),p_status:pyVal(f,'state'),p_fiscal_name:pyVal(f,'name'),p_fiscal_id:pyVal(f,'doc'),p_provider:pyVal(f,'provider'),p_number:pyVal(f,'number'),p_cufe:pyVal(f,'cufe'),p_note:pyVal(f,'note')});await pyOpen(v)});
  pyBind('pyExpense',async f=>{check(await db.from('py_accounting_expenses').insert({order_id:pyVal(f,'order')||null,category:pyVal(f,'category'),supplier:pyVal(f,'supplier'),document_reference:pyVal(f,'document'),amount:pyNum(f,'amount'),expense_date:pyVal(f,'date'),note:pyVal(f,'note')}));await pyOpen(v)});
  pyExport(v,h,r);$('pyExpenseCsv').onclick=()=>download11('gastos-proyentel.csv',[eh,...er]);
  $('pyFinSearch').onsubmit=e=>{e.preventDefault();pyFinSearch=pyVal(e.target,'q');pyFinPage=0;pyFinanceCatalog(token)};await pyFinanceCatalog(token);
 }else if(v==='logistics21'){
  await pyLogistics(v,token);
 }else if(v==='campaigns21'){
  await pyCampaigns216(v,token);
 }else if(v==='rewards21'){
  const [orders,coupons,rd,eligible]=await Promise.all([pyOrders(['Cotizado']),pyRows('py_coupons','*','starts_on'),pyRows('py_redemptions'),pyRpc('py_reward_report',{})]);
  if(!pyShow(v,token,pyHead('Promociones y PROYENTEL Rewards','Activa cupones cuando confirmes sus condiciones. Las compras elegibles no equivalen a un sorteo autorizado ni a un premio garantizado.')+
   pyForm('pyCoupon','Crear / editar cupón',pyInput('code','Código','text','required pattern="[A-Za-z0-9]{3,30}"')+pyInput('description','Descripción')+pySelect('kind','Tipo',['Fijo','Porcentaje'])+pyInput('value','Valor fijo COP o porcentaje','number','required min="0.01" step=".01"')+pyInput('min','Subtotal mínimo','number','required min="0" step=".01" value="0"')+pyInput('start','Inicio','date','required')+pyInput('end','Fin','date','')+pyCheck('first','Solo primera compra')+pyCheck('active','Activo'),'Guardar cupón')+
   '<h3>Cupones</h3><div class="py-actions" id="pyCouponEdit"></div>'+pyTable(['Código','Valor','Vigencia','Activo'],coupons.map(c=>[c.code,c.kind==='Fijo'?money(c.discount_value):c.discount_value+'%',c.starts_on+' — '+(c.ends_on||'Sin fecha final'),c.active?'Sí':'No']))+
   pyForm('pyRedeem','Aplicar cupón antes de confirmar',pyOrderChoice(orders)+pySelect('code','Cupón',[...coupons.filter(c=>c.active).map(c=>c.code),'RETIRAR']),'Actualizar descuento')+
   '<h3>Canjes</h3>'+pyTable(['Pedido','Cupón','Valor','Activo'],rd.map(r=>[pyOrderLabel(orders,r.order_id),coupons.find(c=>c.id===r.coupon_id)?.code,money(r.amount),r.active?'Sí':'No']))+
   '<h3>Compras superiores a $1.000.000 entregadas y pagadas (últimos 15 días)</h3>'+pyTable(['Pedido','Valor','Fecha de pago'],eligible.map(e=>[pyCode(e.order_number),money(e.amount),pyDate(e.paid_at)]))))return;
  for(const c of coupons){let b=document.createElement('button');b.textContent='Editar '+c.code;b.onclick=()=>{let f=$('pyCoupon');for(let [k,val] of Object.entries({code:c.code,description:c.description,kind:c.kind,value:c.discount_value,min:c.min_subtotal,start:c.starts_on,end:c.ends_on||''}))f.elements[k].value=val;f.elements.first.checked=c.first_only;f.elements.active.checked=c.active;f.scrollIntoView()};$('pyCouponEdit').append(b)}
  pyBind('pyCoupon',async f=>{let code=pyVal(f,'code').toUpperCase(),data={code,description:pyVal(f,'description'),kind:pyVal(f,'kind'),discount_value:pyNum(f,'value'),min_subtotal:pyNum(f,'min'),first_only:pyBool(f,'first'),active:pyBool(f,'active'),starts_on:pyVal(f,'start'),ends_on:pyVal(f,'end')||null};check(await db.from('py_coupons').upsert(data,{onConflict:'code'}));await pyOpen(v)});
  pyBind('pyRedeem',async f=>{await pyRpc('py_apply_coupon',{p_order:pyVal(f,'order'),p_code:pyVal(f,'code'),p_remove:pyVal(f,'code')==='RETIRAR'});await pyOpen(v)});
 }else if(v==='field21'){
  const allowedBuckets=pyCan('field')?pyTech.buckets:pyTech.buckets.filter(([k])=>['pay','paid'].includes(k));
  if(!allowedBuckets.some(([k])=>k===pyFieldBucket)){pyFieldBucket=allowedBuckets[0][0];pyFieldPage=0}
  const [listing,tech,orders]=await Promise.all([pyRpc('py_list_tasks_v212',{p_bucket:pyFieldBucket,p_search:pyFieldQuery,p_page:pyFieldPage}),pyCan('field')?check(await db.from('py_staff').select('id,display_name').eq('role','contratista').eq('active',true)):[],pyCan('field')?pyConfirmed():[]]);
  const tasks=listing.rows||[],total=Number(listing.total||0);
  if(pyFieldPage>0&&!tasks.length){pyFieldPage=Math.max(0,Math.ceil(total/25)-1);return pyOpen(v)}
  let canField=pyCan('field');let html=pyHead(canField?'Órdenes técnicas y contratistas':'Honorarios y desembolsos autorizados',canField?'Gestiona trabajos y revisiones. Solo Gerencia puede autorizar desembolsos.':'Consulta órdenes con aval de Gerencia y registra únicamente transferencias realizadas.');
  html+='<div class="py-field-tabs" role="group" aria-label="Estados de órdenes">'+allowedBuckets.map(([k,label])=>'<button type="button" data-field-bucket="'+k+'" aria-pressed="'+(k===pyFieldBucket)+'" class="'+(k===pyFieldBucket?'primary':'')+'">'+label+'</button>').join('')+'</div>';
  if(pyCan('field')&&pyFieldBucket==='active')html+=pyForm('pyTask','Asignar trabajo',pySelect('tech','Técnico',tech.map(t=>[t.id,t.display_name]))+pySelect('order','Pedido relacionado',[['','Servicio independiente'],...pyOptsOrders(orders)],null)+pyInput('service','Servicio')+pyInput('customer','Cliente')+pyInput('phone','Teléfono','tel','required maxlength="30"')+pyInput('department','Departamento')+pyInput('city','Municipio')+pyInput('address','Dirección','text','required maxlength="300"')+pyInput('schedule','Fecha y hora (Colombia)','datetime-local')+pyInput('amount','Honorarios del técnico (COP)','text','required inputmode="numeric" maxlength="18" placeholder="Ej. 85.000"')+pyArea('description','Instrucciones','required maxlength="1500"')+pySelect('template','Plantilla de evidencias',Object.keys(pyTech.templates),null),'Asignar orden','<h4>Etapas obligatorias de esta orden</h4><p>Adapta las etapas y cantidades al alcance real del proyecto. Si exiges identificación, se cuentan elementos distintos (poste y abscisa, código NAP, código de mufla, etc.).</p><div id="pyPlanEdit"></div><button type="button" id="pyAddStage">+ Agregar etapa</button><p><small>La firma del cliente se añade aparte. Hasta 12 etapas y 500 elementos por orden.</small></p>');
  html+='<h3>'+esc(allowedBuckets.find(([k])=>k===pyFieldBucket)?.[1])+'</h3><form id="pyFieldSearch" class="py-field-search"><input maxlength="150" name="q" value="'+esc(pyFieldQuery)+'" placeholder="'+(canField?'Buscar servicio, cliente, ciudad o técnico':'Buscar servicio, técnico o referencia bancaria')+'" aria-label="Buscar órdenes"><button>Buscar</button></form>'+pyTable(canField?['Servicio','Cliente','Técnico','Agenda','Estado','Honorarios']:['Servicio','Técnico','Agenda','Estado','Honorarios'],tasks.map(t=>[t.service,...(canField?[t.customer_name]:[]),t.technician_name||tech.find(x=>x.id===t.technician_id)?.display_name||t.technician_id,pyDate(t.scheduled_at),t.status==='En revisión'&&t.technical_review_at?'Revisada · Falta aval':t.status,money(t.approved_amount)]))+'<div class="row" style="margin:12px 0"><button id="pyFieldPrev" '+(pyFieldPage===0?'disabled':'')+'>Anterior</button><p>Página '+(pyFieldPage+1)+' de '+Math.max(1,Math.ceil(total/25))+' · '+total+' órdenes</p><button id="pyFieldNext" '+((pyFieldPage+1)*25>=total?'disabled':'')+'>Siguiente</button></div><div class="py-box"><h3>Detalle de la orden</h3><label>Orden<select id="pyTaskSelect"><option value="">Selecciona…</option>'+pyOpt(tasks.map(t=>[t.id,t.service+' · '+(canField?t.customer_name:t.technician_name)+' · '+(t.status==='En revisión'&&t.technical_review_at?'Revisada · Falta aval':t.status)+' · '+pyDate(t.scheduled_at)]))+'</select></label><div id="pyTaskDetail"></div></div>';
  if(!pyShow(v,token,html))return;
  $(v).querySelectorAll('[data-field-bucket]').forEach(b=>b.onclick=()=>{pyFieldBucket=b.dataset.fieldBucket;pyFieldPage=0;pyFieldQuery='';pyOpen(v)});
  $('pyFieldSearch').onsubmit=e=>{e.preventDefault();pyFieldQuery=pyVal(e.target,'q');pyFieldPage=0;pyOpen(v)};
  $('pyFieldPrev').onclick=()=>{pyFieldPage=Math.max(0,pyFieldPage-1);pyOpen(v)};$('pyFieldNext').onclick=()=>{pyFieldPage++;pyOpen(v)};
  if($('pyTask')){
   let form=$('pyTask');pyRenderPlan(pyTech.templates[form.elements.template.value||'General']);
   form.elements.template.onchange=()=>pyRenderPlan(pyTech.templates[form.elements.template.value]);
   $('pyAddStage').onclick=()=>{let plan=pyPlanRows();if(plan.length<12)pyRenderPlan([...plan,{label:'',instructions:'',minimum:1,reference_required:false}])};
  }
  pyBind('pyTask',async f=>{await pyRpc('py_create_task_v212',{p_tech:pyVal(f,'tech'),p_order:pyVal(f,'order')||null,p_service:pyVal(f,'service'),p_customer:pyVal(f,'customer'),p_phone:pyVal(f,'phone'),p_department:pyVal(f,'department'),p_city:pyVal(f,'city'),p_address:pyVal(f,'address'),p_schedule:new Date(pyVal(f,'schedule')+'-05:00').toISOString(),p_description:pyVal(f,'description'),p_amount:pyCopWhole(f,'amount'),p_template:pyVal(f,'template'),p_plan:pyReadPlan()});pyFieldQuery='';pyFieldPage=0;await pyOpen(v)});
  if($('pyTask'))$('pyTask').elements.order.onchange=()=>{let f=$('pyTask'),o=orders.find(o=>o.id===f.elements.order.value);if(o){for(let [k,x] of Object.entries({customer:o.customer_name,phone:o.customer_phone,department:o.department,city:o.city}))f.elements[k].value=x}};
  $('pyTaskSelect').onchange=async()=>{
   let t=tasks.find(t=>t.id===$('pyTaskSelect').value),d=$('pyTaskDetail');
   if(!t){d.replaceChildren();return}
   let fieldAllowed=pyCan('field'),rating=Number(t.rating||0),statusMessage={
    'Asignada':'Esperando la llegada del contratista.',
    'En curso':'El técnico debe completar las evidencias, la firma y enviar el informe antes de que se habilite el aval.',
    'Corrección':'El técnico debe corregir y reenviar el informe.',
    'En revisión':t.technical_review_at?'Revisión técnica registrada. Pendiente del aval de Gerencia.':'Listo para revisión técnica de las evidencias y del valor de mano de obra.',
    'Aprobada':'✓ Aval registrado. Desembolso pendiente de la transferencia bancaria.',
    'Pago registrado':'✓ Transferencia registrada con referencia bancaria.',
    'Cancelada':'Orden cancelada.'
   }[t.status]||t.status;
   d.innerHTML=fieldAllowed?'<p><b>'+esc(t.service)+'</b><br>'+esc(t.customer_name)+' · '+esc(t.city)+'<br>'+esc(t.address)+'</p><div class="py-info"><b>'+esc(t.status)+'</b> · '+esc(statusMessage)+'</div><p><b>Honorarios autorizados:</b> '+esc(money(t.approved_amount))+'</p><p><b>Instrucciones:</b> '+esc(t.description)+'</p><p><b>Informe:</b> '+esc(t.report||'Pendiente')+'<br><b>Recibe:</b> '+esc(t.client_name||'—')+'<br><b>Cliente conforme:</b> '+(t.client_consent?'Sí':'Pendiente')+'<br><b>Calificación:</b> '+(rating>=1&&rating<=5?'<span style="color:#b67600;font-size:21px">'+('★'.repeat(rating)+'☆'.repeat(5-rating))+'</span> '+rating+'/5':'Sin calificar')+'<br><b>Revisión:</b> '+esc(t.review_note||'—')+'</p>':'<h3>'+esc(t.service)+'</h3><p><b>Técnico:</b> '+esc(t.technician_name||'—')+'</p><div class="py-info">'+esc(statusMessage)+'</div><p><b>Honorarios:</b> '+esc(money(t.approved_amount))+'</p><p><b>Aval de Gerencia:</b> '+esc(t.authorization_at?pyDate(t.authorization_at):'Registro anterior a V21.3')+'</p><p><b>Pago registrado:</b> '+esc(t.status==='Pago registrado'?(t.paid_at?pyDate(t.paid_at):'Registro anterior a V21.3'):'Pendiente')+'</p>';
   if(fieldAllowed&&t.technical_review_at)d.insertAdjacentHTML('beforeend','<div class="py-info"><b>Revisión técnica:</b> '+esc(t.technical_reviewer_name||'Personal autorizado')+' · '+esc(pyDate(t.technical_review_at))+'<br>'+esc(t.technical_review_note||'')+'</div>');
   if(pyCan('payout')&&t.payment_reference)d.insertAdjacentHTML('beforeend','<p><b>Referencia de transferencia:</b> '+esc(t.payment_reference)+'</p>');
   if(fieldAllowed){
    let arrival=t.arrival_at?'<b>✓ Llegada registrada:</b> '+esc(pyDate(t.arrival_at))+'<br>Ubicación: '+esc(Number(t.arrival_lat).toFixed(5))+', '+esc(Number(t.arrival_lon).toFixed(5))+' ± '+esc(Math.round(t.arrival_accuracy))+' m':'<b>Llegada:</b> Sin registro (pendiente o anterior a V21.1)';
    d.insertAdjacentHTML('beforeend','<div class="py-box"><h3>Llegada y novedades</h3><p>'+arrival+'</p><p><b>Novedades:</b> '+(t.has_novelty===true?'Sí, revisar fotos y observaciones':t.has_novelty===false?'Sin novedades':'Sin declaración')+'</p></div><h3>Evidencias del trabajo</h3><div id="pyMedia"><p>Cargando evidencias…</p></div>');
    let complete=false;
    try{
     let [ev,cor]=await Promise.all([pyFieldEvidence(t.id),db.from('py_task_corrections').select('*').eq('task_id',t.id).order('requested_at')]);let corrections=check(cor);
     if($('pyTaskSelect')?.value!==t.id||!$('pyMedia')||!d.isConnected)return;
     let root=$('pyMedia'),groups=[...pyTech.plan(t).map(s=>[s.kind,s.label,s]),['firma','Firma del cliente'],['novedad','Novedades o daños'],['correccion','Fotos de correcciones']];root.replaceChildren();
     complete=pyTech.complete(t,ev)&&!corrections.some(c=>!c.responded_at)&&!!t.client_consent&&!!t.report&&!!t.client_name&&(t.has_novelty==null||!!t.arrival_at&&t.has_novelty===ev.some(e=>e.kind==='novedad'));
     for(let [k,label,stage] of groups){
      const section=document.createElement('section');section.className='py-evidence-group';let head=document.createElement('h4');let items=ev.filter(e=>e.kind===k);head.textContent=label+' · '+(stage?pyTech.count(stage,ev)+'/'+stage.minimum+(stage.reference_required?' elementos distintos':' fotos'):items.length?items.length+' evidencia(s)':['novedad','correccion'].includes(k)?'Sin fotos':'Pendiente');section.append(head);
      for(let e of items){
       let card=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button'),preview=document.createElement('div');
       card.className='py-evidence-card';p.textContent=pyDate(e.created_at)+' · '+Number(e.latitude).toFixed(5)+', '+Number(e.longitude).toFixed(5)+' ± '+Math.round(e.accuracy)+' m';
       card.append(p);if(e.element_ref){let ref=document.createElement('p');ref.textContent='Identificación: '+e.element_ref;card.append(ref)}if(e.correction_id){let info=document.createElement('small');info.textContent='Corrección solicitada: '+(corrections.find(c=>c.id===e.correction_id)?.request_note||'—');card.append(info)}let note=document.createElement('p');note.textContent='Observación: '+(e.note||'Sin observación');card.append(note);
       if(k!=='firma'){let stamp=document.createElement('small');stamp.textContent=e.timestamp_declared?'Timestamp Camera declarado; verifica el sello en la foto.':'Evidencia anterior sin declaración Timestamp.';card.append(stamp)}
       b.textContent='Ver evidencia';b.onclick=async()=>{b.disabled=true;try{let x=check(await db.storage.from('proyentel-evidencias').createSignedUrl(e.object_path,120)),img=document.createElement('img'),a=document.createElement('a');img.src=x.signedUrl;img.alt='Evidencia: '+label;img.loading='lazy';img.onerror=()=>{preview.textContent='La imagen no cargó o el enlace venció. Pulsa Ver evidencia nuevamente.'};a.href=x.signedUrl;a.target='_blank';a.rel='noopener';a.textContent='Abrir imagen completa (2 min)';preview.replaceChildren(img,a)}catch(err){preview.textContent='No se pudo abrir: '+err.message}finally{b.disabled=false}};
       card.append(b,preview);section.append(card);
      }
      root.append(section);
     }
     if(corrections.length){let history=document.createElement('div');history.className='py-box';history.innerHTML='<h3>Historial de correcciones</h3>'+corrections.map(c=>'<p><b>Solicitud '+esc(pyDate(c.requested_at))+':</b> '+esc(c.request_note)+'<br><b>Respuesta:</b> '+esc(c.response||'Pendiente')+(c.responded_at?' · '+esc(pyDate(c.responded_at)):'')+'</p>').join('');root.append(history)}
    }catch(e){if($('pyTaskSelect')?.value!==t.id)return;$('pyMedia').textContent='No se pudo consultar evidencia: '+e.message}
    if($('pyTaskSelect')?.value!==t.id)return;
    if(t.status==='En revisión'||(t.status==='Aprobada'&&!t.authorization_at&&pyCan('payout_authorize'))){
     if(t.arrival_at==null||t.has_novelty==null)d.insertAdjacentHTML('beforeend','<p class="py-info">Orden enviada antes de V21.1: comprueba las evidencias originales. No se inventará una llegada anterior.</p>');
     const opts=t.status==='Aprobada'?(complete?[['Aprobada','Confirmar aval histórico de Gerencia']]:[]):complete?[...(pyCan('payout_authorize')?[['Aprobada','Dar aval y autorizar pago']]:[]),['Revisada','Registrar revisión técnica favorable'],['Corrección','Solicitar corrección']]:[['Corrección','Solicitar corrección']];
     if(t.status==='Aprobada'&&!complete){d.insertAdjacentHTML('beforeend','<p class="py-info">Orden aprobada antes de V21.3 sin evidencias completas. Gerencia debe resolver el caso antes de registrar el pago.</p>');return}
     d.insertAdjacentHTML('beforeend',pyForm('pyReview',pyCan('payout_authorize')?'Revisión y aval de Gerencia':'Revisión técnica',pySelect('status','Decisión',opts)+pyArea('note','Motivo / observación de revisión (mín. 3 caracteres)','required minlength="3" maxlength="1000"'),'Registrar decisión',(complete?'<div id="pyReviewConfirm" hidden>'+pyCheck('verified','Confirmo que revisé el informe, fotos, firma, novedades, correcciones y honorarios. La revisión técnica no autoriza ni realiza la transferencia.')+'</div>':'<p>Faltan requisitos o no se pudieron consultar las evidencias. No se puede autorizar el pago.</p>')+'<div id="pyCorrectionOptions" hidden>'+pyCheck('require_photo','Exigir foto de la corrección')+'<p><small>Usa corrección para aclarar el reporte o aportar evidencia. Si el servicio cambia, solicita una nueva orden y conformidad del cliente.</small></p></div>'));
     const f=$('pyReview');f.elements.status.onchange=()=>{let decision=f.elements.status.value,yes=['Aprobada','Revisada'].includes(decision);if($('pyReviewConfirm'))$('pyReviewConfirm').hidden=!yes;if($('pyCorrectionOptions'))$('pyCorrectionOptions').hidden=f.elements.status.value!=='Corrección';f.querySelector('button[type=submit]').textContent=decision==='Aprobada'?'Dar aval y autorizar pago':decision==='Revisada'?'Enviar revisión a Gerencia':'Solicitar corrección'};
    }else if(t.status==='Asignada')d.insertAdjacentHTML('beforeend',pyForm('pyReview','Cancelar orden',pySelect('status','Decisión',['Cancelada'])+pyArea('note','Motivo (mín. 3 caracteres)','required minlength="3" maxlength="1000"'),'Cancelar orden'));
   }
   if(pyCan('payout')&&t.status==='Aprobada'&&!t.authorization_at)d.insertAdjacentHTML('beforeend','<p class="py-info">Aprobación anterior a V21.3. Pendiente de confirmación de Gerencia; no se permite registrar el pago todavía.</p>');
   if(pyCan('payout')&&t.status==='Aprobada'&&t.authorization_at)d.insertAdjacentHTML('beforeend',pyForm('pyPayout','Desembolso autorizado (pendiente de transferencia)',pyInput('ref','Referencia bancaria / número de comprobante','text','required minlength="3" maxlength="150" placeholder="Número que entrega el banco"')+pyCheck('verified','Confirmo transferencia realizada por '+money(t.approved_amount)),'Registrar pago realizado','<p>Realiza primero la transferencia. Copia el número de comprobante o transacción real del banco. El registro no mueve dinero.</p>'));
   pyBind('pyReview',async f=>{
    let decision=pyVal(f,'status'),verified=pyBool(f,'verified');if(pyVal(f,'note').length<3)throw Error('Escribe un motivo de revisión de al menos 3 caracteres.');if(decision==='Aprobada'&&!pyCan('payout_authorize'))throw Error('Solo Gerencia puede autorizar el desembolso.');if(['Aprobada','Revisada'].includes(decision)&&!verified)throw Error('Confirma la revisión completa.');
    if(decision==='Aprobada'&&!confirm('¿Dar aval y autorizar el pago de '+money(t.approved_amount)+'? La transferencia todavía debe realizarse.'))return;
    await pyRpc('py_review_task_v212',{p_task:t.id,p_status:decision,p_note:pyVal(f,'note'),p_verified:verified,p_require_photo:pyBool(f,'require_photo')});pyFieldBucket=decision==='Revisada'?'review':pyTech.bucketFor(decision);pyFieldPage=0;pyFieldQuery='';await pyOpen(v);if($('pyTaskSelect')){$('pyTaskSelect').value=t.id;await $('pyTaskSelect').onchange()}
   });
   pyBind('pyPayout',async f=>{if(!pyBool(f,'verified'))throw Error('Verifica la transferencia.');await pyRpc('py_task_payout',{p_task:t.id,p_reference:pyVal(f,'ref')});pyFieldBucket='paid';pyFieldPage=0;pyFieldQuery='';await pyOpen(v);if($('pyTaskSelect')){$('pyTaskSelect').value=t.id;await $('pyTaskSelect').onchange()}});

  };
 }
 }catch(e){if(token===pyEpoch&&pyActive===v)$(v).textContent='No se pudo cargar el módulo: '+e.message}
}

// Gerencia: meta mensual editable, recaudo real, cartera y pendientes operativos.
function pyMonthNow(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit'}).formatToParts(new Date());return p.find(x=>x.type==='year').value+'-'+p.find(x=>x.type==='month').value}
const pyMonthLabel=m=>new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'T12:00:00Z'));
const pyShortMonths=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const pyCompactMoney=n=>'$ '+new Intl.NumberFormat('es-CO',{notation:'compact',maximumFractionDigits:1}).format(Number(n||0));
const pyMgmtKpi=(label,value,desc,view,theme)=>'<article class="mg-kpi '+theme+'"><div><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><span>'+esc(desc)+'</span></div><button type="button" class="mg-link" data-mgmt-view="'+esc(view)+'">Ver detalle <span aria-hidden="true">↗</span></button></article>';
const pyMgmtRow=(label,value,desc='',priority=false)=>'<li><div><span>'+esc(label)+'</span>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</div><b class="mg-count '+(Number(value)>0?(priority?'attention':'active'):'')+'">'+esc(value??0)+'</b></li>';
const pyMgmtPanel=(title,view,rows,kind)=>'<article class="mg-area '+kind+'"><div class="mg-area-head"><h3>'+esc(title)+'</h3><button class="mg-link" type="button" data-mgmt-view="'+esc(view)+'">Ver módulo <span aria-hidden="true">↗</span></button></div><ul>'+rows+'</ul></article>';
/* Capacitación: se opera por número exacto de pedido, nunca por nombre ni fecha. */
function pyTrainingUI217(){
 return '<details class="mg-settings" id="pyTraining217"><summary><b>Capacitación · Limpiar ejercicios ficticios</b></summary>'+
 '<p>Marca por número solamente los pedidos que tú sabes que son ficticios. Seguirán visibles hasta eliminarlos. No se borra nada al marcar.</p>'+
 '<form id="pyTrainingMark217" class="py-form"><div class="py-grid"><label>Número de pedido<input name="order" required maxlength="22" placeholder="PY-000002"></label>'+pyArea('note','Motivo de capacitación','required minlength="3" maxlength="300" placeholder="Ej. Simulación de ventas y logística"')+'</div><button type="submit">Marcar como prueba</button><div class="py-info" role="status" hidden></div></form>'+
 '<p><small>Se protegen los pedidos con pagos en ambiente real, documentos fiscales, gastos u órdenes técnicas vinculadas. Los clientes y la auditoría se conservan.</small></p>'+
 '<button type="button" id="pyTrainingListBtn217">Ver ejercicios marcados</button><div id="pyTrainingList217" aria-live="polite"></div></details>';
}
async function pyTrainingRefresh217(v){
 const root=$('pyTrainingList217');if(!root)return;root.textContent='Cargando ejercicios…';
 try{
  const result=await pyRpc('py_list_training_v217',{});if(!root.isConnected)return;
  const rows=result?.rows||[];
  root.innerHTML='<p><strong>'+esc(result?.total||0)+' pedidos marcados</strong> · últimos 100</p>'+
  (rows.length?'<form id="pyTrainingDelete217"><div class="py-table"><table><thead><tr><th>Seleccionar</th><th>Pedido</th><th>Estado</th><th>Motivo</th><th>Protección</th><th>Acción</th></tr></thead><tbody>'+
  rows.map(r=>'<tr><td><input type="checkbox" name="training_order" value="'+esc(r.order_number)+'" '+(r.blocked?'disabled':'')+' aria-label="Seleccionar '+esc(pyCode(r.order_number))+'"></td><td>'+esc(pyCode(r.order_number))+'</td><td>'+esc(r.status)+'</td><td>'+esc(r.note)+'</td><td>'+esc(r.blocked||'Apto para limpieza')+'</td><td><button type="button" data-unmark-training217="'+esc(r.order_number)+'">Quitar marca</button></td></tr>').join('')+
  '</tbody></table></div><button type="submit" class="py-training-delete217">Eliminar pruebas seleccionadas</button><div class="py-info" role="status" hidden></div></form>':'<p>No hay ejercicios marcados.</p>');
  root.querySelectorAll('[data-unmark-training217]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Quitar la marca de capacitación? El pedido no se borrará.'))return;b.disabled=true;try{await pyRpc('py_mark_training_v217',{p_number:Number(b.dataset.unmarkTraining217),p_mark:false,p_note:null});await pyTrainingRefresh217(v)}catch(e){alert(e.message||'No se pudo quitar la marca');b.disabled=false}});
  pyBind('pyTrainingDelete217',async form=>{
   const selected=[...form.querySelectorAll('input[name=training_order]:checked:not(:disabled)')].map(x=>Number(x.value));
   if(!selected.length)throw Error('Selecciona al menos un ejercicio apto.');
   if(!confirm('¿Eliminar definitivamente '+selected.length+' pedidos de capacitación? '+selected.map(pyCode).join(', ')+'. Se borrarán sus cotizaciones, guías y pagos sandbox asociados. No se puede deshacer.'))return;
   const phrase=prompt('Segunda confirmación. Escribe exactamente ELIMINAR PRUEBAS para continuar.');
   if(phrase!=='ELIMINAR PRUEBAS'){pyStatus(form,'Operación cancelada. No se eliminó nada.');return;}
   const deleted=await pyRpc('py_delete_training_v217',{p_numbers:selected,p_confirmation:phrase});
   alert('Se eliminaron '+deleted+' pedidos de capacitación. Los registros protegidos y clientes se conservan.');
   await pyOpen(v);
  });
 }catch(e){if(root.isConnected)root.textContent='No se pudo consultar: '+(e.message||'Ejecuta primero la migración V21.6.2.')}
}
function pyTrainingBind217(v){
 const button=$('pyTrainingListBtn217');if(!button)return;
 button.onclick=()=>pyTrainingRefresh217(v);
 pyBind('pyTrainingMark217',async f=>{
  const raw=pyVal(f,'order').toUpperCase().replace(/^PY-/,''),number=Number(raw);
  if(!/^\d+$/.test(raw)||!Number.isSafeInteger(number)||number<1)throw Error('Escribe un número de pedido válido.');
  if(!confirm('¿Confirmas que '+pyCode(number)+' es un ejercicio ficticio de capacitación? Al marcarlo no se borrará.'))return;
  await pyRpc('py_mark_training_v217',{p_number:number,p_mark:true,p_note:pyVal(f,'note')});
  f.reset();pyStatus(f,'Ejercicio marcado. Podrás seleccionarlo para eliminarlo al terminar la capacitación.');await pyTrainingRefresh217(v);
 });
}

async function pyManagement(v,token){
 if(!pyCan('management'))return;
 pyMonth=pyMonth||pyMonthNow();
 let m=await pyRpc('py_management_summary',{p_month:pyMonth+'-01'});
 let goal=Number(m.goal||200000000),collected=Number(m.collected||0),pct=goal>0?collected/goal*100:0,balance=Math.max(0,goal-collected),pctText=pct.toLocaleString('es-CO',{maximumFractionDigits:1})+'%';
 let year=pyMonth.slice(0,4),raw=m.months||[];
 let months=pyShortMonths.map((label,i)=>{let key=year+'-'+String(i+1).padStart(2,'0');let value=raw.find(x=>x.month.slice(0,7)===key);return {key,label,collected:Number(value?.collected||0)}});
 let max=Math.max(1,...months.map(x=>x.collected),goal),step=Math.pow(10,Math.floor(Math.log10(max))),scale=Math.ceil(max/step)*step;
 let chart=months.map(x=>{let current=x.key===pyMonth,ratio=Math.max(0,Math.min(100,x.collected/scale*100)),full=pyMonthLabel(x.key+'-01')+': '+money(x.collected);return '<button class="mg-month '+(current?'is-current':'')+'" type="button" data-mgmt-month="'+esc(x.key)+'" aria-pressed="'+current+'" title="'+esc(full)+'" aria-label="'+esc(full)+'"><span class="mg-bar-space"><span class="mg-bar" style="height:'+ratio+'%"><span class="mg-bar-value">'+esc(x.collected?pyCompactMoney(x.collected):'0')+'</span></span></span><span class="mg-month-label">'+esc(x.label)+'</span></button>'}).join('');
 let html='<div class="mg-header"><div><h2>Inicio de Gerencia</h2><p>Ventas, operación y finanzas</p></div><div class="mg-toolbar"><label for="pyMonthChoice"><small>Mes del informe</small><input type="month" id="pyMonthChoice" min="2000-01" max="2099-12" value="'+esc(pyMonth)+'"></label><button type="button" data-py-refresh>↻ Actualizar</button></div></div>'+
 '<div class="mg-main"><section class="mg-goal"><div class="mg-goal-head"><span class="mg-eyebrow">Meta mensual de ventas cobradas</span><span class="mg-period">'+esc(pyMonthLabel(pyMonth+'-01'))+'</span></div><div class="mg-goal-numbers"><div><h2>'+esc(money(collected))+'</h2><p>de <strong>'+esc(money(goal))+'</strong>'+(m.goal==null?' <span class="mg-proposed">· Sugerida</span>':'')+'</p></div><strong class="mg-pct">'+esc(pctText)+'</strong></div><div role="progressbar" aria-label="Avance de la meta mensual" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.max(0,Math.min(100,Math.round(pct)))+'" class="mg-goal-track"><span style="width:'+Math.max(0,Math.min(100,pct))+'%"></span></div><div class="mg-goal-detail"><span>'+esc(pct>=100?'¡Meta alcanzada!':'Faltan '+money(balance))+'</span><span>'+esc(m.paid_count||0)+' pagos aprobados</span></div><form id="pyGoal" class="mg-goal-form"><label>Editar meta del mes (COP)<input name="amount" required inputmode="numeric" maxlength="18" value="'+esc(String(goal))+'"></label><button type="submit" class="primary">Guardar meta</button><div class="py-info" role="status" hidden></div></form></section>'+
 '<section class="mg-chart"><div class="mg-chart-head"><div><h3>Ventas cobradas por mes</h3><small>Selecciona una barra para consultar su mes.</small></div><b class="mg-year">'+esc(year)+'</b></div><div class="mg-chart-scroll"><div class="mg-plot"><div class="mg-axis" aria-hidden="true"><span>'+esc(pyCompactMoney(scale))+'</span><span>'+esc(pyCompactMoney(scale/2))+'</span><span>$ 0</span></div><div class="mg-columns">'+chart+'</div></div></div><div class="mg-chart-footer"><span><i></i> Recaudo registrado</span><strong>'+esc(pyMonthLabel(pyMonth+'-01'))+': '+esc(money(collected))+'</strong></div></section></div>'+
 '<div class="mg-kpis">'+pyMgmtKpi('Cotizaciones aceptadas del mes',money(m.accepted_month),'Valor comercial, no dinero recibido','orders15','mg-kpi-blue')+pyMgmtKpi('Aceptadas del mes sin pago',money(m.pending_month),'Pendientes de recaudo','payments21','mg-kpi-orange')+pyMgmtKpi('Cartera de pedidos sin pago',money(m.pending_total),'Acumulado de todos los meses','payments21','mg-kpi-green')+'</div>'+
 '<div class="mg-section-head"><h3>Pendientes por área</h3><small>Acumulado al día de hoy</small></div><div class="mg-areas">'+
 pyMgmtPanel('Comercial','orders15',pyMgmtRow('Solicitudes por gestionar',m.received,'Recibidas o en verificación',true)+pyMgmtRow('Cotizaciones pendientes',m.quotes,money(m.quote_amount)+' cotizados',true),'mg-commercial')+
 pyMgmtPanel('Logística','logistics21',pyMgmtRow('Pedidos sin despachar',m.dispatch_pending,'Confirmados o en preparación',true)+pyMgmtRow('En tránsito',m.in_transit,'Despachados, sin entregar')+pyMgmtRow('Envíos vencidos',m.overdue_shipments,'Fecha prevista superada',true)+pyMgmtRow('Incidencias de envío',m.incidents,'Requieren seguimiento',true),'mg-logistics')+
 pyMgmtPanel('Coordinación técnica','field21',pyMgmtRow('Informes por revisar',m.review_orders,'Servicios de contratistas',true)+pyMgmtRow('Pendientes de aval',m.awaiting_authorization,'Revisadas por el equipo',true)+pyMgmtRow('Honorarios por pagar',m.payout_pending,money(m.payout_amount)+' autorizados',true),'mg-technical')+
 '<article class="mg-area mg-admin"><div class="mg-area-head"><h3>Administración</h3></div><ul>'+pyMgmtRow('Registros fiscales pendientes',m.invoices_pending,'Cargados, aún sin validar',true)+pyMgmtRow('Productos sin inventario confirmado',m.stock_unknown,'Productos visibles',true)+'</ul><div class="mg-area-actions"><button class="mg-link" type="button" data-mgmt-view="finance21">Contabilidad ↗</button><button class="mg-link" type="button" data-mgmt-view="catalog11">Catálogo ↗</button></div></article></div>'+
 pyTrainingUI217()+
 '<details class="mg-settings"><summary><b>Pedidos de prueba excluidos ('+esc(m.excluded_count||0)+')</b></summary><p>Excluye pedidos ficticios de los indicadores sin modificar los registros contables.</p><form id="pyExclude" class="py-form"><div class="py-grid"><label>Número de pedido<input name="order" required maxlength="22" placeholder="PY-000002"></label>'+pySelect('action','Acción',[['exclude','Excluir del tablero'],['restore','Volver a incluir']],null)+pyArea('note','Motivo','required minlength="3" maxlength="500"')+'</div><button type="submit" class="primary">Guardar decisión</button><div class="py-info" role="status" hidden></div></form>'+pyTable(['Pedido excluido','Motivo','Actualización'],(m.excluded_orders||[]).map(x=>[pyCode(x.order_number),x.note,pyDate(x.updated_at)]))+'</details><p class="mg-footnote">Ventas cobradas: pagos aprobados en ambiente real, por fecha de registro en Colombia. Se excluyen pruebas sandbox; las pruebas manuales deben identificarse. No sustituye estados financieros.</p>';
 if(!pyShow(v,token,html))return;
 pyTrainingBind217(v);
 $('pyMonthChoice').onchange=()=>{let value=$('pyMonthChoice').value;if(/^\d{4}-(0[1-9]|1[0-2])$/.test(value)){pyMonth=value;pyOpen(v)}};
 $(v).querySelectorAll('[data-mgmt-month]').forEach(b=>b.onclick=()=>{pyMonth=b.dataset.mgmtMonth;pyOpen(v)});
 $(v).querySelectorAll('[data-mgmt-view]').forEach(b=>b.onclick=()=>{let nav=$('nav11').querySelector('[data-view="'+b.dataset.mgmtView+'"]');if(nav&&!nav.hidden)nav.click()});
 pyBind('pyGoal',async f=>{let n=pyCopWhole(f,'amount');if(n<1)throw Error('La meta debe ser mayor a cero.');await pyRpc('py_set_monthly_goal',{p_month:pyMonth+'-01',p_amount:n});await pyOpen(v)});
 pyBind('pyExclude',async f=>{let raw=pyVal(f,'order').toUpperCase().replace(/^PY-/,''),n=Number(raw);if(!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<1)throw Error('Escribe un número de pedido válido.');let exclude=pyVal(f,'action')==='exclude';if(!confirm((exclude?'¿Excluir':'¿Volver a incluir')+' el pedido '+pyCode(n)+' de los indicadores de Gerencia? No se modifica su contabilidad.'))return;await pyRpc('py_set_dashboard_exclusion',{p_order_number:n,p_active:exclude,p_note:pyVal(f,'note')});await pyOpen(v)});
}
let pyFinRequest=0;
async function pyFinanceCatalog(token){
 let ticket=++pyFinRequest,root=$('pyFinRows');if(!root)return;root.textContent='Consultando costos…';
 try{let data=await pyRpc('py_financial_catalog',{p_search:pyFinSearch,p_page:pyFinPage});if(token!==pyEpoch||ticket!==pyFinRequest||!root.isConnected)return;
 let rows=data.rows||[],total=Number(data.total||0);if(!rows.length&&pyFinPage>0){pyFinPage=Math.max(0,Math.ceil(total/50)-1);return pyFinanceCatalog(token)}
 let heads=['Producto','Categoría','Precio actual','Costo actual','Utilidad bruta por unidad','Estado'],values=rows.map(r=>[r.name,r.cat,money(r.price),money(r.cost),r.price!=null&&r.cost!=null?money(Number(r.price)-Number(r.cost)):'Sin confirmar',r.active?'Visible':'Oculto']);
 root.innerHTML='<button id="pyFinCsv">Exportar página CSV</button>'+pyTable(heads,values)+'<div class="row"><button id="pyFinPrev" '+(pyFinPage<=0?'disabled':'')+'>Anterior</button><p>Página '+(pyFinPage+1)+' de '+Math.max(1,Math.ceil(total/50))+' · '+total+' productos</p><button id="pyFinNext" '+((pyFinPage+1)*50>=total?'disabled':'')+'>Siguiente</button></div>';
 $('pyFinCsv').onclick=()=>download11('costos-contabilidad.csv',[heads,...values]);$('pyFinPrev').onclick=()=>{pyFinPage--;pyFinanceCatalog(token)};$('pyFinNext').onclick=()=>{pyFinPage++;pyFinanceCatalog(token)};
 }catch(e){if(token===pyEpoch&&ticket===pyFinRequest)root.textContent='No se pudo consultar: '+e.message}
}

let pyLogHistory=false,pyLogMonth='',pyLogSearch='',pyLogPage=0,pyLogFeedback='';
const pyLogNowMonth=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
const pyLogUrl=o=>new URL('tracking.html?token='+encodeURIComponent(o.token),location.href).href;
const pyLogState=o=>o.order_status==='Cancelado'?'Cancelado':o.order_status==='Entregado'?'Entregado':o.shipment_status==='Incidencia'?'Incidencia':o.order_status==='Despachado'?'Despachado':o.shipment_status||'Pendiente';
function pyLogActions(o,i){
 let a=o.order_status==='Cancelado'?'':'<button type="button" data-ship-edit="'+i+'">'+(o.shipment_id?'Ver / actualizar':'Registrar envío')+'</button>';
 if(o.delivery_type==='Nacional'&&o.token&&o.tracking_code&&o.order_status!=='Cancelado'){
  a+='<button class="py-log-secondary" type="button" data-ship-share="'+i+'">Compartir guía</button>';
 }
 return a;
}
function pyLogRow(o,i){
 let state=pyLogState(o),type=o.delivery_type||'Por definir';
 return '<tr><td><b>'+esc(pyCode(o.order_number))+'</b><small>'+esc(o.customer_name)+'</small></td><td>'+esc([o.city,o.department].filter(Boolean).join(', '))+'</td><td>'+esc(type)+(type==='Nacional'?'<small>'+esc(o.carrier||'')+' · '+esc(o.tracking_code||'Sin guía')+'</small>':'')+'</td><td><span class="py-log-state '+(state==='Entregado'?'good':state==='Incidencia'?'warn':'')+'">'+esc(state)+'</span>'+(o.eta&&state!=='Entregado'?'<small>Prevista: '+esc(o.eta)+'</small>':'')+'</td><td>'+esc(pyDate(o.record_at))+'</td><td><div class="py-log-actions">'+pyLogActions(o,i)+'</div></td></tr>';
}
async function pyLogistics(v,token){
 if(!pyLogMonth)pyLogMonth=pyLogNowMonth();
 let data=await pyRpc('py_logistics_list_v215',{p_history:pyLogHistory,p_month:pyLogMonth+'-01',p_query:pyLogSearch,p_offset:pyLogPage*25});
 let rows=data.rows||[],total=Number(data.total||0);
 if(pyLogPage>0&&!rows.length){pyLogPage=Math.max(0,Math.ceil(total/25)-1);return pyOpen(v)}
 let html='<div class="py-log-top"><div><h2>Logística y envíos</h2><p>Registra entregas propias o envíos con transportadora.</p></div><button data-py-refresh>Actualizar</button></div>'+
 '<div class="py-log-tabs"><button id="pyLogPending" class="'+(!pyLogHistory?'primary':'')+'">Pendientes</button><button id="pyLogHistory" class="'+(pyLogHistory?'primary':'')+'">Historial</button></div>'+
 '<form id="pyLogSearch" class="py-log-search">'+(pyLogHistory?'<label>Mes de cierre<input type="month" name="month" value="'+esc(pyLogMonth)+'" required></label>':'')+'<label>Buscar<input name="q" maxlength="150" value="'+esc(pyLogSearch)+'" placeholder="Pedido, cliente, ciudad o guía"></label><button type="submit">Buscar</button></form>'+
 '<p class="py-log-count">'+total+' '+(pyLogHistory?'pedidos en el historial del mes':'pedidos pendientes · incluye meses anteriores')+'</p>'+
 (pyLogFeedback?'<p class="py-log-feedback" role="status">'+esc(pyLogFeedback)+'</p>':'')+
 '<div class="py-table py-log-table"><table><thead><tr><th>Pedido / cliente</th><th>Destino</th><th>Entrega</th><th>Estado</th><th>Actualización / cierre</th><th>Acción</th></tr></thead><tbody>'+rows.map(pyLogRow).join('')+(rows.length?'':'<tr><td colspan="6">No hay pedidos en esta vista.</td></tr>')+'</tbody></table></div>'+
 '<div class="py-log-pages"><button id="pyLogPrev" '+(pyLogPage===0?'disabled':'')+'>Anterior</button><small>Página '+(pyLogPage+1)+' de '+Math.max(1,Math.ceil(total/25))+'</small><button id="pyLogNext" '+((pyLogPage+1)*25>=total?'disabled':'')+'>Siguiente</button></div>'+
 '<dialog id="pyLogDialog" class="py-log-dialog"></dialog>';
 if(!pyShow(v,token,html))return;
 pyLogFeedback='';
 const switchTo=history=>{pyLogHistory=history;pyLogPage=0;pyLogSearch='';pyOpen(v)};
 $('pyLogPending').onclick=()=>switchTo(false);
 $('pyLogHistory').onclick=()=>switchTo(true);
 $('pyLogSearch').onsubmit=e=>{e.preventDefault();pyLogSearch=pyVal(e.target,'q');if(pyLogHistory)pyLogMonth=pyVal(e.target,'month');pyLogPage=0;pyOpen(v)};
 $('pyLogPrev').onclick=()=>{pyLogPage--;pyOpen(v)};
 $('pyLogNext').onclick=()=>{pyLogPage++;pyOpen(v)};
 $(v).querySelectorAll('[data-ship-edit]').forEach(b=>b.onclick=()=>pyLogEdit(rows[Number(b.dataset.shipEdit)]));
 $(v).querySelectorAll('[data-ship-share]').forEach(b=>b.onclick=()=>pyLogShare(rows[Number(b.dataset.shipShare)]));
}
function pyLogEdit(o){
 let d=$('pyLogDialog'),state=pyLogState(o);
 let statuses=o.order_status==='Entregado'||o.shipment_status==='Entregado'?['Entregado']:o.order_status==='Despachado'?['Despachado','Entregado','Incidencia']:['Preparando','Despachado','Entregado','Incidencia'];
 let type=o.delivery_type||'',defaultState=state==='Pendiente'?'Preparando':state;
 d.innerHTML='<div class="py-log-dialog-head"><div><h2>'+esc(pyCode(o.order_number))+'</h2><p>'+esc(o.customer_name)+' · '+esc(o.city)+'</p></div><button type="button" data-close-log>✕</button></div>'+
 '<form id="pyShip"><fieldset class="py-log-mode"><legend>¿Cómo se entrega?</legend><label><input type="radio" name="type" value="Local" required '+(type==='Local'?'checked':'')+'><span><b>Local</b><small>Entrega propia en Cali · sin guía</small></span></label><label><input type="radio" name="type" value="Nacional" required '+(type==='Nacional'?'checked':'')+'><span><b>Nacional</b><small>Envío por transportadora</small></span></label></fieldset>'+
 '<div id="pyLogNational" hidden class="py-log-fields">'+pyInput('carrier','Transportadora','text','maxlength="100" placeholder="Ej. Inter Rapidísimo"')+pyInput('tracking','Número de guía real','text','maxlength="120"')+'</div>'+
 '<div class="py-log-fields">'+pySelect('state','Estado',statuses,null)+pyInput('eta','Entrega prevista (opcional)','date','')+'</div>'+
 '<label>Nota interna (opcional)<textarea name="note" maxlength="500" placeholder="Ej. evidencia recibida por WhatsApp, novedad de entrega"></textarea></label>'+
 '<p id="pyLogHint" class="py-log-count"></p><div class="py-log-actions"><button class="primary" type="submit">Guardar entrega / envío</button><button type="button" data-close-log>Cancelar</button></div><div class="py-info" role="status" hidden></div></form>';
 const f=$('pyShip');
 f.elements.carrier.value=o.carrier&&type==='Nacional'?o.carrier:'';
 f.elements.tracking.value=o.tracking_code||'';
 f.elements.state.value=statuses.includes(defaultState)?defaultState:statuses[0];
 f.elements.eta.value=o.eta||'';f.elements.note.value=o.note||'';
 const sync=()=>{
  let mode=pyVal(f,'type'),national=mode==='Nacional';
  $('pyLogNational').hidden=!national;
  f.elements.carrier.disabled=f.elements.tracking.disabled=!national;
  f.elements.carrier.required=national;
  f.elements.tracking.required=national&&['Despachado','Entregado'].includes(f.elements.state.value);
  $('pyLogHint').textContent=mode==='Local'?'Registro interno. La persona encargada recibe la evidencia del domicilio por WhatsApp.':national?'La guía se podrá compartir con el cliente al guardarla.':'Selecciona el tipo de entrega.';
 };
 f.onchange=sync;sync();
 d.querySelectorAll('[data-close-log]').forEach(b=>b.onclick=()=>d.close());
 pyBind('pyShip',async form=>{
  let mode=pyVal(form,'type'),status=pyVal(form,'state');
  if(!mode)throw Error('Selecciona Local o Nacional.');
  if(o.delivery_type&&mode!==o.delivery_type&&!confirm('¿Cambiar el tipo de entrega? Se reemplazarán los datos de transporte y el enlace anterior dejará de funcionar.'))return;
  if(status==='Entregado'&&state!=='Entregado'&&!confirm('¿Confirmas que el pedido ya fue entregado al cliente?'))return;
  await pyRpc('py_save_shipment_v215',{p_order:o.id,p_type:mode,p_carrier:mode==='Nacional'?pyVal(form,'carrier'):'',p_tracking:mode==='Nacional'?pyVal(form,'tracking'):'',p_status:status,p_eta:pyVal(form,'eta')||null,p_note:pyVal(form,'note')});
  d.close();pyLogFeedback=status==='Entregado'?'Entrega guardada. Puedes consultarla en Historial.':'Envío guardado.';await pyOpen('logistics21');
 });
 d.showModal();
}
function pyLogShare(o){
 if(o.delivery_type!=='Nacional'||!o.token||!o.tracking_code)return;
 let url=pyLogUrl(o),msg='Hola, PROYENTEL te comparte el seguimiento de tu pedido '+pyCode(o.order_number)+'. Transportadora: '+o.carrier+'. Guía: '+o.tracking_code+'. Consulta aquí: '+url;
 let phone=String(o.customer_phone||'').replace(/\D/g,'');if(phone.length===10)phone='57'+phone;
 let d=$('pyLogDialog');
 d.innerHTML='<div class="py-log-dialog-head"><h2>Compartir guía · '+esc(pyCode(o.order_number))+'</h2><button data-close-log>✕</button></div><p><b>'+esc(o.carrier)+'</b> · '+esc(o.tracking_code)+'</p><p>Comparte este enlace privado con el cliente.</p><input id="pyLogLink" readonly value="'+esc(url)+'"><div class="py-log-actions"><button class="primary" id="pyLogCopy">Copiar enlace</button><a class="py-log-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Ver seguimiento</a>'+(/^[1-9]\d{10,14}$/.test(phone)?'<a class="py-log-link" href="https://wa.me/'+phone+'?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>':'')+'</div><p id="pyLogCopyStatus" role="status"></p>';
 d.querySelector('[data-close-log]').onclick=()=>d.close();
 $('pyLogCopy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('pyLogCopyStatus').textContent='Enlace copiado.'}catch(e){$('pyLogLink').select();$('pyLogCopyStatus').textContent='Selecciona y copia el enlace.'}};
 d.showModal();
}

let pyPhotoUrl='',pyPhotoSeq=0;
function pyPhotoReset(){
 pyPhotoSeq++;
 if(pyPhotoUrl){URL.revokeObjectURL(pyPhotoUrl);pyPhotoUrl=''}
 $('pyPhotoImg').removeAttribute('src');$('pyPhotoImg').hidden=true;
 $('pyPhotoPlaceholder').hidden=false;$('pyPhotoFile').value='';
 $('pyPhotoConsent').checked=false;$('pyPhotoRemove').hidden=true;
 $('pyPhotoStatus').textContent='';$('pyPhotoUpload').disabled=false;$('pyPhotoRemove').disabled=false;
}
function pyPhotoCurrent(id,seq){return pyCan('network')&&selected12===id&&$('detail12').open&&!$('app').hidden&&seq===pyPhotoSeq}
async function pyPhotoLoad(id,message=''){
 pyPhotoReset();let seq=pyPhotoSeq;
 if(!pyPhotoCurrent(id,seq))return;
 $('pyPhotoStatus').textContent='Consultando foto…';$('pyPhotoUpload').disabled=true;$('pyPhotoRemove').disabled=true;
 try{
  let bucket=db.storage.from('py-contractor-photos'),files=check(await bucket.list(id,{limit:10,search:'perfil'}));
  if(!pyPhotoCurrent(id,seq))return;
  if(!files.some(x=>x.name==='perfil')){$('pyPhotoStatus').textContent=message||'Sin foto registrada.';return}
  let blob=check(await bucket.download(id+'/perfil'));
  if(!pyPhotoCurrent(id,seq))return;
  pyPhotoUrl=URL.createObjectURL(blob);$('pyPhotoImg').src=pyPhotoUrl;$('pyPhotoImg').hidden=false;$('pyPhotoPlaceholder').hidden=true;$('pyPhotoRemove').hidden=false;
  $('pyPhotoStatus').textContent=message||'Foto privada registrada.';
 }catch(e){if(pyPhotoCurrent(id,seq))$('pyPhotoStatus').textContent='No se pudo consultar la foto. '+(e.message||'Intenta nuevamente.')}finally{if(pyPhotoCurrent(id,seq)){$('pyPhotoUpload').disabled=false;$('pyPhotoRemove').disabled=false}}
}
$('pyPhotoUpload').onclick=async()=>{
 let id=selected12,seq=pyPhotoSeq,f=$('pyPhotoFile').files[0];
 if(!pyPhotoCurrent(id,seq))return;
 if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>2097152||f.size===0){$('pyPhotoStatus').textContent='Selecciona una foto JPG, PNG o WebP de hasta 2 MB.';return}
 if(!$('pyPhotoConsent').checked){$('pyPhotoStatus').textContent='Confirma que tienes autorización del técnico para guardar su foto.';return}
 $('pyPhotoUpload').disabled=true;$('pyPhotoRemove').disabled=true;$('pyPhotoStatus').textContent='Guardando…';
 try{
  check(await db.storage.from('py-contractor-photos').upload(id+'/perfil',f,{upsert:true,contentType:f.type,cacheControl:'0'}));
  if(pyPhotoCurrent(id,seq))await pyPhotoLoad(id,'Foto guardada.');
 }catch(e){if(pyPhotoCurrent(id,seq))$('pyPhotoStatus').textContent='No guardada: '+e.message}
 finally{if(pyPhotoCurrent(id,seq)){$('pyPhotoUpload').disabled=false;$('pyPhotoRemove').disabled=false}}
};
$('pyPhotoRemove').onclick=async()=>{
 let id=selected12,seq=pyPhotoSeq;
 if(!pyPhotoCurrent(id,seq)||!confirm('¿Retirar la foto de esta ficha? No se borrarán los datos ni el historial del técnico.'))return;
 $('pyPhotoUpload').disabled=true;$('pyPhotoRemove').disabled=true;
 try{
  check(await db.storage.from('py-contractor-photos').remove([id+'/perfil']));
  if(pyPhotoCurrent(id,seq))await pyPhotoLoad(id,'Foto retirada.');
 }catch(e){if(pyPhotoCurrent(id,seq))$('pyPhotoStatus').textContent='No se pudo retirar: '+e.message}
 finally{if(pyPhotoCurrent(id,seq)){$('pyPhotoUpload').disabled=false;$('pyPhotoRemove').disabled=false}}
};
$('detail12').addEventListener('close',()=>{selected12=null;pyPhotoReset()});

/* V21.6.2: arte publicitario de campañas. Solo se carga al guardar. */
const pyCampaignArt217={'Seguridad':'seguridad','Cámaras WiFi e IP':'seguridad','Computadores':'computadores','Impresión':'impresion','Redes':'redes','Energía':'energia','Climatización':'climatizacion'};
function pyCampaignArtUrl217(path){
 if(!path||!/^[a-f0-9-]{36}\.(webp|jpg|png)$/.test(path))return '';
 try{return db.storage.from('py-store-creative').getPublicUrl(path).data.publicUrl||''}catch(e){return ''}
}
async function pyCampaignCompress217(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Selecciona una imagen JPG, PNG o WebP de máximo 12 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Imagen inválida.');
  const scale=Math.min(1,700/img.naturalWidth,1600/img.naturalHeight);
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#071426';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  for(const quality of [.87,.75,.62,.48]){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
   if(blob&&blob.type==='image/webp'&&blob.size<=716800)return blob;
  }
  for(const quality of [.8,.65,.5]){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
   if(blob&&blob.size<=716800)return blob;
  }
  throw Error('La imagen sigue siendo demasiado pesada. Reduce su tamaño.');
 }finally{URL.revokeObjectURL(url)}
}

let pyCampaignEdit216=null,pyCampaignFeedback216='';
const pyCampaignDate216=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function pyCampaignStatus216(c,p,today){
 if(!c.enabled)return 'Desactivada';
 if(c.ends_on&&c.ends_on<today)return 'Finalizada';
 if(!p?.active||!p?.image)return 'Sin producto activo / foto';
 if(c.kind==='Oferta'&&(!(Number(p.price)>0)||!(Number(c.reference_price)>Number(p.price))))return 'Revisar precio';
 return c.starts_on>today?'Programada':'En tienda';
}
async function pyCampaigns216(v,token){
 const records=await pyRows('py_store_campaigns','*','updated_at',100);
 const catalog=items||[],today=pyCampaignDate216(),selected=records.find(c=>c.id===pyCampaignEdit216)||null;
 const available=catalog.filter(p=>p.active),byId=new Map(catalog.map(p=>[String(p.id),p]));
 const html='<div class="py-campaign-head216"><div><h2>Publicidad de la tienda</h2><p>Vallas verticales con arte propio. Destacados a la izquierda, ofertas a la derecha. En celulares comparten un carrusel.</p></div><button data-py-refresh>Actualizar</button></div>'+
 '<div class="py-campaign-note216">Si no hay campañas vigentes, la tienda muestra publicidad de categorías con imágenes de referencia, sin descuentos ficticios.</div>'+
 (pyCampaignFeedback216?'<p class="py-campaign-saved216" role="status">'+esc(pyCampaignFeedback216)+'</p>':'')+
 '<div class="py-box"><h3>'+(selected?'Editar campaña':'Crear campaña')+'</h3><form id="pyCampaignForm216">'+
 '<div class="py-campaign-layout216"><div><label>Buscar en el catálogo<input id="pyCampaignSearch216" placeholder="Nombre, categoría o marca" maxlength="100"></label><label>Producto<select name="product" required id="pyCampaignProduct216"><option value="">Selecciona un producto</option></select></label><div class="py-campaign-fields216">'+
 pySelect('kind','Tipo de anuncio',[['Destacado','Destacado · lateral izquierdo'],['Oferta','Oferta · lateral derecho']],null)+
 pyInput('headline','Título corto (opcional)','text','maxlength="65" placeholder="Ej. Cámara IP 4 MP"')+
 pyInput('start','Fecha de inicio','date','required')+pyInput('end','Fecha final','date','')+'</div>'+
 '<div id="pyCampaignOffer216" hidden><label>Precio anterior real (COP)<input name="reference" inputmode="decimal" type="number" min="0.01" max="999999999999.99" step="0.01"></label><p><small>El precio de venta se toma del catálogo. Si necesitas rebajarlo, actualízalo en Precios e inventario. Al terminar la campaña se oculta el anuncio; el precio del catálogo no se revierte.</small></p>'+pyCheck('confirmed','Confirmo que el precio anterior es real y autorizo publicar la oferta.')+'</div>'+
 '<fieldset class="py-campaign-upload217"><legend>Imagen publicitaria (opcional)</legend><label>Subir diseño vertical<input id="pyCampaignArt217" name="creative" type="file" accept="image/jpeg,image/png,image/webp"></label><small>Preferible proporción 1:3 o 1:4, fondo completo, sin precio ni botón impresos. La imagen será pública. JPG, PNG o WebP.</small><p id="pyCampaignArtStatus217" aria-live="polite"></p><button type="button" id="pyCampaignRemoveArt217">Quitar imagen propia</button></fieldset>'+
 pyCheck('enabled','Activar campaña')+
 '<div class="py-log-actions"><button type="submit" class="primary">Guardar campaña</button>'+(selected?'<button type="button" id="pyCampaignNew216">Nueva campaña</button>':'')+'</div><div class="py-info" role="status" hidden></div></div>'+
 '<div class="py-campaign-preview216"><p class="py-campaign-kicker216" id="pyCampaignPreviewKind216">Equipo destacado</p><b id="pyCampaignPreviewTitle216">Selecciona un producto</b><p id="pyCampaignPreviewPrice216"></p><div id="pyCampaignPreviewImage216"></div><small>Vista previa · imagen de referencia</small><span class="py-campaign-demo217">Ver producto ›</span></div></div></form></div>'+
 '<h3>Campañas guardadas <small>(últimas 100)</small></h3><div class="py-table"><table><thead><tr><th>Producto</th><th>Tipo</th><th>Vigencia</th><th>Precio actual</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+
 records.map((c,i)=>{let p=byId.get(String(c.product_id));return '<tr><td>'+esc(p?.name||'Producto no disponible')+'</td><td>'+esc(c.kind)+'</td><td>'+esc(c.starts_on)+' — '+esc(c.ends_on||'Sin fecha final')+'</td><td>'+esc(p?.price==null?'Consultar':money(p.price))+'</td><td><span class="py-campaign-status216">'+esc(pyCampaignStatus216(c,p,today))+'</span></td><td><button type="button" data-edit-campaign216="'+i+'">Editar</button></td></tr>'}).join('')+(records.length?'':'<tr><td colspan="6">Aún no hay campañas programadas.</td></tr>')+'</tbody></table></div>';
 if(!pyShow(v,token,html))return;
 pyCampaignFeedback216='';
 const f=$('pyCampaignForm216'),sel=$('pyCampaignProduct216'),search=$('pyCampaignSearch216');
 let chosen=selected?String(selected.product_id):'',creativePath=selected?.creative_path||null;
 const creativeInput=$('pyCampaignArt217'),removeArt=$('pyCampaignRemoveArt217'),creativeStatus=$('pyCampaignArtStatus217');
 function options(){
  const q=search.value.toLowerCase().trim(),valid=available.filter(p=>[p.name,p.brand,p.cat].join(' ').toLowerCase().includes(q));
  const current=byId.get(chosen);
  const rows=[...valid];if(current&&!rows.some(p=>String(p.id)===chosen))rows.unshift(current);
  sel.innerHTML='<option value="">Selecciona un producto</option>'+pyOpt(rows.map(p=>[String(p.id),p.name+' · '+(p.price==null?'Consultar':money(p.price))+(p.active?'':' · Inactivo')]));
  sel.value=chosen;
 }
 function preview(){
  const offer=f.elements.kind.value==='Oferta',p=byId.get(sel.value);
  $('pyCampaignOffer216').hidden=!offer;f.elements.reference.disabled=!offer;f.elements.reference.required=offer;f.elements.end.required=offer;f.elements.confirmed.disabled=!offer;f.elements.confirmed.required=offer&&f.elements.enabled.checked;
  $('pyCampaignPreviewKind216').textContent=offer?'Oferta especial':'Equipo destacado';
  $('pyCampaignPreviewTitle216').textContent=f.elements.headline.value.trim()||p?.name||'Selecciona un producto';
  $('pyCampaignPreviewPrice216').textContent=p?(p.price==null?'Consultar precio':money(p.price)):'';
  const slot=$('pyCampaignPreviewImage216');slot.replaceChildren();
  const file=creativeInput.files?.[0],asset=p&&pyCampaignArt217[p.cat];
  const src=file?URL.createObjectURL(file):pyCampaignArtUrl217(creativePath)||(asset?'campanas/'+asset+'.webp':'');
  if(src){const img=document.createElement('img');img.src=src;img.alt='Vista previa del arte publicitario';img.onload=()=>{if(file)URL.revokeObjectURL(src)};img.onerror=()=>{if(file)URL.revokeObjectURL(src);slot.textContent='No se pudo cargar el diseño'};slot.append(img)}
  else slot.textContent='Sin pieza de categoría: anuncio tipográfico';
  creativeStatus.textContent=file?'Nueva imagen: '+file.name:creativePath?'Imagen propia guardada':'Se utilizará el diseño de la categoría si existe.';
  removeArt.hidden=!file&&!creativePath;

 }
 f.elements.kind.value=selected?.kind||'Destacado';f.elements.headline.value=selected?.headline||'';
 f.elements.start.value=selected?.starts_on||today;f.elements.end.value=selected?.ends_on||'';
 f.elements.reference.value=selected?.reference_price??'';f.elements.enabled.checked=!!selected?.enabled;
 options();preview();search.oninput=options;sel.onchange=()=>{chosen=sel.value;f.elements.confirmed.checked=false;preview()};
 f.elements.kind.onchange=()=>{f.elements.confirmed.checked=false;preview()};f.elements.reference.oninput=()=>{f.elements.confirmed.checked=false};f.elements.headline.oninput=preview;f.elements.enabled.onchange=preview;creativeInput.onchange=preview;removeArt.onclick=()=>{creativeInput.value='';creativePath=null;preview()};
 if($('pyCampaignNew216'))$('pyCampaignNew216').onclick=()=>{pyCampaignEdit216=null;pyOpen(v)};
 $(v).querySelectorAll('[data-edit-campaign216]').forEach(b=>b.onclick=()=>{pyCampaignEdit216=records[Number(b.dataset.editCampaign216)].id;pyOpen(v)});
 pyBind('pyCampaignForm216',async form=>{
  let kind=pyVal(form,'kind'),ref=kind==='Oferta'?Number(pyVal(form,'reference')):null,p=byId.get(pyVal(form,'product')),enabled=pyBool(form,'enabled');
  if(!p)throw Error('Selecciona un producto.');
  if(enabled&&(!p.active||!p.image))throw Error('Activa el producto y agrega primero su fotografía.');
  if(kind==='Oferta'&&enabled&&(!pyBool(form,'confirmed')||!(Number(p.price)>0)||!(ref>Number(p.price))))throw Error('Confirma el precio anterior real; el precio actual debe ser inferior.');
  let uploaded=null;
  try{
   const file=creativeInput.files?.[0];
   if(file){
    const blob=await pyCampaignCompress217(file),session=check(await db.auth.getUser()),uid=session.user?.id;
    if(!uid)throw Error('Sesión vencida.');
    const path=crypto.randomUUID()+'.'+(blob.type==='image/webp'?'webp':'jpg');
    check(await db.storage.from('py-store-creative').upload(path,blob,{contentType:blob.type,upsert:false,cacheControl:'3600'}));
    uploaded=path;
   }
   await pyRpc('py_save_campaign_v217',{p_id:selected?.id||null,p_product:Number(p.id),p_kind:kind,p_headline:pyVal(form,'headline'),p_starts:pyVal(form,'start'),p_ends:pyVal(form,'end')||null,p_reference:ref,p_enabled:enabled,p_confirmed:kind==='Oferta'&&pyBool(form,'confirmed'),p_creative_path:uploaded||creativePath});
  }catch(e){if(uploaded){try{await db.storage.from('py-store-creative').remove([uploaded])}catch(_){} }throw e}

  pyCampaignEdit216=null;pyCampaignFeedback216='Campaña guardada.';await pyOpen(v);
 });
}
