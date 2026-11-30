# Temario: Gobierno Cloud AWS

Verificado contra la documentación oficial el 30/11/2026:
[Managing organization policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies.html) y
[EnablePolicyType (API)](https://docs.aws.amazon.com/organizations/latest/APIReference/API_EnablePolicyType.html).
La fuente de verdad del estado de cada tema es [`sources/catalog.json`](../sources/catalog.json); este documento explica el orden y el enfoque.

## Módulo 01 · Fundamentos de AWS Organizations

| Lección | Estado | Qué enseña |
|---|---|---|
| `org` La organización: root, OUs y cuentas | ✅ | Cuenta de administración, Root, OUs, all features, las dos familias de políticas, herencia, la excepción de la cuenta de administración |

## Módulo 02 · Políticas de autorización

| Lección | Estado | Qué enseña |
|---|---|---|
| `scp` SCP: el techo de permisos | ✅ | IAM ∩ SCP, FullAWSAccess, Allow en cada nivel, Deny gana, lista de denegación vs. de permitidos, a quién no afectan, cómo probar |
| `rcp` RCP: el techo de los recursos | ✅ | RCPFullAWSAccess, solo Deny, perímetro de datos con `aws:PrincipalOrgID`, HTTPS obligatorio, servicios soportados, SCP vs RCP |
| `perimetro` Perímetro de datos | ✅ | Tres fugas, identidades/recursos/redes de confianza, matriz SCP·RCP·VPC endpoint, `aws:PrincipalOrgID`, `aws:ResourceOrgID`, `aws:SourceVpc`/`aws:VpceOrgID`, excepciones con `aws:PrincipalIsAWSService` ([aws-samples/data-perimeter-policy-examples](https://github.com/aws-samples/data-perimeter-policy-examples)) |

## Módulo 03 · SCP en la práctica

| Lección | Estado | Qué enseña |
|---|---|---|
| `recetas` SCP en la práctica: recetas y riesgos | ✅ | Incidente de llave expuesta; recetas del repositorio oficial [aws-samples/service-control-policy-examples](https://github.com/aws-samples/service-control-policy-examples): regiones (con servicios globales y variante CRIS), tipos de instancia por OU, sin llaves de IAM de larga duración, modelos aprobados de Bedrock y llaves de API LONG_TERM, proteger la organización y la seguridad; cómo desplegar sin bloquearse |

## Módulo 04 · Políticas declarativas

Se combinan en una **política efectiva** con `@@assign`, `@@append`, `@@remove` y `@@operators_allowed_for_child_policies`. Afectan también a la cuenta de administración y a los service-linked roles. Al despegarlas, el atributo vuelve a su estado anterior.

| Lección / tipo (API) | Estado | Qué enseña |
|---|---|---|
| `declarativas` Políticas declarativas | ✅ | SCP/RCP vs declarativas, los 13 tipos, EC2 (IMDSv2, AMIs, VPC BPA) y su riesgo, operadores de herencia, bloquear a los hijos, tag policies con `enforced_for`, Bedrock con Guardrails, despegar |
| `backupia` Backup y exclusión de IA | ✅ | Partes de la política de backup, base en el Root y ajustes por OU, política efectiva incompleta, vault y rol en cada cuenta; exclusión de IA con `default: optOut`, servicios fijados y qué se borra |
| `S3_POLICY` | Planificada | Configuración de S3 a escala |
| `CHATBOT_POLICY` | Planificada | Acceso desde Slack y Microsoft Teams |
| `SECURITYHUB_POLICY`, `SECURITYHUB_CSPM_POLICY`, `INSPECTOR_POLICY`, `GUARDDUTY_POLICY` | Planificada | Servicios de seguridad centralizados |
| `UPGRADE_ROLLOUT_POLICY` | Planificada | Actualizaciones automáticas escalonadas |
| `NETWORK_SECURITY_DIRECTOR_POLICY` | Planificada | AWS Shield Network Security Director |

## Módulo 05 · Landing zone e identidad

| Lección | Estado | Qué enseña |
|---|---|---|
| `controltower` AWS Control Tower | ✅ | Qué orquesta, la landing zone (y el cambio de la versión 4.0), controles preventivos/detectivos/proactivos y sus categorías, Account Factory, control de regiones, drift y qué no tocar |
| `identidad` IAM Identity Center y acceso root centralizado | ✅ | Permission sets y asignaciones, credenciales temporales, borrar credenciales root de las cuentas miembro, tareas privilegiadas con `sts:AssumeRoot` |
| `delegado` Administrador delegado | ✅ | Por qué vaciar la cuenta de administración, delegación de políticas (`put-resource-policy`) vs. administrador delegado de servicios, AttachPolicy aparte, permisos de solo lectura, las SCP sí aplican |

## Módulo 06 · Casos reales (planificado)

Bloquear regiones, proteger la línea base de seguridad, perímetro de datos con RCP, etiquetado obligatorio, errores comunes (bloquearse a uno mismo, romper roles vinculados a servicios).

## Ponte a prueba

Cada lección termina con escenarios de opción múltiple, con explicación de por qué (`quiz` en `i18n/es.js` y `i18n/en.js`). La paridad ES/EN verifica que las respuestas coincidan.

## Simulador de políticas (`#sim`)

Arma la organización (Root, OUs y cuentas), adjunta SCP y RCP en cada nivel y prueba solicitudes: muestra la decisión, el nivel y la política que la detuvo, la evaluación paso a paso (SCP, RCP, IAM, política del recurso), el contexto de la solicitud y el JSON de cada política. Incluye 9 escenarios y 3 retos con verificación automática. Motor: `js/sim/engine.js`; datos y políticas: `data/sim.js`.

Modo **herencia declarativa** (`#sim/merge`): escribes las políticas del Root, la OU y la cuenta y ves la política efectiva y qué hizo cada operador (`@@assign`, `@@append`, `@@remove`, `@@operators_allowed_for_child_policies`). Motor: `js/sim/merge.js`, probado con los ejemplos de la guía oficial.
