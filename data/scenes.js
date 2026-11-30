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

/* Cadena de la RCP: la solicitud llega a un recurso y se evalúan las RCP de la organización DUEÑA del recurso. */
const RC={ext:b=>blk('ext',...at(-11,-6),'red',tl('external'),{ic:'user',s:2,h:30,b:b?b:null}),
 dev:b=>blk('dev',...at(-11,-22),'orange','dev',{ic:'user',s:2,h:30,b:b?b:null}),
 s3:b=>blk('s3',...at(31,-14),'yellow','S3 bucket',{ic:'db',s:2,h:32,b:b?b:null}),
 ec2:b=>blk('ec2',...at(31,-26),'grey','EC2',{ic:'srv',s:1.8,h:28,b:b?b:null}),
 key:b=>blk('key',...at(31,-3),'green','KMS',{ic:'key',s:1.8,h:28,b:b?b:null})};
const RCH=(who,bad)=>[[who,'gr',1,bad],['gr','go',1,bad],['go','ga',1,bad],['ga','s3',1,bad]].map(f=>f[3]?f:f.slice(0,3));

/* Recetas: quien pide → Root → OU → cuenta → destinos a la derecha (arriba, medio, abajo). */
const RX={atk:b=>blk('atk',...at(-11,-14),'red',tl('attacker'),{ic:'key',s:2,h:30,b:b?b:null}),
 dev:b=>blk('dev',...at(-11,-14),'orange','dev',{ic:'user',s:2,h:30,b:b?b:null}),
 t:(id,pos,lb,c,ic,b)=>blk(id,...at(31,pos==='up'?-28:pos==='dn'?0:-14),c,lb,{ic,s:1.8,h:28,b:b?b:null})};
const RXC=(who,bad)=>[[who,'gr',1],['gr','go',1],['go','ga',1]].map((f,i)=>bad===i?[...f,'bad']:f);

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
]},
/* ---------- Lección 3: RCP ---------- */
rcp:{min:12,lvl:'int',mod:1,steps:[
{k:'contexto',cmd:'aws s3api get-bucket-policy --bucket loja-datos',s:()=>({e:[RC.dev(),RC.ext([tl('partner')]),RC.s3(['bucket policy'])],f:[['dev','s3',1],['ext','s3',1]]})},
{k:'problema',s:()=>({e:[RC.dev(),RC.ext(['Principal: *','bad']),RC.s3([tl('exposed'),'bad']),G.acc(['SCP'])],f:[['ext','s3',2,'bad'],['dev','ga',1]]})},
{k:'conceito',s:()=>({e:[RC.dev(),RC.ext(),G.root(['RCP']),G.ou(['RCP']),G.acc(['RCP']),RC.s3()],l:[['gr','go'],['go','ga'],['ga','s3']]})},
{k:'conceito',cmd:'aws organizations list-policies --filter RESOURCE_CONTROL_POLICY',s:()=>({e:[RC.dev(),RC.ext(),G.root(['RCPFullAWSAccess','ok']),G.ou(['RCPFullAWSAccess','ok']),G.acc(['RCPFullAWSAccess','ok']),RC.s3()],f:[...RCH('dev'),['ext','gr',1]]})},
{k:'solucao',cmd:'aws organizations attach-policy --policy-id p-dataperimeter --target-id r-ab12',s:()=>({e:[RC.dev(['aws:PrincipalOrgID ✓','ok']),RC.ext(['aws:PrincipalOrgID ✗','bad']),G.root(['DenyOutsideOrg','bad']),G.ou(),G.acc(),RC.s3(['✓','ok'])],f:[...RCH('dev'),['ext','gr',2,'bad']]})},
{k:'conceito',s:()=>({e:[RC.dev(),RC.ext(['root user','bad']),G.root(['RCPFullAWSAccess','ok']),G.ou(['DenyOutsideOrg','bad']),G.acc(),RC.s3()],f:[...RCH('dev'),['ext','gr',1],['gr','go',1,'bad']]})},
{k:'conceito',s:()=>({e:[RC.dev(),G.root(['DenyOutsideOrg','bad']),G.ou(),G.acc(),RC.s3(['RCP ✓','ok']),RC.key(['RCP ✓','ok']),RC.ec2([tl('noRcp')])],f:[...RCH('dev'),['ga','key',1],['ga','ec2',1]]})},
{k:'solucao',s:()=>({e:[RC.dev(['HTTP','bad']),G.root(['DenyInsecure','bad']),G.ou(),G.acc(),RC.s3()],f:[['dev','gr',2,'bad']]})},
{k:'tradeoff',s:()=>({e:[G.mg(['S3']),RC.dev(['service-linked role']),G.root(['DenyOutsideOrg','bad']),G.ou(),G.acc(),RC.s3(['✓','ok']),RC.key(['AWS managed key'])],f:[...RCH('dev'),['ga','key',1]]})},
{k:'conceito',s:()=>({e:[RC.dev(),RC.ext(),G.root(['RCPFullAWSAccess','ok']),blk('go',...at(9,-14),'violet','OU Test',{ic:'ou',s:2,h:32,b:[tl('newRcp')]}),G.acc(null,'sandbox'),RC.s3()],f:[...RCH('dev'),['ext','gr',1]]})},
{k:'resumo',s:()=>({e:[RC.dev(['SCP: '+tl('yourIds')]),RC.ext(['RCP: '+tl('yourRes')]),G.root(['SCP · RCP']),G.ou(),G.acc(),RC.s3(['✓','ok'])],f:[...RCH('dev'),['ext','gr',1,'bad']]})}
]},
/* ---------- Lección 4: SCP en la práctica ---------- */
recetas:{min:15,lvl:'int',mod:2,steps:[
{k:'contexto',s:()=>({e:[RX.atk(['AKIA…','bad']),G.acc([tl('leaked')]),RX.t('r1','up','us-east-1','green','region'),RX.t('big','mid','p5.48xlarge','red','srv',['GPU × 8','bad']),RX.t('r2','dn','sa-east-1','red','region',[tl('unused'),'bad'])],f:[['atk','ga',2,'bad'],['ga','big',2,'bad'],['ga','r2',2,'bad']]})},
{k:'conceito',s:()=>({e:[RX.atk(['AKIA…','bad']),G.root(['SCP']),G.ou(['SCP']),G.acc(['SCP']),RX.t('r1','up','us-east-1','green','region'),RX.t('big','mid','p5.48xlarge','grey','srv'),RX.t('r2','dn','sa-east-1','grey','region')],f:RXC('atk')})},
{k:'solucao',cmd:'aws organizations attach-policy --policy-id p-regions --target-id r-ab12',s:()=>({e:[RX.dev(),G.root(['DenyOtherRegions','bad']),G.ou(),G.acc(),RX.t('r1','up','us-east-1','green','region',['✓','ok']),RX.t('iam','mid','IAM','blue','key',['global ✓','ok']),RX.t('r2','dn','sa-east-1','red','region',['Deny','bad'])],f:[...RXC('dev'),['ga','r1',1],['ga','iam',1],['ga','r2',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[RX.dev(),G.root(['DenyOtherRegions','bad']),G.ou(),G.acc(),RX.t('cf','up','CloudFront','yellow','globe',['NotAction','ok']),RX.t('iam','mid','IAM','blue','key',['NotAction','ok']),RX.t('br','dn','Bedrock CRIS','violet','loop',['?','bad'])],f:[...RXC('dev'),['ga','cf',1],['ga','iam',1],['ga','br',1,'bad']]})},
{k:'solucao',cmd:'aws ec2 run-instances --instance-type p5.48xlarge --image-id ami-0abc',s:()=>({e:[RX.dev(),G.root(),G.ou(['DenyLargeInstances','bad']),G.acc(),RX.t('sm','up','t3.medium','green','srv',['✓','ok']),RX.t('big','mid','p5.48xlarge','red','srv',['Deny','bad']),RX.t('x','dn','u-24tb1.metal','red','srv',['Deny','bad'])],f:[...RXC('dev'),['ga','sm',1],['ga','big',1,'bad'],['ga','x',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[blk('dev',...at(-11,-14),'orange','ML',{ic:'user',s:2,h:30,b:['g6.12xlarge']}),G.root(),blk('go',...at(9,-14),'violet','OU ML',{ic:'ou',s:2,h:32,b:[tl('ownPolicy'),'ok']}),G.acc(null,'ml'),RX.t('gpu','mid','g6.12xlarge','green','srv',['✓','ok']),RX.t('asg','up','Auto Scaling','blue','loop',[tl('checkTypes')])],f:[...RXC('dev'),['ga','gpu',1],['ga','asg',1]]})},
{k:'solucao',s:()=>({e:[RX.atk(['iam:CreateAccessKey','bad']),G.root(['DenyIAMUserActions','bad']),G.ou(),G.acc(),RX.t('sso','up','IAM Identity Center','green','user',[tl('tempCreds'),'ok']),RX.t('ak','mid','access key','red','key',['Deny','bad']),RX.t('br','dn','break-glass','orange','lock',['ArnNotLike','ok'])],f:[['atk','gr',2,'bad'],['ga','sso',1]]})},
{k:'solucao',s:()=>({e:[RX.dev(),G.root(),G.ou(['DenyUnapprovedModels','bad']),G.acc(),RX.t('m1','up',tl('approved'),'green','loop',['✓','ok']),RX.t('m2','mid',tl('unapproved'),'red','loop',['NotResource','bad']),RX.t('k','dn','API key','red','key',['LONG_TERM','bad'])],f:[...RXC('dev'),['ga','m1',1],['ga','m2',1,'bad'],['ga','k',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[RX.dev([tl('newModel')]),G.root(),G.ou(['DenyUnapprovedModels','bad']),G.acc(),RX.t('m1','up',tl('approved'),'green','loop',['✓','ok']),RX.t('m3','mid',tl('newModel'),'yellow','loop',[tl('waitApproval'),'bad']),RX.t('pr','dn','inference profile','violet','loop',['ARN?'])],f:[...RXC('dev'),['ga','m1',1],['ga','m3',1,'bad'],['ga','pr',1]]})},
{k:'solucao',cmd:'aws organizations leave-organization',s:()=>({e:[RX.atk(['admin','bad']),G.root(['DenyLeaveOrg · DenyStopLogging','bad']),G.ou(),G.acc(),RX.t('org','up','Organizations','violet','org',['LeaveOrganization','bad']),RX.t('trail','mid','CloudTrail','yellow','log',['StopLogging','bad']),RX.t('gd','dn','GuardDuty','green','shield',['Delete*','bad'])],f:[['atk','gr',2,'bad']]})},
{k:'tradeoff',s:()=>({e:[RX.dev(),G.root(['FullAWSAccess','ok']),blk('go',...at(9,-14),'violet','OU Test',{ic:'ou',s:2,h:32,b:[tl('newScp')]}),G.acc(null,'sandbox'),RX.t('br','up','break-glass','orange','lock',[tl('exempt'),'ok']),RX.t('ct','mid','CloudTrail','yellow','log',['AccessDenied']),RX.t('iac','dn','IaC · git','blue','log',[tl('reviewed'),'ok'])],f:[...RXC('dev'),['ga','ct',1]]})},
{k:'resumo',s:()=>({e:[RX.dev(),G.root(['Regions · IAM · Org','bad']),G.ou(['Instances · Bedrock','bad']),G.acc(),RX.t('r1','up','us-east-1','green','region',['✓','ok']),RX.t('sm','mid','t3.medium','green','srv',['✓','ok']),RX.t('m1','dn',tl('approved'),'green','loop',['✓','ok'])],f:[...RXC('dev'),['ga','r1',1],['ga','sm',1],['ga','m1',1]]})}
]},
/* ---------- Lección 5: políticas declarativas ---------- */
declarativas:{min:14,lvl:'int',mod:3,steps:[
{k:'contexto',s:()=>({e:[RX.dev(['AdministratorAccess']),G.acc(),RX.t('md','up','IMDSv1','red','srv',[tl('weak'),'bad']),RX.t('ami','mid','AMI','red','box',[tl('public'),'bad']),RX.t('vpc','dn','VPC · IGW','red','globe',[tl('open'),'bad'])],f:[['dev','ga',1],['ga','md',1,'bad'],['ga','ami',1,'bad'],['ga','vpc',1,'bad']]})},
{k:'conceito',s:()=>({e:[RX.dev(),G.root([tl('declar')]),G.ou(),G.acc(),RX.t('md','up','IMDSv2','green','srv',['✓','ok']),RX.t('ami','mid','AMI','green','box',[tl('private'),'ok']),RX.t('vpc','dn','VPC · IGW','green','globe',['block_ingress','ok'])],l:[['gr','go'],['go','ga']],f:[['ga','md',1],['ga','ami',1],['ga','vpc',1]]})},
{k:'conceito',s:()=>({e:[MGMT([tl('alsoApplies'),'ok']),ROOT(['13 '+tl('types')]),...ORG({s0:'hi',s1:'hi',s2:'hi'})],l:[['mgmt','root'],...ROOTL()],f:[['root','ou0',1],['root','ou1',1],['root','ou2',1]]})},
{k:'solucao',cmd:'aws organizations attach-policy --policy-id p-ec2baseline --target-id r-ab12',s:()=>({e:[RX.dev([tl('changeAttr'),'bad']),G.root(['ec2_attributes','ok']),G.ou(),G.acc(),RX.t('md','up','http_tokens','green','srv',['required','ok']),RX.t('ami','mid','AMI BPA','green','box',['image_block_public_access','ok']),RX.t('vpc','dn','VPC BPA','green','globe',['block_ingress','ok'])],f:[...RXC('dev',2),['ga','md',1],['ga','ami',1],['ga','vpc',1]]})},
{k:'tradeoff',cmd:'aws ec2 describe-instances --filters Name=metadata-options.http-tokens,Values=optional',s:()=>({e:[RX.dev(),G.root(['http_tokens: required','bad']),G.ou(),G.acc(),RX.t('old','up',tl('oldApp'),'red','srv',['IMDSv1 ✗','bad']),RX.t('rep','mid','status report','yellow','log',[tl('checkFirst'),'ok']),RX.t('new','dn',tl('newApp'),'green','srv',['IMDSv2 ✓','ok'])],f:[['ga','old',1,'bad'],['ga','rep',1],['ga','new',1]]})},
{k:'conceito',s:()=>({e:[G.root(['@@assign [Development, Support]']),G.ou(['@@assign [Sandbox]']),G.acc(),RX.t('eff','mid',tl('effective'),'violet','pol',['[Sandbox]','ok'])],f:[['gr','go',1],['go','ga',1],['ga','eff',1]]})},
{k:'conceito',s:()=>({e:[G.root(['@@assign [Development, Support]']),G.ou(['@@append [Marketing]']),G.acc(['@@remove [Support]']),RX.t('eff','mid',tl('effective'),'violet','pol',['[Development, Marketing]','ok'])],f:[['gr','go',1],['go','ga',1],['ga','eff',1]]})},
{k:'conceito',s:()=>({e:[G.root(['@@operators…: ["@@none"]','ok']),G.ou(['@@append [Marketing] ✗','bad']),G.acc(),RX.t('eff','mid',tl('effective'),'violet','pol',['[Development, Support]','ok'])],f:[['gr','go',1],['go','ga',1,'bad'],['ga','eff',1]]})},
{k:'solucao',cmd:'aws dynamodb tag-resource --resource-arn arn:aws:dynamodb:us-east-1:111122223333:table/pedidos --tags Key=CostCenter,Value=Ventas',s:()=>({e:[RX.dev(),G.root(['tag policy: CostCenter']),G.ou(),G.acc(),RX.t('ok1','up','dynamodb:table','green','db',['CostCenter=Support','ok']),RX.t('bad1','mid','dynamodb:table','red','db',['CostCenter=Ventas','bad']),RX.t('none','dn','s3 bucket','grey','db',[tl('untagged')])],f:[...RXC('dev'),['ga','ok1',1],['ga','bad1',1,'bad'],['ga','none',1]]})},
{k:'solucao',s:()=>({e:[G.mg(['guardrail v3','ok']),G.root(['bedrock policy','ok']),G.ou(),G.acc(),RX.t('m1','up','us-east-1','green','loop',['guardrail ✓','ok']),RX.t('m2','mid','eu-west-1','yellow','loop',[tl('needsOwn')]),RX.t('m3','dn',tl('anyModel'),'green','loop',['InvokeModel','ok'])],f:[['ga','m1',1],['ga','m2',1],['ga','m3',1]]})},
{k:'tradeoff',cmd:'aws organizations describe-effective-policy --policy-type DECLARATIVE_POLICY_EC2 --target-id 111122223333',s:()=>({e:[RX.dev(),G.root(['detach','bad']),G.ou(),G.acc(),RX.t('md','up','http_tokens','yellow','srv',[tl('rollback')]),RX.t('ami','mid','AMI','yellow','box',[tl('rollback')]),RX.t('vpc','dn','VPC · IGW','yellow','globe',[tl('rollback')])],f:[['ga','md',1],['ga','ami',1],['ga','vpc',1]]})},
{k:'resumo',s:()=>({e:[MGMT(),ROOT(['SCP · RCP · '+tl('declar')]),...ORG({s0:'hi',s1:'hi',s2:'hi'})],l:[['mgmt','root'],...ROOTL()]})}
]},
/* ---------- Lección 6: Backup y exclusión de IA ---------- */
backupia:{min:11,lvl:'int',mod:3,steps:[
{k:'contexto',s:()=>({e:[MGMT(),ROOT(),...ORG({devb:[tl('noBackup'),'bad'],prdb:['backup?','bad'],dev:'web',prd:'web'})],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',s:()=>({e:[G.root(['backup policy']),G.ou(),G.acc(),RX.t('rul','up','rules','yellow','cal',['cron · vault']),RX.t('reg','mid','regions','green','region',['us-east-1']),RX.t('sel','dn','selections','blue','db',['tag + IAM role'])],f:[['gr','go',1],['go','ga',1],['ga','rul',1],['ga','reg',1],['ga','sel',1]]})},
{k:'solucao',cmd:'aws organizations describe-effective-policy --policy-type BACKUP_POLICY --target-id 111122223333',s:()=>({e:[MGMT(),ROOT(['DynamoDB · '+tl('daily'),'ok']),...ORG({devb:[tl('weekly'),'ok'],prdb:[tl('daily'),'ok']})],l:[['mgmt','root'],...ROOTL()],f:[['root','ou2',1]]})},
{k:'tradeoff',s:()=>({e:[G.root(['rules + regions']),G.ou(['selections']),G.acc(),RX.t('vault','up','vault','red','lock',[tl('missing'),'bad']),RX.t('role','mid','IAM role','red','key',[tl('missing'),'bad']),RX.t('eff','dn',tl('effective'),'red','pol',[tl('notBacked'),'bad'])],f:[['gr','go',1],['go','ga',1],['ga','vault',1,'bad'],['ga','role',1,'bad'],['ga','eff',1,'bad']]})},
{k:'conceito',s:()=>({e:[G.root(['@@operators: ["@@assign"]','ok']),G.ou(['schedule: @@assign ✓','ok']),G.acc(['@@remove ✗','bad']),RX.t('eff','mid',tl('effective'),'green','pol',[tl('complete'),'ok'])],f:[['gr','go',1],['go','ga',1,'bad'],['ga','eff',1]]})},
{k:'contexto',s:()=>({e:[RX.dev(),G.acc(),RX.t('ai','up','AI service','violet','loop',['Rekognition · Lex…']),RX.t('st','mid',tl('improve'),'yellow','db',[tl('otherRegion'),'bad'])],f:[['dev','ga',1],['ga','ai',1],['ai','st',1,'bad']]})},
{k:'solucao',cmd:'aws organizations describe-effective-policy --policy-type AISERVICES_OPT_OUT_POLICY --target-id 111122223333',s:()=>({e:[G.root(['default: optOut','ok']),G.ou(),G.acc(),RX.t('cmp','up','comprehend','green','loop',['optOut · @@none','ok']),RX.t('rek','mid','rekognition','yellow','loop',['optIn']),RX.t('fut','dn',tl('futureSvc'),'green','loop',['optOut','ok'])],f:[['gr','go',1],['go','ga',1],['ga','cmp',1],['ga','rek',1],['ga','fut',1]]})},
{k:'tradeoff',s:()=>({e:[G.root(['default: optOut','ok']),G.ou(),G.acc(),RX.t('hist','up',tl('history'),'grey','db',[tl('deleted'),'bad']),RX.t('reg','mid',tl('allRegions'),'green','region',['✓','ok']),RX.t('svc','dn',tl('serviceData'),'blue','db',[tl('kept'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','hist',1,'bad'],['ga','reg',1],['ga','svc',1]]})},
{k:'resumo',s:()=>({e:[MGMT(),ROOT(['Backup · AI opt-out','ok']),...ORG({s0:'hi',s1:'hi',s2:'hi',devb:[tl('weekly'),'ok'],prdb:[tl('daily'),'ok']})],l:[['mgmt','root'],...ROOTL()]})}
]}
};};
window.LESSON_ORDER=['org','scp','rcp','recetas','declarativas','backupia'];
