# Meu ano no mapa

Site estático que transforma a exportação da Linha do Tempo do Google Maps num vídeo 9:16 de 28 segundos.
Endereço planejado: **maps.vsoller.com.br**

## Rodar

    npm install
    npm run dev      # abre o endereço que aparecer no terminal
    npm test
    npm run build    # gera dist/

Para testar no celular: `npm run dev -- --host`. O gerador de vídeo exige HTTPS fora do localhost, então no celular teste o vídeo já publicado.

## Como funciona

1. A pessoa exporta o `.json` no celular e escolhe o arquivo.
2. `parse.js` lê os três formatos (iPhone, Android, Takeout antigo).
3. `viagens.js` acha a casa, limpa erros de GPS e separa as saídas.
4. `cena.js` desenha qualquer quadro num canvas. A prévia e o vídeo usam a mesma função.
5. `video.js` codifica o MP4 com WebCodecs, no aparelho.

Não há backend. O histórico não é enviado.

## Ajustes rápidos

`src/config.js`: endereço no vídeo, título, anúncio da espera, contagem de eventos e fontes de mapa.
O anúncio fica escondido em produção enquanto `anuncio.url` estiver vazio.

## Publicar

S3 + CloudFront + Route53, em duas partes separadas:

- **Site:** todo push na `main` testa, monta e publica pelo GitHub Actions, via OIDC. O papel `github-actions-maps-vsoller-deploy` só troca arquivos do bucket do site e limpa o cache.
- **Infra** (`infra/`, inclusive as permissões do OIDC e a CSP): só da máquina do Vitor. O GitHub não tem permissão para isso.

Infra, com as credenciais da conta pessoal na máquina:

    cd infra && npm ci && npx cdk diff && npx cdk deploy --all

Na primeira vez, crie as variáveis do repositório com as saídas do deploy:

    gh variable set AWS_DEPLOY_ROLE_ARN --body "DeployRoleArn"
    gh variable set SITE_BUCKET --body "SiteBucketName"
    gh variable set DISTRIBUTION_ID --body "DistributionId"

### Blocos do mapa

O site procura o mapa em `/tiles` e, se não achar, usa a NASA e depois o GitHub. O GitHub não serve para tráfego alto, então envie os blocos antes de divulgar (`TilesBucketName` aparece no fim do deploy):

    git clone --depth 1 https://github.com/freetiler/nasa-bluemarble
    aws s3 sync nasa-bluemarble/tiles s3://BUCKET/tiles --content-type image/jpeg --cache-control "public,max-age=31536000,immutable"

## Créditos

NASA Blue Marble. GeoNames (CC BY 4.0). Mediabunny (MPL-2.0). Fontes Overpass e Noto Serif (OFL).
Sem vínculo com o Google.
