import { Check, RotateCcw, X } from "lucide-react";
import { DESTAQUES, FUNDOS } from "../services/aparencia";
import { BLOCOS_FICHA, LETRAS, PADRAO_FICHA, type FichaAparencia } from "../services/fichaAparencia";

/** Cores, fundo, letra e blocos da ficha. Muda na hora e fica guardado neste computador. */
export default function PersonalizarFicha({ a, mudar, fechar }: { a: FichaAparencia; mudar: (parte: Partial<FichaAparencia>) => void; fechar: () => void }) {
  const propria = !DESTAQUES.some((d) => d.cor === a.cor);
  return (
    <section className="fc-personalizar" id="fc-personalizar" aria-label="Personalizar a ficha" onKeyDown={(e) => { if (e.key === "Escape") fechar(); }}>
      <header><h2>Personalizar a ficha</h2><button type="button" className="fc-copiar" onClick={fechar} aria-label="Fechar a personalização"><X size={14} aria-hidden="true" /></button></header>

      <fieldset>
        <legend>Cor</legend>
        <div className="fc-cores">
          {DESTAQUES.map((d) => (
            <button type="button" key={d.id} style={{ background: d.cor }} aria-label={d.nome} title={d.nome} aria-pressed={a.cor === d.cor} onClick={() => mudar({ cor: d.cor })}>
              {a.cor === d.cor ? <Check size={14} aria-hidden="true" /> : null}
            </button>
          ))}
          <label className={propria ? "escolhida" : ""} title="Escolher outra cor"><input type="color" value={a.cor} aria-label="Outra cor" onChange={(e) => mudar({ cor: e.target.value })} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Fundo</legend>
        <div className="fc-escolhas">
          {FUNDOS.map((f) => <button type="button" key={f.id} aria-pressed={a.fundo === f.id} onClick={() => mudar({ fundo: f.id })}><i style={{ background: f.amostra }} aria-hidden="true" />{f.nome}</button>)}
        </div>
        <label className="fc-deslizar"><span>Transparência</span>
          <input type="range" min={0} max={40} step={2} value={100 - a.vidro} aria-valuetext={`${100 - a.vidro}%`} onChange={(e) => mudar({ vidro: 100 - Number(e.target.value) })} />
          <output>{100 - a.vidro}%</output>
        </label>
      </fieldset>

      <fieldset>
        <legend>Tamanho da letra</legend>
        <div className="fc-escolhas">{LETRAS.map((l) => <button type="button" key={l.id} aria-pressed={a.letra === l.id} onClick={() => mudar({ letra: l.id })}>{l.nome}</button>)}</div>
      </fieldset>

      <fieldset>
        <legend>O que mostrar</legend>
        <div className="fc-blocos">
          {BLOCOS_FICHA.map((b) => {
            const visivel = !a.ocultos.includes(b.id);
            return <label key={b.id}><input type="checkbox" checked={visivel} onChange={() => mudar({ ocultos: visivel ? [...a.ocultos, b.id] : a.ocultos.filter((x) => x !== b.id) })} />{b.nome}</label>;
          })}
        </div>
      </fieldset>

      <button type="button" className="fc-texto-botao" onClick={() => mudar(PADRAO_FICHA)}><RotateCcw size={13} aria-hidden="true" /> Voltar ao padrão</button>
    </section>
  );
}
