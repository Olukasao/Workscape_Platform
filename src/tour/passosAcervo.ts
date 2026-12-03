import type { PassoTour } from "./tour";

export const TOUR_ACERVO = "acervo-v1";

// Tour da tela Acervo. Os passos que dependem de haver conteúdo (pastas, publicações) são opcionais e saem sozinhos quando não existem.
export const passosTourAcervo: PassoTour[] = [
  {
    id: "menu",
    alvo: "nav-acervo",
    titulo: "Acervo: as artes do nosso design",
    texto: "Novo no Workspace: aqui ficam as imagens e os vídeos criados pelo design, prontos para a equipe ver e baixar. Vamos conhecer a tela em um minuto.",
    lado: "direita",
  },
  {
    id: "pastas",
    rota: "/acervo",
    alvo: "acervo-pastas",
    opcional: true,
    titulo: "Pastas por tema",
    texto: "As artes ficam organizadas em pastas, como uma campanha ou uma data comemorativa. Toque numa pasta para abrir; o caminho no topo leva de volta ao início.",
    lado: "baixo",
  },
  {
    id: "barra",
    rota: "/acervo",
    alvo: "acervo-barra",
    titulo: "Imagens, vídeos e busca",
    texto: "Alterne entre tudo, só imagens ou só vídeos. A busca procura na legenda, nas #hashtags e no nome de quem publicou, no Acervo inteiro.",
    lado: "baixo",
  },
  {
    id: "filtros",
    rota: "/acervo",
    alvo: "acervo-refino",
    opcional: true,
    titulo: "Filtros para achar rápido",
    texto: "Escolha o formato (MP4, PNG…), o período, o autor e a ordem. Também dá para ver só as fixadas ou só as que você curtiu.",
    lado: "baixo",
  },
  {
    id: "post",
    rota: "/acervo",
    alvo: "acervo-post",
    opcional: true,
    titulo: "Veja, curta e baixe",
    texto: "Toque na arte para abrir em tela cheia. Use Curtir para marcar as favoritas e Baixar para salvar o arquivo original no seu computador. Vídeos tocam ao passar o mouse.",
    lado: "direita",
  },
  {
    id: "nova",
    rota: "/acervo",
    alvo: "acervo-nova",
    opcional: true,
    titulo: "Publicar e organizar",
    texto: "Quem publica pode arrastar vários arquivos de uma vez, escolher a pasta e escrever a legenda. Cada publicação também tem um menu para editar, fixar, mover de pasta ou excluir.",
    lado: "esquerda",
  },
];
