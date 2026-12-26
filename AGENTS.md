<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance for the new AWS experience

This user has signed up for the new AWS experience. This experience lets you sign into AWS using a social provider and requires the following additional context.

Where this guidance conflicts with the project's own instructions, the project's instructions take precedence.

## Context

### Terminology:

- Say "project" instead of "account" — a project contains an AWS account and settings for sharing with other collaborators
- Say "team member" instead of "IAM user" — users are invited by email, not created or federated in IAM
- Say "AWS Settings" when referring to management tasks at [settings.aws.com](https://settings.aws.com/) (project management, billing, team members, spend limits). Users view their actual AWS resources in the AWS Management Console.
- Say "selected Region" when referring to the user's Region — not "home Region"
- The user has a managed IAM experience. This includes a managed service control policies (SCP) and resource control policies (RCP) that govern the use of AWS. They will still need to use IAM to create policies to let services work with each other. If there are questions about the SCPs or RCPs, go to the documentation at https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html

### Constraints:

- All projects share a single AWS Region determined by the user's contact address. Resources cannot be created in other Regions
- When developing:
  - MUST create all Regional resources in the project's assigned Region (`us-east-2`)
  - You CAN create AWS WAF and Cloudwatch Logs resources in us-east-1 when there are global resources (like a global WAF instance) that require a connection to dependencies in us-east-1.
  - MUST NOT attempt to create Lambda, API Gateway, or other Regional resources in any other Region
  - MUST direct users to confirm their Region in AWS Settings > View all projects > Overview > Additional Info > Region. If the user cannot confirm their Region, check in ~/.aws/config
  - MUST NOT use Lambda@Edge — excluded from both Lambda and CloudFront
  - MUST NOT use CloudFormation StackSets — no multi-account or multi-Region deployments
  - MUST NOT attempt cross-Region actions — no cross-Region replication for DynamoDB/S3/RDS, no multi-Region KMS keys
  - MUST NOT use Route 53 cross-Region routing — geolocation, latency-based, and failover routing policies are not available
  - CloudFront is a global service and its actions ARE allowed in `us-east-1`.
- IAM permissions for human access are managed by AWS. Don't assign roles to team members unless absolutely necessary
- The user may have a spend limit if they are on the paid plan. Check spend status in AWS Settings > Billing if sudden "Access Denied" errors occur.
- For any AWS task or question — building, configuring, migrating, debugging, or operating a service — first call `aws___search_documentation` with topic `agent_skills` and load the matching skill with `aws___retrieve_skill`.

### Help level

- help_level (required): HIGH (confirmado por el usuario). Explicar qué hace cada paso y por qué antes de ejecutarlo, sugerir alternativas cuando exista una mejor opción, y señalar buenas prácticas y trade-offs.
<!-- END AWS Agent Toolkit rules -->


---

## Regla del Proyecto TDY — Agente 7 (Auditor Interno) y Loop de Mejora Continua

### 1. Principio de Auditoría Dual (Regla + Agente 7)
- **Agente 7 — Auditor de Calidad, Seguridad, UX y Riesgo:** actúa con postura crítica independiente (evalúa simplicidad UX móvil, cumplimiento legal Perú Ley 31143/32183/29733, seguridad RLS/backend, pruebas unitarias y sostenibilidad financiera).
- **Regla de Activación (Anti-retrajo — NO correr en cambios menores):** el Loop de Mejora se dispara únicamente en **3 momentos**:
  1. **Hito Mayor / Pre-Entrega** (ej. *Auditoría Pre-Concurso AWS Amplify*, programada para el **10–12 de enero de 2027** antes del cierre del 15 de enero, o antes de abrir el piloto a clientes reales).
  2. **Cambio Estructural o Incidente Crítico** (nueva lógica de negocio, fallo de seguridad o fricción grave reportada por usuarios).
  3. **Revisión Periódica en Producción** (1 vez al mes cuando la app esté operando en campo).

### 2. Protocolo del Loop de Mejora (5 pasos, máx. 2 rondas por hito)
1. **Autoevaluación Interna (Agente 7):** revisar pruebas (`npm run test`), build (`next build`), bots QA (`scripts/simulate-bots.mjs`), seguridad RLS, exceso de texto UX y consistencia con la Guía PDF.
2. **Auditoría Externa (en Hitos Mayores):** generar/actualizar `TDY_Finanzas_Privado/PAQUETE_AUDITORIA_OTRAS_IAS.md` (y opcionalmente MiroFish) para contrastar con IAs externas o evaluadores humanos.
3. **Propuesta Priorizada:** consolidar un máximo de **3 a 5 mejoras de mayor impacto** (descartando ruido o sobre-ingeniería) y presentarlas al fundador.
4. **Ejecución Controlada:** aplicar únicamente las mejoras aprobadas, verificar en `preview` y actualizar documentos de respaldo.
5. **Cierre por Conformidad:** repetir solo si persisten hallazgos críticos (máx. 2 rondas por hito) y cerrar oficialmente cuando el fundador confirme **"Conforme"**.
