import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Check, Send } from "lucide-react";
import { api, errorMessage } from "../services/api";
import type { DestinosRecado } from "../services/fichaRecados";

const MAX = 300;
const msgDe = (e: unknown) => (isAxiosError(e) && e.response?.data?.error ? String(e.response.data.error) : errorMessage(e));

/** Ficha do cliente > "Enviar para alguém": recado curto para uma pessoa ou um setor; o aviso abre esta ficha. */
export default function EnviarFicha({ contrato, cliente }: { contrato: string; cliente: string }) {
  const [aberto, setAberto] = useState(false);
  const [para, setPara] = useState("");
  const [texto, setTexto] = useState("");
  const [enviado, setEnviado] = useState("");
  const destinos = useQuery({
    queryKey: ["ficha-recado-destinos"], enabled: aberto, staleTime: 5 * 60_000,
    queryFn: async () => (await api.get<DestinosRecado>("/clientes/ligacao/recados/destinos")).data,
  });
  const enviar = useMutation({
    mutationFn: async () => {
      const [tipo, id] = para.split(":");
      return (await api.post<{ pessoas: number }>("/clientes/ligacao/recados", { contrato, cliente, texto: texto.trim(), [tipo === "s" ? "setorId" : "usuarioId"]: Number(id) })).data;
    },
    onSuccess: (r) => {
      setEnviado(r.pessoas === 1 ? "Enviado. Se a pessoa estiver com o Workspace fechado, recebe quando abrir." : `Enviado para ${r.pessoas} pessoas. Quem estiver com o Workspace fechado recebe quando abrir.`);
      setAberto(false); setTexto(""); setPara("");
    },
  });
  if (!aberto)
    return (
      <div className="fc-enviar">
        <button type="button" className="fc-enviar-abrir" onClick={() => { void window.desktop?.fichaManter?.().catch(() => undefined); setAberto(true); setEnviado(""); enviar.reset(); }}><Send size={14} aria-hidden="true" /> Enviar para alguém</button>
        {enviado ? <p role="status"><Check size={14} aria-hidden="true" /> {enviado}</p> : null}
      </div>
    );
  const d = destinos.data;
  return (
    <form className="fc-enviar aberto" aria-label="Enviar esta ficha para alguém" onSubmit={(e) => { e.preventDefault(); if (para && texto.trim() && !enviar.isPending) enviar.mutate(); }}>
      <label>Para
        <select autoFocus value={para} onChange={(e) => setPara(e.target.value)} disabled={!d}>
          <option value="">{destinos.isError ? "Não carregou" : d ? "Escolha uma pessoa ou um setor" : "Carregando…"}</option>
          {d?.setores.length ? <optgroup label="Setores">{d.setores.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.nome} ({s.pessoas})</option>)}</optgroup> : null}
          {d?.pessoas.length ? <optgroup label="Pessoas">{d.pessoas.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.nome}{p.setor ? ` · ${p.setor}` : ""}</option>)}</optgroup> : null}
        </select>
      </label>
      <label>Recado
        <textarea rows={3} maxLength={MAX} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: cliente ligou 3 vezes, vê o sinal"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
      </label>
      {destinos.isError ? <p className="fc-erro" role="alert">{msgDe(destinos.error)} <button type="button" className="fc-enviar-sec" onClick={() => void destinos.refetch()}>Tentar de novo</button></p> : null}
      {enviar.isError ? <p className="fc-erro" role="alert">{msgDe(enviar.error)}</p> : null}
      <div>
        <button type="submit" className="fc-enviar-abrir" disabled={!para || !texto.trim() || enviar.isPending}><Send size={14} aria-hidden="true" /> {enviar.isPending ? "Enviando…" : "Enviar"}</button>
        <button type="button" className="fc-enviar-sec" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </form>
  );
}
