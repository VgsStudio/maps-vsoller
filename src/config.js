// Tudo que você mexe sem tocar no resto do código.
export const CONFIG = {
  site: 'maps.vsoller.com.br',          // aparece no canto do vídeo
  titulo: ano => `Meu ano no mapa ${ano}`,
  // Anúncio da tela de espera. Sem "url" o espaço não aparece em produção.
  anuncio: { url: '', titulo: '', texto: '' },
  // Endereço que recebe contagens anônimas (POST, só o nome do evento). Vazio = não envia nada.
  metricas: import.meta.env?.VITE_METRICAS_URL ?? '',
  // Fontes de mapa, tentadas em ordem. Para produção, copie os blocos para o seu bucket e ponha primeiro.
  mapas: [
    ...(import.meta.env?.VITE_MAPA_URL ? [import.meta.env.VITE_MAPA_URL] : []),
    'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
    'https://raw.githubusercontent.com/freetiler/nasa-bluemarble/main/tiles/{z}/{x}/{y}.jpeg',
  ],
};
