import { CfnOutput, Stack, type StackProps, Duration } from "aws-cdk-lib";
import type * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as iam from "aws-cdk-lib/aws-iam";
import type * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

export interface GithubOidcStackProps extends StackProps {
  /** "dono@id/repo@id", como o GitHub manda no "sub" do token OIDC. */
  githubRepo: string;
  siteBucket: s3.IBucket;
  distribution: cloudfront.IDistribution;
}

/**
 * O que o GitHub Actions pode fazer na conta: trocar os arquivos do site e limpar o cache. Só isso.
 * De propósito, NÃO assume os papéis do CDK (cdk-*-deploy-role): eles criam qualquer recurso na conta,
 * e este repositório é público. A infra sobe da máquina do Vitor, com `npx cdk deploy --all`.
 */
export class GithubOidcStack extends Stack {
  constructor(scope: Construct, id: string, props: GithubOidcStackProps) {
    super(scope, id, props);

    // O provedor OIDC do GitHub já existe na conta (criado pelo portfolio).
    const providerArn = `arn:aws:iam::${this.account}:oidc-provider/token.actions.githubusercontent.com`;

    const deployRole = new iam.Role(this, "GithubActionsDeployRole", {
      roleName: "github-actions-maps-vsoller-deploy",
      description: "GitHub Actions (OIDC): publica os arquivos de maps.vsoller.com.br, sem acesso a infra",
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(providerArn, {
        // Igualdade exata: só a branch main deste repo, pelo id, que não muda nem se o nome for reaproveitado.
        StringEquals: {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": `repo:${props.githubRepo}:ref:refs/heads/main`,
        },
      }),
    });

    deployRole.addToPolicy(new iam.PolicyStatement({ sid: "ListarSite", actions: ["s3:ListBucket"], resources: [props.siteBucket.bucketArn] }));
    deployRole.addToPolicy(
      new iam.PolicyStatement({ sid: "TrocarArquivosDoSite", actions: ["s3:PutObject", "s3:DeleteObject"], resources: [props.siteBucket.arnForObjects("*")] }),
    );
    deployRole.addToPolicy(
      new iam.PolicyStatement({
        sid: "LimparCache",
        actions: ["cloudfront:CreateInvalidation"],
        resources: [`arn:aws:cloudfront::${this.account}:distribution/${props.distribution.distributionId}`],
      }),
    );

    new CfnOutput(this, "DeployRoleArn", { value: deployRole.roleArn });
  }
}
