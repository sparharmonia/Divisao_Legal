import React, { useState, useEffect, useCallback } from 'react';
import { Partner, AppState, CalculationResult } from './types';
import ChatBot from './components/ChatBot';
import InstallPWA from './components/InstallPWA';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  Users, 
  DollarSign, 
  Calculator, 
  FileDown, 
  AlertTriangle, 
  TrendingUp, 
  Lock,
  Wallet,
  ArrowRight,
  Building2,
  Trophy,
  Calendar,
  Clock,
  ArrowDownCircle
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';

// Initial Empty State
const initialPartners: Partner[] = [
  { id: 1, name: 'José Ademir', percentage: 33.33, initialContribution: 0, monthlyDeposit: 0, desiredWithdrawal: 0 },
  { id: 2, name: 'Andre Trajano', percentage: 33.33, initialContribution: 0, monthlyDeposit: 0, desiredWithdrawal: 0 },
  { id: 3, name: 'Djair Falcão', percentage: 33.34, initialContribution: 0, monthlyDeposit: 0, desiredWithdrawal: 0 },
];

function App() {
  const [partners, setPartners] = useState<Partner[]>(initialPartners);
  // We keep this state for the calculated total, but inputs are now individual
  const [totalDesiredWithdrawal, setTotalDesiredWithdrawal] = useState<number>(0);
  
  const [headerInfo, setHeaderInfo] = useState({
    institution: '',
    itemsWon: '',
    date: new Date().toISOString().split('T')[0], // Current date YYYY-MM-DD
    time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  });
  
  const [appState, setAppState] = useState<AppState>({
    partners: initialPartners,
    totalDesiredWithdrawal: 0,
    isCalculated: false,
    surplus: 0,
    totalMonthlyFund: 0,
    initialCapitalTotal: 0,
    newCapitalTotal: 0
  });

  const [calculationResults, setCalculationResults] = useState<CalculationResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Computed Totals for Live View
  const liveTotalPercent = partners.reduce((acc, p) => acc + p.percentage, 0);
  const liveInitialCapital = partners.reduce((acc, p) => acc + p.initialContribution, 0);
  const liveMonthlyFund = partners.reduce((acc, p) => acc + p.monthlyDeposit, 0);
  const liveTotalWithdrawal = partners.reduce((acc, p) => acc + p.desiredWithdrawal, 0);

  // Helper: Format Currency
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };
  
  // Helper: Format Percent
  const formatPercent = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 2 }).format(val / 100);
  };

  // Handler: Update Partner
  const updatePartner = (id: number, field: keyof Partner, value: string | number) => {
    setPartners(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, [field]: value === '' ? 0 : Number(value) };
      }
      return p;
    }));
    setAppState(prev => ({ ...prev, isCalculated: false })); // Reset calculation on edit
  };

  // Handler: Sync Monthly Deposits (Optional helper)
  const handleSyncMonthly = (val: string) => {
    const numVal = val === '' ? 0 : Number(val);
    setPartners(prev => prev.map(p => ({ ...p, monthlyDeposit: numVal })));
    setAppState(prev => ({ ...prev, isCalculated: false }));
  };

  // Logic: Calculate
  const handleCalculate = () => {
    setErrorMsg(null);

    // Validations
    if (Math.abs(liveTotalPercent - 100) > 0.1) {
      setErrorMsg("O total das porcentagens de participação deve ser 100%.");
      return;
    }

    if (liveTotalWithdrawal > liveMonthlyFund) {
      setErrorMsg("A soma das retiradas individuais não pode ser maior que o Fundo de Retirada (Total Depósitos).");
      return;
    }

    // Logic for Unequal Withdrawals
    // 1. Find Minimum Withdrawal (Base)
    const withdrawals = partners.map(p => p.desiredWithdrawal);
    const minWithdrawal = Math.min(...withdrawals);
    
    // 2. Calculate Pot Available for Growth if everyone took minWithdrawal
    const partnerCount = partners.length;
    const baseTotalWithdrawal = minWithdrawal * partnerCount;
    const potentialSurplus = liveMonthlyFund - baseTotalWithdrawal;
    const fairGrowthShare = potentialSurplus / partnerCount; // Assuming equal split of surplus growth
    
    // Calculate final totals first to enable percentage calculation
    const totalSurplus = liveMonthlyFund - liveTotalWithdrawal;
    const calculatedNewCapitalTotal = liveInitialCapital + totalSurplus;

    const results: CalculationResult[] = partners.map(p => {
      const excess = p.desiredWithdrawal - minWithdrawal;
      const netChange = fairGrowthShare - excess;
      const individualNew = p.initialContribution + netChange;
      
      const excessPct = p.initialContribution > 0 ? (excess / p.initialContribution) * 100 : 0;
      const newCapitalPct = calculatedNewCapitalTotal > 0 ? (individualNew / calculatedNewCapitalTotal) * 100 : 0;

      return {
        partnerId: p.id,
        withdrawalAmount: p.desiredWithdrawal,
        excessWithdrawal: excess,
        excessPercentage: excessPct,
        growthShare: fairGrowthShare,
        netCapitalChange: netChange,
        individualNewCapital: individualNew,
        newCapitalPercentage: newCapitalPct,
        surplusShare: fairGrowthShare // For display compatibility
      };
    });

    setCalculationResults(results);
    setTotalDesiredWithdrawal(liveTotalWithdrawal);
    setAppState({
      partners,
      totalDesiredWithdrawal: liveTotalWithdrawal,
      isCalculated: true,
      surplus: totalSurplus,
      totalMonthlyFund: liveMonthlyFund,
      initialCapitalTotal: liveInitialCapital,
      newCapitalTotal: calculatedNewCapitalTotal
    });
  };

  // Logic: PDF Generation
  const generatePDF = () => {
    if (!appState.isCalculated) return;

    const doc = new jsPDF();
    
    // Header Bar
    doc.setFillColor(16, 185, 129); // Emerald 500
    doc.rect(0, 0, 210, 25, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text('DIVISÃO LEGAL 2.2 - Relatório de Fechamento', 14, 16);

    let yPos = 35;

    // Header Info Section
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(249, 250, 251); 
    doc.rect(14, yPos, 182, 25, 'FD');

    doc.setFont("helvetica", "bold");
    doc.text('Instituição:', 18, yPos + 8);
    doc.setFont("helvetica", "normal");
    doc.text(headerInfo.institution || 'N/A', 40, yPos + 8);

    doc.setFont("helvetica", "bold");
    doc.text('Data:', 140, yPos + 8);
    doc.setFont("helvetica", "normal");
    const dateParts = headerInfo.date.split('-');
    const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : headerInfo.date;
    doc.text(formattedDate, 152, yPos + 8);

    doc.setFont("helvetica", "bold");
    doc.text('Itens Ganho:', 18, yPos + 18);
    doc.setFont("helvetica", "normal");
    doc.text(headerInfo.itemsWon || 'N/A', 43, yPos + 18);

    doc.setFont("helvetica", "bold");
    doc.text('Horário:', 140, yPos + 18);
    doc.setFont("helvetica", "normal");
    doc.text(headerInfo.time, 156, yPos + 18);

    yPos += 35;
    
    // Config Section
    doc.setFontSize(14);
    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.text('1. Configuração Inicial', 14, yPos);
    yPos += 5;

    const configData = partners.map(p => [
      p.name,
      `${p.percentage}%`,
      formatBRL(p.initialContribution)
    ]);
    
    autoTable(doc, {
      startY: yPos,
      head: [['Sócio', 'Participação (%)', 'Aporte Inicial']],
      body: [
        ...configData,
        ['TOTAL', '100%', formatBRL(liveInitialCapital)]
      ],
      theme: 'grid',
      headStyles: { fillColor: [31, 41, 55] },
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 15;

    // Movement Section
    doc.text('2. Movimentação e Resultados', 14, yPos);
    yPos += 5;

    const resultData = partners.map((p, idx) => {
      const res = calculationResults[idx];
      return [
        p.name,
        formatBRL(p.monthlyDeposit),
        formatBRL(res.withdrawalAmount),
        res.excessWithdrawal > 0 ? `-${formatBRL(res.excessWithdrawal)} (${formatPercent(res.excessPercentage)})` : '-',
        `${formatBRL(res.individualNewCapital)} (${formatPercent(res.newCapitalPercentage)})`
      ];
    });

    autoTable(doc, {
      startY: yPos,
      head: [['Sócio', 'Depósito Mensal', 'Retirada', 'Desconto (Excesso)', 'Novo Capital Individual']],
      body: [
        ...resultData,
        ['TOTAIS', formatBRL(liveMonthlyFund), formatBRL(appState.totalDesiredWithdrawal), '', formatBRL(appState.newCapitalTotal)]
      ],
      theme: 'grid',
      headStyles: { fillColor: [31, 41, 55] },
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 15;

    // Final Box Section
    doc.setFillColor(240, 253, 244);
    doc.rect(14, yPos, 182, 35, 'F');
    doc.setDrawColor(22, 163, 74);
    doc.rect(14, yPos, 182, 35, 'S');
    
    doc.setTextColor(22, 163, 74);
    doc.setFontSize(11);
    doc.text('STATUS DO CAPITAL', 20, yPos + 10);
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text(`Retiradas excedentes foram descontadas do crescimento individual de cada sócio.`, 20, yPos + 20);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Novo Capital Total da Sociedade: ${formatBRL(appState.newCapitalTotal)}`, 20, yPos + 30);

    doc.save('divisao-legal-report.pdf');
  };

  const COLORS = ['#34d399', '#60a5fa', '#f472b6'];

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 pb-24">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg">
              <Calculator className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">DIVISÃO LEGAL <span className="text-emerald-500">2.2</span></h1>
              <p className="text-xs text-gray-400">Sistema de Gestão Societária Inteligente</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-4 text-sm text-gray-400">
             <div className="flex items-center gap-2">
               <Lock className="w-4 h-4" />
               <span>Caixa Intocável</span>
             </div>
             <div className="flex items-center gap-2">
               <TrendingUp className="w-4 h-4" />
               <span>Crescimento Automático</span>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        
        {/* Intro Text */}
        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700 text-sm text-gray-300">
          Preencha todos os campos abaixo para processar a divisão de retirada do mês. O sistema calcula automaticamente a distribuição baseada nas cotas e preserva o capital inicial.
        </div>

        {/* NEW HEADER INFO SECTION */}
        <section className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl">
          <h2 className="text-emerald-400 text-sm font-semibold uppercase tracking-wide mb-4 flex items-center gap-2">
             <Building2 className="w-4 h-4" /> Informações do Processo
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             <div className="relative">
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Nome da Instituição
                </label>
                <input 
                   type="text" 
                   value={headerInfo.institution}
                   onChange={(e) => setHeaderInfo({...headerInfo, institution: e.target.value})}
                   placeholder="Ex: Prefeitura Municipal..."
                   className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
             </div>
             <div className="relative">
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Trophy className="w-3 h-3" /> Itens Ganho
                </label>
                <input 
                   type="text" 
                   value={headerInfo.itemsWon}
                   onChange={(e) => setHeaderInfo({...headerInfo, itemsWon: e.target.value})}
                   placeholder="Ex: Lote 1, Item 3..."
                   className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
             </div>
             <div className="relative">
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data
                </label>
                <input 
                   type="date" 
                   value={headerInfo.date}
                   onChange={(e) => setHeaderInfo({...headerInfo, date: e.target.value})}
                   className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none [color-scheme:dark]"
                />
             </div>
             <div className="relative">
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Horário
                </label>
                <input 
                   type="time" 
                   value={headerInfo.time}
                   onChange={(e) => setHeaderInfo({...headerInfo, time: e.target.value})}
                   className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none [color-scheme:dark]"
                />
             </div>
          </div>
        </section>

        {/* Section 1: Initial Configuration */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Users className="w-5 h-5" />
            <h2 className="text-lg font-semibold">1. Configuração Inicial da Sociedade (Caixa Fixo)</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl">
            {partners.map((partner) => (
              <div key={partner.id} className="space-y-3">
                <div className="font-medium text-emerald-500 border-b border-gray-700 pb-1 mb-2">{partner.name}</div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Participação (%)</label>
                  <input 
                    type="number" 
                    value={partner.percentage}
                    onChange={(e) => updatePartner(partner.id, 'percentage', e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Aporte Inicial (R$)</label>
                  <input 
                    type="number" 
                    value={partner.initialContribution}
                    onChange={(e) => updatePartner(partner.id, 'initialContribution', e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  />
                </div>
              </div>
            ))}

            {/* Verification Column */}
            <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-700 flex flex-col justify-center space-y-4">
              <div>
                <span className="text-xs text-gray-400 block">Total Participação</span>
                <span className={`text-xl font-bold ${liveTotalPercent === 100 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {liveTotalPercent.toFixed(2)}%
                </span>
                {Math.abs(liveTotalPercent - 100) > 0.1 && <span className="text-[10px] text-red-400 block">Deve ser 100%</span>}
              </div>
              <div>
                <span className="text-xs text-gray-400 block">Total Caixa Inicial</span>
                <div className="flex flex-col">
                  <span className="text-xl font-bold text-white">{formatBRL(liveInitialCapital)}</span>
                  {appState.isCalculated && (
                    <div className="mt-1 p-1 bg-emerald-900/40 border border-emerald-500/30 rounded flex items-center gap-1 text-[10px] text-emerald-300">
                      <span>+ {formatBRL(appState.surplus)}</span>
                      <ArrowRight className="w-3 h-3" />
                      <span className="font-bold">{formatBRL(appState.newCapitalTotal)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Monthly Movement */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <DollarSign className="w-5 h-5" />
            <h2 className="text-lg font-semibold">2. Movimentação do Mês</h2>
          </div>

          <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {partners.map((partner) => (
                <div key={partner.id} className="bg-gray-900/30 p-4 rounded-xl border border-gray-700 space-y-4">
                  <div className="font-medium text-emerald-500 border-b border-gray-700 pb-1">{partner.name}</div>
                  
                  {/* Monthly Deposit */}
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Depósito Mensal</label>
                    <input 
                      type="number" 
                      value={partner.monthlyDeposit}
                      onChange={(e) => updatePartner(partner.id, 'monthlyDeposit', e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>

                  {/* Desired Withdrawal (Individual) */}
                  <div>
                    <label className="block text-xs text-gray-400 mb-1 text-emerald-300">Retirada Desejada</label>
                    <input 
                      type="number" 
                      value={partner.desiredWithdrawal}
                      onChange={(e) => updatePartner(partner.id, 'desiredWithdrawal', e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-gray-900 border border-emerald-500/50 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none bg-emerald-900/10"
                    />
                  </div>
                </div>
              ))}
              
              <div className="flex flex-col justify-center space-y-4 bg-gray-900/50 p-4 rounded-xl">
                 <button 
                  onClick={() => handleSyncMonthly(partners[0].monthlyDeposit.toString())}
                  className="text-xs text-emerald-500 hover:text-emerald-400 underline text-left"
                 >
                   Sincronizar Depósitos ({partners[0].name})
                 </button>
                 
                 <div className="space-y-2">
                   <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Total Depósitos:</span>
                      <span className="font-bold text-white">{formatBRL(liveMonthlyFund)}</span>
                   </div>
                   <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Total Retiradas:</span>
                      <span className="font-bold text-emerald-400">{formatBRL(liveTotalWithdrawal)}</span>
                   </div>
                   <div className="pt-2 border-t border-gray-700 flex justify-between items-center text-sm">
                      <span className="text-blue-400">Sobra Prevista:</span>
                      <span className="font-bold text-blue-400">{formatBRL(liveMonthlyFund - liveTotalWithdrawal)}</span>
                   </div>
                 </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-3 flex items-center gap-2 text-red-400 text-sm bg-red-900/20 p-3 rounded-lg">
                <AlertTriangle className="w-4 h-4" />
                {errorMsg}
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Action */}
        <div className="flex justify-center pt-2">
          <button 
            onClick={handleCalculate}
            className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-emerald-600 rounded-full hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600 focus:ring-offset-gray-900 w-full md:w-auto"
          >
            <span className="absolute inset-0 w-full h-full -mt-1 rounded-lg opacity-30 bg-gradient-to-b from-transparent via-transparent to-black"></span>
            <span className="relative flex items-center gap-2 text-lg">
               CALCULAR DIVISÃO <Calculator className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </span>
          </button>
        </div>

        {/* Results Section */}
        {appState.isCalculated && (
          <section className="space-y-6 animate-fade-in-up">
            <div className="flex items-center gap-2 text-emerald-400 mb-2">
              <TrendingUp className="w-5 h-5" />
              <h2 className="text-lg font-semibold">3. Resultado Automático</h2>
            </div>

            <div className="bg-gray-800 rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-3">
                
                {/* Table Logic */}
                <div className="lg:col-span-2 p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-700 text-gray-400 text-sm uppercase tracking-wider">
                          <th className="py-3 px-2">Detalhe</th>
                          {partners.map(p => <th key={p.id} className="py-3 px-2 text-right">{p.name}</th>)}
                          <th className="py-3 px-2 text-right text-emerald-500">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700 text-sm">
                        <tr>
                          <td className="py-4 px-2 font-medium text-gray-300">Total do Mês (Depósito)</td>
                          {partners.map(p => (
                            <td key={p.id} className="py-4 px-2 text-right font-mono text-gray-400">{formatBRL(p.monthlyDeposit)}</td>
                          ))}
                          <td className="py-4 px-2 text-right font-mono font-bold text-emerald-400">{formatBRL(liveMonthlyFund)}</td>
                        </tr>
                        <tr className="bg-emerald-900/10">
                          <td className="py-4 px-2 font-medium text-emerald-300">Retirada Individual</td>
                          {calculationResults.map(r => (
                            <td key={r.partnerId} className="py-4 px-2 text-right font-mono font-bold text-emerald-300">
                              {formatBRL(r.withdrawalAmount)}
                            </td>
                          ))}
                          <td className="py-4 px-2 text-right font-mono font-bold text-emerald-400">{formatBRL(appState.totalDesiredWithdrawal)}</td>
                        </tr>
                        <tr>
                          <td className="py-4 px-2 font-medium text-red-400 flex items-center gap-1">
                             <ArrowDownCircle className="w-3 h-3" /> Desconto (Excesso)
                             <span className="text-[10px] text-gray-500 ml-1 hidden xl:inline">(Abate no Capital)</span>
                          </td>
                          {calculationResults.map(r => (
                            <td key={r.partnerId} className="py-4 px-2 text-right font-mono text-red-400">
                              {r.excessWithdrawal > 0 ? (
                                <div className="flex flex-col items-end">
                                  <span>-{formatBRL(r.excessWithdrawal)}</span>
                                  <span className="text-[10px] opacity-75">({formatPercent(r.excessPercentage)})</span>
                                </div>
                              ) : '-'}
                            </td>
                          ))}
                          <td className="py-4 px-2 text-right font-mono font-bold text-gray-500">-</td>
                        </tr>
                        <tr className="bg-gray-700/30">
                          <td className="py-4 px-2 font-medium text-white border-t border-gray-600">
                            Novo Capital Individual
                          </td>
                          {calculationResults.map(r => (
                            <td key={r.partnerId} className="py-4 px-2 text-right font-mono font-bold text-white border-t border-gray-600">
                               <div className="flex flex-col items-end">
                                  <span>{formatBRL(r.individualNewCapital)}</span>
                                  <span className="text-[10px] text-emerald-400">({formatPercent(r.newCapitalPercentage)})</span>
                               </div>
                            </td>
                          ))}
                          <td className="py-4 px-2 text-right font-mono font-bold text-emerald-400 border-t border-gray-600">{formatBRL(appState.newCapitalTotal)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-xl flex items-start gap-3">
                    <Wallet className="w-6 h-6 text-emerald-500 mt-1 shrink-0" />
                    <div>
                      <h4 className="font-bold text-emerald-400">Destinação do Excedente e Atualização</h4>
                      <p className="text-sm text-gray-300 mt-1">
                        O excedente global foi adicionado. Retiradas individuais acima do mínimo ({formatBRL(calculationResults.length ? Math.min(...appState.partners.map(p => p.desiredWithdrawal)) : 0)}) 
                        foram descontadas do crescimento individual de cada sócio.
                      </p>
                      <div className="mt-2 text-sm flex items-center gap-2">
                         Novo Caixa Total: <span className="font-mono text-emerald-300 font-bold text-lg">{formatBRL(appState.newCapitalTotal)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chart Visualization */}
                <div className="bg-gray-900/50 p-6 border-l border-gray-700 flex flex-col items-center justify-center relative">
                   <h3 className="text-sm font-medium text-gray-400 mb-4 text-center w-full">Distribuição do Fundo Mensal</h3>
                   <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Retirada', value: appState.totalDesiredWithdrawal },
                              { name: 'Excedente (Caixa)', value: appState.surplus },
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            <Cell key="cell-0" fill="#10b981" />
                            <Cell key="cell-1" fill="#3b82f6" />
                          </Pie>
                          <RechartsTooltip 
                             contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }}
                             itemStyle={{ color: '#fff' }}
                             formatter={(value: number) => formatBRL(value)}
                          />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                   </div>
                   <div className="text-center mt-2">
                      <div className="text-2xl font-bold text-white">{formatBRL(liveMonthlyFund)}</div>
                      <div className="text-xs text-gray-500">Total Processado</div>
                   </div>
                </div>

              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={generatePDF}
                className="flex items-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium border border-gray-600"
              >
                <FileDown className="w-5 h-5" />
                Gerar Relatório PDF
              </button>
            </div>
          </section>
        )}

      </main>

      {/* PWA Install Prompt */}
      <InstallPWA />

      {/* AI Chatbot Overlay */}
      <ChatBot appState={appState} />
      
    </div>
  );
}

export default App;