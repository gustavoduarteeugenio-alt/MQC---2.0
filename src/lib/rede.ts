// Falha de rede não é senha errada.
//
// Quando o projeto do Supabase está pausado ou fora do ar, o supabase-js
// devolve um erro de fetch que nunca chegou ao servidor. O login traduzia isso
// como "E-mail ou senha incorretos" e a recuperação de senha mostrava a
// mensagem crua em inglês. Em 28/12/2026 uma aluna com a senha certa passou a
// tarde tentando recuperá-la por causa dessa frase, e o relato que chegou até
// nós foi "não consigo recuperar a senha" — apontando para o lado errado.
//
// A regra aqui é conservadora de propósito: só diz "fora do ar" quando tem
// certeza. Na dúvida devolve false, e a tela cai na mensagem específica dela.

export const MENSAGEM_FORA_DO_AR =
  "Não conseguimos falar com o servidor. O problema é nosso, não da sua senha. Tente de novo em alguns minutos.";

type ErroParecido =
  | { name?: string; code?: string; status?: number; message?: string }
  | null
  | undefined;

/** Pistas de requisição que não completou, vindas do supabase-js ou do próprio fetch. */
const PISTAS = [
  "failed to fetch",
  "fetch failed",
  "load failed",
  "networkerror",
  "network error",
  "network request failed",
  "authretryablefetcherror",
  "err_network",
  "err_name_not_resolved",
  "err_connection",
  "timeout",
  "timed out",
  "upstream connect",
  "service unavailable",
];

export const ehFalhaDeRede = (error: ErroParecido): boolean => {
  if (!error) return false;
  // status 0 é o que o supabase-js usa quando o fetch nem saiu da máquina.
  if (error.status === 0) return true;
  // 5xx é servidor caído ou religando — também não é culpa da credencial.
  if (typeof error.status === "number" && error.status >= 500) return true;
  const texto = `${error.name ?? ""} ${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
  return PISTAS.some((pista) => texto.includes(pista));
};
