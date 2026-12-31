import { useEffect, useMemo, useRef, useState } from 'react';
import { CONFIG } from './config.js';
import { ler, anos } from './parse.js';
import { montar } from './viagens.js';
import { criarCena } from './cena.js';
import { carregarCidades } from './cidades.js';
import { gerarVideo, SemSuporte } from './video.js';
import { exemplo } from './exemplo.js';
import { mapa, fontes, nf, contar } from './base.js';
import { Tocador } from './Tocador.jsx';
import { Guia } from './Guia.jsx';

const REPO = 'https://github.com/VgsStudio/maps-vsoller';
const demo = (async () => {
  const [cidades] = await Promise.all([carregarCidades(), fontes]), d = ler(exemplo());
  const cena = criarCena(montar(d, 2026), { cidades, fuso: d.fuso });
  await mapa.carregar(cena.janelas(mapa, 540, 960)); return cena;
})();
const erroDe = e => e?.message === 'vazio' ? 'O arquivo abriu, mas está sem trajetos. Veja a ajuda logo abaixo.'
  : e?.message === 'semviagem' ? 'Não achei nenhuma saída de casa nesse arquivo.'
  : 'Esse não parece ser o arquivo da Linha do Tempo. Escolha o .json que você acabou de salvar.';

export function App() {
  const [tela, setTela] = useState('inicio');
  const [arquivo, setArquivo] = useState(null); // { dados, lista, ano }
  const [ajuste, setAjuste] = useState({ titulo: '', esconder: true });
  const [aviso, setAviso] = useState('');
  const [progresso, setProgresso] = useState({ v: 0, texto: '' });
  const [video, setVideo] = useState(null); // { url, arq }
  const corte = useRef(null), exportar = useRef(null), primeira = useRef(true);

  useEffect(() => { // troca de tela: volta ao topo e leva o foco ao título
    if (primeira.current) { primeira.current = false; return; }
    if (tela === 'inicio') exportar.current.scrollIntoView();
    else { scrollTo(0, 0); document.querySelector('main h2')?.focus({ preventScroll: true }); }
  }, [tela]);
  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);

  async function gerar(cena) {
    setTela('espera'); setAviso(''); setProgresso({ v: 0, texto: '' }); contar('gerar');
    corte.current = new AbortController(); const t0 = performance.now();
    try {
      const { blob } = await gerarVideo(cena, mapa, v => {
        const s = (performance.now() - t0) / 1000 * (1 / Math.max(v, .001) - 1);
        setProgresso({ v, texto: v > .05 ? `Faltam uns ${s > 90 ? `${Math.ceil(s / 60)} minutos` : `${Math.max(1, Math.ceil(s / 5) * 5)} segundos`}. ` : '' });
      }, corte.current.signal);
      setVideo({ url: URL.createObjectURL(blob), arq: new File([blob], `meu-ano-no-mapa-${cena.r.ano}.mp4`, { type: 'video/mp4' }) });
      setTela('pronto'); contar('pronto');
    } catch (e) {
      setTela('ajustar'); if (e.name === 'AbortError') return;
      contar(e instanceof SemSuporte ? 'sem-suporte' : 'erro-video'); if (import.meta.env.DEV) console.error(e);
      setAviso(e instanceof SemSuporte ? 'Este navegador não consegue criar vídeo. Atualize o sistema ou abra no Chrome do computador.' : 'O vídeo falhou no meio. Feche outros apps e tente de novo.');
    }
  }

  return <>
    <main>
      {tela === 'inicio' && <>
        <Inicio comecar={() => { contar('comecar'); exportar.current.scrollIntoView(); }} />
        <section id="exportar" ref={exportar}>
          <h2>Pegue o arquivo no seu celular</h2>
          <p>O Google guarda a Linha do Tempo só no aparelho, então nenhum site consegue buscar por você. São uns toques.</p>
          <Guia />
          <Escolher aoAbrir={a => { setArquivo(a); setAjuste(x => ({ ...x, titulo: '' })); setAviso(''); setTela('ajustar'); }} />
        </section>
      </>}
      {tela === 'ajustar' && <Ajustar {...{ arquivo, ajuste, setAjuste, aviso, gerar }} mudarAno={ano => { setAviso(''); setArquivo({ ...arquivo, ano }); }} trocar={() => setTela('inicio')} />}
      {tela === 'espera' && <section id="espera">
        <h2 tabIndex={-1}>Gerando seu vídeo</h2>
        <progress max="1" value={progresso.v} aria-label="Progresso do vídeo" />
        <p>{progresso.texto}Deixe esta tela aberta.</p>
        <Anuncio />
        <button className="leve" onClick={() => corte.current?.abort()}>Cancelar</button>
      </section>}
      {tela === 'pronto' && <Pronto video={video} deNovo={() => setTela('ajustar')} />}
    </main>
    <footer>
      <p>Código aberto: <a href={REPO}>{REPO.replace('https://', '')}</a></p>
      <p><b>Privacidade:</b> o arquivo é lido e o vídeo é montado no seu navegador. O site só baixa imagens de mapa, o que revela ao servidor de mapas a região exibida, não o seu trajeto.</p>
      <p>Imagens: NASA Blue Marble. Cidades: GeoNames (CC BY 4.0). Sem vínculo com o Google.</p>
    </footer>
  </>;
}

function Inicio({ comecar }) {
  const [cena, setCena] = useState(null);
  useEffect(() => { let vivo = true; demo.then(c => vivo && setCena(c)); return () => { vivo = false; }; }, []);
  return <section id="inicio">
    <div className="placa">
      <h1>Seu ano no mapa, em vídeo</h1>
      <p>28 segundos com tudo que você rodou. Pronto para o story.</p>
      <button className="cta" onClick={comecar}>Fazer o meu</button>
      <small>Grátis, sem login. Seu histórico de localização não sai do aparelho.</small>
    </div>
    <figure><Tocador cena={cena} rotulo="Exemplo do vídeo com viagens inventadas" /><figcaption>Exemplo com viagens inventadas</figcaption></figure>
  </section>;
}

function Escolher({ aoAbrir }) {
  const [lendo, setLendo] = useState(''), [erro, setErro] = useState(''), [sobre, setSobre] = useState(false);
  async function abrir(f) {
    if (!f) return; setErro(''); setLendo(f.name); await new Promise(r => setTimeout(r, 30)); // deixa o "Lendo" aparecer
    try {
      const dados = ler(JSON.parse(await f.text())), lista = anos(dados), top = Math.max(...lista.map(a => a.n));
      const ano = (lista.find(a => a.n > top * .15) ?? lista[0]).ano; // em janeiro, sugere o ano que terminou
      if (!montar(dados, ano).viagens.length) throw new Error('semviagem');
      contar('arquivo-ok'); aoAbrir({ dados, lista, ano });
    } catch (e) { contar('arquivo-erro'); if (import.meta.env.DEV) console.error(e); setErro(erroDe(e)); setLendo(''); }
  }
  const arrasta = (v, solta) => e => { e.preventDefault(); setSobre(v); if (solta) abrir(e.dataTransfer.files[0]); };
  return <>
    <label className={`solta${sobre ? ' sobre' : ''}`} onDragOver={arrasta(true)} onDragLeave={arrasta(false)} onDrop={arrasta(false, true)}>
      <input type="file" id="arquivo" accept=".json,application/json" onChange={e => { const f = e.target.files[0]; abrir(f); e.target.value = ''; }} />
      <b>Já tenho o arquivo</b><span>{lendo ? `Lendo ${lendo}…` : 'Toque para escolher, ou arraste para cá'}</span>
    </label>
    <p id="erro" role="alert">{erro}</p>
    <details><summary>Não achei a opção, ou o arquivo veio vazio</summary>
      <p>A Linha do Tempo vem desligada de fábrica. Se ela nunca foi ligada, não há histórico para exportar: ligue agora e volte no fim do ano.</p>
      <p>Trocou de celular? No Google Maps, abra a Linha do Tempo, toque no ícone de nuvem e importe o backup. Depois exporte de novo.</p>
      <p>Os nomes mudam um pouco entre marcas de celular. Procure por “Linha do Tempo” na busca das configurações.</p>
    </details>
  </>;
}

function Ajustar({ arquivo: { dados, lista, ano }, ajuste, setAjuste, aviso, gerar, mudarAno, trocar }) {
  const r = useMemo(() => montar(dados, ano), [dados, ano]), vazio = !r.viagens.length;
  const [cidades, setCidades] = useState(null), [carga, setCarga] = useState({ v: 0, r: null, falhou: false });
  const nova = titulo => criarCena(r, { cidades, fuso: dados.fuso, esconderCasa: ajuste.esconder, titulo: titulo.trim() });
  const [titulo, setTitulo] = useState(ajuste.titulo); // o da prévia só muda ao sair do campo
  const cena = useMemo(() => (cidades && !vazio ? nova(titulo) : null), [r, cidades, ajuste.esconder, titulo]);
  useEffect(() => { let vivo = true; Promise.all([carregarCidades(), fontes]).then(([c]) => vivo && setCidades(c)); return () => { vivo = false; }; }, []);
  const chave = `${ano}/${ajuste.esconder}`, pronto = !!cena && carga.r === chave;
  useEffect(() => { // o título não muda a câmera, então não pede blocos de novo
    if (!cena || carga.r === chave) return; let vivo = true;
    mapa.carregar([...cena.janelas(mapa, 540, 960), ...cena.janelas(mapa, 1080, 1920)], v => vivo && setCarga(c => ({ ...c, v })))
      .then(m => vivo && setCarga({ v: 0, r: chave, falhou: m.total > 0 && m.falhas > m.total / 2 }));
    return () => { vivo = false; };
  }, [cena, chave]);
  return <section id="ajustar">
    <figure><Tocador key={ano} cena={pronto ? cena : null} rotulo="Prévia do seu vídeo" />{!pronto && !vazio && <progress id="carga" max="1" value={carga.v} aria-label="Carregando mapa" />}</figure>
    <div>
      <h2 tabIndex={-1}>{vazio ? `Sem saídas em ${ano}` : `${nf(r.km)} km em ${ano}`}</h2>
      <p>{vazio ? 'Escolha outro ano.' : `${nf(r.viagens.length)} ${r.viagens.length === 1 ? 'saída' : 'saídas'} em ${nf(r.dias)} ${r.dias === 1 ? 'dia' : 'dias'}. O total vem do GPS e é aproximado.`}{pronto && carga.falhou && ' O mapa de fundo não carregou: confira a internet e escolha o arquivo de novo.'}</p>
      {aviso && <p role="alert"><b>{aviso}</b></p>}
      <label className="campo">Ano <select value={ano} onChange={e => mudarAno(+e.target.value)}>{lista.map(a => <option key={a.ano}>{a.ano}</option>)}</select></label>
      <label className="campo">Título <input maxLength={30} autoComplete="off" placeholder={CONFIG.titulo(ano)} value={ajuste.titulo} onChange={e => setAjuste({ ...ajuste, titulo: e.target.value })} onBlur={() => setTitulo(ajuste.titulo)} onKeyDown={e => e.key === 'Enter' && e.target.blur()} /></label>
      <label className="liga"><input type="checkbox" checked={ajuste.esconder} onChange={e => setAjuste({ ...ajuste, esconder: e.target.checked })} /> Disfarçar onde fica minha casa</label>
      <button className="cta" id="gerar" disabled={!pronto} onClick={() => gerar(nova(ajuste.titulo))}>Gerar meu vídeo</button>
      <button className="leve" onClick={trocar}>Usar outro arquivo</button>
    </div>
  </section>;
}

// Sem "url" em CONFIG.anuncio, só aparece no modo de desenvolvimento.
function Anuncio() {
  const { url, titulo, texto } = CONFIG.anuncio;
  if (!url && !import.meta.env.DEV) return null;
  return <a id="anuncio" href={url || '#'} target="_blank" rel="sponsored noopener" onClick={() => contar('anuncio-clique')}><small>Publicidade</small><b>{titulo || 'Espaço do anúncio'}</b><span>{texto || 'Preencha em src/config.js.'}</span></a>;
}

function Pronto({ video: { url, arq }, deNovo }) {
  const [quer, setQuer] = useState(false), envia = navigator.canShare?.({ files: [arq] });
  return <section id="pronto">
    <figure><video src={url} controls playsInline loop muted autoPlay /></figure>
    <div>
      <h2 tabIndex={-1}>Seu vídeo está pronto</h2>
      {/* Site não abre o editor do Instagram: quem abre é a folha de compartilhar do celular. Só o arquivo, sem texto, senão o Instagram some da lista. */}
      {envia && <button className="cta" onClick={() => navigator.share({ files: [arq] }).then(() => contar('compartilhou')).catch(() => {})}>Postar no Instagram ou enviar</button>}
      <p>{envia ? 'Escolha o Instagram na lista e depois Story ou Reels. WhatsApp e outros apps também aparecem ali.' : 'Para postar no Instagram, baixe o vídeo e abra no celular: ele já está no formato de Story e Reels.'}</p>
      <a className="cta sec" id="baixar" href={url} download={arq.name} onClick={() => contar('baixou')}>Baixar MP4</a>
      <button className="leve" onClick={() => { contar('quer-sem-marca'); setQuer(true); }}>Quero sem a marca do site</button>
      <p role="status">{quer && 'Ainda não temos essa versão. Seu clique ajuda a decidir se ela vai existir.'}</p>
      <button className="leve" onClick={deNovo}>Fazer outro</button>
    </div>
  </section>;
}
