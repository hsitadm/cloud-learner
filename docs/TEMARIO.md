# Temario: Gobierno Cloud AWS

Verificado contra la documentación oficial el 30/11/2026:
[Managing organization policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies.html) y
[EnablePolicyType (API)](https://docs.aws.amazon.com/organizations/latest/APIReference/API_EnablePolicyType.html).
La fuente de verdad del estado de cada tema es [`sources/catalog.json`](../sources/catalog.json); este documento explica el orden y el enfoque.

## Módulo 01 · Antes de empezar

| Lección | Estado | Qué enseña |
|---|---|---|
| `nube` La nube en 10 ideas | ✅ | De dónde viene el curso (experiencia de gestionar múltiples organizaciones, verificada con la documentación), la nube como API, la cuenta como frontera, regiones y AZ, responsabilidad compartida, identidades, cómo se evalúan las políticas, de una cuenta a una organización, los primeros errores y el mapa del curso |

## Módulo 02 · Fundamentos de AWS Organizations

| Lección | Estado | Qué enseña |
|---|---|---|
| `org` La organización: root, OUs y cuentas | ✅ | Cuenta de administración, Root, OUs, all features, las dos familias de políticas, herencia, la excepción de la cuenta de administración |

## Módulo 03 · Políticas de autorización

| Lección | Estado | Qué enseña |
|---|---|---|
| `scp` SCP: el techo de permisos | ✅ | IAM ∩ SCP, FullAWSAccess, Allow en cada nivel, Deny gana, lista de denegación vs. de permitidos, a quién no afectan, cómo probar |
| `rcp` RCP: el techo de los recursos | ✅ | RCPFullAWSAccess, solo Deny, perímetro de datos con `aws:PrincipalOrgID`, HTTPS obligatorio, servicios soportados, SCP vs RCP |
| `perimetro` Perímetro de datos | ✅ | Tres fugas, identidades/recursos/redes de confianza, matriz SCP·RCP·VPC endpoint, `aws:PrincipalOrgID`, `aws:ResourceOrgID`, `aws:SourceVpc`/`aws:VpceOrgID`, excepciones con `aws:PrincipalIsAWSService` ([aws-samples/data-perimeter-policy-examples](https://github.com/aws-samples/data-perimeter-policy-examples)) |

## Módulo 04 · SCP en la práctica

| Lección | Estado | Qué enseña |
|---|---|---|
| `politicascodigo` Políticas como código | ✅ | El riesgo de editar SCP a mano, flujo Git → revisión → chequeos → despliegue, ValidatePolicy con `SERVICE_CONTROL_POLICY`, lo que CheckNoNewAccess no cubre, `AWS::Organizations::Policy`, despliegue gradual, mensajes de denegación por SCP, drift y las SCP de Control Tower |
| `recetas` SCP en la práctica: recetas y riesgos | ✅ | Incidente de llave expuesta; recetas del repositorio oficial [aws-samples/service-control-policy-examples](https://github.com/aws-samples/service-control-policy-examples): regiones (con servicios globales y variante CRIS), tipos de instancia por OU, sin llaves de IAM de larga duración, modelos aprobados de Bedrock y llaves de API LONG_TERM, proteger la organización y la seguridad; cómo desplegar sin bloquearse |

## Módulo 05 · Políticas declarativas

Se combinan en una **política efectiva** con `@@assign`, `@@append`, `@@remove` y `@@operators_allowed_for_child_policies`. Afectan también a la cuenta de administración y a los service-linked roles. Al despegarlas, el atributo vuelve a su estado anterior.

| Lección / tipo (API) | Estado | Qué enseña |
|---|---|---|
| `declarativas` Políticas declarativas | ✅ | SCP/RCP vs declarativas, los 13 tipos, EC2 (IMDSv2, AMIs, VPC BPA) y su riesgo, operadores de herencia, bloquear a los hijos, tag policies con `enforced_for`, Bedrock con Guardrails, despegar |
| `backupia` Backup y exclusión de IA | ✅ | Partes de la política de backup, base en el Root y ajustes por OU, política efectiva incompleta, vault y rol en cada cuenta; exclusión de IA con `default: optOut`, servicios fijados y qué se borra |
| `segcentral` GuardDuty, Security Hub e Inspector | ✅ | `SECURITYHUB_POLICY`, `SECURITYHUB_CSPM_POLICY`, `GUARDDUTY_POLICY`, `INSPECTOR_POLICY`: requisitos (trusted access, delegado, tipo habilitado), default y bloques por región, `ALL_SUPPORTED` y "disable gana", CSPM como fuente de verdad, qué pasa al despegar |
| `operativas` S3, actualizaciones y chat | ✅ | `S3_POLICY` (Block Public Access y restauración al despegar), `UPGRADE_ROLLOUT_POLICY` (First/Second/Last en Aurora y RDS), `CHATBOT_POLICY` (apps, workspaces, canales, roles) |
| `NETWORK_SECURITY_DIRECTOR_POLICY` | Retirado | La documentación dice que la política ya no está disponible, aunque sigue en la API; se explica en `operativas` |

## Módulo 06 · Landing zone e identidad

| Lección | Estado | Qué enseña |
|---|---|---|
| `controltower` AWS Control Tower | ✅ | Qué orquesta, la landing zone (y el cambio de la versión 4.0), controles preventivos/detectivos/proactivos y sus categorías, Account Factory, control de regiones, drift y qué no tocar |
| `identidad` IAM Identity Center y acceso root centralizado | ✅ | Permission sets y asignaciones, credenciales temporales, borrar credenciales root de las cuentas miembro, tareas privilegiadas con `sts:AssumeRoot` |
| `delegado` Administrador delegado | ✅ | Por qué vaciar la cuenta de administración, delegación de políticas (`put-resource-policy`) vs. administrador delegado de servicios, AttachPolicy aparte, permisos de solo lectura, las SCP sí aplican |

## Módulo 07 · Diseño de la landing zone

Basado en la guía de AWS [Organizing Your AWS Environment Using Multiple Accounts](https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html).

| Lección | Estado | Qué enseña |
|---|---|---|
| `ous` Estrategia multicuenta y OUs | ✅ | Por qué no copiar el organigrama, principios de diseño, OUs fundacionales (Security, Infrastructure), Workloads con Prod y Test, Sandbox, OUs de procedimiento (Policy Staging, Suspended, Exceptions, Transitional), OUs avanzadas (Individual Business Users, Deployments, Business Continuity), empezar pequeño |
| `cuentas` Qué va en cada cuenta | ✅ | Matriz de administradores delegados: Security Tooling, Log Archive, Identity, Network, Backup, Operations Tooling y Monitoring; delegación por región, el poder de StackSets, Audit Manager en mantenimiento |
| `observabilidad` Observabilidad centralizada | ✅ | Monitoring vs. Log Archive, CloudWatch cross-account observability (sink, links, tipos de datos), centralización de CloudWatch Logs, protección de Log Archive, S3 Object Lock, Security Lake, costos y soberanía |
| `red` Red centralizada | ✅ | Cuenta Network como hub, IPAM delegado (y por qué no con register-delegated-administrator), Transit Gateway compartido con tablas por ambiente, salida centralizada con NAT y su costo, inspección con Network Firewall por zonas, VPC compartidas, SCP contra la conectividad pública |

## Módulo 08 · IAM: la puerta de entrada

Enfocado en lo que pasa de verdad: cómo entran los atacantes y qué control cierra cada puerta, con evidencia publicada por AWS (por ejemplo, la política `AWSCompromisedKeyQuarantineV3`) y las SCP del repositorio oficial de ejemplos.

| Lección | Estado | Qué enseña |
|---|---|---|
| `iamataques` Cómo entran de verdad | ✅ | Las cuatro puertas (llaves filtradas, consola sin MFA, credenciales de instancia, confianza abierta), lo que AWS bloquea al detectar una llave expuesta, credenciales temporales (Identity Center, OIDC, Roles Anywhere), SSRF e IMDSv2, escalada con PassRole, confused deputy, persistencia, detección con GuardDuty y respuesta |
| `iamsesiones` Dónde y cuánto | ✅ | `aws:SourceIp` y sus trampas, SCP oficiales de red para usuarios IAM y para Identity Center, Console Private Access, duración de sesiones, SCP de `aws login` (5 días), revocar sesiones, qué rompe el filtrado por red |
| `iamminimo` Mínimo privilegio en la práctica | ✅ | Permission boundaries, delegar la creación de roles con `iam:PermissionsBoundary`, PassRole con `iam:PassedToService`, ABAC, Access Analyzer (acceso sin usar, externo, validación) |

## Módulo 09 · Costos y detección

| Lección | Estado | Qué enseña |
|---|---|---|
| `costos` Gobierno de costos | ✅ | Facturación consolidada, compartir RI y Savings Plans (abierto, priorizado, restringido), etiquetas de asignación de costos (activación y backfill), Cost Categories, AWS Budgets con pronóstico, acciones de presupuesto (SCP, IAM, detener EC2/RDS), Cost Anomaly Detection, y por qué avisar no es detener |
| `detectivos` Controles detectivos | ✅ | Trail de organización en Log Archive, AWS Config (recorder y reglas), reglas de organización con `PutOrganizationConfigRule`, conformance packs, agregador, remediación con SSM Automation; Audit Manager en mantenimiento desde el 30/04/2026 |

## Módulo 10 · Casos reales

| Lección | Estado | Qué enseña |
|---|---|---|
| `casos` De la primera cuenta al incidente | ✅ | Organización desde el día 1 y línea base; llave expuesta (contener y responder); evidencia para auditoría con `DescribeEffectivePolicy`; autobloqueo por SCP y break-glass; backup que nunca corrió |

## Ponte a prueba

Cada lección termina con escenarios de opción múltiple, con explicación de por qué (`quiz` en `i18n/es.js` y `i18n/en.js`). La paridad ES/EN verifica que las respuestas coincidan.

## Simulador de políticas (`#sim`)

El diagrama es el mapa completo de la organización: Root, OUs y cuentas con sus políticas; la solicitud se dibuja como un camino. Al elegir un nodo (en el mapa o en el panel) se ven sus políticas, una descripción simple de cada una, lo que aplica desde arriba, y los parámetros de las recetas (regiones permitidas, tipos de instancia, modelos aprobados) con el JSON en vivo. Muestra la decisión, el nivel y la política que la detuvo, la evaluación paso a paso, una matriz cuentas × regiones y una tabla de lo configurado. Incluye 9 escenarios con su situación y qué observar, y 3 retos guiados: situación, objetivo, las pruebas visibles desde el inicio y comprobadas en vivo, y tres pistas. Motor: `js/sim/engine.js`; datos y políticas: `data/sim.js`.

Modo **herencia declarativa** (`#sim/merge`): escribes las políticas del Root, la OU y la cuenta y ves la política efectiva y qué hizo cada operador (`@@assign`, `@@append`, `@@remove`, `@@operators_allowed_for_child_policies`). Motor: `js/sim/merge.js`, probado con los ejemplos de la guía oficial.

## Diseñador de landing zone (`#sim/diseno`)

Respondes el tamaño de la empresa, los equipos, si hay datos regulados, experimentación, centro de datos, CI/CD, adquisiciones y regiones. Propone las OUs (con el porqué de cada una), las cuentas y qué servicio se delega a cada una, las políticas base con enlace a la lección que las explica, y tres fases para empezar. Con un botón, las SCP y RCP base pasan al simulador. Reglas: `js/sim/designer.js`, basadas en la guía [Organizing Your AWS Environment Using Multiple Accounts](https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html).

## Revisor de SCP (`#sim/revisor`)

Pegas una SCP y revisa la sintaxis (Version, Principal y NotPrincipal no soportados, Action/NotAction, operadores), el tamaño frente al máximo de 10.240 caracteres (sin espacios, como la consola, y con espacios, como la CLI) y los errores frecuentes al operar SCP: Deny de `*` sin condición, Deny sin excepción para un rol de emergencia, bloqueo de regiones con `Action: "*"` que rompe los servicios globales y filtro por `aws:SourceIp` sin `aws:ViaAWSService`. La SCP se puede probar en el simulador. Motor: `js/sim/reviewer.js`.

# Temario: Pipelines Seguros

De Azure DevOps a AWS, desde cero. Verificado contra la documentación oficial de Microsoft y AWS el 30/12/2026 (fuentes en [`sources/sources.json`](../sources/sources.json), módulo `pipelines`).

Cada lección repite el mismo recorrido: **mal → ataque → bien → mismo ataque**. Las piezas son las mismas y se reacomodan, así se ve qué cambió y hasta dónde llega el ataque en cada caso.

| # | Sección | Lección | Estado | Qué enseña |
|---|---|---|---|---|
| 1 | 01. Antes de empezar | `pipeedificio` El edificio y el mensajero | ✅ | La idea completa con una analogía: pase, recepción, llave temporal, llave maestra vs. una llave por oficina, y la tabla de equivalencias |
| 2 | 01. Antes de empezar | `pipeviaje` El viaje de un cambio | ✅ | Desplegar a mano, qué es un pipeline, rama, pull request y main, construir y probar, una sola imagen, aprobación antes de producción |
| 3 | 02. Piezas e identidad | `pipepiezas` Las piezas: Azure DevOps y AWS | ✅ | Organización y proyecto, el YAML, agentes, service connection, trust policy y permissions policy, ECR y EKS, un carril por aplicación |
| 4 | 02. Piezas e identidad | `pipetoken` La identidad: OIDC, token y rol | ✅ | Llave permanente vs. token, `iss`, `aud` y `sub`, proveedor OIDC, duración de las credenciales, `StringEquals` vs. `StringLike`, comodines, por qué el cambio de emisor de 2027 no afecta a AWS |
| 5 | 03. Los ataques | `pipeataques` Cómo atacan un pipeline | ✅ | Cuenta robada, pipeline envenenado, dependencia maliciosa, conexión abierta, llave filtrada |
| 6 | 04. Proteger cada capa | `pipecierre` Cerrar la puerta en Azure DevOps | ✅ | Permisos por pipeline, approvals and checks, control de rama, plantilla obligatoria |
| 7 | 04. Proteger cada capa | `pipeimagen` Una imagen confiable | ✅ | Dependencias, escaneo, digest y firmas |
| 8 | 04. Proteger cada capa | `pipepermisos` Permisos en AWS y EKS | ✅ | Un rol por aplicación y ambiente, acceso por namespace, SCP de respaldo |
| 9 | 05. Vigilar y reaccionar | `pipeorigen` Avisar desde el origen | ✅ | Cinco señales en Azure DevOps y GitHub, cómo sacarlas de cada plataforma y unirlas con las de AWS |
| 10 | 05. Vigilar y reaccionar | `pipedetectar` Detectar y responder | ✅ | Alertas tempranas de roles inseguros, contener y buscar lo que quedó |
| 11 | 06. Todo junto | `pipecaso` El caso completo | ✅ | Del pipeline inseguro al seguro en un solo mapa: ver, cerrar, separar y verificar, con los ataques repetidos después de cada capa, y cómo retirar un rol amplio sin detener despliegues |

**Cambio del 01/07/2027, resuelto:** ese día Microsoft retira el emisor `vstoken.dev.azure.com` para las conexiones hacia Azure. AWS [confirmó con Microsoft](https://github.com/aws/aws-toolkit-azure-devops/issues/614) que las conexiones hacia AWS no cambian. La lección 4 lo explica en su paso 11, y el motor semanal vigila las dos páginas (`ado-issuer-retirement`, `aws-toolkit-issuer`).

## Simulador de pipelines (`#sim/pipeline`)

Once controles que se encienden y apagan, y seis ataques: rama cambiada, dependencia maliciosa, apagar los candados, llave filtrada, conexión de otro proyecto e imagen cambiada. El mapa muestra dónde se detiene el ataque elegido; la tabla compara los seis. Tres escenarios y tres retos con un máximo de controles. Motor: `js/sim/pipeline.js`. Se abre con la pestaña Simulador desde el módulo de Pipelines, o desde el simulador de políticas.

## ¿Qué está mal aquí? (`#sim/errores`)

Nueve configuraciones cortas (trust policies, permisos de ECR, YAML de Azure Pipelines, un Deployment, comandos de EKS y EventBridge). Se toca la línea que está mal, se ve por qué, qué permitía y la versión corregida. Una está bien a propósito. Datos: `js/sim/cases.js`; la sintaxis sale de los ejemplos oficiales de AWS y Microsoft.
