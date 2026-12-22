'use strict';
/* Shared technical evidence rules; Supabase independently validates all required elements. */
(function(root){
 const stage=(label,instructions,reference_required=false,minimum=1)=>({label,instructions,reference_required,minimum});
 const templates={
 'General':[stage('Antes del servicio','Documenta el estado inicial.'),stage('Durante el servicio','Documenta la ejecución del trabajo.'),stage('Después del servicio','Documenta el resultado final.')],
 'Climatización':[stage('Antes del servicio','Estado inicial del equipo, instalación y suciedad visible.'),stage('Durante el servicio','Ejecución del mantenimiento, instalación o correctivo.'),stage('Después del servicio','Resultado final y funcionamiento del equipo.')],
 'Fibra óptica':[stage('Tendido de fibra y abscisas por poste','Registra una foto por poste e identifica el poste y su abscisa.',true),stage('Armado de cajas NAP','Registra una foto por caja e identifica su código.',true),stage('Armado de muflas','Registra una foto por mufla e identifica su código.',true)],
 'Personalizada':[stage('Etapa del servicio','Describe la evidencia que debe registrar el técnico.')]
 };
 const legacy=templates.General.map((s,i)=>({...s,kind:['antes','proceso','despues'][i]}));
 const plan=t=>Array.isArray(t?.evidence_plan)&&t.evidence_plan.length?t.evidence_plan:legacy;
 const count=(s,ev)=>{let e=ev.filter(e=>e.kind===s.kind);return s.reference_required?new Set(e.map(x=>String(x.element_ref||'').trim().toLowerCase()).filter(Boolean)).size:e.length};
 const complete=(t,ev)=>plan(t).every(s=>count(s,ev)>=s.minimum)&&ev.some(e=>e.kind==='firma');
 const buckets=[['active','Activas'],['review','En revisión'],['pay','Autorizadas por pagar'],['paid','Pagadas'],['cancelled','Canceladas']];
 const bucketFor=status=>({'Asignada':'active','En curso':'active','Corrección':'active','En revisión':'review','Aprobada':'pay','Pago registrado':'paid','Cancelada':'cancelled'}[status]||'active');
 root.PY_TECH={templates,plan,count,complete,buckets,bucketFor};
})(typeof window!=='undefined'?window:globalThis);
