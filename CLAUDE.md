# Contexto para o Claude Code

Site estático em português do Brasil. Leia o README primeiro. React + Vite. A interface fica em `App.jsx`, `Guia.jsx` e `Tocador.jsx`; leitura, cena, mapa e vídeo são JS puro, sem React.

## Decisões já tomadas (e por quê)
- **Sem login do Google.** A lista de escopos da Data Portability API não tem Linha do Tempo, só atividade, rotas fixadas e lugares. O histórico fica no aparelho; o backup na nuvem é criptografado e não tem API. Não tente OAuth.
- **Nada de servidor de vídeo.** WebCodecs no navegador: custo quase zero e nenhum histórico guardado.
- **Nunca enviar, registrar ou guardar localização**, nem em log, métrica ou relatório de erro. Métrica é só o nome do evento.
- **Nunca commitar arquivos reais de Linha do Tempo.** Testes usam dados inventados.
- `esconderCasa` fica ligado por padrão: sem isso, as linhas convergem na porta de casa num vídeo público.
- Sem marca, logo ou nome do Google no produto, além da explicação de como exportar.

- **Domínio e infra** seguem o padrão do repo irmão `VgsStudio/3d-vsoller`: CDK em `infra/`, OIDC, us-east-1, zona `vsoller.com.br`.
- **OIDC restrito, diferente do 3d-vsoller:** o GitHub só troca arquivos do bucket do site e limpa o cache. Não assume os papéis do CDK, que são quase admin da conta. Mudança em `infra/` exige `npx cdk deploy --all` na máquina do Vitor.
- A CSP do CloudFront (`infra/csp.json`) limita para onde a página pode mandar dados. Fonte de mapa ou métrica nova exige atualizar a CSP.

## Nunca
- Fazer push na `main` sem o ok do Vitor: publica o site.
- Pôr neste repo, que é público, chaves, trajetos, endereços ou capturas de tela com dados reais.

## Regras do código
- `cena.desenhar(ctx, W, H, quadro, mapa)` é puro: mesmo quadro, mesma imagem. Não use relógio nem aleatório ali.
- Coordenadas do layout do vídeo são em 1080x1920 e escaladas.
- Rode `npm test` e `npm run build` antes de concluir.

## Estado
Funciona de ponta a ponta no Chromium (arquivo real de iPhone, MP4 H.264 1080x1920).
**Não testado:** Safari no iPhone, Android real, arquivo real de Android, URL da NASA (GIBS), botão `comgooglemaps://`.

## Próximos passos, em ordem
1. Testar em iPhone e Android reais e corrigir o que quebrar.
2. Enviar os blocos do mapa para o bucket (README).
3. Ligar a contagem de eventos: visitas, arquivo-ok, arquivo-erro, pronto, quer-sem-marca.
4. Conferir o guia visual de exportação em aparelhos reais e, se der, trocar os desenhos por gravações de tela. É onde mais gente vai desistir.
5. Colocar o link de afiliado em `CONFIG.anuncio`.
6. Só se `quer-sem-marca` tiver clique: Pix e versão sem marca.
7. Ideias: montar o vídeo a partir do GPS das fotos, para quem nunca ligou a Linha do Tempo; wrapped com quiz e cartão; Android como alvo de compartilhamento.
