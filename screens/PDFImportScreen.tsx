
import React, { useState, useContext, useRef, useEffect } from 'react';
import { ScreenName, Transaction, Account, SubAccount, Currency, Holding } from '../types';
import { TransactionContext } from '../TransactionContext';
import * as pdfjsLib from 'pdfjs-dist';

interface Props {
    onBack: () => void;
    onNavigate: (screen: ScreenName) => void;
}

type ImportStep = 'UPLOAD' | 'ANALYZING' | 'RESOLVE_ACCOUNT' | 'REVIEW' | 'SUCCESS';

interface ParsedResult {
    transactions: Transaction[];
    balance: number | null; // This represents CASH balance
    portfolioValue?: number | null; // This represents Total Net Liquidation
    bankName: string;
    maxDate: string;
    accountNumber?: string;
    subAccounts?: SubAccount[];
    detectedCurrency?: Currency;
    extractedHoldings?: Holding[];
}

interface AnalysisResult {
    category: string;
    type: 'income' | 'expense' | 'transfer' | 'investment';
    titleSuffix?: string; // e.g. " (MSI)"
}

const MONTH_MAP: Record<string, string> = {
    'ENE': '01', 'FEB': '02', 'MAR': '03', 'ABR': '04', 'MAY': '05', 'JUN': '06',
    'JUL': '07', 'AGO': '08', 'SEP': '09', 'OCT': '10', 'NOV': '11', 'DIC': '12',
    'JAN': '01', 'APR': '04', 'AUG': '08', 'DEC': '12',
    'ENERO': '01', 'FEBRERO': '02', 'MARZO': '03', 'ABRIL': '04', 'MAYO': '05', 'JUNIO': '06',
    'JULIO': '07', 'AGOSTO': '08', 'SEPTIEMBRE': '09', 'OCTUBRE': '10', 'NOVIEMBRE': '11', 'DICIEMBRE': '12'
};

// --- ADVANCED CATEGORIZATION ENGINE ---
const analyzeTransaction = (description: string, amount: number, rawType?: 'income' | 'expense'): AnalysisResult => {
    const text = description.toLowerCase();
    const absAmount = Math.abs(amount);

    // 1. Detect Transfers (Internal movements)
    if (
        text.includes('entre mis cuentas') ||
        text.includes('traspaso entre cuentas') ||
        text.includes('traspaso a terceros') ||
        text.includes('pago tarjeta') ||
        text.includes('pago de tarjeta') ||
        text.includes('pago línea de crédito') ||
        text.includes('inversión') && !text.includes('rendimiento') ||
        text.includes('retiro de cajita') ||
        text.includes('depósito en cajita') ||
        text.includes('depósito en garantía') ||
        text.includes('saldo al corte') ||
        text.includes('ahorro') && !text.includes('rendimiento') ||
        text.includes('klar movimiento') // Internal movement between accounts
    ) {
        return { category: 'Transferencia', type: 'transfer' };
    }

    // 2. Specific Categories

    // Gasolina
    if (text.includes('gasolinera') || text.includes('pemex') || text.includes(' bp ') || text.includes('shell') || text.includes('g500') || text.includes('mobil') || text.includes('oxxo gas') || text.includes('hidrosina')) {
        return { category: 'Gasolina', type: 'expense' };
    }

    // Comida / Restaurantes
    if (text.includes('uber eats') || text.includes('rappi') || text.includes('didi food') || text.includes('starbucks') || text.includes('sbx') || text.includes('mcdonalds') || text.includes('burger king') || text.includes('dominos') || text.includes('domino\'s') || text.includes('kfc') || text.includes('crepa') || text.includes('restaurante') || text.includes('bistro') || text.includes('tacos') || text.includes('cafe') || text.includes('vips') || text.includes('sanborns') || text.includes('carnes en su jugo') || text.includes('mxrest') || text.includes('crepas')) {
        return { category: 'Comida', type: 'expense' };
    }

    // Supermercado / Tiendas / Retail
    if (text.includes('walmart') || text.includes('soriana') || text.includes('chedraui') || text.includes('costco') || text.includes('sams club') || text.includes('sams') || text.includes('oxxo') || text.includes('7 eleven') || text.includes('7-eleven') || text.includes('tienda') || text.includes('mercado pago') || text.includes('merpago') || text.includes('todomoda') || text.includes('cantia') || text.includes('kiba') || text.includes('canina') || text.includes('miscelaneos')) {
        return { category: 'Hogar', type: 'expense' };
    }

    // Transporte
    if (text.includes('uber') || text.includes('didi') || text.includes('cabify') || text.includes('beat') || text.includes('pase') || text.includes('televia') || text.includes('peaje') || text.includes('taxi') || text.includes('turistar')) {
        return { category: 'Transporte', type: 'expense' };
    }

    // Impuestos (SAT / ISR / IVA)
    if (text.includes('isr') || text.includes('iva ') || text.includes('sat ') || text.includes('tesoreria') || text.includes('impuesto')) {
        return { category: 'Impuestos', type: 'expense' };
    }

    // Nómina (Income)
    if ((text.includes('nomina') || text.includes('sueldo') || text.includes('haberes')) && amount > 0) {
        return { category: 'Nómina', type: 'income' };
    }

    // Rendimientos (Yields)
    if (text.includes('rendimiento') || text.includes('intereses') || text.includes('ganancia') || text.includes('dividendos') || text.includes('cashback')) {
        return { category: 'Rendimientos', type: 'income' };
    }

    // Suscripciones (Recurring)
    let suffix = '';
    if (text.includes('netflix') || text.includes('spotify') || text.includes('youtube') || text.includes('prime video') || text.includes('apple') || text.includes('google storage') || text.includes('cfe') || text.includes('internet') || text.includes('telcel') || text.includes('at&t') || text.includes('steam') || text.includes('microsoft') || text.includes('ppromex')) {
        suffix = ' [Recurrente]';
        return { category: 'Entretenimiento', type: 'expense', titleSuffix: suffix };
    }

    // Hoteles / Viajes
    if (text.includes('hotel') || text.includes('hilton') || text.includes('campestre inn') || text.includes('kavia') || text.includes('airbnb') || text.includes('vuelo') || text.includes('aerolinea')) {
        return { category: 'Viajes', type: 'expense' };
    }

    // Salud
    if (text.includes('farmacia') || text.includes('doctor') || text.includes('hospital') || text.includes('medico') || text.includes('benavides') || text.includes('guadalajara') || text.includes('similares')) {
        return { category: 'Salud', type: 'expense' };
    }

    // 3. Detect MSI / Installments
    // Matches: "01 de 12", "Parcialidad 1", "MSI"
    if (text.match(/\d{1,2}\s?de\s?\d{1,2}/) || text.includes('meses sin intereses') || text.includes('msi') || text.includes('parcialidad')) {
        return { category: 'Compras', type: 'expense', titleSuffix: ' [MSI]' };
    }

    // Default Fallback
    // If rawType was provided (e.g. from column detection), prioritize it.
    let finalType: any = rawType || (amount > 0 ? 'income' : 'expense');

    // Safety check for obvious transfers that might have slipped
    if (text.includes('traspaso')) finalType = 'transfer';

    return {
        category: finalType === 'income' ? 'Ingreso' : 'Otros',
        type: finalType
    };
};


export const PDFImportScreen: React.FC<Props> = ({ onBack, onNavigate }) => {
    const { addTransaction, addAccount, updateAccount, accounts, transactions } = useContext(TransactionContext);

    // State Flow
    const [step, setStep] = useState<ImportStep>('UPLOAD');
    const [files, setFiles] = useState<File[]>([]);

    // Analysis Data
    const [extractedTransactions, setExtractedTransactions] = useState<Transaction[]>([]);
    const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
    const [extractedHoldings, setExtractedHoldings] = useState<Holding[]>([]);

    const [netChange, setNetChange] = useState(0);
    const [detectedCashBalance, setDetectedCashBalance] = useState<number | null>(null);
    const [detectedTotalValue, setDetectedTotalValue] = useState<number | null>(null);

    const [detectedBankName, setDetectedBankName] = useState<string>('Banco');
    const [detectedCurrency, setDetectedCurrency] = useState<Currency>('MXN');
    const [latestDateInPDF, setLatestDateInPDF] = useState<string>('');
    const [errorMsg, setErrorMsg] = useState<string>('');
    const [detectedSubAccounts, setDetectedSubAccounts] = useState<SubAccount[]>([]);

    // Account Resolution State
    const [targetMode, setTargetMode] = useState<'NEW' | 'EXISTING'>('NEW');
    const [selectedAccountId, setSelectedAccountId] = useState<string>('');
    const [newAccountName, setNewAccountName] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const pdfJs = (pdfjsLib as any).default ?? pdfjsLib;
        if (pdfJs && pdfJs.GlobalWorkerOptions) {
            pdfJs.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        }
    }, []);

    useEffect(() => {
        if (step === 'REVIEW' || step === 'RESOLVE_ACCOUNT') {
            recalculateImportData();
        }
    }, [step, selectedAccountId, targetMode, extractedTransactions]);

    const recalculateImportData = () => {
        let txsToImport = [...extractedTransactions];

        // If adding to EXISTING account, filter out transactions that match what we already have in the DB
        if (targetMode === 'EXISTING' && selectedAccountId) {
            const existingTxs = transactions.filter(t => t.accountId === selectedAccountId);

            txsToImport = extractedTransactions.filter(newTx => {
                // Duplicate Check: Same Date, Same Amount (approx), Same Title
                const isDuplicate = existingTxs.some(existing =>
                    existing.date === newTx.date &&
                    Math.abs(existing.amount - newTx.amount) < 0.01 &&
                    existing.title.trim().toLowerCase() === newTx.title.trim().toLowerCase()
                );
                return !isDuplicate;
            });
        }

        setFilteredTransactions(txsToImport);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFiles = Array.from(e.target.files) as File[];
            setFiles(selectedFiles);
            setErrorMsg('');
            handleAnalyze(selectedFiles);
        }
    };

    const handleAnalyze = async (filesToProcess: File[]) => {
        setStep('ANALYZING');
        try {
            // Use a Map to deduplicate transactions across multiple files based on a composite key
            const uniqueTransactionsMap = new Map<string, Transaction>();

            let maxDateGlobal = '1970-01-01';
            let cashBalanceGlobal: number | null = null;
            let totalValueGlobal: number | null = null;
            let bankNameGlobal = 'Banco';
            let detectedAccountNumber = '';
            let subAccountsGlobal: SubAccount[] = [];
            let currencyGlobal: Currency = 'MXN';
            let holdingsGlobal: Holding[] = [];

            // Sort files by name to likely process roughly in order, but date check handles logic
            const sortedFiles = [...filesToProcess].sort((a, b) => a.name.localeCompare(b.name));

            for (const file of sortedFiles) {
                let result: ParsedResult;
                if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
                    result = await processPDFFile(file);
                } else {
                    continue;
                }

                // Deduplicate transactions
                result.transactions.forEach(tx => {
                    // Composite key: Date + Amount + Title + Type + Symbol (if inv)
                    // This prevents adding the same transaction twice if it appears in two overlapping PDF statements
                    const key = `${tx.date}|${tx.amount.toFixed(2)}|${tx.title.trim()}|${tx.type}|${tx.symbol || ''}`;
                    if (!uniqueTransactionsMap.has(key)) {
                        uniqueTransactionsMap.set(key, tx);
                    }
                });

                // Only update globals if this file is newer or equal to current max found
                if (new Date(result.maxDate) >= new Date(maxDateGlobal)) {
                    maxDateGlobal = result.maxDate;

                    if (result.balance !== null) {
                        cashBalanceGlobal = result.balance;
                    }
                    if (result.portfolioValue) {
                        totalValueGlobal = result.portfolioValue;
                    }

                    if (result.subAccounts && result.subAccounts.length > 0) {
                        subAccountsGlobal = result.subAccounts;
                    }
                    // Prefer latest holdings snapshot
                    if (result.extractedHoldings && result.extractedHoldings.length > 0) {
                        holdingsGlobal = result.extractedHoldings;
                    }
                }

                if (result.bankName !== 'Banco Desconocido') {
                    bankNameGlobal = result.bankName;
                }
                if (result.accountNumber) {
                    detectedAccountNumber = result.accountNumber;
                }
                if (result.detectedCurrency) {
                    currencyGlobal = result.detectedCurrency;
                }
            }

            const allTransactions = Array.from(uniqueTransactionsMap.values());

            // If fallback generic parser worked, we might have transactions but no balance, or vice versa.
            // Adjust check to be more permissive if we at least found *something* relevant.
            const hasData = allTransactions.length > 0 || cashBalanceGlobal !== null || totalValueGlobal !== null || holdingsGlobal.length > 0;

            if (!hasData) {
                throw new Error("No se encontraron movimientos ni balances válidos.");
            }

            allTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            const calculatedNetChange = allTransactions.reduce((acc, tx) => {
                if (tx.type === 'income') return acc + tx.amount;
                if (tx.type === 'expense') return acc - tx.amount;
                // Investment buy/sell logic affects cash
                if (tx.type === 'investment') {
                    if ((tx.quantity || 0) > 0) return acc - tx.amount; // Buy reduces cash
                    return acc + tx.amount; // Sell increases cash
                }
                return acc;
            }, 0);

            setExtractedTransactions(allTransactions);
            setFilteredTransactions(allTransactions);
            setLatestDateInPDF(maxDateGlobal);
            setDetectedCashBalance(cashBalanceGlobal);
            setDetectedTotalValue(totalValueGlobal);
            setDetectedBankName(bankNameGlobal);
            setDetectedSubAccounts(subAccountsGlobal);
            setDetectedCurrency(currencyGlobal);
            setExtractedHoldings(holdingsGlobal);
            setNetChange(calculatedNetChange);

            const matchedAccount = accounts.find(acc =>
                acc.name.toLowerCase().includes(bankNameGlobal.toLowerCase()) ||
                (acc.bankName && acc.bankName.toLowerCase() === bankNameGlobal.toLowerCase())
            );

            if (matchedAccount) {
                setTargetMode('EXISTING');
                setSelectedAccountId(matchedAccount.id);
            } else {
                setTargetMode('NEW');
                const suffix = detectedAccountNumber ? ` ${detectedAccountNumber.slice(-4)}` : '';
                const defaultName = bankNameGlobal === 'GBM' && currencyGlobal === 'USD' ? 'GBM Trading (USA)' : `${bankNameGlobal}${suffix}`;
                setNewAccountName(defaultName);
            }

            setStep('RESOLVE_ACCOUNT');

        } catch (err: any) {
            console.error("Error analyzing files:", err);
            let msg = "Error al procesar los archivos.";
            if (err?.message) msg = err.message;
            setErrorMsg(msg);
            setStep('UPLOAD');
        }
    };

    const processPDFFile = async (file: File): Promise<ParsedResult> => {
        const arrayBuffer = await file.arrayBuffer();
        const pdfJs = (pdfjsLib as any).default ?? pdfjsLib;
        const loadingTask = pdfJs.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const items = textContent.items as any[];

            // Improved sorting for multi-column layouts
            items.sort((a, b) => {
                const yDiff = b.transform[5] - a.transform[5];
                if (Math.abs(yDiff) > 5) return yDiff;
                return a.transform[4] - b.transform[4];
            });

            let currentY = -99999;
            let lineStr = "";
            const lines: string[] = [];

            items.forEach((item) => {
                if (Math.abs(item.transform[5] - currentY) > 5) {
                    if (lineStr) lines.push(lineStr);
                    lineStr = item.str;
                    currentY = item.transform[5];
                } else {
                    lineStr += " " + item.str;
                }
            });
            if (lineStr) lines.push(lineStr);

            fullText += lines.join('\n') + '\n';
        }

        if (fullText.trim().length < 50) {
            // Fallback for empty text (Scanned PDF)
            throw new Error("El PDF no contiene texto seleccionable. Puede ser una imagen escaneada.");
        }

        return extractDataFromText(fullText);
    };

    const extractDataFromText = (text: string): ParsedResult => {
        const lines = text.split(/\r\n|\n|\r/);
        let parsedTransactions: Transaction[] = [];
        let parsedHoldings: Holding[] = [];

        let cashBalance: number | null = null;
        let totalPortfolioValue: number | null = null;

        let detectedAccountNumber = '';
        const subAccounts: SubAccount[] = [];
        let detectedCurrency: Currency = 'MXN';
        let maxDate = new Date().toISOString().split('T')[0];

        // Date Extraction
        const dateRangeRegex = /[A-Za-z]+\s+\d{1,2},?\s+\d{4}\s+-\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})/;
        const dateMatch = text.match(dateRangeRegex);
        if (dateMatch) {
            const d = new Date(dateMatch[1]);
            if (!isNaN(d.getTime())) {
                maxDate = d.toISOString().split('T')[0];
            }
        }

        // Bank Detection (Enhanced)
        let detectedBank = 'Banco Desconocido';
        const upperText = text.toUpperCase();

        if (upperText.includes('NU MÉXICO') || upperText.includes('CUENTA NU')) detectedBank = 'Nubank';
        else if (upperText.includes('BBVA')) detectedBank = 'BBVA';
        else if (upperText.includes('SANTANDER')) detectedBank = 'Santander';
        else if (upperText.includes('BANORTE')) detectedBank = 'Banorte';
        else if (upperText.includes('KLAR')) detectedBank = 'Klar';
        else if (upperText.includes('OPENBANK')) detectedBank = 'Openbank';
        else if (upperText.includes('GBM') || upperText.includes('DRIVEWEALTH')) detectedBank = 'GBM';

        if (upperText.includes('DRIVEWEALTH') || upperText.includes('USD') || upperText.includes('US DOLLAR')) {
            detectedCurrency = 'USD';
        }

        let usedStrategy = 'NONE';

        // --- GBM / DriveWealth Parser Logic ---
        if (detectedBank === 'GBM' && detectedCurrency === 'USD') {
            usedStrategy = 'GBM_USD';

            lines.forEach(line => {
                // 1. Total Net Liquidation Value (The most important number for checking correctness)
                if (line.includes('Net Liquidation Value') || line.includes('Account Value') || line.includes('Total Account Value') || line.includes('Ending Account Value')) {
                    const cleanLine = line.replace(/[^\d.,\-]/g, ' ').trim();
                    const parts = cleanLine.split(/\s+/);
                    const numericParts = parts.filter(p => /^[\d,]+\.?\d*$/.test(p));
                    if (numericParts.length > 0) {
                        const lastVal = numericParts[numericParts.length - 1];
                        const val = parseFloat(lastVal.replace(/,/g, ''));
                        if (!isNaN(val)) totalPortfolioValue = val;
                    }
                }

                // 2. Cash Balance (Specifically Cash)
                if (line.includes('Cash & Cash Equivalents') || line.includes('Total Cash') || line.includes('Cash Balance')) {
                    const cleanLine = line.replace(/[^\d.,\-]/g, ' ').trim();
                    const parts = cleanLine.split(/\s+/);
                    const numericParts = parts.filter(p => /^[\d,]+\.?\d*$/.test(p));
                    if (numericParts.length > 0) {
                        const lastVal = numericParts[numericParts.length - 1];
                        const val = parseFloat(lastVal.replace(/,/g, ''));
                        if (!isNaN(val)) cashBalance = val;
                    }
                }
            });

            // 3. Parse Holdings (Equities Section)
            let isHoldingsSection = false;
            lines.forEach(line => {
                if (line.includes('Symbol') && line.includes('Quantity') && (line.includes('Description') || line.includes('Unit Cost'))) {
                    isHoldingsSection = true;
                    return;
                }
                if (line.includes('Total Equity') || line.includes('MoneyMarket') || line.includes('Fixed Income') || line.includes('Asset Allocation') || line.startsWith('Page') || line.trim() === '') {
                    if (line.trim() !== '') isHoldingsSection = false; // Only close on non-empty line match
                }

                if (isHoldingsSection) {
                    const parts = line.trim().split(/\s+/);
                    if (parts.length > 5) { // Relaxed length check
                        const lastChar = parts[parts.length - 1];
                        if (lastChar === 'M' || lastChar === 'C' || /^\d/.test(lastChar) || /^\(/.test(lastChar)) {
                            let p = [...parts];
                            if (['M', 'C'].includes(p[p.length - 1])) p.pop();

                            const parseNum = (s: string) => {
                                if (!s) return 0;
                                return parseFloat(s.replace(/[(),]/g, '')) * (s.includes('(') ? -1 : 1);
                            };
                            const isNum = (s: string) => /^[\d,.]+$/.test(s.replace(/[()]/g, ''));

                            const numbers: number[] = [];
                            while (p.length > 0 && numbers.length < 6) {
                                const token = p[p.length - 1];
                                if (isNum(token)) {
                                    numbers.unshift(parseNum(token));
                                    p.pop();
                                } else {
                                    break;
                                }
                            }

                            if (numbers.length >= 2) { // Need at least 2 nums (Qty, Value)
                                const quantity = numbers[0];
                                // If we have fewer columns, assumptions change, but standard DW has 6 numeric cols.
                                // If we have full 6 cols: Qty, UnitCost, TotalCost, MktPrice, MktValue, Gain

                                const marketValue = numbers.length >= 5 ? numbers[4] : (numbers.length >= 2 ? numbers[numbers.length - 1] : 0);
                                const marketPrice = numbers.length >= 4 ? numbers[3] : (quantity > 0 ? marketValue / quantity : 0);
                                const unitCost = numbers.length >= 2 ? numbers[1] : 0;

                                const symbol = p.pop() || 'UNKNOWN';
                                const description = p.join(' ');

                                if (symbol !== 'DWBDS' && !description.toLowerCase().includes('sweep') && !symbol.includes('TOTAL')) {
                                    if (!parsedHoldings.find(h => h.symbol === symbol)) {
                                        parsedHoldings.push({
                                            symbol: symbol,
                                            name: description || symbol,
                                            quantity: quantity,
                                            averageCost: unitCost,
                                            currentPrice: marketPrice > 0 ? marketPrice : (quantity > 0 ? marketValue / quantity : 0)
                                        });
                                    }
                                }
                            }
                        }
                    }
                }
            });

            // 4. Parse Transactions
            lines.forEach(line => {
                const cleanLine = line.trim();
                // Check Date format MM/DD/YYYY (standard DriveWealth)
                if (/^\d{2}\/\d{2}\/\d{4}/.test(cleanLine)) {
                    const parts = cleanLine.split(/\s+/);
                    if (parts.length < 5) return;

                    const dateStr = parts[0];
                    const amountStr = parts[parts.length - 1];
                    const priceStr = parts[parts.length - 2];
                    const qtyStr = parts[parts.length - 3];

                    let amount = parseFloat(amountStr.replace(/[(),]/g, ''));
                    if (amountStr.includes('(')) amount = -amount;

                    if (isNaN(amount)) return;

                    const [m, d, y] = dateStr.split('/');
                    const stdDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;

                    let activity = parts[3];
                    let description = parts.slice(4, parts.length - 3).join(' ');

                    let type: 'income' | 'expense' | 'investment' = 'expense';
                    let category = 'Otros';

                    let symbol = '';
                    if (activity === 'BUY' || activity === 'SELL' || activity.startsWith('DIV')) {
                        const dashSplit = description.split('-');
                        if (dashSplit.length > 0) symbol = dashSplit[0].trim();
                        else symbol = description.split(' ')[0];
                    }

                    if (activity === 'BUY') { type = 'investment'; category = 'Inversiones'; }
                    else if (activity === 'SELL') { type = 'investment'; category = 'Inversiones'; }
                    else if (activity === 'DEP' || activity === 'CDEP') { type = 'income'; category = 'Depósito'; }
                    else if (activity.startsWith('DIV')) { type = 'income'; category = 'Dividendos'; }
                    else if (activity === 'WITH') { type = 'expense'; category = 'Retiro'; }

                    const lowerDesc = description.toLowerCase();
                    if (!lowerDesc.includes('sweep') && !description.includes('DWBDS') && Math.abs(amount) > 0.001) {
                        parsedTransactions.push({
                            id: `gbm-${stdDate}-${Math.random()}`,
                            title: description || 'Movimiento',
                            amount: Math.abs(amount),
                            date: stdDate,
                            category,
                            type: type as any,
                            icon: type === 'investment' ? 'candlestick_chart' : 'payments',
                            accountId: 'temp',
                            symbol: symbol,
                            quantity: parseFloat(qtyStr.replace(/,/g, '')) || 0,
                            pricePerShare: parseFloat(priceStr.replace(/,/g, '')) || 0,
                            fromImport: true
                        });
                    }
                }
            });
        } else if (detectedBank === 'Nubank') {
            usedStrategy = 'NUBANK';

            // Nubank Date Regex: DD MMM YYYY (e.g., 24 ENE 2025)
            const nuDateRegex = /^(\d{1,2})\s+(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC)\s+(\d{4})/i;

            lines.forEach(line => {
                const cleanLine = line.trim();
                const dateMatch = cleanLine.match(nuDateRegex);

                if (dateMatch) {
                    // Found a transaction line. Format: DATE ... DESCRIPTION ... AMOUNT
                    // Extract Amount from end
                    const amountMatch = cleanLine.match(/([+\-]?)(\$)?\s?([\d,]+\.\d{2})$/);

                    if (amountMatch) {
                        const day = dateMatch[1].padStart(2, '0');
                        const monthStr = dateMatch[2].toUpperCase();
                        const year = dateMatch[3];
                        const month = MONTH_MAP[monthStr] || '01';

                        const dateIso = `${year}-${month}-${day}`;

                        // Parse Amount
                        const sign = amountMatch[1] === '-' ? -1 : 1;
                        const valStr = amountMatch[3].replace(/,/g, '');
                        const amount = parseFloat(valStr) * sign;

                        // Description: Everything between Date and Amount
                        const amountIndex = cleanLine.lastIndexOf(amountMatch[0]);
                        const dateEndIndex = dateMatch[0].length;

                        let description = cleanLine.substring(dateEndIndex, amountIndex).trim();

                        // Cleanup description common artifacts (names, etc.)
                        description = description.replace(/Carlos Geovanni Andrade Valverde/gi, '').trim();

                        // ANALYZE CATEGORY AND TYPE
                        const analysis = analyzeTransaction(description, amount);

                        parsedTransactions.push({
                            id: `nu-${dateIso}-${Math.random()}`,
                            title: (description || 'Movimiento Nubank') + (analysis.titleSuffix || ''),
                            amount: Math.abs(amount), // Store absolute
                            date: dateIso,
                            category: analysis.category,
                            type: analysis.type,
                            icon: analysis.type === 'income' ? 'arrow_downward' : (analysis.type === 'transfer' ? 'sync_alt' : 'arrow_upward'),
                            accountId: 'temp',
                            fromImport: true
                        });
                    }
                }

                // Attempt to catch balance if not found (looking for "Saldo al generar...")
                if (cashBalance === null && (line.includes('Saldo al generar') || line.includes('Saldo final'))) {
                    const balanceMatch = line.match(/\$\s?([\d,]+\.\d{2})/);
                    if (balanceMatch) {
                        cashBalance = parseFloat(balanceMatch[1].replace(/,/g, ''));
                    }
                }
            });
        } else if (detectedBank === 'Klar') {
            usedStrategy = 'KLAR';

            // Klar uses "DD/MM" format. Need to find year from header first.
            // Header example: "01 de septiembre - 30 de septiembre, 2025"
            let currentYear = '2025'; // Default fallback
            const headerYearMatch = text.match(/(\d{4})\s*$/m) || text.match(/,\s*(\d{4})/);
            if (headerYearMatch) {
                currentYear = headerYearMatch[1];
            }

            // Klar Regex: DD/MM (start of line)
            const klarDateRegex = /^(\d{2})\/(\d{2})/;

            lines.forEach(line => {
                const cleanLine = line.trim();
                const dateMatch = cleanLine.match(klarDateRegex);

                if (dateMatch) {
                    // Transaction Line Found
                    // Format often: DD/MM Description [Amount1] [Amount2?]
                    const moneyMatches = [...cleanLine.matchAll(/(\$[\d,]+\.\d{2})/g)];

                    if (moneyMatches.length >= 1) {
                        const day = dateMatch[1];
                        const month = dateMatch[2];
                        const dateIso = `${currentYear}-${month}-${day}`;

                        let amountVal = 0;
                        let balanceVal = 0;

                        if (moneyMatches.length >= 2) {
                            const amountStr = moneyMatches[moneyMatches.length - 2][1];
                            const balanceStr = moneyMatches[moneyMatches.length - 1][1];
                            amountVal = parseFloat(amountStr.replace(/[$,]/g, ''));
                            balanceVal = parseFloat(balanceStr.replace(/[$,]/g, ''));

                            // Klar specific: if amount has a minus sign after the dollar but before number
                            if (amountStr.includes('$-')) amountVal = -Math.abs(amountVal);
                        } else {
                            // Only 1 amount found
                            const valStr = moneyMatches[0][1];
                            amountVal = parseFloat(valStr.replace(/[$,]/g, ''));
                            if (valStr.includes('$-')) amountVal = -Math.abs(amountVal);
                        }

                        // Text Description extraction
                        const firstMoneyIndex = cleanLine.indexOf('$');
                        let description = cleanLine.substring(dateMatch[0].length, firstMoneyIndex).trim();

                        // Klar Credit specific: Positive amount = Expense (Cargo), Negative amount = Income (Abono)
                        let rawType: 'income' | 'expense' = amountVal < 0 ? 'income' : 'expense';
                        const lowerDesc = description.toLowerCase();

                        if (lowerDesc.includes('pago de línea') || lowerDesc.includes('pago linea') || lowerDesc.includes('abono') || lowerDesc.includes('depósito') || (lowerDesc.includes('transferencia') && !lowerDesc.includes('transferencia a')) || lowerDesc.includes('cashback') || lowerDesc.includes('rendimiento')) {
                            rawType = 'income';
                        }

                        // Apply Advanced Categorization
                        const analysis = analyzeTransaction(description, amountVal, rawType);

                        if (Math.abs(amountVal) > 0) {
                            parsedTransactions.push({
                                id: `klar-${dateIso}-${Math.random()}`,
                                title: (description || 'Movimiento Klar') + (analysis.titleSuffix || ''),
                                amount: Math.abs(amountVal),
                                date: dateIso,
                                category: analysis.category,
                                type: analysis.type,
                                icon: analysis.type === 'income' ? 'arrow_downward' : (analysis.type === 'transfer' ? 'sync_alt' : 'arrow_upward'),
                                accountId: 'temp',
                                fromImport: true
                            });

                            cashBalance = balanceVal;
                        }
                    }
                }

                // Support for "D [MonthName] YYYY" format found in Klar Credit statements
                const klarLongDateRegex = /^(\d{1,2})\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+(\d{4})/i;
                const longDateMatch = cleanLine.match(klarLongDateRegex);

                if (longDateMatch) {
                    const day = longDateMatch[1].padStart(2, '0');
                    const monthName = longDateMatch[2].toUpperCase();
                    const year = longDateMatch[3];
                    const month = MONTH_MAP[monthName] || '01';
                    const dateIso = `${year}-${month}-${day}`;

                    const moneyMatches = [...cleanLine.matchAll(/(-?\$[\d,]+\.\d{2})/g)];
                    if (moneyMatches.length >= 1) {
                        const amountStr = moneyMatches[0][1];
                        let amountVal = parseFloat(amountStr.replace(/[$,]/g, ''));

                        // Cleanup description: text between date and money
                        const dateEndIndex = longDateMatch[0].length;
                        const moneyIndex = cleanLine.indexOf(amountStr);
                        let description = cleanLine.substring(dateEndIndex, moneyIndex).trim();

                        // Klar Credit specific: Positive amount in list is usually an Expense, Negative (with minus) is Income
                        let rawType: 'income' | 'expense' = amountVal < 0 ? 'income' : 'expense';
                        const lowerDesc = description.toLowerCase();

                        // Override based on keywords if necessary
                        if (lowerDesc.includes('pago de línea') || lowerDesc.includes('pago linea') || lowerDesc.includes('abono')) {
                            rawType = 'income';
                        }

                        const analysis = analyzeTransaction(description, amountVal, rawType);

                        parsedTransactions.push({
                            id: `klar-credit-${dateIso}-${Math.random()}`,
                            title: (description || 'Klar Movimiento') + (analysis.titleSuffix || ''),
                            amount: Math.abs(amountVal),
                            date: dateIso,
                            category: analysis.category,
                            type: analysis.type,
                            icon: analysis.type === 'income' ? 'arrow_downward' : (analysis.type === 'transfer' ? 'sync_alt' : 'arrow_upward'),
                            accountId: 'temp',
                            fromImport: true
                        });
                    }
                }
            });
        } else if (detectedBank === 'Openbank') {
            usedStrategy = 'OPENBANK';

            // Attempt to find initial balance.
            const initialBalanceMatch = text.match(/Saldo inicial.*?\$\s?([\d,]+\.\d{2})/i);
            let currentTrackingBalance = 0;
            if (initialBalanceMatch) {
                currentTrackingBalance = parseFloat(initialBalanceMatch[1].replace(/,/g, ''));
            }

            const openbankDateRegex = /^(\d{2})\/(\d{2})\/(\d{2})/;

            lines.forEach(line => {
                const cleanLine = line.trim();
                const dateMatch = cleanLine.match(openbankDateRegex);

                if (dateMatch) {
                    // Openbank format: DD/MM/YY Desc... $ Amount $ Balance
                    const moneyMatches = [...cleanLine.matchAll(/(\$\s?[\d,]+\.\d{2})/g)];

                    if (moneyMatches.length >= 2) {
                        const amountStr = moneyMatches[moneyMatches.length - 2][1];
                        const balanceStr = moneyMatches[moneyMatches.length - 1][1];

                        const amountVal = parseFloat(amountStr.replace(/[\$\s,]/g, ''));
                        const balanceVal = parseFloat(balanceStr.replace(/[\$\s,]/g, ''));

                        const day = dateMatch[1];
                        const month = dateMatch[2];
                        const year = '20' + dateMatch[3]; // '25' -> '2025'
                        const dateIso = `${year}-${month}-${day}`;

                        let rawType: 'income' | 'expense' = 'expense';
                        const diff = balanceVal - currentTrackingBalance;

                        if (Math.abs(diff - amountVal) < 0.1) rawType = 'income';
                        else if (Math.abs(diff + amountVal) < 0.1) rawType = 'expense';
                        else if (cleanLine.toLowerCase().includes('depósito') || cleanLine.toLowerCase().includes('recibida') || cleanLine.toLowerCase().includes('abono')) rawType = 'income';

                        currentTrackingBalance = balanceVal;

                        // Description cleanup
                        let description = cleanLine.substring(8).trim();
                        const firstMoneyIndex = description.indexOf('$');
                        if (firstMoneyIndex > -1) {
                            description = description.substring(0, firstMoneyIndex).trim();
                        }

                        // Apply Advanced Categorization
                        const analysis = analyzeTransaction(description, amountVal, rawType);

                        parsedTransactions.push({
                            id: `open-${dateIso}-${Math.random()}`,
                            title: (description || 'Movimiento Openbank') + (analysis.titleSuffix || ''),
                            amount: amountVal,
                            date: dateIso,
                            category: analysis.category,
                            type: analysis.type,
                            icon: analysis.type === 'income' ? 'arrow_downward' : (analysis.type === 'transfer' ? 'sync_alt' : 'arrow_upward'),
                            accountId: 'temp',
                            fromImport: true
                        });

                        cashBalance = balanceVal;
                    }
                }
            });
        }

        // --- GENERIC FALLBACK (If specific parser yielded nothing) ---
        if (parsedTransactions.length === 0 && parsedHoldings.length === 0 && cashBalance === null) {
            usedStrategy = 'GENERIC';

            // Generic Money Regex
            const moneyRegex = /([-+])?\$?\s?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2}))/g;

            lines.forEach(line => {
                // Generic Date: DD/MM/YYYY or YYYY-MM-DD
                const dateMatch = line.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/) || line.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
                const moneyMatches = [...line.matchAll(moneyRegex)];

                if (moneyMatches.length > 0 && dateMatch) {
                    let txDate = maxDate;
                    if (dateMatch[1].length === 4) { // YYYY-MM-DD
                        txDate = `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[3].padStart(2, '0')}`;
                    } else { // DD-MM-YYYY
                        txDate = `${dateMatch[3]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[1].padStart(2, '0')}`;
                    }

                    const amount = parseAmount(moneyMatches[0][0]);
                    if (Math.abs(amount) !== 2023 && Math.abs(amount) !== 2024 && Math.abs(amount) !== 2025) {

                        const description = line.replace(dateMatch[0], '').replace(moneyMatches[0][0], '').trim().substring(0, 30);
                        const analysis = analyzeTransaction(description, amount);

                        parsedTransactions.push({
                            id: `gen-${Date.now()}-${Math.random()}`,
                            title: description || 'Movimiento detectado',
                            amount: Math.abs(amount),
                            date: txDate,
                            category: analysis.category,
                            type: amount > 0 ? 'income' : 'expense',
                            icon: 'sell',
                            accountId: 'temp',
                            fromImport: true
                        });
                    }
                }

                // Try to find Balance keywords if we don't have one
                if (cashBalance === null) {
                    if (line.toLowerCase().includes('saldo') || line.toLowerCase().includes('balance') || line.toLowerCase().includes('total')) {
                        const moneyMatches = [...line.matchAll(moneyRegex)];
                        if (moneyMatches.length > 0) {
                            const val = parseAmount(moneyMatches[moneyMatches.length - 1][0]);
                            if (val > 0 && val < 10000000) cashBalance = val;
                        }
                    }
                }
            });
        }

        return {
            transactions: parsedTransactions,
            balance: cashBalance,
            portfolioValue: totalPortfolioValue,
            bankName: detectedBank,
            maxDate: maxDate,
            accountNumber: detectedAccountNumber,
            subAccounts: subAccounts,
            detectedCurrency,
            extractedHoldings: parsedHoldings
        };
    };

    const parseAmount = (str: string): number => {
        const clean = str.replace(/[^0-9.-]+/g, '');
        const val = parseFloat(clean);
        return isNaN(val) ? 0 : val;
    };

    const handleResolveAccount = () => {
        if (targetMode === 'NEW' && !newAccountName) {
            alert("Nombre de cuenta requerido");
            return;
        }
        if (targetMode === 'EXISTING' && !selectedAccountId) {
            alert("Selecciona una cuenta existente");
            return;
        }
        setStep('REVIEW');
    };

    const handleImportFinal = () => {
        let finalAccountId = selectedAccountId;

        const initialBalanceToUse = detectedCashBalance !== null ? detectedCashBalance : 0;

        if (targetMode === 'NEW') {
            const newId = `acc-${Date.now()}`;

            let brandColor = 'bg-indigo-600';
            if (detectedBankName === 'GBM') brandColor = 'bg-black';
            else if (detectedBankName === 'BBVA') brandColor = 'bg-blue-800';
            else if (detectedBankName === 'Santander') brandColor = 'bg-red-600';
            else if (detectedBankName === 'Nubank') brandColor = 'bg-purple-600';

            const newAcc: Account = {
                id: newId,
                name: newAccountName,
                type: detectedBankName === 'GBM' ? 'investment' : 'bank',
                balance: initialBalanceToUse, // CASH only
                color: brandColor,
                bankName: detectedBankName,
                subAccounts: detectedSubAccounts,
                currency: detectedCurrency,
                holdings: extractedHoldings.length > 0 ? extractedHoldings : []
            };
            addAccount(newAcc);
            finalAccountId = newId;
        } else {
            if (extractedHoldings.length > 0) {
                const existingAcc = accounts.find(a => a.id === selectedAccountId);
                if (existingAcc) {
                    // Update holdings directly from snapshot
                    const updatedAcc = { ...existingAcc, holdings: extractedHoldings };
                    if (detectedCashBalance !== null) {
                        updatedAcc.balance = detectedCashBalance;
                    }
                    updateAccount(updatedAcc);
                }
            }
        }

        filteredTransactions.forEach(tx => {
            addTransaction({
                ...tx,
                accountId: finalAccountId,
                fromImport: true
            });
        });

        setStep('SUCCESS');
    };

    const renderReview = () => {
        return (
            <div className="flex-1 px-4 pt-2 overflow-hidden flex flex-col">
                <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 mb-4">
                    <div className="flex justify-between items-center mb-2">
                        <div>
                            <p className="text-xs text-text-secondary">Importando a</p>
                            <p className="font-bold text-text-main dark:text-white">{targetMode === 'NEW' ? newAccountName : accounts.find(a => a.id === selectedAccountId)?.name}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-text-secondary">Moneda</p>
                            <p className="font-bold text-text-main dark:text-white text-sm">{detectedCurrency}</p>
                        </div>
                    </div>

                    {detectedTotalValue !== null ? (
                        <div className="mt-2 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-lg">
                            <span className="text-xs text-text-secondary">Valor Total de Cuenta</span>
                            <span className="text-sm font-bold text-primary">${detectedTotalValue.toLocaleString()}</span>
                        </div>
                    ) : detectedCashBalance !== null && (
                        <div className="mt-2 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-lg">
                            <span className="text-xs text-text-secondary">Efectivo Detectado</span>
                            <span className="text-sm font-bold text-primary">${detectedCashBalance.toLocaleString()}</span>
                        </div>
                    )}

                    {extractedHoldings.length > 0 ? (
                        <div className="mt-3 p-3 rounded-lg bg-black text-white flex items-center gap-3">
                            <span className="material-symbols-outlined text-xl">candlestick_chart</span>
                            <div>
                                <p className="text-xs font-bold uppercase">Portafolio Detectado</p>
                                <p className="text-xs opacity-90">
                                    {extractedHoldings.length} posiciones (AAPL, AMZN, etc.)
                                </p>
                            </div>
                        </div>
                    ) : null}
                </div>
                <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-4">
                    {filteredTransactions.map((tx, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-white dark:bg-surface-dark rounded-xl border border-gray-100 dark:border-gray-800">
                            <div className="flex items-center gap-3">
                                <div className={`size-10 rounded-full flex items-center justify-center ${tx.type === 'investment' ? 'bg-black text-white' : tx.type === 'transfer' ? 'bg-blue-100 text-blue-600' : 'bg-gray-50 dark:bg-gray-800 text-text-secondary'}`}>
                                    <span className="material-symbols-outlined text-lg">{tx.icon}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-text-main dark:text-white truncate max-w-[150px]">{tx.title}</p>
                                    <div className="flex gap-2">
                                        <p className="text-[10px] text-text-secondary">{tx.date}</p>
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${tx.type === 'transfer' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                                            {tx.category}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <span className={`text-sm font-bold whitespace-nowrap ${tx.type === 'income' ? 'text-success' : tx.type === 'transfer' ? 'text-text-main' : 'text-text-main dark:text-white'}`}>
                                {tx.type === 'income' ? '+' : ''}${Math.abs(tx.amount).toLocaleString()} {detectedCurrency}
                            </span>
                        </div>
                    ))}
                </div>
                <div className="pt-4 pb-6">
                    <button onClick={handleImportFinal} className="w-full py-4 bg-primary text-white font-bold rounded-xl shadow-lg">
                        Confirmar Importación
                    </button>
                </div>
            </div>
        )
    };

    const renderResolveAccount = () => (
        <div className="flex-1 px-4 pt-4 overflow-y-auto animate-in slide-in-from-right-4 pb-20">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl mb-6 border border-blue-100 dark:border-blue-800 flex items-center gap-3">
                <div className="bg-white dark:bg-blue-900/40 p-2 rounded-full">
                    <span className="material-symbols-outlined text-primary text-xl">auto_awesome</span>
                </div>
                <div className="flex-1">
                    <p className="text-xs font-bold text-primary uppercase">Detectado</p>
                    <div className="flex items-center gap-2">
                        <p className="font-bold text-text-main dark:text-white text-lg">{detectedBankName}</p>
                        <span className="text-[10px] bg-black/10 dark:bg-white/10 px-1.5 rounded font-bold">{detectedCurrency}</span>
                    </div>
                </div>
            </div>

            <h3 className="text-lg font-bold text-text-main dark:text-white mb-4">¿Dónde guardamos esto?</h3>
            <div className="flex flex-col gap-4">
                <label className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer ${targetMode === 'NEW' ? 'border-primary bg-primary/5' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-surface-dark'}`}>
                    <div className="flex items-center gap-3 mb-2">
                        <div className={`size-5 rounded-full border-2 flex items-center justify-center ${targetMode === 'NEW' ? 'border-primary' : 'border-gray-300'}`}>
                            {targetMode === 'NEW' && <div className="size-2.5 rounded-full bg-primary"></div>}
                        </div>
                        <span className="font-bold text-text-main dark:text-white">Crear Nueva Cuenta</span>
                    </div>
                    <input type="radio" name="account_mode" className="hidden" checked={targetMode === 'NEW'} onChange={() => setTargetMode('NEW')} />
                    {targetMode === 'NEW' && (
                        <div className="pl-8 mt-2 animate-in fade-in">
                            <input
                                type="text"
                                value={newAccountName}
                                onChange={(e) => setNewAccountName(e.target.value)}
                                className="w-full p-3 rounded-lg bg-white dark:bg-black/20 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none text-sm font-medium"
                                placeholder="Nombre de la cuenta"
                            />
                        </div>
                    )}
                </label>

                {accounts.length > 0 && (
                    <label className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer ${targetMode === 'EXISTING' ? 'border-primary bg-primary/5' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-surface-dark'}`}>
                        <div className="flex items-center gap-3 mb-2">
                            <div className={`size-5 rounded-full border-2 flex items-center justify-center ${targetMode === 'EXISTING' ? 'border-primary' : 'border-gray-300'}`}>
                                {targetMode === 'EXISTING' && <div className="size-2.5 rounded-full bg-primary"></div>}
                            </div>
                            <span className="font-bold text-text-main dark:text-white">Agregar a Existente</span>
                        </div>
                        <input type="radio" name="account_mode" className="hidden" checked={targetMode === 'EXISTING'} onChange={() => setTargetMode('EXISTING')} />
                        {targetMode === 'EXISTING' && (
                            <div className="pl-8 mt-2 animate-in fade-in">
                                <select
                                    value={selectedAccountId}
                                    onChange={(e) => setSelectedAccountId(e.target.value)}
                                    className="w-full p-3 rounded-lg bg-white dark:bg-black/20 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none text-sm font-medium"
                                >
                                    <option value="">Selecciona cuenta...</option>
                                    {accounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name} (${acc.balance.toLocaleString()})</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </label>
                )}
            </div>

            <div className="mt-8 mb-8">
                <button onClick={handleResolveAccount} className="w-full py-4 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/30">
                    Continuar
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark h-full">
            <div className="flex items-center p-4">
                <button onClick={step === 'UPLOAD' ? onBack : () => setStep('UPLOAD')} className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                    <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">arrow_back</span>
                </button>
                <h2 className="flex-1 text-center text-lg font-bold text-text-main dark:text-white pr-10">
                    {step === 'SUCCESS' ? '' : 'Importar Estado'}
                </h2>
            </div>

            {step === 'UPLOAD' && (
                <div className="flex-1 px-4 pt-10 flex flex-col items-center animate-in fade-in">
                    <div onClick={() => fileInputRef.current?.click()} className="size-48 rounded-full bg-white dark:bg-surface-dark shadow-xl flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition-transform mb-8 relative overflow-hidden group border-4 border-gray-50 dark:border-gray-800">
                        <span className="material-symbols-outlined text-6xl text-primary mb-2">upload_file</span>
                        <p className="font-bold text-text-main dark:text-white text-sm mt-2">Subir PDF</p>
                    </div>
                    {errorMsg && (
                        <div className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300 p-4 rounded-xl mb-4 text-sm font-bold text-center">
                            {errorMsg}
                        </div>
                    )}
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf" multiple className="hidden" />
                </div>
            )}
            {step === 'ANALYZING' && (
                <div className="flex-1 flex flex-col items-center justify-center px-4">
                    <div className="size-20 rounded-full border-4 border-primary/20 border-t-primary animate-spin mb-6"></div>
                    <h3 className="text-xl font-bold text-text-main dark:text-white mb-2">Analizando...</h3>
                </div>
            )}
            {step === 'RESOLVE_ACCOUNT' && renderResolveAccount()}
            {step === 'REVIEW' && renderReview()}
            {step === 'SUCCESS' && (
                <div className="flex-1 flex flex-col items-center justify-center px-6 text-center animate-in zoom-in">
                    <div className="size-24 rounded-full bg-green-100 dark:bg-green-900/30 text-success flex items-center justify-center mb-6">
                        <span className="material-symbols-outlined text-5xl">check_circle</span>
                    </div>
                    <h2 className="text-2xl font-bold text-text-main dark:text-white mb-2">¡Importación Exitosa!</h2>
                    <div className="flex w-full gap-4 mt-8">
                        <button onClick={() => onNavigate('ACCOUNTS')} className="flex-1 py-3 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 text-text-main dark:text-white font-bold rounded-xl">
                            Ver Cuentas
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
