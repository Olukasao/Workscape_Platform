import type { PassoTour } from "./tour";

export const TOUR_MAPA = "rede-mapa-v1";

// Apresentação da aba Mapa da Rede (OLT). Abre sozinha uma vez, logo depois de atualizar, para quem tem acesso à Rede.
// Enquanto o tour está ativo a tela Rede fica na aba Mapa. O primeiro e o último passo não têm alvo: aparecem no meio da tela.
export const passosTourMapa: PassoTour[] = [
  {
    id: "mapa-novidade",
    rota: "/rede",
    titulo: "Novidade: o mapa da rede",
    texto: "Agora dá para ver todos os clientes no mapa, cada um na sua casa, com a cor do sinal da fibra. E quando uma PON cai, os clientes afetados aparecem piscando na hora. Vamos conhecer em menos de um minuto.",
  },
  {
    id: "mapa-mapa",
    rota: "/rede",
    alvo: "rmapa-mapa",
    titulo: "Cada ponto é um cliente",
    texto: "Verde é sinal bom, amarelo é sinal baixo e vermelho é sinal crítico. Cinza-azulado é quem está sem energia e vinho é quem está em LOSS (sem sinal). Clique num ponto para ver o nome, o sinal e abrir a ficha da ONU com o gráfico de 30 dias.",
  },
  {
    id: "mapa-quedas",
    rota: "/rede",
    alvo: "rmapa-quedas",
    opcional: true,
    titulo: "Quedas acontecendo agora",
    texto: "Aqui ficam as PONs caídas neste momento. No mapa, os clientes delas ganham um anel vermelho piscando. Clique numa queda para o mapa ir direto até a região afetada. Atualiza sozinho a cada 30 segundos.",
    lado: "baixo",
  },
  {
    id: "mapa-legenda",
    rota: "/rede",
    alvo: "rmapa-legenda",
    titulo: "A legenda também é filtro",
    texto: "Cada cor mostra quantos clientes estão naquela situação. Clique numa cor para esconder ou mostrar esses pontos. Por exemplo, deixe só o vermelho para enxergar onde o sinal está crítico.",
    lado: "cima",
  },
  {
    id: "mapa-busca",
    rota: "/rede",
    alvo: "rmapa-busca",
    titulo: "Achar um cliente",
    texto: "Digite o número do contrato e clique em Achar: o mapa vai até a casa do cliente e já mostra o sinal dele. Ótimo para conferir se ele está dentro de uma queda.",
    lado: "baixo",
  },
  {
    id: "mapa-camadas",
    rota: "/rede",
    alvo: "rmapa-camadas",
    opcional: true,
    titulo: "CTOs e satélite",
    texto: "Ligue as CTOs para ver as caixas da rede no mapa, e o satélite para enxergar ruas e casas como numa foto.",
    lado: "baixo",
  },
  {
    id: "mapa-fim",
    rota: "/rede",
    titulo: "Pronto!",
    texto: "Para rever esta apresentação, use o botão Como usar, no alto da aba Mapa.",
  },
];
