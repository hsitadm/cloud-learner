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
| RCP: el techo de los recursos | Planificada | Perímetro de datos: quién de afuera puede usar tus recursos; SCP + RCP juntas |

## Módulo 03 · Políticas declarativas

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

## Módulo 04 · Casos reales (planificado)

Bloquear regiones, proteger la línea base de seguridad, perímetro de datos con RCP, etiquetado obligatorio, errores comunes (bloquearse a uno mismo, romper roles vinculados a servicios).

## Ejercicios (planificado)

Un **simulador de evaluación**: mueves cuentas entre OUs, adjuntas o quitas políticas y ves qué acciones quedan permitidas, en qué nivel se detiene la solicitud y por qué.
