import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as fs from "fs";
import * as path from "path";

export interface MapsStackProps extends cdk.StackProps {
  siteDomain: string;
  parentZoneName: string;
  hostedZoneId: string;
  certificateId: string;
}

export class MapsStack extends cdk.Stack {
  readonly siteBucket: s3.Bucket;
  readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: MapsStackProps) {
    super(scope, id, props);

    const zone = route53.HostedZone.fromHostedZoneAttributes(this, "ParentZone", {
      hostedZoneId: props.hostedZoneId,
      zoneName: props.parentZoneName,
    });

    // Os arquivos do site vêm do GitHub Actions (.github/workflows/deploy.yml), não do CDK.
    const siteBucket = (this.siteBucket = new s3.Bucket(this, "SiteBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    }));
    // Separado do site: a publicação apaga o que não está em dist/, e os blocos do mapa são enviados uma vez só.
    const tilesBucket = new s3.Bucket(this, "TilesBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Certificado *.vsoller.com.br que já existe na conta e se renova sozinho: um próprio gastaria mais um registro da zona, que tem limite baixo.
    const certificate = acm.Certificate.fromCertificateArn(this, "SiteCertificate", `arn:aws:acm:us-east-1:${this.account}:certificate/${props.certificateId}`);

    const csp: Record<string, string> = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "csp.json"), "utf8"));
    const headers = new cloudfront.ResponseHeadersPolicy(this, "Headers", {
      securityHeadersBehavior: {
        contentSecurityPolicy: { contentSecurityPolicy: Object.entries(csp).map(([k, v]) => `${k} ${v}`).join("; "), override: true },
        contentTypeOptions: { override: true },
        referrerPolicy: { referrerPolicy: cloudfront.HeadersReferrerPolicy.NO_REFERRER, override: true },
        strictTransportSecurity: { accessControlMaxAge: cdk.Duration.days(365), override: true },
      },
    });

    const comum = {
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      responseHeadersPolicy: headers,
    };
    const distribution = (this.distribution = new cloudfront.Distribution(this, "SiteDistribution", {
      domainNames: [props.siteDomain],
      certificate,
      defaultRootObject: "index.html",
      defaultBehavior: { origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket), ...comum },
      additionalBehaviors: {
        "tiles/*": { origin: origins.S3BucketOrigin.withOriginAccessControl(tilesBucket), ...comum },
      },
    }));

    // Só A, sem AAAA, pelo mesmo limite. Redes só IPv6 no celular traduzem para IPv4 sozinhas (NAT64).
    new route53.ARecord(this, "SiteAliasRecord", { zone, recordName: props.siteDomain, target: route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution)) });

    new cdk.CfnOutput(this, "SiteUrl", { value: `https://${props.siteDomain}` });
    new cdk.CfnOutput(this, "SiteBucketName", { value: siteBucket.bucketName });
    new cdk.CfnOutput(this, "DistributionId", { value: distribution.distributionId });
    new cdk.CfnOutput(this, "TilesBucketName", { value: tilesBucket.bucketName });
  }
}
