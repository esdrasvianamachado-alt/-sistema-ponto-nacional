# Sistema de Fechamento de Ponto & Folha Semanal - Nacional Indústria

Sistema desenvolvido para a **Nacional Indústria** (Serra - Espírito Santo) para automatizar o fechamento de ponto semanal com horários de entrada e saída, suporte a domingo, descontos de horas e relatórios em 1 folha.

---

## 🚀 Como Iniciar o Sistema

1. **Pela Área de Trabalho**:
   - Dê um duplo clique no ícone **"Fechamento de Ponto Semanal"**.
2. **Pela Pasta do Projeto**:
   - Execute o arquivo [`INICIAR_SISTEMA_PONTO.bat`](file:///c:/Users/Esdras%20Machado/Desktop/projetos/automacao/INICIAR_SISTEMA_PONTO.bat).

O sistema abrirá no navegador em: `http://localhost:3001`.

---

## ⚡ Novas Funcionalidades Ativas:

### 1. 📅 Semana Completa com Domingo (Segunda a Domingo)
- A grade agora contempla de **Segunda a Domingo** (7 dias).
- Sábado e Domingo ficam em branco por padrão. Caso haja trabalho no domingo ou sábado, basta digitar a entrada e saída e o sistema calcula com o valor de fim de semana ajustado.

### 2. ⏳ Opção de Descontar Horas (Almoço de 2h ou Saída no Meio do Dia)
- Em cada dia trabalhado há o campo **`Desc:`** (ex: `1h` padrão, `2h`, `1.5h` ou `0h`).
- Se a pessoa fez 2 horas de almoço ou precisou sair durante o expediente, digite `2` ou `2h`: o sistema desconta na hora e calcula o total exato de horas trabalhadas e o valor do dia!

### 3. 🎯 Preenchimento Padrão OU Horário Especial em Massa
- **Botão "✨ Preencher Horário Padrão"**:
  - Seg a Qui: `07:00` às `17:00` (1h de almoço = 9h)
  - Sex: `07:00` às `16:00` (1h de almoço = 8h)
  - Total: 44 horas semanais. Sábado e Domingo em branco.
- **Botão "⚡ Preencher Horário Especial"**:
  - Permite escolher o dia (ex: Sábado, Quarta-feira, etc.) e definir um horário especial para todos de uma vez (ex: *no sábado todos saíram às 13:00 sem almoço*, ou *na quarta todos entraram às 09:00*).
  - Você também pode clicar no botão `⚡` direto no cabeçalho do dia!

### 4. 🧾 Recibo Individual Compacto (Estritamente 1 Folha A4)
- Formatação ultra compacta com quebra de página rigorosa.
- **Removidas as informações de taxa/cálculo de hora extra**, exibindo apenas o espelho com entradas, saídas, desconto/almoço, total de horas apuradas, subtotal, vales e o valor líquido a receber com a assinatura.
- **Não vaza para a segunda folha**.

### 5. 📋 Folha Geral de Pagamento sem a Coluna de Visto
- A coluna de visto foi removida da folha de pagamento, deixando a tabela mais limpa, legível e com foco nos valores líquidos e chaves PIX.
