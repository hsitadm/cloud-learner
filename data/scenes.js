/* Cloud Learner — data/scenes.js
   Estructura de las escenas: neutra en cuanto a idioma. Los textos viven en i18n/es.js / en.js,
   por id de lección e índice de paso. Las etiquetas de los diagramas usan tl(clave) (i18n/labels.js).
   Coordenadas: at(a,b) ubica en pantalla (a = horizontal, b = vertical, negativo = arriba). */
window.buildScenes=function(H){
const{node,pod,blk,users,at,tl}=H;

/* ---------- Gobierno Cloud AWS: piezas comunes ---------- */
// OU como "plataforma" (slab) en las posiciones 0, 1 y 2; las cuentas son bloques encima.
const OU=(i,lb,st)=>node(i,{id:'ou'+i,lb:'OU '+lb,st});
const ACC=(id,i,k,lb,st='ok',o={})=>pod(id,i,k,st,lb,{ic:'acct',b:o.b});
const POL=(id,i,k,lb,st='v2',o={})=>pod(id,i,k,st,lb,{ic:'pol',b:o.b});
const ROOT=b=>blk('root',...at(16.9,-16),'violet','Root',{ic:'org',b:b?(Array.isArray(b)?b:[b]):null});
const MGMT=b=>blk('mgmt',...at(2,-12),'orange',tl('mgmt'),{ic:'acct',s:2.3,h:36,b:b?(Array.isArray(b)?b:[b]):null});
const ROOTL=()=>[['root','ou0','d'],['root','ou1','d'],['root','ou2','d']];
// Organización base: 3 OUs con 2 cuentas cada una.
const ORG=(o={})=>[OU(0,'Security',o.s0),OU(1,'Infrastructure',o.s1),OU(2,'Workloads',o.s2),
 ACC('a-log',0,0,'logs',o.log),ACC('a-aud',0,2,'audit',o.aud),
 ACC('a-net',1,0,'net',o.net),ACC('a-shr',1,2,'shared',o.shr),
 ACC('a-dev',2,0,'dev',o.dev,{b:o.devb}),ACC('a-prd',2,2,'prod',o.prd,{b:o.prdb})];

/* Cadena de evaluación de una solicitud: quién pide → Root → OU → cuenta → recurso. */
const G={dev:b=>blk('dev',...at(-11,-14),'orange','dev',{ic:'user',s:2,h:30,b:b?b:null}),
 root:b=>blk('gr',...at(-1,-14),'violet','Root',{ic:'org',s:2,h:32,b:b?b:null}),
 ou:b=>blk('go',...at(9,-14),'violet','OU Workloads',{ic:'ou',s:2,h:32,b:b?b:null}),
 acc:(b,lb='dev')=>blk('ga',...at(19,-14),'blue',tl('account')+' '+lb,{ic:'acct',s:2,h:32,b:b?b:null}),
 r1:b=>blk('r1',...at(31,-21),'green','us-east-1',{ic:'region',s:1.8,h:28,b:b?b:null}),
 r2:b=>blk('r2',...at(31,-7),'green','ap-east-1',{ic:'region',s:1.8,h:28,b:b?b:null}),
 trail:b=>blk('trail',...at(19,-3),'yellow','CloudTrail',{ic:'log',s:1.8,h:28,b:b?b:null}),
 mg:b=>blk('mg',...at(5,-1),'orange',tl('mgmt'),{ic:'acct',s:2,h:30,b:b?b:null})};
const CH=(bad)=>{const f=[['dev','gr',1],['gr','go',1],['go','ga',1]];if(bad==='ou')f[1][3]='bad';return f};

return {
/* ---------- Lección 1: la organización ---------- */
org:{min:9,lvl:'beg',mod:0,steps:[
{k:'contexto',s:()=>({e:[{...node(1,{id:'v0',lb:tl('oneAccount')}),w:10.5,d:7},users(4,...at(2,-7)),pod('w',1,0,'cont','app',{ic:'web'}),pod('d',1,2,'cont','db',{ic:'db'})],f:[['u','w',2],['w','d',1]]})},
{k:'problema',s:()=>({e:[node(0,{id:'v0',lb:tl('account')+' dev'}),node(1,{id:'v1',lb:tl('account')+' prod'}),node(2,{id:'v2',lb:tl('account')+' data'}),
 pod('a0',0,0,'cont','app',{ic:'web'}),pod('t0',0,2,'plain','trail',{ic:'log',b:[tl('noTrail'),'bad']}),
 pod('a1',1,0,'cont','app',{ic:'web'}),pod('t1',1,2,'plain','trail',{ic:'log'}),
 pod('a2',2,0,'cont','db',{ic:'db',b:[tl('ownBill'),'bad']}),pod('k2',2,2,'plain','IAM',{ic:'key',b:[tl('adminAll'),'bad']})]})},
{k:'solucao',cmd:'aws organizations create-organization --feature-set ALL',s:()=>({e:[MGMT([tl('payer'),'ok']),ROOT(),node(0,{id:'ou0',lb:tl('account')+' dev'}),node(1,{id:'ou1',lb:tl('account')+' prod'}),node(2,{id:'ou2',lb:tl('account')+' data'}),
 pod('a0',0,0,'ok','app',{ic:'web'}),pod('a1',1,0,'ok','app',{ic:'web'}),pod('a2',2,0,'ok','db',{ic:'db'})],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',cmd:'aws organizations list-organizational-units-for-parent --parent-id r-ab12',s:()=>({e:[MGMT(),ROOT(),...ORG()],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',cmd:'aws organizations move-account --account-id 111122223333 --source-parent-id ou-ab12-infra --destination-parent-id ou-ab12-work',s:()=>({e:[MGMT(),ROOT(),...ORG({shr:'dead'}),ACC('a-new',2,1,'sandbox','new',{b:[tl('moved'),'ok']})],l:[['mgmt','root'],...ROOTL()],f:[['a-shr','a-new',1]]})},
{k:'conceito',s:()=>({e:[MGMT(),ROOT(['all features','ok']),...ORG()],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',s:()=>({e:[MGMT(),ROOT(),...ORG(),blk('pa',...at(31,-22),'violet',tl('authz'),{ic:'shield',s:2,h:30,b:['SCP · RCP']}),blk('pd',...at(31,-11),'yellow',tl('declar'),{ic:'pol',s:2,h:30,b:['Tag · Backup · EC2 · …']})],l:[['mgmt','root'],...ROOTL(),['pa','root','d'],['pd','root','d']]})},
{k:'conceito',s:()=>({e:[MGMT(),ROOT(['SCP']),...ORG({s0:'hi',s1:'hi',s2:'hi'})],l:[['mgmt','root'],...ROOTL()],f:[['root','ou0',1],['root','ou1',1],['root','ou2',1]]})},
{k:'tradeoff',s:()=>({e:[MGMT([tl('noScp'),'bad']),ROOT(['SCP · RCP']),...ORG()],l:[['mgmt','root'],...ROOTL()]})},
{k:'resumo',s:()=>({e:[MGMT(),ROOT(['all features','ok']),...ORG({s0:'hi',s1:'hi',s2:'hi'})],l:[['mgmt','root'],...ROOTL()]})}
]},

/* ---------- Lección 2: SCP ---------- */
scp:{min:12,lvl:'beg',mod:1,steps:[
{k:'contexto',cmd:'aws ec2 run-instances --region us-east-1 --image-id ami-0abc --instance-type t3.micro',s:()=>({e:[G.dev(['AdministratorAccess']),G.acc(),G.r1(),G.r2()],f:[['dev','ga',2],['ga','r1',1],['ga','r2',1]]})},
{k:'problema',cmd:'aws cloudtrail stop-logging --name org-trail',s:()=>({e:[G.dev(['AdministratorAccess']),G.acc(),G.r1(),G.r2([tl('notApproved'),'bad']),G.trail(['StopLogging','bad'])],f:[['dev','ga',2],['ga','r1',1],['ga','r2',1,'bad'],['ga','trail',1,'bad']]})},
{k:'conceito',s:()=>({e:[G.dev(['IAM: AdministratorAccess']),G.root(['SCP']),G.ou(['SCP']),G.acc(['SCP']),G.r1(),G.r2()],l:[['dev','gr'],['gr','go'],['go','ga']]})},
{k:'conceito',cmd:'aws organizations list-policies-for-target --target-id ou-ab12-work --filter SERVICE_CONTROL_POLICY',s:()=>({e:[G.dev(),G.root(['FullAWSAccess','ok']),G.ou(['FullAWSAccess','ok']),G.acc(['FullAWSAccess','ok']),G.r1(),G.r2()],f:[...CH(),['ga','r1',1],['ga','r2',1]]})},
{k:'problema',cmd:'aws organizations detach-policy --policy-id p-FullAWSAccess --target-id ou-ab12-work',s:()=>({e:[G.dev(),G.root(['FullAWSAccess','ok']),G.ou([tl('noAllow'),'bad']),G.acc(['FullAWSAccess','ok']),G.r1(),G.r2()],f:CH('ou')})},
{k:'solucao',cmd:'aws organizations attach-policy --policy-id p-denyregions --target-id ou-ab12-work',s:()=>({e:[G.dev(),G.root(['FullAWSAccess','ok']),G.ou(['DenyOtherRegions','bad']),G.acc(['FullAWSAccess','ok']),G.r1(['✓','ok']),G.r2(['Deny','bad'])],f:[...CH(),['ga','r1',1],['ga','r2',1,'bad']]})},
{k:'conceito',s:()=>({e:[G.dev(['AdministratorAccess']),G.root(['Allow *','ok']),G.ou(['Deny','bad']),G.acc(['Allow *','ok']),G.r1(),G.r2(['Deny','bad'])],f:[...CH(),['ga','r1',1],['ga','r2',1,'bad']]})},
{k:'solucao',s:()=>({e:[G.dev(),G.root(['DenyStopLogging','bad']),G.ou(['DenyOtherRegions','bad']),G.acc(),G.r1(),G.trail(['StopLogging','bad'])],f:[...CH(),['ga','r1',1],['ga','trail',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[G.mg([tl('noScp'),'bad']),G.dev(),G.root(['DenyOtherRegions','bad']),G.ou(),G.acc(),G.r1(),G.r2(['✓','bad'])],f:[...CH(),['ga','r1',1],['mg','r2',2,'bad']]})},
{k:'conceito',cmd:'aws iam generate-organizations-access-report --entity-path o-a1b2c3/r-ab12/ou-ab12-work',s:()=>({e:[G.dev(),G.root(['FullAWSAccess','ok']),blk('go',...at(9,-14),'violet','OU Test',{ic:'ou',s:2,h:32,b:[tl('newScp')]}),G.acc(['FullAWSAccess','ok'],'sandbox'),G.r1(),G.r2()],f:[...CH(),['ga','r1',1],['ga','r2',1]]})},
{k:'resumo',s:()=>({e:[G.dev(['IAM']),G.root(['FullAWSAccess','ok']),G.ou(['DenyOtherRegions','bad']),G.acc(['FullAWSAccess','ok']),G.r1(['✓','ok']),G.r2(['Deny','bad'])],f:[...CH(),['ga','r1',1],['ga','r2',1,'bad']]})}
]}
};};
window.LESSON_ORDER=['org','scp'];
