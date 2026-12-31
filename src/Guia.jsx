import { useRef, useState } from 'react';
import { calmo } from './base.js';
// Telas ilustrativas: só o item a tocar tem nome; o resto são barras cinza, porque os menus mudam entre versões.
const barras = n => Array.from({ length: n }, (_, i) => <i key={i} />);
const linhas = (antes, alvo, depois, topo) => <>{topo && <em>{topo}</em>}{barras(antes)}<b>{alvo}</b>{barras(depois)}</>;
const volta = <><u className="site">Meu ano no mapa</u><b>Já tenho o arquivo</b></>;
const GUIA = {
  ios: { nome: 'iPhone', nota: 'Tudo dentro do app Google Maps.', p: [
    ['Toque na sua foto', 'No Google Maps, no canto de cima.', <u className="mapa"><s /></u>],
    ['Configurações', 'Fica no menu que abriu.', linhas(4, 'Configurações', 1)],
    ['Localização e privacidade', 'Com o app em inglês, “Location & privacy”. Se não aparecer, tente “Conteúdo pessoal”.', linhas(2, 'Localização e privacidade', 3, 'Configurações')],
    ['Exportar dados da Linha do Tempo', 'Role até a parte “Linha do Tempo”.', linhas(1, 'Exportar dados da Linha do Tempo', 2, 'Linha do Tempo')],
    ['Salvar em Arquivos', 'Escolha uma pasta fácil de achar e toque em Salvar.', linhas(2, 'Salvar em Arquivos', 1, 'location-history.json')],
    ['Volte e escolha o arquivo', 'Ele se chama location-history.json.', volta]] },
  android: { nome: 'Android', nota: 'No Android fica nas Configurações do celular, não no Google Maps.', p: [
    ['Configurações do celular', 'O ícone de engrenagem. Depois toque em Local.', linhas(3, 'Local', 2, 'Configurações')],
    ['Serviços de localização', 'Dentro de Local.', linhas(3, 'Serviços de localização', 1, 'Local')],
    ['Linha do Tempo', 'Dentro de Serviços de localização.', linhas(2, 'Linha do Tempo', 2, 'Serviços de localização')],
    ['Exportar dados da Linha do Tempo', 'Depois toque em Continuar.', linhas(1, 'Exportar dados da Linha do Tempo', 2, 'Linha do Tempo')],
    ['Salvar', 'Escolha Downloads, que é fácil de achar.', linhas(3, 'Salvar', 0, 'Downloads')],
    ['Volte e escolha o arquivo', 'É o .json que você acabou de salvar.', volta]] },
};
export function Guia() {
  const [q, setQ] = useState(() => (/Android/.test(navigator.userAgent) ? 'android' : 'ios')), lista = useRef(null);
  const rolar = d => lista.current.scrollBy({ left: d * lista.current.firstElementChild.offsetWidth, behavior: calmo ? 'auto' : 'smooth' });
  return <>
    <div className="abas" role="tablist">
      {Object.entries(GUIA).map(([k, g]) => <button key={k} role="tab" id={`aba-${k}`} aria-controls="passos" aria-selected={k === q} onClick={() => setQ(k)}>{g.nome}</button>)}
    </div>
    <div id="passos" role="tabpanel" aria-labelledby={`aba-${q}`}>
      <p>{GUIA[q].nota}</p>
      {q === 'ios' && /iPhone|iPad/.test(navigator.userAgent) && <a className="abrir" href="comgooglemaps://">Abrir o Google Maps</a>}
      <ol key={q} ref={lista} tabIndex={0} aria-label="Passo a passo, role para o lado">
        {GUIA[q].p.map(([t, x, tela], i) => <li key={t}><div className="tela" aria-hidden="true">{tela}</div><h3>{i + 1}. {t}</h3><p>{x}</p></li>)}
      </ol>
      <div className="setas"><button onClick={() => rolar(-1)} aria-label="Passo anterior">←</button><button onClick={() => rolar(1)} aria-label="Próximo passo">→</button><small>Desenhos ilustrativos</small></div>
    </div>
  </>;
}
