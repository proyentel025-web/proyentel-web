'use strict';
let pyRole='',pyEpoch=0,pyActive='';
const pyScopes={gerente:['*'],catalogo:['catalog','supplier'],comercial:['orders_read','orders_write','customers_read','customers_write','rewards'],operaciones:['orders_read','network','logistics','field'],contabilidad:['orders_read','customers_read','finance','payout']};
const pyViews={catalog11:'catalog',finance11:'catalog',network11:'network',suppliers13:'supplier',quotes14:'supplier',orders15:'orders_read',customers16:'customers_write',control21:'users',payments21:'finance',finance21:'finance',logistics21:'logistics',rewards21:'rewards',field21:['field','payout']};
const pyCan=s=>!!(pyScopes[pyRole]?.includes('*')||pyScopes[pyRole]?.includes(s));
const pyViewAllowed=v=>[pyViews[v]].flat().some(pyCan);
function pyClear(){pyEpoch++;pyRole='';pyActive='';for(const id of Object.keys(pyViews).filter(k=>k.endsWith('21')))$(id).replaceChildren();$('pyProfile').hidden=$('pyLogout').hidden=true}
$('pyLogout').onclick=()=>$('logout').click();
async function pyGuard(){
 const session=check(await db.auth.getSession()).session;$('app').hidden=true;$('login').hidden=!!session;
 if(!session){pyClear();$('bell12').hidden=true;msg('Inicia sesión con tu cuenta autorizada.');return}
 pyRole=check(await db.rpc('py_role'))||'';
 if(!pyScopes[pyRole]){await db.auth.signOut();pyClear();$('login').hidden=false;msg('Cuenta sin acceso administrativo. Si eres contratista, entra en field.html.');return}
 const staff=check(await db.from('py_staff').select('display_name,role').eq('id',session.user.id).single());
 $('pyProfile').textContent=staff.display_name+' · '+staff.role;$('pyProfile').hidden=$('pyLogout').hidden=false;
 $('bell12').hidden=!pyCan('network');$('app').hidden=false;
 for(const b of $('nav11').querySelectorAll('button[data-view]'))b.hidden=!pyViewAllowed(b.dataset.view);
 if(pyCan('catalog'))await load();else{items=[];costs={};msg('Conectado · '+staff.role)}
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
async function pyOpen(v){
 if(!pyViewAllowed(v)||$('app').hidden)return;pyActive=v;const token=++pyEpoch;$(v).textContent='Cargando…';
 try{
 if(v==='control21'){
  const [staff,audit,apps]=await Promise.all([pyRows('py_staff'),pyRows('py_audit','*','happened_at'),check(await db.from('contractor_applications').select('id,name,email').eq('status','Aprobada').limit(200))]);
  const heads=['Fecha','Usuario','Perfil','Acción','Registro','Campos','Antes','Después'];
  const rows=audit.map(a=>[pyDate(a.happened_at),a.actor_name,a.actor_role,a.action,a.entity+' '+(a.entity_id||''),(a.changed_fields||[]).join(', '),JSON.stringify(a.before_values||{}),JSON.stringify(a.after_values||{})]);
  if(!pyShow(v,token,pyHead('Usuarios y auditoría','Cuentas individuales, permisos por área y registro de cambios. Crea primero la cuenta en Supabase Authentication; no compartas contraseñas.')+
   pyForm('pyStaffForm','Asignar o actualizar perfil',pyInput('email','Correo de la cuenta','email')+pyInput('name','Nombre')+pySelect('role','Perfil',['gerente','catalogo','comercial','operaciones','contabilidad','contratista'])+pySelect('app','Postulación aprobada (solo técnico)',[['','No aplica'],...apps.map(a=>[a.id,a.name+' · '+a.email])],null)+pySelect('active','Acceso',[['true','Activo'],['false','Inactivo']],null),'Guardar perfil')+
   '<h3>Perfiles existentes</h3>'+pyTable(['Nombre','Perfil','Acceso','ID usuario'],staff.map(s=>[s.display_name,s.role,s.active?'Activo':'Inactivo',s.id]))+'<h3>Últimos 100 movimientos</h3><button data-py-export>Exportar CSV</button>'+pyTable(heads,rows)))return;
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
   '<h3>Gastos (últimos 100)</h3><button id="pyExpenseCsv">Exportar gastos CSV</button>'+pyTable(eh,er)+'<h3>Conciliación (últimos 100 registros)</h3>'+pyTable(['Pedido','Medio','Ambiente','Estado','Valor COP'],pay.map(p=>[pyOrderLabel(orders,p.order_id),p.provider,p.environment,p.status,p.amount]))))return;
  $('pySiigo').onclick=async()=>{let b=$('pySiigo');b.disabled=true;try{$('pySiigoResult').textContent=JSON.stringify(check(await db.functions.invoke('siigo-config',{body:{}})),null,2)}catch(e){$('pySiigoResult').textContent='No configurado o error: '+e.message}finally{b.disabled=false}};
  pyBind('pyInvoice',async f=>{if(pyVal(f,'state')==='Validada'&&!confirm('¿La factura fue validada realmente por el proveedor fiscal?'))return;await pyRpc('py_invoice_record',{p_order:pyVal(f,'order'),p_status:pyVal(f,'state'),p_fiscal_name:pyVal(f,'name'),p_fiscal_id:pyVal(f,'doc'),p_provider:pyVal(f,'provider'),p_number:pyVal(f,'number'),p_cufe:pyVal(f,'cufe'),p_note:pyVal(f,'note')});await pyOpen(v)});
  pyBind('pyExpense',async f=>{check(await db.from('py_accounting_expenses').insert({order_id:pyVal(f,'order')||null,category:pyVal(f,'category'),supplier:pyVal(f,'supplier'),document_reference:pyVal(f,'document'),amount:pyNum(f,'amount'),expense_date:pyVal(f,'date'),note:pyVal(f,'note')}));await pyOpen(v)});
  pyExport(v,h,r);$('pyExpenseCsv').onclick=()=>download11('gastos-proyentel.csv',[eh,...er]);
 }else if(v==='logistics21'){
  const [orders,ship]=await Promise.all([pyConfirmed(),pyRows('py_shipments','*','updated_at')]);
  if(!pyShow(v,token,pyHead('Logística y envíos','Registra el transportador y su guía real. El enlace de rastreo es privado por token y no muestra datos personales.')+
   pyForm('pyShip','Registrar / actualizar envío',pyOrderChoice(orders)+pyInput('carrier','Transportadora')+pyInput('tracking','Guía real','text','maxlength="120"')+pySelect('state','Estado',['Preparando','Despachado','Entregado','Incidencia'])+pyInput('eta','Entrega estimada','date','')+pyArea('note','Nota interna','maxlength="500"'),'Guardar envío')+
   '<h3>Envíos</h3>'+pyTable(['Pedido','Transportador','Guía','Estado','Entrega prevista'],ship.map(p=>[pyOrderLabel(orders,p.order_id),p.carrier,p.tracking_code,p.status,p.eta]))+
   '<div class="py-box"><h3>Compartir seguimiento</h3><div class="py-actions" id="pyTrackLinks"></div></div>'))return;
  pyBind('pyShip',async f=>{await pyRpc('py_save_shipment',{p_order:pyVal(f,'order'),p_carrier:pyVal(f,'carrier'),p_tracking:pyVal(f,'tracking'),p_status:pyVal(f,'state'),p_eta:pyVal(f,'eta')||null,p_note:pyVal(f,'note')});await pyOpen(v)});
  for(const s of ship){let a=document.createElement('a');a.href=new URL('tracking.html?token='+encodeURIComponent(s.token),location.href);a.textContent=pyOrderLabel(orders,s.order_id);a.target='_blank';a.rel='noopener';$('pyTrackLinks').append(a)}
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
  const [tasks,tech,orders]=await Promise.all([pyRows('py_tasks','*','scheduled_at'),pyCan('field')?check(await db.from('py_staff').select('id,display_name').eq('role','contratista').eq('active',true)):[],pyCan('field')?pyConfirmed():[]]);
  let html=pyHead('Órdenes técnicas y contratistas','Agenda, evidencias, informe, firma, revisión y autorización. El desembolso se realiza en el banco y se registra aquí después de verificarlo.');
  if(pyCan('field'))html+=pyForm('pyTask','Asignar trabajo',pySelect('tech','Técnico',tech.map(t=>[t.id,t.display_name]))+pySelect('order','Pedido relacionado',[['','Servicio independiente'],...pyOptsOrders(orders)],null)+pyInput('service','Servicio')+pyInput('customer','Cliente')+pyInput('phone','Teléfono','tel','required maxlength="30"')+pyInput('department','Departamento')+pyInput('city','Municipio')+pyInput('address','Dirección','text','required maxlength="300"')+pyInput('schedule','Fecha y hora (Colombia)','datetime-local')+pyInput('amount','Honorarios del técnico (COP)','text','required inputmode="numeric" maxlength="18" placeholder="Ej. 85.000"')+pyArea('description','Instrucciones','required maxlength="1500"'),'Asignar orden');
  html+='<h3>Agenda y trabajos</h3>'+pyTable(['Servicio','Técnico','Agenda','Estado','Valor'],tasks.map(t=>[t.service,tech.find(x=>x.id===t.technician_id)?.display_name||t.technician_id,pyDate(t.scheduled_at),t.status,money(t.approved_amount)]))+'<div class="py-box"><h3>Detalle y revisión</h3><label>Orden<select id="pyTaskSelect"><option value="">Selecciona…</option>'+pyOpt(tasks.map(t=>[t.id,t.service+' · '+t.status+' · '+pyDate(t.scheduled_at)]))+'</select></label><div id="pyTaskDetail"></div></div>';
  if(!pyShow(v,token,html))return;
  pyBind('pyTask',async f=>{await pyRpc('py_create_task',{p_tech:pyVal(f,'tech'),p_order:pyVal(f,'order')||null,p_service:pyVal(f,'service'),p_customer:pyVal(f,'customer'),p_phone:pyVal(f,'phone'),p_department:pyVal(f,'department'),p_city:pyVal(f,'city'),p_address:pyVal(f,'address'),p_schedule:new Date(pyVal(f,'schedule')+'-05:00').toISOString(),p_description:pyVal(f,'description'),p_amount:pyCopWhole(f,'amount')});await pyOpen(v)});
  if($('pyTask'))$('pyTask').elements.order.onchange=()=>{let f=$('pyTask'),o=orders.find(o=>o.id===f.elements.order.value);if(o){for(let [k,x] of Object.entries({customer:o.customer_name,phone:o.customer_phone,department:o.department,city:o.city}))f.elements[k].value=x}};
  $('pyTaskSelect').onchange=async()=>{
   let t=tasks.find(t=>t.id===$('pyTaskSelect').value),d=$('pyTaskDetail');
   if(!t){d.replaceChildren();return}
   let fieldAllowed=pyCan('field'),rating=Number(t.rating||0),statusMessage={
    'Asignada':'Esperando la llegada del contratista.',
    'En curso':'El técnico debe completar las evidencias, la firma y enviar el informe antes de que se habilite el aval.',
    'Corrección':'El técnico debe corregir y reenviar el informe.',
    'En revisión':'Listo para revisión técnica. Revisa todas las evidencias y el monto antes de autorizar el pago.',
    'Aprobada':'✓ Aval registrado. Desembolso pendiente de la transferencia bancaria.',
    'Pago registrado':'✓ Transferencia registrada con referencia bancaria.',
    'Cancelada':'Orden cancelada.'
   }[t.status]||t.status;
   d.innerHTML='<p><b>'+esc(t.service)+'</b><br>'+esc(t.customer_name)+' · '+esc(t.city)+'<br>'+esc(t.address)+'</p><div class="py-info"><b>'+esc(t.status)+'</b> · '+esc(statusMessage)+'</div><p><b>Honorarios autorizados:</b> '+esc(money(t.approved_amount))+'</p><p><b>Instrucciones:</b> '+esc(t.description)+'</p><p><b>Informe:</b> '+esc(t.report||'Pendiente')+'<br><b>Recibe:</b> '+esc(t.client_name||'—')+'<br><b>Cliente conforme:</b> '+(t.client_consent?'Sí':'Pendiente')+'<br><b>Calificación:</b> '+(rating>=1&&rating<=5?'<span style="color:#b67600;font-size:21px">'+('★'.repeat(rating)+'☆'.repeat(5-rating))+'</span> '+rating+'/5':'Sin calificar')+'<br><b>Revisión:</b> '+esc(t.review_note||'—')+'</p>';
   if(t.payment_reference)d.insertAdjacentHTML('beforeend','<p><b>Referencia de transferencia:</b> '+esc(t.payment_reference)+'</p>');
   if(fieldAllowed){
    let arrival=t.arrival_at?'<b>✓ Llegada registrada:</b> '+esc(pyDate(t.arrival_at))+'<br>Ubicación: '+esc(Number(t.arrival_lat).toFixed(5))+', '+esc(Number(t.arrival_lon).toFixed(5))+' ± '+esc(Math.round(t.arrival_accuracy))+' m':'<b>Llegada:</b> Sin registro (pendiente o anterior a V21.1)';
    d.insertAdjacentHTML('beforeend','<div class="py-box"><h3>Llegada y novedades</h3><p>'+arrival+'</p><p><b>Novedades:</b> '+(t.has_novelty===true?'Sí, revisar fotos y observaciones':t.has_novelty===false?'Sin novedades':'Sin declaración')+'</p></div><h3>Evidencias del trabajo</h3><div id="pyMedia"><p>Cargando evidencias…</p></div>');
    let complete=false;
    try{
     let ev=check(await db.from('py_evidence').select('*').eq('task_id',t.id).order('created_at'));
     if($('pyTaskSelect')?.value!==t.id||!$('pyMedia')||!d.isConnected)return;
     let root=$('pyMedia'),groups=[['antes','Antes del servicio'],['proceso','Durante el servicio'],['despues','Después del servicio'],['firma','Firma del cliente'],['novedad','Novedades o daños']];root.replaceChildren();
     complete=groups.slice(0,4).every(([k])=>ev.some(e=>e.kind===k))&&!!t.client_consent&&!!t.report&&!!t.client_name&&(t.has_novelty==null||!!t.arrival_at&&t.has_novelty===ev.some(e=>e.kind==='novedad'));
     for(let [k,label] of groups){
      const section=document.createElement('section');section.className='py-evidence-group';let head=document.createElement('h4');let items=ev.filter(e=>e.kind===k);head.textContent=label+' · '+(items.length?items.length+' evidencia(s)':k==='novedad'?'Sin fotos':'Pendiente');section.append(head);
      for(let e of items){
       let card=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button'),preview=document.createElement('div');
       card.className='py-evidence-card';p.textContent=pyDate(e.created_at)+' · '+Number(e.latitude).toFixed(5)+', '+Number(e.longitude).toFixed(5)+' ± '+Math.round(e.accuracy)+' m';
       card.append(p);let note=document.createElement('p');note.textContent='Observación: '+(e.note||'Sin observación');card.append(note);
       if(k!=='firma'){let stamp=document.createElement('small');stamp.textContent=e.timestamp_declared?'Timestamp Camera declarado; verifica el sello en la foto.':'Evidencia anterior sin declaración Timestamp.';card.append(stamp)}
       b.textContent='Ver evidencia';b.onclick=async()=>{b.disabled=true;try{let x=check(await db.storage.from('proyentel-evidencias').createSignedUrl(e.object_path,120)),img=document.createElement('img'),a=document.createElement('a');img.src=x.signedUrl;img.alt='Evidencia: '+label;img.loading='lazy';img.onerror=()=>{preview.textContent='La imagen no cargó o el enlace venció. Pulsa Ver evidencia nuevamente.'};a.href=x.signedUrl;a.target='_blank';a.rel='noopener';a.textContent='Abrir imagen completa (2 min)';preview.replaceChildren(img,a)}catch(err){preview.textContent='No se pudo abrir: '+err.message}finally{b.disabled=false}};
       card.append(b,preview);section.append(card);
      }
      root.append(section);
     }
    }catch(e){if($('pyTaskSelect')?.value!==t.id)return;$('pyMedia').textContent='No se pudo consultar evidencia: '+e.message}
    if($('pyTaskSelect')?.value!==t.id)return;
    if(t.status==='En revisión'){
     if(t.arrival_at==null||t.has_novelty==null)d.insertAdjacentHTML('beforeend','<p class="py-info">Orden enviada antes de V21.1: comprueba las evidencias originales. No se inventará una llegada anterior.</p>');
     const opts=complete?[['Aprobada','Aprobar trabajo y autorizar pago'],['Corrección','Solicitar corrección']]:[['Corrección','Solicitar corrección']];
     d.insertAdjacentHTML('beforeend',pyForm('pyReview','Aval del servicio',pySelect('status','Decisión',opts)+pyArea('note','Motivo / observación de revisión (mín. 3 caracteres)','required minlength="3" maxlength="1000"'),'Registrar decisión',complete?'<div id="pyReviewConfirm" hidden>'+pyCheck('verified','Confirmo que revisé el informe, fotos, firma, novedades y valor autorizado. Entiendo que el aval no realiza la transferencia.')+'</div>':'<p>Faltan requisitos o no se pudieron consultar las evidencias. No se puede autorizar el pago.</p>'));
     const f=$('pyReview');f.elements.status.onchange=()=>{let yes=f.elements.status.value==='Aprobada';if($('pyReviewConfirm'))$('pyReviewConfirm').hidden=!yes;f.querySelector('button[type=submit]').textContent=yes?'Aprobar y autorizar pago':'Solicitar corrección'};
    }else if(t.status==='Asignada')d.insertAdjacentHTML('beforeend',pyForm('pyReview','Cancelar orden',pySelect('status','Decisión',['Cancelada'])+pyArea('note','Motivo (mín. 3 caracteres)','required minlength="3" maxlength="1000"'),'Cancelar orden'));
   }
   if(pyCan('payout')&&t.status==='Aprobada')d.insertAdjacentHTML('beforeend',pyForm('pyPayout','Desembolso autorizado (pendiente de transferencia)',pyInput('ref','Referencia bancaria')+pyCheck('verified','Confirmo transferencia realizada por '+money(t.approved_amount)),'Registrar pago realizado','<p>Realiza primero la transferencia en el banco. El registro no mueve dinero.</p>'));
   pyBind('pyReview',async f=>{
    let decision=pyVal(f,'status'),verified=pyBool(f,'verified');if(pyVal(f,'note').length<3)throw Error('Escribe un motivo de revisión de al menos 3 caracteres.');if(decision==='Aprobada'&&!verified)throw Error('Confirma la revisión completa antes de autorizar.');
    if(decision==='Aprobada'&&!confirm('¿Dar aval y autorizar el pago de '+money(t.approved_amount)+'? La transferencia todavía debe realizarse.'))return;
    await pyRpc('py_review_task_v211',{p_task:t.id,p_status:decision,p_note:pyVal(f,'note'),p_verified:verified});await pyOpen(v);if($('pyTaskSelect')){$('pyTaskSelect').value=t.id;await $('pyTaskSelect').onchange()}
   });
   pyBind('pyPayout',async f=>{if(!pyBool(f,'verified'))throw Error('Verifica la transferencia.');await pyRpc('py_task_payout',{p_task:t.id,p_reference:pyVal(f,'ref')});await pyOpen(v);if($('pyTaskSelect')){$('pyTaskSelect').value=t.id;await $('pyTaskSelect').onchange()}});

  };
 }
 }catch(e){if(token===pyEpoch&&pyActive===v)$(v).textContent='No se pudo cargar el módulo: '+e.message}
}
