#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { MapsStack } from "../lib/maps-stack";
import { GithubOidcStack } from "../lib/github-oidc-stack";

/**
 * Valor que o GitHub manda no "sub" do token OIDC: "VgsStudio@<id do dono>/maps-vsoller@<id do repo>".
 * O id do repo sai de: gh api repos/VgsStudio/maps-vsoller -q .id
 * Mesmo formato do repo irmão 3d-vsoller. Vazio = a stack de OIDC não entra.
 */
const REPO_SUB = "VgsStudio@81604963/maps-vsoller@1518938046";

const app = new cdk.App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: "us-east-1" };

const maps = new MapsStack(app, "VsollerMapsStack", {
  env,
  siteDomain: "maps.vsoller.com.br",
  parentZoneName: "vsoller.com.br",
  hostedZoneId: "Z02751983QMG471PEMGX6",
  certificateId: "bfa41f72-6051-4776-84b2-a5ed9ac68370", // *.vsoller.com.br
});

if (REPO_SUB) new GithubOidcStack(app, "VsollerMapsStack-GithubOidc", { env, githubRepo: REPO_SUB, siteBucket: maps.siteBucket, distribution: maps.distribution });
