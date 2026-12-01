// Gerenciador de Feriados Nacionais, Estaduais (Espírito Santo) e Municipais (Serra - ES)

/**
 * Calcula a data da Páscoa para qualquer ano pelo algoritmo de Meeus/Jones/Butcher
 */
function calcularPascoa(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

function formatarDataIso(ano, mes, dia) {
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function somarDias(data, dias) {
  const result = new Date(data);
  result.setDate(result.getDate() + dias);
  return result;
}

/**
 * Retorna todos os feriados para o ano informado (Nacionais, Estaduais do ES e Municipais de Serra - ES)
 */
export function obterFeriadosAno(ano) {
  const feriados = [
    // Feriados Nacionais Fixos (Brasil)
    { data: formatarDataIso(ano, 1, 1), nome: "Ano Novo / Confraternização Universal", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 4, 21), nome: "Tiradentes", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 5, 1), nome: "Dia Mundial do Trabalho", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 9, 7), nome: "Independência do Brasil", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 10, 12), nome: "Nossa Senhora Aparecida", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 11, 2), nome: "Finados", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 11, 15), nome: "Proclamação da República", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 11, 20), nome: "Dia Nacional da Consciência Negra", tipo: "Nacional", esfera: "Federal" },
    { data: formatarDataIso(ano, 12, 25), nome: "Natal", tipo: "Nacional", esfera: "Federal" },

    // Feriados Municipais de Serra - ES
    // Lei Municipal nº 4.950/2019 e legislações municipais de Serra:
    { data: formatarDataIso(ano, 6, 29), nome: "Dia de São Pedro (Padroeiro dos Pescadores)", tipo: "Municipal (Serra/ES)", esfera: "Municipal" },
    { data: formatarDataIso(ano, 12, 8), nome: "Nossa Senhora da Conceição (Padroeira da Serra)", tipo: "Municipal (Serra/ES)", esfera: "Municipal" },
    { data: formatarDataIso(ano, 12, 26), nome: "Dia do Serrano / São Benedito (Festa do Congo)", tipo: "Municipal (Serra/ES)", esfera: "Municipal" }
  ];

  // Feriados Móveis com base na Páscoa
  const pascoa = calcularPascoa(ano);

  // 1. Carnaval (Terça-feira, 47 dias antes da Páscoa)
  const carnaval = somarDias(pascoa, -47);
  feriados.push({
    data: formatarDataIso(carnaval.getFullYear(), carnaval.getMonth() + 1, carnaval.getDate()),
    nome: "Carnaval (Ponto Facultativo / Costumes)",
    tipo: "Nacional (Costume)",
    esfera: "Tradicional"
  });

  // 2. Sexta-feira Santa / Paixão de Cristo (2 dias antes da Páscoa)
  const sextaSanta = somarDias(pascoa, -2);
  feriados.push({
    data: formatarDataIso(sextaSanta.getFullYear(), sextaSanta.getMonth() + 1, sextaSanta.getDate()),
    nome: "Sexta-feira Santa / Paixão de Cristo",
    tipo: "Nacional / Municipal",
    esfera: "Nacional"
  });

  // 3. Nossa Senhora da Penha (Feriado Estadual do Espírito Santo - Lei Estadual 11.010/2019)
  // Comemorado na segunda-feira, 8 dias após o Domingo de Páscoa
  const nsPenha = somarDias(pascoa, 8);
  feriados.push({
    data: formatarDataIso(nsPenha.getFullYear(), nsPenha.getMonth() + 1, nsPenha.getDate()),
    nome: "Nossa Senhora da Penha (Padroeira do Espírito Santo)",
    tipo: "Estadual (Espírito Santo)",
    esfera: "Estadual"
  });

  // 4. Corpus Christi (Quinta-feira, 60 dias após a Páscoa)
  const corpusChristi = somarDias(pascoa, 60);
  feriados.push({
    data: formatarDataIso(corpusChristi.getFullYear(), corpusChristi.getMonth() + 1, corpusChristi.getDate()),
    nome: "Corpus Christi",
    tipo: "Nacional / Municipal (Serra)",
    esfera: "Municipal"
  });

  return feriados.sort((a, b) => a.data.localeCompare(b.data));
}

/**
 * Verifica se uma data ISO (YYYY-MM-DD) é feriado
 */
export function verificarFeriado(dataIso) {
  if (!dataIso) return null;
  const ano = parseInt(dataIso.split('-')[0], 10);
  if (isNaN(ano)) return null;

  const lista = obterFeriadosAno(ano);
  return lista.find(f => f.data === dataIso) || null;
}

/**
 * Retorna os feriados que caem nos dias da semana especificados
 */
export function obterFeriadosDaSemana(diasSemana = []) {
  const alertas = [];
  diasSemana.forEach(dia => {
    const feriado = verificarFeriado(dia.dataIso);
    if (feriado) {
      alertas.push({
        ...dia,
        feriado
      });
    }
  });
  return alertas;
}
