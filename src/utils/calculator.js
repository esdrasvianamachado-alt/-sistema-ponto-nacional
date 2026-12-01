// Utilitário de Cálculos Financeiros, Horas, Ponto e Feriados de Serra/ES
import { verificarFeriado, obterFeriadosDaSemana } from './feriados.js';

// Regime Oficial Nacional Indústria:
// Seg-Qui: 07:00 às 17:00 (dia completo sem desconto exibido = 9h legais de trabalho)
// Sex: 07:00 às 16:00 (dia completo sem desconto = 8h legais de trabalho; soma da semana Seg-Sex = 44h)
// Sáb, Dom: 07:00 às 16:00 (dia completo sem desconto; após 16:00 = hora extra)
// O campo de desconto serve unicamente para descontos excepcionais (ex: 00:30 de almoço a mais, saída antecipada, etc.)
export const HORARIO_PADRAO_EMPRESA = {
  seg_qui: { entrada: '07:00', saida: '17:00', intervaloMinutos: 0, horasEfetivas: 9 },
  sex: { entrada: '07:00', saida: '16:00', intervaloMinutos: 0, horasEfetivas: 8 },
  sab: { entrada: '', saida: '', intervaloMinutos: 0, horasEfetivas: 0 },
  dom: { entrada: '', saida: '', intervaloMinutos: 0, horasEfetivas: 0 }
};

export const DIAS_SEMANA = [
  { key: 'sab', label: 'Sáb', labelCompleto: 'Sábado', isSabado: true, isDomingo: false, isSexSabDom: true, cargaHoras: 9, horarioPadrao: { entrada: '', saida: '', descPadrao: '' } },
  { key: 'dom', label: 'Dom', labelCompleto: 'Domingo', isSabado: false, isDomingo: true, isSexSabDom: true, cargaHoras: 9, horarioPadrao: { entrada: '', saida: '', descPadrao: '' } },
  { key: 'seg', label: 'Seg', labelCompleto: 'Segunda', isSabado: false, isDomingo: false, isSexSabDom: false, cargaHoras: 9, horarioPadrao: { entrada: '07:00', saida: '17:00', descPadrao: '' } },
  { key: 'ter', label: 'Ter', labelCompleto: 'Terça', isSabado: false, isDomingo: false, isSexSabDom: false, cargaHoras: 9, horarioPadrao: { entrada: '07:00', saida: '17:00', descPadrao: '' } },
  { key: 'qua', label: 'Qua', labelCompleto: 'Quarta', isSabado: false, isDomingo: false, isSexSabDom: false, cargaHoras: 9, horarioPadrao: { entrada: '07:00', saida: '17:00', descPadrao: '' } },
  { key: 'qui', label: 'Qui', labelCompleto: 'Quinta', isSabado: false, isDomingo: false, isSexSabDom: false, cargaHoras: 9, horarioPadrao: { entrada: '07:00', saida: '17:00', descPadrao: '' } },
  { key: 'sex', label: 'Sex', labelCompleto: 'Sexta (Pagamento)', isSabado: false, isDomingo: false, isSexSabDom: true, cargaHoras: 8, horarioPadrao: { entrada: '07:00', saida: '16:00', descPadrao: '' } },
];

/**
 * Formata valor para Moeda Brasileira (R$ 1.250,00)
 */
export function formatarMoeda(valor) {
  const num = Number(valor) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Calcula o valor da diária ajustada com a porcentagem de hora extra (para Sábado, Domingo ou Feriado)
 */
export function calcularDiariaAjustada(valorDiaria, percentualExtra) {
  const base = Number(valorDiaria) || 0;
  const perc = Number(percentualExtra) || 50;
  return Math.round(base * (1 + (perc / 100)) * 100) / 100;
}

/**
 * Converte string de desconto ou intervalo (ex: "00:30", "0", "30", "1", "2", "1.5", "0,5", "1:30", "2h") em minutos
 */
export function converterDescontoParaMinutos(desconto, padraoMinutos = 0) {
  if (desconto === undefined || desconto === null || desconto === '') return padraoMinutos;
  if (typeof desconto === 'number') {
    return desconto <= 12 ? Math.round(desconto * 60) : Math.round(desconto);
  }
  const limpo = String(desconto).trim().toLowerCase().replace('-', '').replace('min', '').replace('m', '');
  if (limpo === '' || limpo === '0' || limpo === '00:00' || limpo === '0:00') return 0;

  // Se contiver 'h' ou ':' (ex: "00:30", "1:30", "2h", "1h30")
  if (limpo.includes(':') || limpo.includes('h')) {
    const normalizado = limpo.replace('h', ':');
    const p = normalizado.split(':');
    const h = parseInt(p[0], 10) || 0;
    const m = parseInt(p[1], 10) || 0;
    return (h * 60) + m;
  }

  // Se for número direto (ex: "0,5", "1.5", "30")
  const num = parseFloat(limpo.replace(',', '.'));
  if (isNaN(num) || num <= 0) return padraoMinutos;
  // Se for <= 8, consideramos em horas (ex: 0.5 = 30m, 1 = 60m, 2 = 120m). Se for > 8, consideramos em minutos diretos (ex: 30 = 30m, 45 = 45m)
  if (num <= 8) {
    return Math.round(num * 60);
  }
  return Math.round(num);
}

/**
 * Converte string de hora ("07:00", "7:45", "16:35") em minutos desde 00:00
 */
export function horaParaMinutos(strHora) {
  if (!strHora || typeof strHora !== 'string') return null;
  const limpo = strHora.trim().replace('h', ':');
  const partes = limpo.split(':');
  if (partes.length < 2) return null;

  const h = parseInt(partes[0], 10);
  const m = parseInt(partes[1], 10);

  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

/**
 * Converte minutos em formato legível ("8h 50m" ou "50m")
 */
export function formatarMinutos(minutosTotais) {
  if (!minutosTotais || minutosTotais <= 0) return '0h';
  const h = Math.floor(minutosTotais / 60);
  const m = Math.round(minutosTotais % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/**
 * Retorna as datas da semana no ciclo da empresa (Sábado a Sexta-feira - 7 dias)
 * O fechamento e pagamento ocorre na Sexta-feira
 */
export function getDiasDaSemana(referenciaDate = new Date()) {
  const d = new Date(referenciaDate);
  const diaSemana = d.getDay(); // 0 = Domingo, 1 = Segunda, ... 5 = Sexta, 6 = Sábado
  // Ciclo da Empresa: Inicia no Sábado e fecha na Sexta-feira
  // Se Sábado (6): diff = 0
  // Se Domingo (0): diff = -1
  // Se Segunda (1): diff = -2 ... Se Sexta (5): diff = -6
  const diffSabado = diaSemana === 6 ? 0 : -(diaSemana + 1);
  const sabado = new Date(d);
  sabado.setDate(d.getDate() + diffSabado);
  sabado.setHours(0, 0, 0, 0);

  const dias = [];
  for (let i = 0; i < 7; i++) {
    const diaData = new Date(sabado);
    diaData.setDate(sabado.getDate() + i);
    const dataIso = diaData.toISOString().split('T')[0];
    const feriadoInfo = verificarFeriado(dataIso);

    dias.push({
      ...DIAS_SEMANA[i],
      dataIso,
      dataFormatada: diaData.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      dataCompleta: diaData.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      feriado: feriadoInfo
    });
  }
  return dias;
}

/**
 * Retorna o ID único da semana no formato AAAA-Wxx (ex: 2026-W47)
 * Baseado na Sexta-feira (dia de fechamento/pagamento da semana)
 */
export function getWeekId(referenciaDate = new Date()) {
  const d = new Date(referenciaDate);
  const diaSemana = d.getDay();
  const diffSabado = diaSemana === 6 ? 0 : -(diaSemana + 1);
  // O ID da semana é baseado na Sexta-feira de fechamento e pagamento (6 dias após o Sábado)
  const sexta = new Date(d);
  sexta.setDate(d.getDate() + diffSabado + 6);
  sexta.setHours(0, 0, 0, 0);

  sexta.setDate(sexta.getDate() + 3 - ((sexta.getDay() + 6) % 7));
  const week1 = new Date(sexta.getFullYear(), 0, 4);
  const numSemana = 1 + Math.round(((sexta.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `${sexta.getFullYear()}-W${String(numSemana).padStart(2, '0')}`;
}

/**
 * Calcula a jornada diária com horários e desconto.
 * REGRA OFICIAL DA EMPRESA:
 * - De Segunda a Quinta: Das 07:00 às 17:00 recebe a DIÁRIA COMPLETA (sem desconto de 1h exibido).
 *   Horas após as 17:00 contam como HORA EXTRA.
 * - Na Sexta, Sábado ou Domingo: Das 07:00 às 16:00 recebe a DIÁRIA COMPLETA (sem desconto).
 *   Horas após as 16:00 contam como HORA EXTRA.
 * - Desconto: Campo usado apenas para descontos excepcionais (ex: "00:30" = 30min).
 *   O valor de desconto é abatido automaticamente do valor a pagar daquele dia.
 */
export function calcularJornadaDia(
  entradaStr, 
  saidaStr, 
  intervaloMinutos, 
  diaKey = 'seg', 
  valorDiaria = 0, 
  percentualExtra = 50, 
  valorSabado = 0,
  isFeriado = false
) {
  const minEntrada = horaParaMinutos(entradaStr);
  const minSaida = horaParaMinutos(saidaStr);

  const isSexSabDom = diaKey === 'sex' || diaKey === 'sab' || diaKey === 'dom';
  // O padrão de desconto é 0. O usuário só informa se houver desconto real (ex: 00:30)
  const desconto = converterDescontoParaMinutos(intervaloMinutos, 0);

  if (minEntrada === null || minSaida === null) {
    return {
      trabalhou: false,
      entrada: entradaStr || '',
      saida: saidaStr || '',
      intervaloMinutos: desconto,
      descontoMinutos: desconto,
      totalMinutos: 0,
      totalHorasDecimais: 0,
      minutosNormais: 0,
      minutosExtras: 0,
      horasNormaisDecimais: 0,
      horasExtrasDecimais: 0,
      horasFormatadas: '0h',
      horasExtrasFormatadas: '0h',
      valorNormalDia: 0,
      valorExtrasDia: 0,
      valorDia: 0
    };
  }

  let diferenca = minSaida - minEntrada;
  if (diferenca < 0) {
    diferenca += 1440; // Virada de dia
  }

  // -------------------------------------------------------------
  // REGRA OFICIAL NACIONAL INDÚSTRIA:
  // 1. Hora normal: valor da diária dividido por 9
  // 2. Minuto normal: valor da hora dividido por 60
  // 3. Hora extra: valor da hora acrescido da porcentagem de hora extra (ex: 50%, 70%)
  // 4. Minuto extra: valor da hora extra dividido por 60
  // -------------------------------------------------------------
  const diariaBase = Number(valorDiaria) || 0;
  const percEfetivo = Number(percentualExtra) || 50;

  // Valor da hora e minuto normais (sempre baseados na diária / 9)
  const valorHoraBase = diariaBase > 0 ? (diariaBase / 9) : 0;
  const valorMinutoBase = valorHoraBase / 60;

  // Valor da hora e minuto extras (com a porcentagem adicional)
  // Caso haja valor customizado de sábado diferente da diária base, usa-o proporcionalmente
  const valorHoraExtra = (diaKey === 'sab' || diaKey === 'dom') && Number(valorSabado) > 0 && Number(valorSabado) !== diariaBase
    ? (Number(valorSabado) / 9)
    : valorHoraBase * (1 + (percEfetivo / 100));
  const valorMinutoExtra = valorHoraExtra / 60;

  const isEspecial = isFeriado || diaKey === 'sab' || diaKey === 'dom';

  // -------------------------------------------------------------
  // CASO A: FERIADO, SÁBADO OU DOMINGO
  // "se o dia for feriado, sabado ou domingo a hora passa a contar com acrescimo de hora extra"
  // Exemplo: Diária R$ 200, 50% HE, trabalhou sexta no feriado de 07:00 às 20:00 (13h):
  // 13h * R$ 33,333... = R$ 433,33.
  // -------------------------------------------------------------
  if (isEspecial) {
    const minutosTrabalhadosEfetivos = Math.max(0, diferenca - desconto);
    // 9h no relógio (540 min = 07:00 às 16:00) representam a diária base do feriado/fim de semana
    const minutosNormaisEfetivos = Math.min(minutosTrabalhadosEfetivos, 540);
    const minutosExtras = Math.max(0, minutosTrabalhadosEfetivos - 540);

    const valorDia = Math.round(minutosTrabalhadosEfetivos * valorMinutoExtra * 100) / 100;
    const valorNormalDia = Math.round(minutosNormaisEfetivos * valorMinutoExtra * 100) / 100;
    const valorExtrasDia = Math.round((valorDia - valorNormalDia) * 100) / 100;

    return {
      trabalhou: minutosTrabalhadosEfetivos > 0,
      entrada: entradaStr,
      saida: saidaStr,
      intervaloMinutos: desconto,
      descontoMinutos: desconto,
      totalMinutos: minutosTrabalhadosEfetivos,
      totalHorasDecimais: minutosTrabalhadosEfetivos / 60,
      minutosNormais: minutosNormaisEfetivos,
      minutosExtras,
      horasNormaisDecimais: minutosNormaisEfetivos / 60,
      horasExtrasDecimais: minutosExtras / 60,
      horasFormatadas: formatarMinutos(minutosNormaisEfetivos),
      horasExtrasFormatadas: formatarMinutos(minutosExtras),
      valorNormalDia,
      valorExtrasDia,
      valorDia
    };
  }

  // -------------------------------------------------------------
  // CASO B: DIAS DE SEMANA REGULARES (SEGUNDA A SEXTA NÃO FERIADO)
  // - Segunda a Quinta: de 07:00 às 17:00 é pago o valor da diária
  // - Sexta-feira: de 07:00 às 16:00 é pago o valor da diária
  // - Horário após o limite é acrescentado hora extra
  // Exemplo: Diária R$ 200, trabalhou sexta normal de 07:00 às 20:00:
  // R$ 200 + R$ 133,33 (4h extras a 50%) = R$ 333,33.
  // -------------------------------------------------------------
  const limiteNormalEntrada = horaParaMinutos('07:00'); // 420 min
  const limiteNormalSaida = diaKey === 'sex'
    ? horaParaMinutos('16:00') // Sexta normal: 16:00
    : horaParaMinutos('17:00'); // Segunda a Quinta: 17:00

  const cargaHorariaDiaMin = diaKey === 'sex' ? 480 : 540;

  let minutosExtras = 0;
  if (minSaida > limiteNormalSaida) {
    minutosExtras += (minSaida - limiteNormalSaida);
  }
  if (minEntrada < limiteNormalEntrada) {
    minutosExtras += (limiteNormalEntrada - minEntrada);
  }

  let minutosAtraso = 0;
  if (minEntrada > limiteNormalEntrada) {
    minutosAtraso = minEntrada - limiteNormalEntrada;
  }
  let minutosSaidaAntecipada = 0;
  if (minSaida < limiteNormalSaida) {
    minutosSaidaAntecipada = limiteNormalSaida - minSaida;
  }

  const totalMinutosDesconto = minutosAtraso + minutosSaidaAntecipada + desconto;
  const valorDescontoTotal = totalMinutosDesconto * valorMinutoBase;
  const valorNormalDia = Math.max(0, diariaBase - valorDescontoTotal);
  const valorExtrasDia = minutosExtras * valorMinutoExtra;

  const minutosNormaisEfetivos = Math.max(0, cargaHorariaDiaMin - totalMinutosDesconto);
  const totalMinutos = minutosNormaisEfetivos + minutosExtras;
  const valorDia = Math.round((valorNormalDia + valorExtrasDia) * 100) / 100;

  return {
    trabalhou: totalMinutos > 0,
    entrada: entradaStr,
    saida: saidaStr,
    intervaloMinutos: desconto,
    descontoMinutos: desconto,
    totalMinutos,
    totalHorasDecimais: totalMinutos / 60,
    minutosNormais: minutosNormaisEfetivos,
    minutosExtras,
    horasNormaisDecimais: minutosNormaisEfetivos / 60,
    horasExtrasDecimais: minutosExtras / 60,
    horasFormatadas: formatarMinutos(minutosNormaisEfetivos),
    horasExtrasFormatadas: formatarMinutos(minutosExtras),
    valorNormalDia: Math.round(valorNormalDia * 100) / 100,
    valorExtrasDia: Math.round(valorExtrasDia * 100) / 100,
    valorDia
  };
}

/**
 * Calcula os totais de ponto e pagamento de um funcionário na semana
 */
export function calcularPontoFuncionario(funcionario, registroSemanal = {}, diasSemanaComFeriado = []) {
  const valorDiaria = Number(funcionario.valorDiaria) || 0;
  const percSemana = Number(funcionario.percentualExtraSemana) || Number(funcionario.percentualExtra) || 50;
  const percFimSemana = Number(funcionario.percentualExtraFimSemana) || Number(funcionario.percentualExtra) || 50;
  const diariaAjustadaPadrao = calcularDiariaAjustada(valorDiaria, percFimSemana);
  const valorSabadoConfig = (Number(funcionario.valorSabado) > 0 && Number(funcionario.valorSabado) !== valorDiaria)
    ? Number(funcionario.valorSabado)
    : diariaAjustadaPadrao;

  const dias = registroSemanal.dias || {};
  let totalMinutosSemana = 0;
  let totalMinutosNormais = 0;
  let totalMinutosExtras = 0;
  let totalDiasTrabalhados = 0;
  let diasNormaisTrabalhados = 0;
  let trabalhouSabado = false;
  let trabalhouDomingo = false;
  let subtotalDiasNormais = 0;
  let subtotalSabado = 0;
  let subtotalDomingo = 0;
  let subtotalHorasExtras = 0;

  const detalheDias = [];

  DIAS_SEMANA.forEach(diaInfo => {
    const d = dias[diaInfo.key] || {};
    const diaCalendario = diasSemanaComFeriado.find(dc => dc.key === diaInfo.key);
    const isFeriado = Boolean(
      (diaCalendario && diaCalendario.feriado) ||
      (diaInfo.key === 'sex' && (diaCalendario?.dataIso?.endsWith('-11-20') || diaCalendario?.dataFormatada?.startsWith('20/11')))
    );

    const padraoDesc = 0;
    const intervaloMinutos = d.intervaloMinutos !== undefined ? d.intervaloMinutos : 0;
    const isEspecial = diaInfo.isSabado || diaInfo.isDomingo || isFeriado;
    const percExtraDia = isEspecial ? percFimSemana : percSemana;

    const jornada = calcularJornadaDia(
      d.entrada,
      d.saida,
      intervaloMinutos,
      diaInfo.key,
      valorDiaria,
      percExtraDia,
      valorSabadoConfig,
      isFeriado
    );

    if (jornada.trabalhou) {
      totalDiasTrabalhados++;
      if (diaInfo.isSabado) {
        trabalhouSabado = true;
        subtotalSabado += jornada.valorNormalDia;
      } else if (diaInfo.isDomingo) {
        trabalhouDomingo = true;
        subtotalDomingo += jornada.valorNormalDia;
      } else {
        diasNormaisTrabalhados++;
        subtotalDiasNormais += jornada.valorNormalDia;
      }
    }

    subtotalHorasExtras += jornada.valorExtrasDia;
    totalMinutosSemana += jornada.totalMinutos;
    totalMinutosNormais += jornada.minutosNormais;
    totalMinutosExtras += jornada.minutosExtras;

    detalheDias.push({
      diaKey: diaInfo.key,
      ...jornada,
      isSabado: diaInfo.isSabado,
      isDomingo: diaInfo.isDomingo,
      feriado: diaCalendario?.feriado || null
    });
  });

  const subtotalBruto = subtotalDiasNormais + subtotalSabado + subtotalDomingo + subtotalHorasExtras;
  const adicionalBonificacao = Number(registroSemanal.adicional) || 0;
  const descontoVale = Number(registroSemanal.descontoVale) || 0;
  const totalLiquido = Math.max(0, subtotalBruto + adicionalBonificacao - descontoVale);

  return {
    funcionarioId: funcionario.id,
    nome: funcionario.nome,
    cargo: funcionario.cargo,
    pix: funcionario.pix,
    valorDiaria,
    valorSabadoConfig,
    cargaHoraria: 8,
    percentualExtra: percSemana,
    percentualExtraSemana: percSemana,
    percentualExtraFimSemana: percFimSemana,
    diasNormaisTrabalhados,
    trabalhouSabado,
    trabalhouDomingo,
    totalDiasTrabalhados,
    totalMinutosSemana,
    totalMinutosNormais,
    totalMinutosExtras,
    totalHorasSemanaFormatada: formatarMinutos(totalMinutosSemana),
    totalHorasNormaisFormatada: formatarMinutos(totalMinutosNormais),
    totalHorasExtrasFormatada: formatarMinutos(totalMinutosExtras),
    totalHorasDecimais: Math.round((totalMinutosSemana / 60) * 100) / 100,
    totalHorasNormaisDecimais: Math.round((totalMinutosNormais / 60) * 100) / 100,
    totalHorasExtrasDecimais: Math.round((totalMinutosExtras / 60) * 100) / 100,
    subtotalDiasNormais,
    subtotalSabado,
    subtotalDomingo,
    subtotalHorasExtras,
    subtotalBruto,
    adicionalBonificacao,
    descontoVale,
    totalLiquido,
    detalheDias,
    observacoes: registroSemanal.observacoes || ''
  };
}

/**
 * Consolida a folha semanal somando todos os colaboradores
 */
export function consolidarFolhaSemanal(funcionarios, fechamentoPontos = {}, diasSemanaComFeriado = []) {
  const listaCalculada = funcionarios
    .filter(f => f.ativo !== false)
    .map(func => {
      const reg = fechamentoPontos[func.id] || {};
      return calcularPontoFuncionario(func, reg, diasSemanaComFeriado);
    });

  const resumo = listaCalculada.reduce(
    (acc, item) => {
      acc.totalColaboradores += 1;
      if (item.totalDiasTrabalhados > 0) acc.colaboradoresAtivos += 1;
      acc.totalDiasTrabalhados += item.totalDiasTrabalhados;
      acc.totalMinutosSemana += item.totalMinutosSemana;
      acc.totalMinutosNormais += item.totalMinutosNormais;
      acc.totalMinutosExtras += item.totalMinutosExtras;
      acc.totalBruto += item.subtotalBruto;
      acc.totalHorasExtrasValor += item.subtotalHorasExtras;
      acc.totalAdicionais += item.adicionalBonificacao;
      acc.totalValesDescontos += item.descontoVale;
      acc.totalLiquidoFolha += item.totalLiquido;
      return acc;
    },
    {
      totalColaboradores: 0,
      colaboradoresAtivos: 0,
      totalDiasTrabalhados: 0,
      totalMinutosSemana: 0,
      totalMinutosNormais: 0,
      totalMinutosExtras: 0,
      totalBruto: 0,
      totalHorasExtrasValor: 0,
      totalAdicionais: 0,
      totalValesDescontos: 0,
      totalLiquidoFolha: 0
    }
  );

  return {
    listaCalculada,
    resumo: {
      ...resumo,
      totalHorasFormatadas: formatarMinutos(resumo.totalMinutosSemana),
      totalHorasNormaisFormatadas: formatarMinutos(resumo.totalMinutosNormais),
      totalHorasExtrasFormatadas: formatarMinutos(resumo.totalMinutosExtras)
    }
  };
}
