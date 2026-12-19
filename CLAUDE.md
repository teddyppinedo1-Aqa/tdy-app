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
- The user has a managed IAM experience. This includes a managed service control policies (SCP) and resource control policies (RCP) that govern the use of AWS.

### Constraints:

- All projects share a single AWS Region determined by the user's contact address (`us-east-2`). Resources cannot be created in other Regions.
- MUST create all Regional resources in the project's assigned Region (`us-east-2`).
- MUST NOT use Lambda@Edge, CloudFormation StackSets, cross-Region replication, or Route 53 cross-Region routing.
- IAM permissions for human access are managed by AWS. Don't assign roles to team members unless absolutely necessary.
- For any AWS task or question — building, configuring, migrating, debugging, or operating a service — first call `aws___search_documentation` with topic `agent_skills` and load the matching skill with `aws___retrieve_skill`.

### Help level

- help_level (required): LOW, MEDIUM, or HIGH. Ask the user which level of guidance they prefer while building.
<!-- END AWS Agent Toolkit rules -->
