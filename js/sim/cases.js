/* Cloud Learner — js/sim/cases.js
   Retos «¿Qué está mal aquí?» (#sim/errores): configuraciones cortas con una línea insegura, o ninguna.
   Sin DOM: se prueba en tests/unit/cases.test.mjs. Empresas y cuentas ficticias (111122223333 es la de los ejemplos de AWS).
   Caso: { id, file, lines, bad: líneas que valen como respuesta (vacío = está bien), traps: líneas con explicación propia
   aunque estén bien, note: aviso junto al arreglo (cs_<id>_note), fix: versión corregida, inv: el error impide un aviso en vez de dejar pasar un ataque, lesson }.
   Los textos son las claves cs_<id>_* de i18n/*.js. */
(function (root) {
  const P = 'vstoken.dev.azure.com/ORG-GUID';
  const trust = cond => ['{', '  "Effect": "Allow",', `  "Principal": { "Federated": "arn:aws:iam::111122223333:oidc-provider/${P}" },`, '  "Action": "sts:AssumeRoleWithWebIdentity",', '  "Condition": {', ...cond, '  }', '}'];
  const AUD = `"${P}:aud": "api://AzureADTokenExchange"`, SUB = `"${P}:sub": "sc://mi-org/tienda/aws-web-prod"`;
  const exact = trust(['    "StringEquals": {', `      ${AUD},`, `      ${SUB}`, '    }']);
  const deploy = img => ['apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: web', '  namespace: web', 'spec:', '  replicas: 2', '  selector:', '    matchLabels: { app: web }', '  template:', '    metadata:', '      labels: { app: web }', '    spec:', '      containers:', '        - name: web', `          image: 111122223333.dkr.ecr.us-east-1.amazonaws.com/web${img}`];
  const build = cmd => ['trigger:', '  branches:', '    include: [main]', '', 'pool:', '  vmImage: ubuntu-latest', '', 'steps:', `  - script: ${cmd}`, '  - script: npm test', '  - task: AWSShellScript@1', '    inputs:', '      awsCredentials: aws-web-prod', '      regionName: us-east-1', '      scriptType: inline', '      inlineScript: ./publicar.sh'];
  const push = repo => ['{', '  "Version": "2012-10-17",', '  "Statement": [', '    { "Effect": "Allow", "Action": "ecr:GetAuthorizationToken", "Resource": "*" },', '    {', '      "Effect": "Allow",', '      "Action": [', '        "ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload",', '        "ecr:UploadLayerPart", "ecr:CompleteLayerUpload",', '        "ecr:PutImage", "ecr:BatchGetImage"', '      ],', `      "Resource": "arn:aws:ecr:us-east-1:111122223333:repository/${repo}"`, '    }', '  ]', '}'];
  const access = scope => ['aws eks associate-access-policy \\', '  --cluster-name tienda-prod \\', '  --principal-arn arn:aws:iam::111122223333:role/web-deploy \\', '  --policy-arn arn:aws:eks::aws:cluster-access-policy/AmazonEKSEditPolicy \\', `  --access-scope ${scope}`];
  const rule = rg => ['aws events put-rule \\', `  --region ${rg} \\`, '  --name aviso-roles-pipeline \\', "  --event-pattern '{", '    "source": ["aws.iam"],', '    "detail-type": ["AWS API Call via CloudTrail"],', '    "detail": { "eventName": ["CreateRole", "UpdateAssumeRolePolicy", "AttachRolePolicy"] }', "  }'"];
  const job = dep => ['  - job: desplegar', ...dep, '    pool:', '      vmImage: ubuntu-latest', '    steps:', '      - task: AWSShellScript@1', '        inputs:', '          awsCredentials: aws-web-prod', '          regionName: us-east-1', '          scriptType: inline', '          inlineScript: ./desplegar.sh'];

  const CASES = [
    { id: 'estrella', file: 'trust-policy.json', lesson: 'pipetoken', lines: trust([`    "StringEquals": { ${AUD} },`, `    "StringLike": { "${P}:sub": "sc://mi-org/*" }`]), bad: [6], traps: [5], fix: exact },
    { id: 'etiqueta', file: 'deployment.yaml', lesson: 'pipeimagen', lines: deploy(':latest'), bad: [15], traps: [4], fix: deploy('@sha256:7f3a…c21e') },
    { id: 'install', file: 'azure-pipelines.yml', lesson: 'pipeimagen', lines: build('npm install'), bad: [8], traps: [12, 2], fix: build('npm ci') },
    { id: 'sinsub', file: 'trust-policy.json', lesson: 'pipetoken', lines: trust([`    "StringEquals": { ${AUD} }`]), bad: [4, 5], traps: [2], fix: exact },
    { id: 'ecr', file: 'rol-construir.json', lesson: 'pipepermisos', lines: push('*'), bad: [11], traps: [3, 9], fix: push('web') },
    { id: 'limpia', file: 'trust-policy.json', lesson: 'pipetoken', lines: exact, bad: [], traps: [2, 6, 7], fix: null },
    { id: 'cluster', file: 'acceso-eks.sh', lesson: 'pipepermisos', lines: access('type=cluster'), bad: [4], traps: [3], fix: access('type=namespace,namespaces=web') },
    { id: 'aprobacion', note: true, file: 'azure-pipelines.yml', lesson: 'pipecierre', lines: ['jobs:', '  - job: aprobar', '    pool: server', '    steps:', '      - task: ManualValidation@1', '        inputs:', '          notifyUsers: lider@tienda.example', ...job(['    dependsOn: aprobar'])], bad: [1, 2, 3, 4, 5, 6, 8], traps: [14], fix: ['jobs:', ...job([])] },
    { id: 'region', file: 'alerta.sh', lesson: 'pipedetectar', inv: true, lines: rule('eu-west-1'), bad: [1], traps: [4, 6], fix: rule('us-east-1') }];

  const get = id => CASES.find(c => c.id === id);
  /** Respuesta: número de línea (desde 0) o 'none' («no veo nada malo»). */
  function answer(id, a) {
    const c = get(id), clean = !c.bad.length;
    if (a === 'none') return { ok: clean, k: clean ? 'clean' : 'missed' };
    if (c.bad.includes(a)) return { ok: true, k: 'found' };
    return { ok: false, k: c.traps.includes(a) ? 'trap' : 'fine', line: a };
  }
  /** Líneas de la versión corregida que no estaban en la original. */
  const added = c => c.fix ? c.fix.map((l, i) => c.lines.includes(l) ? -1 : i).filter(i => i >= 0) : [];
  root.CLCS = { CASES, get, answer, added };
})(typeof window !== 'undefined' ? window : globalThis);
