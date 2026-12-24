// Ícones recortados em dois tons: a folha de trás (clara) e a da frente (cheia).
// Um traço só para o app inteiro, no lugar dos emojis, que mudam de desenho em cada celular.
import type { ReactNode } from 'react';

const F = 0.36; // folha de trás
const D: Record<string, ReactNode> = {
  // tipos de item
  voo: <><path opacity={F} d="M3 19.5h18V21H3z" /><path d="M2.4 12.6 4 11l3.2 1 4-3.3L5.6 4.4 7.6 3l8.4 3 3.4-1.6c1-.5 2.3 0 2.6 1 .3.9-.2 1.8-1 2.3L7.4 15c-.6.3-1.3.2-1.8-.2z" /></>,
  transporte: <><path opacity={F} d="M7 18l-3 4h2.6L9 18zm10 0 3 4h-2.6L15 18z" /><path fillRule="evenodd" d="M8 2h8a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zm-1.5 4v5h11V6zM8 16.5a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zm8 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z" /></>,
  atracao: <><path opacity={F} d="M12 11 6.5 22h2.4L12 15.5 15.1 22h2.4z" /><path fillRule="evenodd" d="M12 2.2a8.8 8.8 0 1 1 0 17.6 8.8 8.8 0 0 1 0-17.6zm0 2.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2z" /><circle cx="12" cy="11" r="2" /><circle cx="12" cy="3.2" r="2" /><circle cx="19.6" cy="11" r="2" /><circle cx="4.4" cy="11" r="2" /><circle cx="12" cy="18.8" r="2" /></>,
  parque: <><path opacity={F} d="M4 21v-7h2v7zm5 0V9h2v12zm5 0v-9h2v9zm5 0v-6h2v6z" /><path d="M2 15.8C5 15.8 6 5 10 5c3.6 0 3.6 7 6.4 7 2 0 2.6-3 5.6-3v2.4c-2 0-2.6 3-5.6 3C12 14.4 12.4 7.4 10 7.4c-2.4 0-3 10.8-8 10.8z" /><path d="M12.6 3.2 17 6l-1.5 2.3L11 5.6z" /></>,
  refeicao: <><path opacity={F} d="M7 21h10v1.5H7zM15 2l1.7.5L13.5 11h-1.7zm4 .8 1.6.8-4.2 7.4h-1.9z" /><path d="M2.5 11h19c0 5-3.6 9-9.5 9s-9.5-4-9.5-9z" /></>,
  hotel: <><path opacity={F} d="M5 6.5h14V12H5z" /><path d="M2 5h2.4v8H22v7h-2.4v-2.5H4.4V20H2z" /><rect x="6.5" y="8.5" width="5" height="3.8" rx="1.2" /></>,
  servico: <><path opacity={F} d="M6 8h12v13H6z" /><path fillRule="evenodd" d="M8.5 2h7v5H18a2.5 2.5 0 0 1 2.5 2.5V18A2.5 2.5 0 0 1 18 20.5V22h-2.4v-1.5H8.4V22H6v-1.5A2.5 2.5 0 0 1 3.5 18V9.5A2.5 2.5 0 0 1 6 7h2.5zm2 2v3h3V4zM8 10.5V17h2v-6.5zm6 0V17h2v-6.5z" /></>,
  compras: <><path opacity={F} d="M8 8V6a4 4 0 0 1 8 0v2h-2V6a2 2 0 0 0-4 0v2z" /><path d="M4 8h16l1 12.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20.5z" /></>,
  livre: <><circle opacity={F} cx="12" cy="12" r="10" /><path d="m12 4.5 2.3 4.9 5.3.6-3.9 3.7 1 5.3L12 16.4 7.3 19l1-5.3L4.4 10l5.3-.6z" /></>,
  // ações
  ingresso: <><path opacity={F} d="M14 5h6a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2h-6z" /><path d="M4 5h8.5v14H4a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z" /></>,
  mapa: <><ellipse opacity={F} cx="12" cy="20.5" rx="7" ry="2" /><path fillRule="evenodd" d="M12 1.5a7.5 7.5 0 0 1 7.5 7.5c0 5-7.5 12-7.5 12S4.5 14 4.5 9A7.5 7.5 0 0 1 12 1.5zm0 4.7a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z" /></>,
  taxi: <><path opacity={F} d="M9 2h6v4H9z" /><path fillRule="evenodd" d="M7 5h10l2 6 1.5.8c.6.3 1 .9 1 1.6V19h-3v2h-3v-2h-7v2h-3v-2h-3v-5.6c0-.7.4-1.3 1-1.6L5 11zm1.6 2.2L7.4 11h9.2l-1.2-3.8zM7 16.3a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zm10 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z" /></>,
  copiar: <><rect opacity={F} x="3" y="3" width="13" height="14" rx="2.5" /><rect x="8" y="7.5" width="13" height="14" rx="2.5" /></>,
  site: <><circle opacity={F} cx="12" cy="12" r="10" /><path d="M11 2.1V7H8.3C9 4.6 10 2.8 11 2.1zM13 2.1c1 .7 2 2.5 2.7 4.9H13zM7.8 9H11v6H7.8a22 22 0 0 1 0-6zM13 9h3.2a22 22 0 0 1 0 6H13zm-2 8v4.9C10 21.2 9 19.4 8.3 17zm2 0h2.7c-.7 2.4-1.7 4.2-2.7 4.9z" /></>,
  importante: <><path opacity={F} d="M12 1.5 23 21H1z" /><path d="M10.7 8h2.6l-.5 6.5h-1.6z" /><circle cx="12" cy="17.2" r="1.5" /></>,
  fechar: <path d="m5.6 3.5 6.4 6.4 6.4-6.4 2.1 2.1-6.4 6.4 6.4 6.4-2.1 2.1-6.4-6.4-6.4 6.4-2.1-2.1L9.9 12 3.5 5.6z" />,
  feito: <path d="M9.5 19.5 2.5 12.6l2.4-2.4 4.6 4.5L19.3 5l2.4 2.3z" />,
  baixo: <path d="M12 16.8 3.8 8.6 6 6.4l6 6 6-6 2.2 2.2z" />,
  esquerda: <path d="M7.2 12 15.4 3.8 17.6 6l-6 6 6 6-2.2 2.2z" />,
  direita: <path d="M16.8 12 8.6 20.2 6.4 18l6-6-6-6 2.2-2.2z" />,
  seta: <path d="M13 4.5 21.5 12 13 19.5v-5H2.5v-5H13z" />,
  voltar: <path d="M10.5 5v4.5H16a5 5 0 0 1 0 10H9V17h7a2.5 2.5 0 0 0 0-5h-5.5v4.5L3.5 10.7z" />,
  baixar: <><path opacity={F} d="M3 16h3v3h12v-3h3v6H3z" /><path d="M10.5 2h3v8.5H18l-6 6.5-6-6.5h4.5z" /></>,
  atualizar: <><path opacity={F} d="M12 4a8 8 0 0 0-8 8H1.5l4 5 4-5H7a5 5 0 0 1 8.5-3.6L17.8 6A8 8 0 0 0 12 4z" /><path d="M18.5 7l-4 5H17a5 5 0 0 1-8.5 3.6L6.2 18A8 8 0 0 0 20 12h2.5z" /></>,
  // o dia
  relogio: <><circle opacity={F} cx="12" cy="12" r="10" /><path d="M10.7 5h2.6v6.4l4 2.4-1.3 2.2-5.3-3.2z" /></>,
  ideia: <><path opacity={F} d="M8.5 17.5h7v2.3a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2z" /><path d="M12 1.5a7.3 7.3 0 0 1 4.2 13.3c-.4.3-.7.8-.7 1.3v.4h-7v-.4c0-.5-.3-1-.7-1.3A7.3 7.3 0 0 1 12 1.5z" /></>,
  proibido: <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM6 13.5h12v-3H6z" />,
  mochila: <><path opacity={F} d="M8.5 6V4.5a3.5 3.5 0 0 1 7 0V6h-2V4.5a1.5 1.5 0 0 0-3 0V6z" /><path fillRule="evenodd" d="M9 5h6a5 5 0 0 1 5 5v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a5 5 0 0 1 5-5zm-1.5 9v5h9v-5zM9 8.5v2h6v-2z" /></>,
  dinheiro: <><path opacity={F} d="M4 4h18v11h-2V6H4z" /><path fillRule="evenodd" d="M1.5 8h17v12h-17zm8.5 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></>,
  sos: <><circle opacity={F} cx="12" cy="12" r="10" /><path d="M12 2c1.4 0 2.7.3 3.9.8L13.8 8.3a4 4 0 0 0-3.6 0L8.1 2.8C9.3 2.3 10.6 2 12 2zM21.2 8.1l-5.5 2.1a4 4 0 0 1 0 3.6l5.5 2.1a10 10 0 0 0 0-7.8zM2.8 8.1l5.5 2.1a4 4 0 0 0 0 3.6l-5.5 2.1a10 10 0 0 1 0-7.8zM8.1 21.2l2.1-5.5a4 4 0 0 0 3.6 0l2.1 5.5a10 10 0 0 1-7.8 0z" /></>,
  telefone: <path d="M6.5 2 10 7.5 7.8 10a13 13 0 0 0 6.2 6.2l2.5-2.2 5.5 3.5c-.3 2.7-2 4.5-4.5 4.5C9.5 22 2 14.5 2 6.5 2 4 3.8 2.3 6.5 2z" />,
  lupa: <><circle opacity={F} cx="10" cy="10" r="6" /><path fillRule="evenodd" d="M10 1.5a8.5 8.5 0 0 1 6.9 13.5l5.3 5.2-2.1 2.1-5.2-5.3A8.5 8.5 0 1 1 10 1.5zm0 2.8a5.7 5.7 0 1 0 0 11.4 5.7 5.7 0 0 0 0-11.4z" /></>,
  andar: <><path opacity={F} d="M5 21.5 9 14l2 2-3 6.5zM14 13l4.5 8-2.3 1.5L12 15z" /><circle cx="13.5" cy="3.8" r="2.3" /><path d="M10.5 7.5h4l2 3.5 3 1-.6 2-4-1.2-1-1.6-.9 4.3-4-.5.8-4.3-1.8 1.3-.5 3-2-.4.7-4z" /></>,
  premier: <path d="M13.5 1.5 4 13.5h6.5L9 22.5 20 9.5h-7z" />,
  encontro: <><path opacity={F} d="M5 20h14v2H5z" /><path d="M6 2h2.4v1.5H19l-3 4 3 4H8.4V21H6z" /></>,
  regras: <><path opacity={F} d="M5 2h14v20H5z" /><path d="M8 6h8v2H8zm0 4.5h8v2H8zM8 15h5v2H8z" /></>,
  // navegação e telas
  hoje: <><path opacity={F} d="M2.5 20h19v2h-19z" /><path d="M12 5.5A7.5 7.5 0 0 1 19.5 13v5h-15v-5A7.5 7.5 0 0 1 12 5.5zM11 1h2v3h-2zM3.3 4.7l1.4-1.4 2.1 2.1-1.4 1.4zm17.4 0-1.4-1.4-2.1 2.1 1.4 1.4zM.8 12h2.5v2H.8zm20 0h2.5v2h-2.5z" /></>,
  viagem: <><path opacity={F} d="M8.5 3v14.5l7 3V6z" /><path d="M2 4.7 8 2.2v15l-6 2.6zM16 6.6l6-2.5v15.2l-6 2.6z" /><circle cx="12" cy="11.5" r="2" /></>,
  comer: <><path opacity={F} d="M2 15.5h20v2.7a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" /><path d="M3 13.8C3 9 6.5 7 12 7s9 2 9 6.8z" /><path d="M7 3.5 14.5 7H10L6 5z" /></>,
  mais: <><rect opacity={F} x="3" y="3" width="8" height="8" rx="2.2" /><rect x="13" y="3" width="8" height="8" rx="2.2" /><rect x="3" y="13" width="8" height="8" rx="2.2" /><rect opacity={F} x="13" y="13" width="8" height="8" rx="2.2" /></>,
  ajustes: <><circle opacity={F} cx="12" cy="12" r="7.5" /><path fillRule="evenodd" d="m10.3 1.5-.5 2.7-2 .9L5.5 3.5 3.5 5.5l1.6 2.3-.9 2-2.7.5v3.4l2.7.5.9 2-1.6 2.3 2 2 2.3-1.6 2 .9.5 2.7h3.4l.5-2.7 2-.9 2.3 1.6 2-2-1.6-2.3.9-2 2.7-.5v-3.4l-2.7-.5-.9-2 1.6-2.3-2-2-2.3 1.6-2-.9-.5-2.7zM12 8.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z" /></>,
  lista: <><path opacity={F} d="M8 5h13v3H8zm0 5.7h13v3H8zm0 5.7h13v3H8z" /><path d="M2.5 4.8h3.4v3.4H2.5zm0 5.7h3.4v3.4H2.5zm0 5.7h3.4v3.4H2.5z" /></>,
  documento: <><path opacity={F} d="M14 2v6h6v14H4V2z" /><path d="M14 2l6 6h-6zM7 12h10v2H7zm0 4h7v2H7z" /></>,
  album: <><path opacity={F} d="M6 2h15v18H6z" /><path fillRule="evenodd" d="M3 5h15v17H3zm7.5 4.5-1.3 2.7-3 .4 2.2 2.1-.5 3 2.6-1.4 2.6 1.4-.5-3 2.2-2.1-3-.4z" /></>,
  nuvem: <path d="M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 10.3 4.4 4.4 0 0 1 18.5 19z" />,
  offline: <><path opacity={F} d="M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 10.3 4.4 4.4 0 0 1 18.5 19z" /><path d="M3.8 2.4 21.6 20.2l-1.8 1.8L2 4.2z" /></>,
  familia: <><circle opacity={F} cx="17" cy="8" r="3" /><path opacity={F} d="M12.5 21v-3.5a4.5 4.5 0 0 1 9 0V21z" /><circle cx="8" cy="6.5" r="3.7" /><path d="M2 21v-4.5a6 6 0 0 1 12 0V21z" /></>,
  emergencia: <><path opacity={F} d="M3 18.5h18V22H3z" /><path d="M12 6a6 6 0 0 1 6 6v5H6v-5a6 6 0 0 1 6-6zM11 1h2v3.5h-2zM3 4.5 4.5 3 7 5.5 5.5 7zm18 0L19.5 3 17 5.5 18.5 7z" /></>,
  camera: <><path opacity={F} d="M8 3h8l2 4H6z" /><path fillRule="evenodd" d="M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /></>,
  pimenta: <><path opacity={F} d="M14 6c0-2.5 1-4 3.5-4.5l.5 2C16.5 4 16 5 16 6.5z" /><path d="M12 6.5h6.5C21 12 16 21.5 4 21.5c6-2 7.5-7.5 8-15z" /></>,
  fala: <><path opacity={F} d="M9 14h11v5l3 3h-5a9 9 0 0 1-8.5-5z" /><path d="M2 3h17v12H8l-5 4v-4H2z" /></>,
  camadas: <><path opacity={F} d="m12 10 10 5-10 5-10-5z" /><path d="m12 3 10 5-10 5L2 8z" /></>,
  cadeado: <><path opacity={F} d="M7 10V7a5 5 0 0 1 10 0v3h-2.5V7a2.5 2.5 0 0 0-5 0v3z" /><path d="M4.5 10h15v12h-15z" /></>,
  estrela: <path d="m12 1.8 3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.8l-6.3 3.4L7 14.1 1.8 9.2l7.1-.9z" />,
  jogo: <><path opacity={F} d="M8 3h3v4H8z" /><path fillRule="evenodd" d="M7 7h10a6 6 0 0 1 6 6c0 3.6-1.3 7-3.7 7-2 0-2.8-2.5-4.3-2.5H9C7.5 17.5 6.7 20 4.7 20 2.3 20 1 16.6 1 13a6 6 0 0 1 6-6zm-.7 3v2H4.3v2h2v2h2v-2h2v-2h-2v-2zM15 14.8a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zm3.5-2a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z" /></>,
  trofeu: <><path opacity={F} d="M2 4h4v2.5H4.5C4.5 9 5.5 10 7 10.5L6.5 13C3.5 12.5 2 9.5 2 4zm20 0h-4v2.5h1.5c0 2.5-1 3.5-2.5 4l.5 2.5c3-.5 4.5-3.5 4.5-9zM7 20h10v2H7z" /><path d="M6 2h12v6.5a6 6 0 0 1-4.5 5.8V18H16v2H8v-2h2.5v-3.7A6 6 0 0 1 6 8.5z" /></>,
  passos: <><path opacity={F} d="M14 3c3 0 4.5 2.5 4 6-.3 2-1 3-1 4.5h-4.5C12.5 11 11 9.5 11 6.5 11 4.5 12 3 14 3zm-1.5 12h4.3c.2 2-.7 3.2-2.2 3.2s-2.3-1.2-2.1-3.2z" /><path d="M7 6c2 0 3 1.5 3 3.5 0 3-1.5 4.5-1.5 7H4C4 15 3.3 14 3 12c-.5-3.5 1-6 4-6zM4.2 18h4.3c.2 2-.6 3.2-2.1 3.2S4 20 4.2 18z" /></>,
  fuji: <><path opacity={F} d="M1 21 9 6h6l8 15z" /><path d="M9 6h6l3 5.6-2.2-1-1.9 2.8L12 10.6l-1.9 2.8-1.9-2.8-2.2 1z" /></>,
  fogos: <><path opacity={F} d="M11 14h2v8h-2z" /><path d="M11 1h2v5h-2zm0 9h2v3h-2zM1.8 8h5v2h-5zm15.4 0h5v2h-5zM4.3 2.8 5.7 1.4l3.6 3.5L7.9 6.3zm15.4 0-1.4-1.4-3.6 3.5 1.4 1.4zM4.3 15.2l1.4 1.4 3.6-3.5-1.4-1.4zm15.4 0-1.4 1.4-3.6-3.5 1.4-1.4z" /></>,
  mudo: <><path d="m15 8.6 1.5-1.5 3 3 3-3L24 8.6l-3 3 3 3-1.5 1.5-3-3-3 3-1.5-1.5 3-3z" /><path d="M3 8.5h4.5L13 4v16l-5.5-4.5H3z" /></>,
  som: <><path opacity={F} d="M15 7a6 6 0 0 1 0 10l1.2 2a8.3 8.3 0 0 0 0-14z" /><path d="M3 8.5h4.5L13 4v16l-5.5-4.5H3z" /></>,
  // refeições e tempo
  manha: <><path opacity={F} d="M2 17.5h20V20H2z" /><path d="M6 16a6 6 0 0 1 12 0zM11 3h2v4h-2zM3.8 8l1.5-1.5L8 9.2l-1.5 1.5zm16.4 0-1.5-1.5L16 9.2l1.5 1.5z" /></>,
  sol: <><circle cx="12" cy="12" r="5" /><path opacity={F} d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM3.5 5 5 3.5 7.8 6.3 6.3 7.8zm12.7 12.7 1.5-1.5 2.8 2.8-1.5 1.5zM19 3.5 20.5 5l-2.8 2.8-1.5-1.5zM6.3 16.2l1.5 1.5L5 20.5 3.5 19z" /></>,
  lua: <path d="M10 2a8.5 8.5 0 0 0 11.5 11.5A10 10 0 1 1 10 2z" />,
  parcial: <><circle opacity={F} cx="9" cy="8" r="5.5" /><path d="M9 21a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1A4 4 0 0 1 19 21z" /></>,
  neblina: <><path opacity={F} d="M2 15h20v2.5H2zm3 5h14v2.5H5z" /><path d="M7 13a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1A4 4 0 0 1 17 13z" /></>,
  chuva: <><path opacity={F} d="m7 16-2 5.5h2L9 16zm5 0-2 5.5h2l2-5.5zm5 0-2 5.5h2l2-5.5z" /><path d="M7 14a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1A4 4 0 0 1 17 14z" /></>,
  neve: <><path d="M7 13.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1 4 4 0 0 1-.8 8z" /><g opacity={F}><circle cx="7" cy="17" r="1.5" /><circle cx="12" cy="19" r="1.5" /><circle cx="17" cy="17" r="1.5" /><circle cx="9" cy="21.5" r="1.2" /><circle cx="15" cy="21.5" r="1.2" /></g></>,
  tempestade: <><path opacity={F} d="M7 13a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1A4 4 0 0 1 17 13z" /><path d="M13.5 10 8 17h3.5l-1 5.5L16 15h-3.5z" /></>,
  vento: <><path opacity={F} d="M2 11h17a3 3 0 1 1-2.8 4h2.5a.8.8 0 1 0 .3-1.6H2z" /><path d="M2 6h9.5a1.3 1.3 0 1 0-1.2-1.8H7.8A3.7 3.7 0 1 1 11.5 8.4H2zM2 16h9a3.3 3.3 0 1 1-3.2 4h2.6a1 1 0 1 0 .6-1.6H2z" /></>,
};

export type NomeIcone = keyof typeof D | (string & {});

export function Icone({ n, t = 22, className, rotulo }: { n: NomeIcone; t?: number; className?: string; rotulo?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={t} height={t} fill="currentColor" className={`icone ${className ?? ''}`} aria-hidden={rotulo ? undefined : true} role={rotulo ? 'img' : undefined} aria-label={rotulo}>
      {D[n] ?? D.livre}
    </svg>
  );
}
/** Título com a seta desenhada: a fonte não tem "→". */
export function ComSeta({ t }: { t: string }) {
  const partes = t.split(/\s*→\s*/);
  return partes.length < 2 ? <>{t}</> : <>{partes.map((x, i) => <span key={i}>{i > 0 && <Icone n="seta" t={20} rotulo="para" className="seta-titulo" />}{x}</span>)}</>;
}
export const NOMES_DE_ICONES = Object.keys(D);
