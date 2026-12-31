# Cloud Learner

🇪🇸 Español · [🇺🇸 English](#english)

Aprende la nube **viéndola**. Cada concepto es un diagrama isométrico animado que avanzas paso a paso: ves cómo viaja una solicitud, dónde la detiene una política y por qué. Sirve para quien empieza y para reforzar a quien ya administra nubes.

**No es solo teoría.** El contenido nace de la experiencia de gestionar múltiples organizaciones de AWS: lo que funciona, lo que se rompe y cómo protegerse de lo que pasa de verdad en el terreno (llaves filtradas, SCP que dejan cuentas sin acceso, facturas sorpresa, backups que nunca corrieron). Cada dato técnico se verifica contra la documentación oficial y un motor revisa esas fuentes cada semana.

Si nunca usaste AWS, empieza por **Antes de empezar: la nube en 10 ideas**.

Hay dos módulos, cada uno en su pestaña: **Gobierno Cloud AWS** (AWS Organizations y sus políticas) y **Pipelines Seguros** (de Azure DevOps a AWS). Después vendrán otros (serverless, Kiro, Bedrock…).

## Qué hay hoy

| Módulo | Lecciones | Estado |
|---|---|---|
| Gobierno Cloud AWS | Antes de empezar: la nube en 10 ideas · La organización: root, OUs y cuentas · SCP: el techo de permisos · RCP: el techo de los recursos · SCP en la práctica: recetas y riesgos · Políticas como código · Políticas declarativas · Backup y exclusión de IA · AWS Control Tower · IAM Identity Center y acceso root · Administrador delegado · Perímetro de datos · GuardDuty, Security Hub e Inspector · S3, actualizaciones y chat · Estrategia multicuenta y OUs · Qué va en cada cuenta · Observabilidad centralizada · Red centralizada · Cómo entran de verdad (IAM) · Dónde y cuánto: red y sesiones · Mínimo privilegio en la práctica · Gobierno de costos · Controles detectivos · Casos reales | En construcción ([temario](docs/TEMARIO.md)) |
| Pipelines Seguros | El viaje de un cambio · Las piezas: Azure DevOps y AWS · La identidad: OIDC, token y rol | En construcción: 3 de 9 ([temario](docs/TEMARIO.md#temario-pipelines-seguros)) |

- **Simulador de políticas** (pestaña Simulador): el mapa completo de la organización con las políticas de cada nivel; adjunta SCP y RCP, ajusta sus parámetros (regiones, tipos de instancia, modelos), prueba solicitudes y mira dónde se detienen y por qué, también en una matriz cuentas × regiones. Incluye escenarios con su situación y retos guiados con pruebas en vivo y pistas.
- **Simulador de pipelines** (pestaña Simulador desde Pipelines Seguros): enciende y apaga once controles entre Azure DevOps y AWS y mira hasta dónde llegan seis ataques. Incluye escenarios y tres retos.
- **¿Qué está mal aquí?** (Simulador de pipelines → ¿Qué está mal aquí?): nueve configuraciones cortas en las que hay que encontrar la línea insegura.
- **Revisor de SCP** (Simulador → Revisor de SCP): pegas el JSON y te dice si AWS lo aceptaría, cuánto pesa frente al máximo de 10.240 caracteres y qué riesgos tiene (Deny sin excepción para un rol de emergencia, bloqueo de regiones que rompe los servicios globales, filtro por IP sin `aws:ViaAWSService`); después lo pruebas en el simulador.
- **Diseñador de landing zone** (Simulador → Diseñador): respondes unas preguntas sobre tu empresa y propone OUs, cuentas, administradores delegados, políticas base y por dónde empezar; las SCP base se pueden probar en el simulador.
- Cada lección termina con **Ponte a prueba**: escenarios al estilo de las certificaciones de AWS, con la explicación de cada respuesta.
- Español por defecto, inglés con el botón **ES/EN**.
- En Pipelines Seguros, cada lección muestra el mismo pipeline **mal, atacado y bien**, y repite el ataque al final para ver dónde se detiene.
- Contenido verificado contra la documentación oficial de AWS y de Microsoft; cada fuente está en [`sources/sources.json`](sources/sources.json).

## Motor de actualización

AWS cambia seguido. Cada lunes, el workflow [`watch-sources`](.github/workflows/watch-sources.yml) revisa las fuentes oficiales de cada módulo y, si hay novedades, abre un PR con un informe:

- **Proponer agregar:** tipos o páginas nuevas que el curso todavía no conoce.
- **Proponer retirar:** lo que ya no aparece en la fuente (contenido obsoleto).
- **Revisar lecciones:** páginas cuyo texto cambió, con las lecciones que dependen de ellas.
- **Anuncios relevantes:** novedades de AWS What's New filtradas por palabras clave.

Nada se publica solo: una persona revisa el PR y decide. Detalles en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

Solo necesitas Docker y `make` (o Node 22 y `npm`).

```bash
make up      # sitio en http://localhost:8082 — edita y recarga
make test    # pruebas unitarias + paridad ES/EN + E2E (Playwright)
make pages   # regenera las páginas estáticas por lección y el sitemap
make watch   # revisa las fuentes oficiales y muestra las propuestas
```

El sitio también abre directo desde el disco (`index.html`).

| Ruta | Contenido |
|---|---|
| `data/scenes.js` | Diagramas de cada paso (neutros en idioma) |
| `i18n/es.js`, `i18n/en.js` | Textos de las lecciones; `i18n/labels.js`, etiquetas de los diagramas |
| `js/` | Motor isométrico e interfaz |
| `sources/` | Fuentes oficiales, catálogo de temas y última revisión |
| `scripts/` | Generador de páginas y motor de actualización |
| `leccion/`, `en/lesson/` | Páginas estáticas por lección (generadas) |

## Créditos y licencia

Creado por **Manchola** — [LinkedIn](https://www.linkedin.com/in/hector-sandoval-78197178).

- **Contenido** (textos, diagramas, temario): [CC BY 4.0](LICENSE-CONTENT.md). Puedes reutilizarlo dando crédito así: “Cloud Learner, por Manchola — https://www.linkedin.com/in/hector-sandoval-78197178”.
- **Código**: [MIT](LICENSE). El motor de diagramas viene de [Kubernetes Visual](https://github.com/andrentfs/kubernetes-visual), de André Luiz, también MIT. AWS y sus servicios son marcas de Amazon.com, Inc.; este proyecto es independiente y no está afiliado a AWS.

---

## English

Learn the cloud **by seeing it**: animated, step-by-step isometric diagrams. **Not just theory**: the content comes from experience managing multiple AWS organizations, focused on protecting you from what really happens in the field, with every technical fact verified against the official documentation. Modules: **AWS Cloud Governance** (AWS Organizations and its policies) and **Secure Pipelines** (from Azure DevOps to AWS, in progress). Spanish is the default language; switch with **ES/EN**. A weekly workflow checks official sources and opens a PR proposing what to add, review or retire. Run `make test` to test and `make watch` to check the sources.

Created by Manchola ([LinkedIn](https://www.linkedin.com/in/hector-sandoval-78197178)). Content: [CC BY 4.0](LICENSE-CONTENT.md), credited as “Cloud Learner, by Manchola — https://www.linkedin.com/in/hector-sandoval-78197178”. Code: [MIT](LICENSE).
