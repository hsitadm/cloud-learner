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
]},
/* ---------- Lección 7: AWS Control Tower ---------- */
controltower:{min:13,lvl:'int',mod:4,steps:[
{k:'contexto',s:()=>({e:[MGMT([tl('manual'),'bad']),ROOT(),...ORG({log:'web',aud:'web',devb:['CloudTrail?','bad'],prdb:['Config?','bad']})],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',s:()=>({e:[blk('ct',...at(2,-12),'orange','Control Tower',{ic:'shield',s:2.3,h:36,b:['landing zone','ok']}),ROOT(),blk('sc',...at(-9,-24),'yellow','Service Catalog',{ic:'box',s:1.9,h:28}),blk('idc',...at(-11,-4),'blue','IAM Identity Center',{ic:'user',s:1.9,h:28}),...ORG()],l:[['ct','root'],...ROOTL(),['ct','sc','d'],['ct','idc','d']]})},
{k:'conceito',cmd:'aws controltower list-landing-zones',s:()=>({e:[MGMT(),ROOT(['landing zone','ok']),...ORG({s0:'hi',log:'v2',aud:'v2'})],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',s:()=>({e:[G.root(['Control Tower']),G.ou(),G.acc(),RX.t('pv','up',tl('preventive'),'violet','shield',['SCP · RCP']),RX.t('dt','mid',tl('detective'),'yellow','gauge',['AWS Config']),RX.t('pa','dn',tl('proactive'),'green','cal',['CloudFormation hooks'])],f:[['gr','go',1],['go','ga',1],['ga','pv',1],['ga','dt',1,'hc'],['ga','pa',1]]})},
{k:'conceito',s:()=>({e:[G.root(['Control Tower']),G.ou(),G.acc(),RX.t('m','up',tl('mandatory'),'red','lock',[tl('always'),'bad']),RX.t('r','mid',tl('recommended'),'yellow','shield',[tl('suggested')]),RX.t('o','dn',tl('elective'),'green','shield',[tl('yourChoice'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','m',1],['ga','r',1],['ga','o',1]]})},
{k:'solucao',s:()=>({e:[RX.dev([tl('newAccount')]),blk('gr',...at(-1,-14),'orange','Account Factory',{ic:'box',s:2,h:32,b:[tl('vending'),'ok']}),G.ou(['OU Workloads']),G.acc(['✓','ok'],'pagos'),RX.t('c1','up','CloudTrail','yellow','log',['✓','ok']),RX.t('c2','mid','AWS Config','yellow','gauge',['✓','ok']),RX.t('c3','dn',tl('controls'),'violet','shield',['✓','ok'])],f:[['dev','gr',1],['gr','go',1],['go','ga',1],['ga','c1',1],['ga','c2',1],['ga','c3',1]]})},
{k:'solucao',s:()=>({e:[RX.dev(),G.root(['AWS-GR_REGION_DENY','bad']),G.ou(['CT.MULTISERVICE.PV.1']),G.acc(),RX.t('r1','up','us-east-1','green','region',['✓','ok']),RX.t('r2','mid','sa-east-1','red','region',['Deny','bad']),RX.t('old','dn',tl('oldResources'),'red','db',[tl('noAccess'),'bad'])],f:[...RXC('dev'),['ga','r1',1],['ga','r2',1,'bad'],['ga','old',1,'bad']]})},
{k:'problema',s:()=>({e:[MGMT(['drift','bad']),ROOT(['aws-guardrails-* ✎','bad']),...ORG({shr:'dead'}),ACC('a-mv',2,1,'shared','new',{b:[tl('moved'),'bad']}),blk('aud2',...at(31,-22),'yellow','audit · SNS',{ic:'log',s:1.9,h:28,b:['drift','bad']})],l:[['mgmt','root'],...ROOTL()],f:[['root','aud2',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[MGMT(),ROOT(['aws-guardrails-*','ok']),...ORG({s0:'hi'}),blk('own',...at(31,-22),'violet',tl('ownScps'),{ic:'pol',s:1.9,h:28,b:[tl('separate'),'ok']}),blk('roles',...at(31,-10),'red','AWSControlTowerAdmin',{ic:'key',s:1.9,h:28,b:[tl('dontDelete'),'bad']})],l:[['mgmt','root'],...ROOTL(),['own','root','d']]})},
{k:'resumo',s:()=>({e:[blk('ct',...at(2,-12),'orange','Control Tower',{ic:'shield',s:2.3,h:36}),ROOT(['SCP · RCP · Config · hooks','ok']),...ORG({s0:'hi',s1:'hi',s2:'hi'})],l:[['ct','root'],...ROOTL()]})}
]},

/* ---------- Lección 8: IAM Identity Center y acceso root centralizado ---------- */
identidad:{min:12,lvl:'int',mod:4,steps:[
{k:'contexto',s:()=>({e:[node(0,{id:'v0',lb:tl('account')+' dev'}),node(1,{id:'v1',lb:tl('account')+' prod'}),node(2,{id:'v2',lb:tl('account')+' data'}),pod('u0',0,0,'cont','IAM ana',{ic:'user',b:['AKIA…','bad']}),pod('u1',1,0,'cont','IAM ana',{ic:'user',b:[tl('password')]}),pod('u2',2,0,'cont','IAM ana',{ic:'user',b:['AKIA…','bad']}),pod('r0',0,2,'plain','root',{ic:'lock'}),pod('r1',1,2,'plain','root',{ic:'lock'}),pod('r2',2,2,'plain','root',{ic:'lock'})]})},
{k:'conceito',s:()=>({e:[blk('idp',...at(-11,-14),'orange','IdP',{ic:'user',s:2,h:30,b:['Okta · Entra ID · …']}),blk('ic',...at(-1,-14),'blue','Identity Center',{ic:'user',s:2,h:32,b:[tl('usersGroups'),'ok']}),RX.t('a1','up',tl('account')+' dev','blue','acct'),RX.t('a2','mid',tl('account')+' prod','blue','acct'),RX.t('app','dn','Kiro · AWS Quick','green','globe',['apps'])],f:[['idp','ic',1],['ic','a1',1],['ic','a2',1],['ic','app',1]]})},
{k:'conceito',cmd:'aws sso-admin create-account-assignment --instance-arn arn:aws:sso:::instance/ssoins-1234 --target-id 111122223333 --target-type AWS_ACCOUNT --permission-set-arn arn:aws:sso:::permissionSet/ssoins-1234/ps-abcd --principal-type GROUP --principal-id dba-group-id',s:()=>({e:[blk('dev',...at(-11,-14),'orange',tl('groupDba'),{ic:'user',s:2,h:30}),blk('ic',...at(-1,-14),'blue','Identity Center',{ic:'user',s:2,h:32}),blk('ps',...at(9,-14),'violet','DatabaseAdmin',{ic:'pol',s:2,h:32,b:['permission set']}),RX.t('a1','up','dev','blue','acct',['role ✓','ok']),RX.t('a2','mid','prod','blue','acct',['role ✓','ok']),RX.t('a3','dn','data','blue','acct',['role ✓','ok'])],f:[['dev','ic',1],['ic','ps',1],['ps','a1',1],['ps','a2',1],['ps','a3',1]]})},
{k:'solucao',cmd:'aws sso login --profile prod-dba',s:()=>({e:[blk('dev',...at(-11,-14),'orange','ana',{ic:'user',s:2,h:30,b:['portal · CLI','ok']}),blk('ic',...at(-1,-14),'blue','Identity Center',{ic:'user',s:2,h:32}),blk('ps',...at(9,-14),'violet','DatabaseAdmin',{ic:'pol',s:2,h:32}),G.acc(['SCP ✓'],'prod'),RX.t('cr','mid',tl('tempCreds'),'green','key',[tl('expire'),'ok'])],f:[['dev','ic',1],['ic','ps',1],['ps','ga',1],['ga','cr',1]]})},
{k:'problema',s:()=>({e:[RX.atk([tl('phishing'),'bad']),G.acc([tl('rootUser'),'bad'],'prod'),RX.t('all','mid',tl('everything'),'red','lock',['root','bad']),RX.t('rec','dn',tl('recovery'),'red','key',['email','bad'])],f:[['atk','ga',2,'bad'],['ga','all',1,'bad'],['ga','rec',1,'bad']]})},
{k:'solucao',cmd:'aws iam enable-organizations-root-credentials-management',s:()=>({e:[MGMT(['Root access management','ok']),ROOT(),...ORG({log:'web',aud:'web',net:'web',shr:'web',dev:'web',prd:'web'}),blk('nr',...at(31,-22),'green',tl('noRootCreds'),{ic:'lock',s:1.9,h:28,b:[tl('newAccounts'),'ok']})],l:[['mgmt','root'],...ROOTL()]})},
{k:'conceito',cmd:'aws sts assume-root --target-principal 111122223333 --task-policy-arn arn=arn:aws:iam::aws:policy/root-task/S3UnlockBucketPolicy',s:()=>({e:[G.mg(['sts:AssumeRoot','ok']),RX.dev(['IAM role']),G.acc(null,'prod'),RX.t('s3','up','S3 bucket policy','yellow','db',[tl('deleteBad'),'ok']),RX.t('sqs','mid','SQS queue policy','yellow','log',[tl('deleteBad'),'ok']),RX.t('cred','dn','root credentials','red','key',[tl('deleteOrRe')])],f:[['mg','ga',2],['ga','s3',1],['ga','sqs',1],['ga','cred',1]]})},
{k:'tradeoff',s:()=>({e:[G.mg(['Allow password recovery']),RX.dev([tl('emailOwner')]),G.acc([tl('rootTemp'),'bad'],'prod'),RX.t('task','mid',tl('rootOnlyTask'),'yellow','lock',['✓']),RX.t('del','dn',tl('deleteAgain'),'green','key',['✓','ok'])],f:[['mg','ga',1],['ga','task',1],['ga','del',1]]})},
{k:'resumo',s:()=>({e:[blk('idp',...at(-11,-14),'orange','IdP',{ic:'user',s:2,h:30}),blk('ic',...at(-1,-14),'blue','Identity Center',{ic:'user',s:2,h:32,b:['permission sets','ok']}),blk('ps',...at(9,-14),'violet','SCP',{ic:'shield',s:2,h:32}),G.acc([tl('noRootCreds'),'ok'],'prod'),RX.t('cr','mid',tl('tempCreds'),'green','key',['✓','ok'])],f:[['idp','ic',1],['ic','ps',1],['ps','ga',1],['ga','cr',1]]})}
]},
/* ---------- Lección 9: administrador delegado ---------- */
delegado:{min:9,lvl:'int',mod:4,steps:[
{k:'contexto',s:()=>({e:[MGMT([tl('everything'),'bad']),ROOT(),...ORG({aud:'web'})],l:[['mgmt','root'],...ROOTL()],f:[['mgmt','root',3,'bad']]})},
{k:'conceito',s:()=>({e:[G.mg(['management']),blk('pol',...at(11,-26),'violet',tl('delegPolicies'),{ic:'pol',s:2,h:30,b:['put-resource-policy']}),blk('svc',...at(13,-2),'yellow',tl('delegServices'),{ic:'shield',s:2,h:30,b:['register-delegated-administrator']}),G.acc(['audit'],'audit')],f:[['mg','pol',1],['mg','svc',1],['pol','ga',1],['svc','ga',1]]})},
{k:'solucao',cmd:'aws organizations put-resource-policy --content file://delegacion-scp.json',s:()=>({e:[G.mg(),G.acc(['security'],'audit'),RX.t('r1','up','Describe · List','green','log',['✓','ok']),RX.t('r2','mid','Create · Update SCP','green','pol',['✓','ok']),RX.t('r3','dn','AttachPolicy','red','link',[tl('notGranted'),'bad'])],f:[['mg','ga',1],['ga','r1',1],['ga','r2',1],['ga','r3',1,'bad']]})},
{k:'solucao',cmd:'aws organizations register-delegated-administrator --account-id 444444444444 --service-principal guardduty.amazonaws.com',s:()=>({e:[G.mg(['trusted access','ok']),G.acc([tl('delegatedAdmin'),'ok'],'audit'),RX.t('gd','up','GuardDuty','green','shield',['✓','ok']),RX.t('sh','mid','Security Hub','green','gauge',['✓','ok']),RX.t('bk','dn','IAM · Backup','green','key',['✓','ok'])],f:[['mg','ga',1],['ga','gd',1],['ga','sh',1],['ga','bk',1]]})},
{k:'conceito',s:()=>({e:[G.acc([tl('delegatedAdmin')],'audit'),RX.t('ro','up','DescribeAccount','blue','log',['read-only','ok']),RX.t('ep','mid','DescribeEffectivePolicy','blue','pol',['read-only','ok']),RX.t('wr','dn','CreateAccount','red','acct',['✗','bad'])],f:[['ga','ro',1],['ga','ep',1],['ga','wr',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[G.root(['SCP','bad']),G.ou(['OU Security']),G.acc([tl('delegatedAdmin')],'audit'),RX.t('x','mid',tl('scpApplies'),'violet','shield',['✓','ok']),RX.t('y','dn','AttachPolicy · Root','red','link',[tl('powerful'),'bad'])],f:[['gr','go',1],['go','ga',1],['ga','x',1],['ga','y',1,'bad']]})},
{k:'resumo',s:()=>({e:[G.mg(['Organizations · billing','ok']),G.acc(['GuardDuty · Security Hub · SCP','ok'],'audit'),RX.t('w','mid',tl('workloads'),'green','acct',['✓','ok'])],f:[['mg','ga',1],['ga','w',1]]})}
]},

/* ---------- Lección 10: perímetro de datos ---------- */
perimetro:{min:14,lvl:'adv',mod:1,steps:[
{k:'contexto',s:()=>({e:[RC.ext(['GetObject','bad']),RX.dev(['PutObject','bad']),G.acc(null,'dev'),RC.s3([tl('ourData')]),RX.t('ex','up',tl('foreignBucket'),'red','db',[tl('exfil'),'bad']),RX.t('net','dn',tl('foreignNet'),'red','globe',[tl('stolenKey'),'bad'])],f:[['ext','s3',1,'bad'],['dev','ga',1],['ga','ex',1,'bad'],['net','ga',1,'bad']]})},
{k:'conceito',s:()=>({e:[RX.t('i','up',tl('trustedIds'),'blue','user',['aws:PrincipalOrgID']),RX.t('r','mid',tl('trustedRes'),'yellow','db',['aws:ResourceOrgID']),RX.t('n','dn',tl('expectedNets'),'green','globe',['aws:SourceVpc · aws:VpceOrgID']),G.acc(null,'dev')],f:[['ga','i',1],['ga','r',1],['ga','n',1]]})},
{k:'conceito',s:()=>({e:[blk('scp',...at(9,-27),'violet','SCP',{ic:'shield',s:2,h:30,b:[tl('onIds')]}),blk('rcp',...at(9,-2),'yellow','RCP',{ic:'shield',s:2,h:30,b:[tl('onRes')]}),blk('vpce',...at(1,-14),'green','VPC endpoint policy',{ic:'globe',s:2,h:30,b:[tl('onNet')]}),G.acc(null,'dev'),RC.s3()],f:[['scp','ga',1],['rcp','s3',1],['vpce','ga',1],['ga','s3',1]]})},
{k:'solucao',s:()=>({e:[RC.ext(['o-zzzz','bad']),RX.dev(['o-a1b2','ok']),G.root(['RCP: PrincipalOrgID','bad']),G.ou(),G.acc(),RC.s3(['✓','ok'])],f:[['dev','gr',1],['gr','go',1],['go','ga',1],['ga','s3',1],['ext','gr',1,'bad']]})},
{k:'solucao',s:()=>({e:[RX.dev(['PutObject']),G.root(['SCP: ResourceOrgID','bad']),G.ou(),G.acc(),RX.t('own','up',tl('ourBucket'),'green','db',['✓','ok']),RX.t('ex','mid',tl('foreignBucket'),'red','db',['Deny','bad'])],f:[...RXC('dev'),['ga','own',1],['ga','ex',1,'bad']]})},
{k:'solucao',s:()=>({e:[RX.atk(['AKIA… '+tl('fromOutside'),'bad']),G.root(['SCP: SourceVpc · VpceOrgID','bad']),G.ou(),G.acc(),RX.t('vpc','up',tl('ourVpc'),'green','globe',['✓','ok']),RC.s3()],f:[['atk','gr',2,'bad'],['vpc','ga',1],['ga','s3',1]]})},
{k:'conceito',s:()=>({e:[RX.dev(['EC2 · VPC']),blk('gr',...at(-1,-14),'green','VPC endpoint',{ic:'globe',s:2,h:32,b:['endpoint policy','ok']}),RX.t('own','up',tl('ourBucket'),'green','db',['✓','ok']),RX.t('ex','mid',tl('foreignBucket'),'red','db',['✗','bad'])],f:[['dev','gr',1],['gr','own',1],['gr','ex',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[G.root(['SCP · RCP','bad']),G.ou(),G.acc(),RX.t('svc','up','CloudTrail · Config','green','loop',['aws:PrincipalIsAWSService','ok']),RX.t('pt','mid',tl('partner'),'yellow','user',[tl('exception')]),RX.t('pub','dn',tl('publicData'),'yellow','globe',[tl('exception')])],f:[['gr','go',1],['go','ga',1],['ga','svc',1],['ga','pt',1],['ga','pub',1]]})},
{k:'resumo',s:()=>({e:[blk('scp',...at(9,-27),'violet','SCP',{ic:'shield',s:2,h:30,b:['ResourceOrgID · SourceVpc']}),blk('rcp',...at(9,-2),'yellow','RCP',{ic:'shield',s:2,h:30,b:['PrincipalOrgID · VpceOrgID']}),blk('vpce',...at(1,-14),'green','VPC endpoint',{ic:'globe',s:2,h:30,b:['endpoint policy']}),G.acc(['✓','ok'],'dev'),RC.s3(['✓','ok'])],f:[['scp','ga',1],['rcp','s3',1],['vpce','ga',1],['ga','s3',1]]})}
]},

/* ---------- Lección 11: servicios de seguridad centralizados ---------- */
segcentral:{min:11,lvl:'int',mod:3,steps:[
{k:'contexto',s:()=>({e:[G.root(),G.ou(),G.acc([tl('newAcct'),'bad'],'nueva'),RX.t('gd','up','GuardDuty','red','shield',[tl('off'),'bad']),RX.t('sh','mid','Security Hub','red','log',[tl('off'),'bad']),RX.t('in','dn','Inspector','red','srv',[tl('off'),'bad'])],f:[['gr','go',1],['go','ga',1],['ga','gd',1,'bad'],['ga','sh',1,'bad'],['ga','in',1,'bad']]})},
{k:'conceito',s:()=>({e:[blk('gr',...at(13,-14),'violet','Root',{ic:'org',s:2,h:32}),blk('p1',...at(1,-26),'blue','Security Hub',{ic:'log',s:1.8,h:28,b:['SECURITYHUB_POLICY']}),blk('p2',...at(1,-2),'blue','Security Hub CSPM',{ic:'pol',s:1.8,h:28,b:['SECURITYHUB_CSPM_POLICY']}),blk('p3',...at(25,-26),'green','GuardDuty',{ic:'shield',s:1.8,h:28,b:['GUARDDUTY_POLICY']}),blk('p4',...at(25,-2),'yellow','Inspector',{ic:'srv',s:1.8,h:28,b:['INSPECTOR_POLICY']})],f:[['gr','p1',1],['gr','p2',1],['gr','p3',1],['gr','p4',1]]})},
{k:'solucao',cmd:'aws organizations enable-policy-type --root-id r-a1b2 --policy-type GUARDDUTY_POLICY',s:()=>({e:[G.mg(['trusted access','ok']),G.acc([tl('delegatedAdmin'),'ok'],'audit'),RX.t('dp','up',tl('delegPolicy'),'violet','pol',['✓','ok']),RX.t('pt','mid','GUARDDUTY_POLICY','violet','pol',[tl('enabled'),'ok']),RX.t('cs','dn',tl('consoleGd'),'green','shield',[tl('onlyDelegated')])],f:[['mg','ga',1],['ga','dp',1],['ga','pt',1],['ga','cs',1]]})},
{k:'solucao',s:()=>({e:[G.root(['GuardDuty policy','ok']),G.ou(),G.acc([tl('newAcct'),'ok'],'nueva'),RX.t('df','up','default','green','globe',[tl('allRegions'),'ok']),RX.t('ov','mid','eu-west-1','yellow','region',[tl('replacesDefault')]),RX.t('fd','dn','foundational','green','shield',[tl('required'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','df',1],['ga','ov',1],['ga','fd',1]]})},
{k:'solucao',s:()=>({e:[G.root(['enable: ALL_SUPPORTED','ok']),G.ou(['disable: ap-east-1','bad']),G.acc(),RX.t('us','up','us-east-1','green','region',['✓','ok']),RX.t('fu','mid',tl('futureRegions'),'green','region',['✓','ok']),RX.t('ap','dn','ap-east-1','red','region',[tl('disableWins'),'bad'])],f:[['gr','go',1],['go','ga',1],['ga','us',1],['ga','fu',1],['ga','ap',1,'bad']]})},
{k:'conceito',s:()=>({e:[G.root(['Security Hub CSPM policy']),G.ou(),G.acc(),RX.t('fs','up','AWS FSBP','green','pol',['enabled_standards','ok']),RX.t('cis','mid','CIS','red','pol',[tl('notListed'),'bad']),RX.t('ct','dn','EC2.1','red','lock',[tl('bothLists'),'bad'])],f:[['gr','go',1],['go','ga',1],['ga','fs',1],['ga','cis',1,'bad'],['ga','ct',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[G.root([tl('detached'),'bad']),G.ou(),G.acc([tl('staysOn'),'ok'],'prod'),RX.t('nw','up',tl('newAcct'),'red','acct',[tl('manualNow'),'bad']),RX.t('ro','dn',tl('accountCtl'),'yellow','lock',[tl('readOnlyWhile')])],f:[['gr','go',1],['go','ga',1],['ga','nw',1,'bad'],['ga','ro',1]]})},
{k:'resumo',s:()=>({e:[blk('gr',...at(13,-14),'violet','Root',{ic:'org',s:2,h:32,b:[tl('delegatedAdmin'),'ok']}),blk('p1',...at(1,-26),'blue','Security Hub',{ic:'log',s:1.8,h:28,b:['ALL_SUPPORTED','ok']}),blk('p2',...at(1,-2),'blue','Security Hub CSPM',{ic:'pol',s:1.8,h:28,b:[tl('standardsCtl'),'ok']}),blk('p3',...at(25,-26),'green','GuardDuty',{ic:'shield',s:1.8,h:28,b:['default + '+tl('regionShort'),'ok']}),blk('p4',...at(25,-2),'yellow','Inspector',{ic:'srv',s:1.8,h:28,b:['EC2 · ECR · Lambda','ok']})],f:[['gr','p1',1],['gr','p2',1],['gr','p3',1],['gr','p4',1]]})}
]},

/* ---------- Lección 12: políticas operativas (S3, actualizaciones, chat) y un tipo retirado ---------- */
operativas:{min:10,lvl:'int',mod:3,steps:[
{k:'conceito',s:()=>({e:[blk('gr',...at(13,-14),'violet','Root',{ic:'org',s:2,h:32}),blk('p1',...at(1,-26),'yellow','S3',{ic:'db',s:1.8,h:28,b:['S3_POLICY']}),blk('p2',...at(1,-2),'blue',tl('upgrades'),{ic:'loop',s:1.8,h:28,b:['UPGRADE_ROLLOUT_POLICY']}),blk('p3',...at(25,-26),'green',tl('chatApps'),{ic:'web',s:1.8,h:28,b:['CHATBOT_POLICY']}),blk('p4',...at(25,-2),'grey','Network Security Director',{ic:'globe',s:1.8,h:28,b:[tl('retired'),'bad']})],f:[['gr','p1',1],['gr','p2',1],['gr','p3',1],['gr','p4',1,'bad']]})},
{k:'solucao',s:()=>({e:[G.root(['S3 policy · BPA','ok']),G.ou(),G.acc(),RX.t('bp','up','Block Public Access ×4','green','lock',['✓','ok']),RX.t('ch','mid','PutPublicAccessBlock','red','db',[tl('blockedChange'),'bad']),RX.t('nw','dn',tl('newAcct'),'green','acct',[tl('inherits'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','bp',1],['ga','ch',1,'bad'],['ga','nw',1]]})},
{k:'tradeoff',s:()=>({e:[G.root([tl('detached'),'bad']),G.ou(),G.acc(),RX.t('pv','mid',tl('prevSettings'),'yellow','db',[tl('restored'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','pv',1]]})},
{k:'solucao',s:()=>({e:[blk('u1',...at(-5,-14),'green','First',{ic:'loop',s:2,h:30,b:['dev','ok']}),blk('u2',...at(11,-14),'yellow','Second',{ic:'loop',s:2,h:30,b:['staging']}),blk('u3',...at(27,-14),'red','Last',{ic:'loop',s:2,h:30,b:['prod']})],f:[['u1','u2',1],['u2','u3',1]]})},
{k:'conceito',s:()=>({e:[G.root(['upgrade rollout policy']),G.ou(['OU · '+tl('tags')]),G.acc(['Aurora · RDS'],'prod'),RX.t('mw','up',tl('maintWindow'),'blue','loop',['✓','ok']),RX.t('ev','mid','EventBridge','violet','log',[tl('events')]),RX.t('am','dn','AmVU','green','db',[tl('minorVersions'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','mw',1],['ga','ev',1],['ga','am',1]]})},
{k:'solucao',s:()=>({e:[G.root([tl('chatApps'),'ok']),G.ou(),G.acc(),RX.t('sl','up','Slack','green','web',[tl('privateOnly'),'ok']),RX.t('tm','mid','Microsoft Teams','green','web',[tl('oneTeam'),'ok']),RX.t('cm','dn','Amazon Chime','red','web',['✗','bad'])],f:[['gr','go',1],['go','ga',1],['ga','sl',1],['ga','tm',1],['ga','cm',1,'bad']]})},
{k:'tradeoff',s:()=>({e:[blk('api',...at(-3,-14),'violet','EnablePolicyType',{ic:'pol',s:2,h:30,b:['NETWORK_SECURITY_DIRECTOR_POLICY']}),blk('doc',...at(13,-24),'grey',tl('docsPage'),{ic:'log',s:1.8,h:28,b:[tl('noLongerAvail'),'bad']}),blk('w',...at(13,-4),'blue','watch-sources',{ic:'loop',s:1.8,h:28,b:[tl('detects'),'ok']}),blk('cat',...at(29,-14),'yellow','catalog.json',{ic:'log',s:2,h:30,b:['status: retired','bad']})],f:[['api','w',1],['doc','w',1],['w','cat',1]]})},
{k:'resumo',s:()=>({e:[blk('gr',...at(13,-14),'violet','Root',{ic:'org',s:2,h:32}),blk('p1',...at(1,-26),'yellow','S3',{ic:'db',s:1.8,h:28,b:['BPA','ok']}),blk('p2',...at(1,-2),'blue',tl('upgrades'),{ic:'loop',s:1.8,h:28,b:['First → Last','ok']}),blk('p3',...at(25,-26),'green',tl('chatApps'),{ic:'web',s:1.8,h:28,b:['Slack · Teams','ok']}),blk('p4',...at(25,-2),'grey','Network Security Director',{ic:'globe',s:1.8,h:28,b:[tl('retired'),'bad']})],f:[['gr','p1',1],['gr','p2',1],['gr','p3',1]]})}
]},

/* ---------- Lección 13: casos reales de punta a punta ---------- */
casos:{min:14,lvl:'adv',mod:5,steps:[
{k:'contexto',s:()=>({e:[MGMT([tl('day1'),'ok']),ROOT(),...ORG({})],l:[['mgmt','root'],...ROOTL()],f:[['mgmt','root',2]]})},
{k:'solucao',s:()=>({e:[G.root([tl('baseline'),'ok']),G.ou(),G.acc(),RX.t('a','up','SCP','violet','shield',[tl('regionsProtect'),'ok']),RX.t('b','mid','RCP','yellow','shield',['PrincipalOrgID','ok']),RX.t('c','dn',tl('declar'),'green','pol',['IMDSv2 · S3 BPA','ok'])],f:[['gr','go',1],['go','ga',1],['ga','a',1],['ga','b',1],['ga','c',1]]})},
{k:'contexto',s:()=>({e:[RX.atk([tl('keyOnGit'),'bad']),G.root(['SCP','bad']),G.ou(),G.acc(),RX.t('gp','up','p5.48xlarge','red','srv',['Deny','bad']),RX.t('rg','mid','ap-east-1','red','region',['Deny','bad']),RX.t('ex','dn',tl('foreignBucket'),'red','db',['Deny','bad'])],f:[...RXC('atk'),['ga','gp',1,'bad'],['ga','rg',1,'bad'],['ga','ex',1,'bad']]})},
{k:'solucao',s:()=>({e:[G.acc(['GuardDuty finding','bad'],'dev'),G.mg(),RX.t('r1','up',tl('deactivateKey'),'green','key',['1','ok']),RX.t('r2','mid',tl('reviewTrail'),'blue','log',['2','ok']),RX.t('r3','dn',tl('noLongKeys'),'violet','shield',['3','ok'])],f:[['ga','r1',1],['ga','r2',1],['ga','r3',1],['mg','ga',1]]})},
{k:'solucao',s:()=>({e:[blk('gr',...at(-1,-14),'violet',tl('auditor'),{ic:'user',s:2,h:32,b:[tl('evidence')]}),G.acc([tl('delegatedAdmin'),'ok'],'audit'),RX.t('t','up',tl('orgTrail'),'yellow','log',['CloudTrail','ok']),RX.t('h','mid','Security Hub CSPM','blue','pol',[tl('standardsCtl'),'ok']),RX.t('e','dn','DescribeEffectivePolicy','violet','pol',[tl('effective'),'ok'])],f:[['gr','ga',1],['ga','t',1],['ga','h',1],['ga','e',1]]})},
{k:'tradeoff',s:()=>({e:[G.dev(['Admin','bad']),G.root(),G.ou(['Deny *','bad']),G.acc([tl('lockedOut'),'bad']),G.mg([tl('breakGlass'),'ok'])],f:[...RXC('dev',1),['mg','go',1]]})},
{k:'tradeoff',s:()=>({e:[G.root(['backup policy','bad']),G.ou(),G.acc(),RX.t('pl','up',tl('incompletePolicy'),'red','pol',[tl('noBackup'),'bad']),RX.t('vt','mid','vault · IAM role','yellow','lock',[tl('perAccount')]),RX.t('ck','dn','DescribeEffectivePolicy','green','pol',[tl('checkFirst'),'ok'])],f:[['gr','go',1],['go','ga',1],['ga','pl',1,'bad'],['ga','vt',1],['ga','ck',1]]})},
{k:'resumo',s:()=>({e:[G.mg(['Organizations · billing','ok']),G.root([tl('baseline'),'ok']),G.ou(),G.acc(['✓','ok']),RX.t('a','up',tl('detect'),'blue','shield',['GuardDuty · Security Hub','ok']),RX.t('b','mid',tl('prevent'),'violet','lock',['SCP · RCP · declar.','ok']),RX.t('c','dn',tl('recover'),'green','db',['Backup · break-glass','ok'])],f:[['gr','go',1],['go','ga',1],['ga','a',1],['ga','b',1],['ga','c',1],['mg','gr',1]]})}
]}
};};
window.LESSON_ORDER=['org','scp','rcp','recetas','declarativas','backupia','controltower','identidad','delegado','perimetro','segcentral','operativas','casos'];
