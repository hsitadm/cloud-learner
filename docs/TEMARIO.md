# Temario: Gobierno Cloud AWS

Verificado contra la documentación oficial el 30/11/2026:
[Managing organization policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies.html) y
[EnablePolicyType (API)](https://docs.aws.amazon.com/organizations/latest/APIReference/API_EnablePolicyType.html).
La fuente de verdad del estado de cada tema es [`sources/catalog.json`](../sources/catalog.json); este documento explica el orden y el enfoque.

## Módulo 01 · Fundamentos de AWS Organizations

| Lección | Estado | Qué enseña |
|---|---|---|
| `org` La organización: root, OUs y cuentas | ✅ | Cuenta de administración, Root, OUs, all features, las dos familias de políticas, herencia, la excepción de la cuenta de administración |
| Administrador delegado | Planificada | Delegar la gestión de políticas fuera de la cuenta de administración |

## Módulo 02 · Políticas de autorización

| Lección | Estado | Qué enseña |
|---|---|---|
| `scp` SCP: el techo de permisos | ✅ | IAM ∩ SCP, FullAWSAccess, Allow en cada nivel, Deny gana, lista de denegación vs. de permitidos, a quién no afectan, cómo probar |
| `rcp` RCP: el techo de los recursos | ✅ | RCPFullAWSAccess, solo Deny, perímetro de datos con `aws:PrincipalOrgID`, HTTPS obligatorio, servicios soportados, SCP vs RCP |

## Módulo 03 · SCP en la práctica

| Lección | Estado | Qué enseña |
|---|---|---|
| `recetas` SCP en la práctica: recetas y riesgos | ✅ | Incidente de llave expuesta; recetas del repositorio oficial [aws-samples/service-control-policy-examples](https://github.com/aws-samples/service-control-policy-examples): regiones (con servicios globales y variante CRIS), tipos de instancia por OU, sin llaves de IAM de larga duración, modelos aprobados de Bedrock y llaves de API LONG_TERM, proteger la organización y la seguridad; cómo desplegar sin bloquearse |
| Perímetro de datos completo | Planificada | SCP + RCP + políticas de VPC endpoints ([aws-samples/data-perimeter-policy-examples](https://github.com/aws-samples/data-perimeter-policy-examples)) |
| Usuario root centralizado | Planificada | Gestión centralizada del acceso root de las cuentas miembro |

## Módulo 04 · Políticas declarativas

Tienen otra herencia: operadores `@@assign`, `@@append`, `@@remove` y la **política efectiva** por cuenta. Afectan también a la cuenta de administración.

| Tipo (API) | Lección planificada |
|---|---|
| `TAG_POLICY` | Etiquetas obligatorias y estandarizadas |
| `BACKUP_POLICY` | Planes de backup en toda la organización |
| `DECLARATIVE_POLICY_EC2` | Configuración de EC2 que se mantiene sola |
| `S3_POLICY` | Configuración de S3 a escala |
| `AISERVICES_OPT_OUT_POLICY` | Exclusión del uso de datos por servicios de IA |
| `BEDROCK_POLICY` | Guardrails de Bedrock obligatorios en toda la organización |
| `CHATBOT_POLICY` | Acceso desde Slack y Microsoft Teams |
| `SECURITYHUB_POLICY`, `SECURITYHUB_CSPM_POLICY` | Security Hub centralizado |
| `INSPECTOR_POLICY` | Amazon Inspector centralizado |
| `GUARDDUTY_POLICY` | GuardDuty centralizado |
| `UPGRADE_ROLLOUT_POLICY` | Actualizaciones automáticas escalonadas |
| `NETWORK_SECURITY_DIRECTOR_POLICY` | Aparece en la API pero todavía no en la guía del usuario: confirmar antes de escribir |

## Módulo 05 · Casos reales (planificado)

Bloquear regiones, proteger la línea base de seguridad, perímetro de datos con RCP, etiquetado obligatorio, errores comunes (bloquearse a uno mismo, romper roles vinculados a servicios).

## Ponte a prueba

Cada lección termina con escenarios de opción múltiple, con explicación de por qué (`quiz` en `i18n/es.js` y `i18n/en.js`). La paridad ES/EN verifica que las respuestas coincidan.

## Simulador de políticas (`#sim`)

Arma la organización (Root, OUs y cuentas), adjunta SCP y RCP en cada nivel y prueba solicitudes: muestra la decisión, el nivel y la política que la detuvo, la evaluación paso a paso (SCP, RCP, IAM, política del recurso), el contexto de la solicitud y el JSON de cada política. Incluye 9 escenarios y 3 retos con verificación automática. Motor: `js/sim/engine.js`; datos y políticas: `data/sim.js`.
