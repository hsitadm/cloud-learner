/* Cloud Learner — data/sim.js
   Datos del simulador de evaluación (#sim): organización de ejemplo, biblioteca de políticas (JSON reales,
   basados en los ejemplos oficiales de aws-samples/service-control-policy-examples y en la documentación de
   AWS Organizations), escenarios y retos. Sin lógica y sin texto: los textos están en i18n (claves sim*). */
window.CLSIM_DATA = {
  orgId: 'o-a1b2c3d4e5',
  mgmt: { id: '999999999999', name: 'management' },
  ous: [
    { id: 'security', name: 'Security' },
    { id: 'workloads', name: 'Workloads' },
    { id: 'ml', name: 'ML' }
  ],
  accounts: [
    { id: '111111111111', name: 'dev', parent: 'workloads' },
    { id: '222222222222', name: 'prod', parent: 'workloads' },
    { id: '333333333333', name: 'ml', parent: 'ml' },
    { id: '444444444444', name: 'audit', parent: 'security' }
  ],
  external: { id: '777777777777', orgId: 'o-zzzzzzzzzz' },
  // Servicios del simulador que soportan RCP (subconjunto de la lista oficial: S3, KMS, STS, SQS, Secrets Manager…).
  rcpServices: ['s3', 'kms', 'sts', 'sqs', 'secretsmanager', 'dynamodb', 'ecr'],
  regions: ['us-east-1', 'eu-west-1', 'sa-east-1', 'ap-east-1'],
  instanceTypes: ['t3.micro', 't3.medium', 'g6.12xlarge', 'p5.48xlarge'],
  models: ['amazon.nova-pro-v1:0', 'amazon.nova-lite-v1:0', 'meta.llama3-70b-instruct-v1:0'],
  // Opciones de cada tipo de parámetro.
  paramOptions: { regions: 'regions', types: 'instanceTypes', models: 'models' },
  // Acciones: servicio, si es global (la llamada sale de us-east-1) y cómo se arma el recurso.
  actions: {
    'ec2:RunInstances': { svc: 'ec2', res: r => `arn:aws:ec2:${r.region}:${r.account}:instance/*` },
    's3:GetObject': { svc: 's3', res: () => 'arn:aws:s3:::loja-datos/reporte.csv', bucket: true },
    'bedrock:InvokeModel': { svc: 'bedrock', res: r => `arn:aws:bedrock:${r.region}::foundation-model/${r.model}` },
    'iam:CreateRole': { svc: 'iam', global: true, res: r => `arn:aws:iam::${r.account}:role/app` },
    'iam:CreateAccessKey': { svc: 'iam', global: true, res: r => `arn:aws:iam::${r.account}:user/ana` },
    'cloudtrail:StopLogging': { svc: 'cloudtrail', res: r => `arn:aws:cloudtrail:${r.region}:${r.account}:trail/org-trail` },
    'organizations:LeaveOrganization': { svc: 'organizations', global: true, res: () => '*' }
  },
  policies: {
    FullAWSAccess: { type: 'scp', aws: true, doc: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: '*', Resource: '*' }] } },
    AllowOnlyEC2S3: { type: 'scp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: ['ec2:*', 's3:*'], Resource: '*' }] } },
    DenyOtherRegions: { type: 'scp', param: 'regions', make: v => ({ Version: '2012-10-17', Statement: [{ Effect: 'Deny',
      NotAction: ['a4b:*', 'acm:*', 'aws-marketplace-management:*', 'aws-marketplace:*', 'aws-portal:*', 'budgets:*', 'ce:*', 'chime:*', 'cloudfront:*', 'config:*', 'cur:*', 'directconnect:*', 'ec2:DescribeRegions', 'ec2:DescribeTransitGateways', 'ec2:DescribeVpnGateways', 'fms:*', 'globalaccelerator:*', 'health:*', 'iam:*', 'importexport:*', 'kms:*', 'mobileanalytics:*', 'networkmanager:*', 'organizations:*', 'pricing:*', 'route53:*', 'route53domains:*', 's3:GetAccountPublic*', 's3:ListAllMyBuckets', 's3:ListMultiRegionAccessPoints', 's3:PutAccountPublic*', 'shield:*', 'sts:*', 'support:*', 'trustedadvisor:*', 'waf-regional:*', 'waf:*', 'wafv2:*', 'wellarchitected:*'],
      Resource: '*', Condition: { StringNotEquals: { 'aws:RequestedRegion': v }, ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } }] }) },
    DenyLargeInstances: { type: 'scp', param: 'types', make: v => ({ Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: 'ec2:RunInstances', Resource: 'arn:aws:ec2:*:*:instance/*',
      Condition: { StringNotEquals: { 'ec2:InstanceType': v } } }] }) },
    AllowMLInstanceTypes: { type: 'scp', param: 'types', make: v => ({ Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: 'ec2:RunInstances', Resource: 'arn:aws:ec2:*:*:instance/*',
      Condition: { StringNotEquals: { 'ec2:InstanceType': v } } }] }) },
    DenyIAMUserActions: { type: 'scp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Deny',
      Action: ['iam:CreateUser', 'iam:CreateAccessKey', 'iam:UpdateAccessKey', 'iam:CreateServiceSpecificCredential', 'iam:CreateLoginProfile'],
      Resource: '*', Condition: { ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } }] } },
    DenyUnapprovedModels: { type: 'scp', param: 'models', make: v => ({ Version: '2012-10-17', Statement: [{ Effect: 'Deny',
      Action: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream', 'bedrock:PutFoundationModelEntitlement'],
      NotResource: v.map(m => 'arn:aws:bedrock:*::foundation-model/' + m) }] }) },
    DenyLeaveOrg: { type: 'scp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: 'organizations:LeaveOrganization', Resource: '*' }] } },
    DenyStopLogging: { type: 'scp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: ['cloudtrail:StopLogging', 'cloudtrail:DeleteTrail'], Resource: '*',
      Condition: { ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } }] } },
    RCPFullAWSAccess: { type: 'rcp', aws: true, fixed: true, doc: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Principal: '*', Action: '*', Resource: '*' }] } },
    DenyOutsideOrg: { type: 'rcp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Principal: '*', Action: ['s3:*', 'sqs:*', 'kms:*', 'sts:*', 'secretsmanager:*'], Resource: '*',
      Condition: { StringNotEqualsIfExists: { 'aws:PrincipalOrgID': 'o-a1b2c3d4e5' }, BoolIfExists: { 'aws:PrincipalIsAWSService': 'false' } } }] } },
    DenyInsecureTransport: { type: 'rcp', doc: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Principal: '*', Action: ['s3:*', 'sqs:*', 'kms:*', 'sts:*', 'secretsmanager:*'], Resource: '*',
      Condition: { BoolIfExists: { 'aws:SecureTransport': 'false' } } }] } }
  },
  // Estado inicial: lo que AWS deja al activar SCP y RCP.
  base: () => ({ attach: { root: ['FullAWSAccess', 'RCPFullAWSAccess'], security: ['FullAWSAccess', 'RCPFullAWSAccess'], workloads: ['FullAWSAccess', 'RCPFullAWSAccess'], ml: ['FullAWSAccess', 'RCPFullAWSAccess'],
    '111111111111': ['FullAWSAccess', 'RCPFullAWSAccess'], '222222222222': ['FullAWSAccess', 'RCPFullAWSAccess'], '333333333333': ['FullAWSAccess', 'RCPFullAWSAccess'], '444444444444': ['FullAWSAccess', 'RCPFullAWSAccess'] },
    parents: { '111111111111': 'workloads', '222222222222': 'workloads', '333333333333': 'ml', '444444444444': 'security' },
    bucketPolicy: 'none',
    // Valores de las políticas con parámetros (una política es un solo documento: el valor vale en todos los niveles donde está adjunta).
    params: { DenyOtherRegions: ['us-east-1', 'eu-west-1'], DenyLargeInstances: ['t3.micro', 't3.medium'], AllowMLInstanceTypes: ['t3.micro', 't3.medium', 'g6.12xlarge'], DenyUnapprovedModels: ['amazon.nova-pro-v1:0'] },
    req: { principal: 'admin', account: '111111111111', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 't3.micro', model: 'amazon.nova-pro-v1:0', resourceAccount: '111111111111', https: true } }),
  // Escenarios: cambios sobre el estado base (attach agrega a cada nivel; detach quita).
  presets: {
    leak: { add: {}, req: { principal: 'admin', action: 'ec2:RunInstances', region: 'sa-east-1', instanceType: 'p5.48xlarge' } },
    regions: { add: { root: ['DenyOtherRegions'] }, req: { principal: 'admin', action: 'ec2:RunInstances', region: 'sa-east-1', instanceType: 't3.micro' } },
    noallow: { detach: { workloads: ['FullAWSAccess'] }, req: { principal: 'admin', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 't3.micro' } },
    allowlist: { detach: { workloads: ['FullAWSAccess'] }, add: { workloads: ['AllowOnlyEC2S3'] }, req: { principal: 'admin', action: 'iam:CreateRole', region: 'us-east-1' } },
    mgmt: { add: { root: ['DenyOtherRegions'] }, req: { principal: 'mgmt', action: 'ec2:RunInstances', region: 'sa-east-1', instanceType: 't3.micro' } },
    partner: { add: {}, bucketPolicy: 'public', req: { principal: 'external', action: 's3:GetObject', region: 'us-east-1', resourceAccount: '111111111111' } },
    perimeter: { add: { root: ['DenyOutsideOrg'] }, bucketPolicy: 'public', req: { principal: 'external', action: 's3:GetObject', region: 'us-east-1', resourceAccount: '111111111111' } },
    bedrock: { add: { workloads: ['DenyUnapprovedModels'] }, req: { principal: 'admin', action: 'bedrock:InvokeModel', region: 'us-east-1', model: 'meta.llama3-70b-instruct-v1:0' } },
    keys: { add: { root: ['DenyIAMUserActions'] }, req: { principal: 'admin', action: 'iam:CreateAccessKey', region: 'us-east-1' } }
  },
  // Herencia declarativa (#sim/merge): Root, OU y cuenta. m1 y m2 son los ejemplos 1 y 2 de la guía de AWS Organizations.
  merge: {
    m1: [{ tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Development', 'Support'] } } } },
      { tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Sandbox'] }, enforced_for: { '@@assign': ['redshift:*', 'dynamodb:table'] } } } }, {}],
    m2: [{ tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Development', 'Support'] } } } },
      { tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@append': ['Marketing'] }, enforced_for: { '@@append': ['redshift:*', 'dynamodb:table'] } } } }, {}],
    m3: [{ tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Development', 'Support'] } } } },
      { tags: { costcenter: { tag_value: { '@@append': ['Marketing'] } } } },
      { tags: { costcenter: { tag_value: { '@@remove': ['Development', 'Marketing'] } } } }],
    m4: [{ tags: { costcenter: { tag_key: { '@@operators_allowed_for_child_policies': ['@@none'], '@@assign': 'CostCenter' }, tag_value: { '@@operators_allowed_for_child_policies': ['@@append'], '@@assign': ['Development', 'Support'] } } } },
      { tags: { costcenter: { tag_key: { '@@assign': 'COSTCENTER' }, tag_value: { '@@append': ['Marketing'], '@@remove': ['Support'] } } } }, {}],
    m5: [{ ec2_attributes: { instance_metadata_defaults: { http_tokens: { '@@operators_allowed_for_child_policies': ['@@none'], '@@assign': 'required' } }, image_block_public_access: { state: { '@@assign': 'block_new_sharing' } } } },
      {}, { ec2_attributes: { instance_metadata_defaults: { http_tokens: { '@@assign': 'optional' } } } }]
  },
  // Retos: el estudiante arma las políticas; cada chequeo es una solicitud con el resultado esperado.
  challenges: {
    r1: { checks: [
      { req: { principal: 'admin', account: '111111111111', action: 'ec2:RunInstances', region: 'sa-east-1', instanceType: 't3.micro' }, want: 'allow' },
      { req: { principal: 'admin', account: '222222222222', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 't3.micro' }, want: 'allow' },
      { req: { principal: 'admin', account: '111111111111', action: 'ec2:RunInstances', region: 'eu-west-1', instanceType: 't3.micro' }, want: 'deny' },
      { req: { principal: 'admin', account: '333333333333', action: 'ec2:RunInstances', region: 'ap-east-1', instanceType: 't3.micro' }, want: 'deny' },
      { req: { principal: 'admin', account: '111111111111', action: 'iam:CreateRole', region: 'us-east-1' }, want: 'allow' }] },
    r2: { checks: [
      { req: { principal: 'admin', account: '333333333333', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 'g6.12xlarge' }, want: 'allow' },
      { req: { principal: 'admin', account: '111111111111', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 'p5.48xlarge' }, want: 'deny' },
      { req: { principal: 'admin', account: '111111111111', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 't3.medium' }, want: 'allow' },
      { req: { principal: 'admin', account: '333333333333', action: 'ec2:RunInstances', region: 'us-east-1', instanceType: 'p5.48xlarge' }, want: 'deny' }] },
    r3: { bucketPolicy: 'public', checks: [
      { req: { principal: 'external', action: 's3:GetObject', region: 'us-east-1', resourceAccount: '111111111111' }, want: 'deny' },
      { req: { principal: 'external', action: 's3:GetObject', region: 'us-east-1', resourceAccount: '222222222222' }, want: 'deny' },
      { req: { principal: 'admin', account: '111111111111', action: 's3:GetObject', region: 'us-east-1', resourceAccount: '111111111111' }, want: 'allow' }] }
  }
};
