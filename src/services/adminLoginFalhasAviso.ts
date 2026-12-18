import { useEffect } from "react";
import { socket } from "./socket";
import { useNotices, useSession } from "../stores/workspace";

interface FalhaLoginAdmin {
  id: number;
  bloqueado: boolean;
  email: string | null;
  emailExiste: boolean;
  ip: string | null;
  quando: string;
}

const hora = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

/**
 * Aviso a cada login recusado no painel do site (acessanet.com.br/bastidores), vindo do chat
 * interno (evento seguranca:admin-login-falha). Quem recebe é decidido no servidor: só o dono.
 * Mostra e-mail mascarado, IP e se o e-mail é de um administrador; nunca a senha.
 */
export function useAdminLoginFalhasAviso() {
  const user = useSession((s) => s.user);
  useEffect(() => {
    if (!user) return;
    const nova = ({ itens = [] }: { itens?: FalhaLoginAdmin[] } = {}) => {
      if (!itens.length) return;
      const ultimo = itens[itens.length - 1];
      const bloqueios = itens.filter((i) => i.bloqueado).length;
      const title = itens.length > 1
        ? `${itens.length} tentativas recusadas no painel do site`
        : ultimo.bloqueado ? "Tentativa bloqueada no painel do site" : "Login recusado no painel do site";
      const body = [
        ultimo.email ? `E-mail ${ultimo.email}${ultimo.emailExiste ? " (é de um administrador)" : " (não cadastrado)"}` : null,
        ultimo.ip ? `IP ${ultimo.ip}` : null,
        hora(ultimo.quando) ? `às ${hora(ultimo.quando)}` : null,
        bloqueios && itens.length > 1 ? `${bloqueios} já bloqueadas` : null,
      ].filter(Boolean).join(" — ");
      useNotices.getState().add({ id: `admin-login-falha:${itens.map((i) => i.id).join(",")}`, title, body, target: "/", time: new Date().toISOString() });
      void window.desktop?.notify({ title, body, target: "/", context: "Segurança do site", kind: "system", size: "grande", tone: ultimo.emailExiste ? "crit" : "warn" });
    };
    socket.on("seguranca:admin-login-falha", nova);
    return () => { socket.off("seguranca:admin-login-falha", nova); };
  }, [user?.id]);
}
