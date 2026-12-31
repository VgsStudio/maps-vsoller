// Tudo que você mexe sem tocar no resto do código.
export const CONFIG = {
  site: 'maps.vsoller.com.br',          // aparece no canto do vídeo
  titulo: ano => `Meu ano no mapa ${ano}`,
  // Anúncio da tela de espera. Sem "url" o espaço não aparece em produção.
  anuncio: { url: '', titulo: '', texto: '' },
  // Endereço que recebe contagens anônimas (POST, só o nome do evento). Vazio = não envia nada.
  metricas: import.meta.env?.VITE_METRICAS_URL ?? '',
  // Só do nosso domínio: um servidor de fora saberia a região exibida e o IP de quem usa.
  mapa: '/tiles/{z}/{x}/{y}.jpeg',
};
