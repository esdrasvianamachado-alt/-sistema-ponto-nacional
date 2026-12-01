import React, { useRef } from 'react';

/**
 * Campo de Entrada de Hora Inteligente
 * - Ao digitar 2 dígitos (ex: 07), o símbolo ':' já aparece automaticamente!
 * - Ao completar 4 dígitos (ex: 07:00 ou 00:30), o cursor avança automaticamente para o campo ao lado!
 * - Navegação completa com setinhas do teclado:
 *   • Cima (ArrowUp) / Baixo (ArrowDown): navega entre colaboradores na mesma coluna!
 *   • Esquerda (ArrowLeft) / Direita (ArrowRight): navega entre os campos da tabela!
 * - Suporta Enter e Tab completando horas parciais (ex: 07 -> 07:00, 30 no desconto -> 00:30).
 * - Backspace suave sem travar na máscara.
 */
export default function SmartTimeInput({
  id,
  value = '',
  onChange,
  nextId,
  placeholder = '',
  isDesconto = false,
  className = '',
  title = '',
  onNavigate
}) {
  const inputRef = useRef(null);

  // Avança o foco para o próximo campo especificado
  const focarProximo = () => {
    if (onNavigate) {
      onNavigate('right');
      return;
    }
    if (!nextId) return;
    setTimeout(() => {
      const nextElem = document.getElementById(nextId);
      if (nextElem) {
        nextElem.focus();
        if (typeof nextElem.select === 'function') {
          nextElem.select();
        }
      }
    }, 15);
  };

  // Normaliza o valor ao finalizar a digitação (Enter, Tab ou Blur)
  const normalizarEFinalizar = (val, deveAvancar = false) => {
    let raw = (val || '').trim();
    if (!raw) {
      if (value !== '') {
        onChange('');
      }
      if (deveAvancar) focarProximo();
      return;
    }

    const digits = raw.replace(/\D/g, '');
    if (digits.length === 0) {
      if (value !== '') {
        onChange('');
      }
      if (deveAvancar) focarProximo();
      return;
    }

    let final = raw;

    if (isDesconto) {
      if (digits === '0' || digits === '00' || digits === '0000') {
        final = '';
      } else if (digits === '30') {
        final = '00:30';
      } else if (digits.length === 1 || digits.length === 2) {
        const num = parseInt(digits, 10);
        if (num <= 8) {
          final = `${String(num).padStart(2, '0')}:00`;
        } else {
          final = `00:${String(num).padStart(2, '0')}`;
        }
      } else if (digits.length === 3) {
        final = `${digits.slice(0, 2)}:${digits.slice(2)}0`;
      } else if (digits.length >= 4) {
        final = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
      }
    } else {
      // Entrada ou Saída
      if (digits.length === 1 || digits.length === 2) {
        final = `${digits.padStart(2, '0')}:00`;
      } else if (digits.length === 3) {
        final = `${digits.slice(0, 2)}:${digits.slice(2)}0`;
      } else if (digits.length >= 4) {
        final = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
      }
    }

    onChange(final);
    if (deveAvancar) {
      focarProximo();
    }
  };

  const handleChange = (e) => {
    const raw = e.target.value;
    if (!raw) {
      onChange('');
      return;
    }

    // Apenas dígitos numéricos
    const digits = raw.replace(/\D/g, '');

    if (digits.length === 0) {
      onChange('');
      return;
    }

    // Ao digitar 2 dígitos (ex: 07), o símbolo : já aparece e prepara para os minutos
    if (digits.length <= 2) {
      if (digits.length === 2) {
        onChange(`${digits}:`);
      } else {
        onChange(digits);
      }
      return;
    }

    if (digits.length === 3) {
      onChange(`${digits.slice(0, 2)}:${digits.slice(2)}`);
      return;
    }

    if (digits.length >= 4) {
      const hh = digits.slice(0, 2);
      const mm = digits.slice(2, 4);
      const formatted = `${hh}:${mm}`;
      onChange(formatted);

      // Com 4 dígitos digitados completos (ex: 0700 ou 1700), o cursor já vai para o campo ao lado!
      focarProximo();
    }
  };

  const handleKeyDown = (e) => {
    // Navegação com setinhas pelo teclado
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onNavigate?.('up');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      onNavigate?.('down');
      return;
    }
    if (e.key === 'ArrowRight') {
      const input = e.target;
      const isAtEnd = input.selectionStart === input.value.length;
      const isAllSelected = input.selectionStart === 0 && input.selectionEnd === input.value.length;
      if (isAtEnd || isAllSelected || !input.value) {
        e.preventDefault();
        onNavigate?.('right');
        return;
      }
    }
    if (e.key === 'ArrowLeft') {
      const input = e.target;
      const isAtStart = input.selectionStart === 0;
      const isAllSelected = input.selectionStart === 0 && input.selectionEnd === input.value.length;
      if (isAtStart || isAllSelected || !input.value) {
        e.preventDefault();
        onNavigate?.('left');
        return;
      }
    }

    // Permitir apagar o ':' com Backspace sem travar o usuário
    if (e.key === 'Backspace') {
      const input = e.target;
      if (input.selectionStart === input.selectionEnd && input.selectionStart === 3 && value.endsWith(':')) {
        e.preventDefault();
        onChange(value.slice(0, 1));
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      normalizarEFinalizar(e.target.value, true);
    }
  };

  const handleBlur = (e) => {
    normalizarEFinalizar(e.target.value, false);
  };

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      className={className}
      title={title}
      autoComplete="off"
      spellCheck="false"
    />
  );
}
