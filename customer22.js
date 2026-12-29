'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 let token=new URLSearchParams(location.hash.slice(1)).get('token')||'';
 history.replaceState(null,'',location.pathname+location.search);
 const client=supabase.createClient(PROY_CONFIG.url,PROY_CONFIG.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let busy=false,epoch=0;
 const rpc=async(n,p)=>{const r=await client.rpc(n,p);if(r.error)throw r.error;return r.data};
 const notice=t=>$('notice').textContent=t;
 async function refresh(){
  const g=++epoch;
  if(!/^[a-f0-9]{64}$/.test(token)){notice('Abre el enlace privado enviado por PROYENTEL. Si venció, solicita uno nuevo.');$('order').hidden=true;return}
  try{const r=await rpc('py22_portal',{p_token:token});if(g!==epoch)return;
   $('orderName').textContent='Pedido '+r.number;$('orderStatus').textContent='Estado: '+r.status;$('invoiceStatus').textContent=r.invoice_number?'Factura registrada como validada: '+r.invoice_number+' · Solicita copia a PROYENTEL.':'No hay factura validada registrada en este portal.';$('cases').innerHTML=r.cases.length?r.cases.map(c=>'<article class="py22-panel"><h4>'+esc(c.category)+' · '+esc(c.subject)+'</h4><p>'+esc(c.status)+'</p><p>Radicado: '+esc(c.id)+'</p>'+(c.reply?'<p style="white-space:pre-wrap">'+esc(c.reply)+'</p>':'<p>Pendiente de respuesta.</p>')+'</article>').join(''):'<p>Aún no hay solicitudes.</p>';$('order').hidden=false;notice('Enlace válido.');
  }catch(e){if(g!==epoch)return;$('order').hidden=true;$('cases').replaceChildren();notice('No se pudo consultar. El enlace puede estar vencido, revocado o sin conexión. Contacta a PROYENTEL.')}
 }
 $('refresh').onclick=refresh;
 $('close').onclick=()=>{epoch++;token='';$('order').hidden=true;$('cases').replaceChildren();$('newCase').reset();notice('Consulta cerrada. Abre el enlace original para volver a entrar.')};
 $('newCase').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const b=e.submitter;b.disabled=true;const f=new FormData(e.target);try{const id=await rpc('py22_portal_case',{p_token:token,p_category:f.get('category'),p_subject:f.get('subject'),p_description:f.get('description'),p_consent:f.has('consent')});e.target.reset();await refresh();if(token)notice('Solicitud radicada: '+id)}catch(err){notice('No se pudo radicar: '+err.message)}finally{busy=false;b.disabled=false}};
 refresh();
})();
