import { useState, useRef, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ProposedAction {
  id: string;
  actionId: string;
  actionName: string;
  parameters: Record<string, unknown>;
  summary: string;
  riskDisplay: string;
  requiresConfirmation: boolean;
  status: 'pending' | 'confirming' | 'executing' | 'completed' | 'failed';
  result?: string;
}

interface CopilotContext {
  currentPage: string;
  currentCompanyId: string | null;
  currentWorkerId: string | null;
  currentPartnerId: string | null;
  selectedRows: string[];
}

const INITIAL_CONTEXT: CopilotContext = {
  currentPage: 'dashboard',
  currentCompanyId: null,
  currentWorkerId: null,
  currentPartnerId: null,
  selectedRows: [],
};

const SAMPLE_ACTIONS = [
  'listPendingCompanies - Listar empresas pendentes',
  'summarizeCurrentCompany - Resumir empresa atual',
  'listWorkersWithoutRole - Listar trabalhadores sem cargo',
  'listPendingAsos - Listar ASOs pendentes',
  'createWorker - Criar trabalhador',
  'createGhe - Criar GHE',
  'createRiskInventoryItem - Criar item no inventário',
  'createActionPlanItem - Criar ação no plano',
  'generatePgrDraft - Gerar rascunho PGR',
  'generatePcmsoDraft - Gerar rascunho PCMSO',
  'validateBeforeIssue - Validar antes de emitir',
];

const SAMPLE_QUERIES = [
  { query: 'mostre as empresas pendentes', action: 'listPendingCompanies', params: {} },
  { query: 'liste os trabalhadores sem cargo', action: 'listWorkersWithoutRole', params: {} },
  { query: 'liste os ASOs pendentes', action: 'listPendingAsos', params: {} },
  { query: 'resuma a empresa atual', action: 'summarizeCurrentCompany', params: {} },
];

async function parseUserQuery(query: string): Promise<ProposedAction | null> {
  const lowerQuery = query.toLowerCase();

  for (const sample of SAMPLE_QUERIES) {
    if (lowerQuery.includes(sample.query.split(' ')[0])) {
      return {
        id: crypto.randomUUID(),
        actionId: sample.action,
        actionName: sample.action,
        parameters: sample.params,
        summary: `Executar ${sample.action}`,
        riskDisplay: '🟢 Baixo',
        requiresConfirmation: false,
        status: 'pending',
      };
    }
  }

  if (lowerQuery.includes('criar') && lowerQuery.includes('trabalhador')) {
    return {
      id: crypto.randomUUID(),
      actionId: 'createWorker',
      actionName: 'createWorker',
      parameters: {
        nome: 'Novo Trabalhador',
        cpf: '00000000000',
        cargo: 'Auxiliar',
        setor: 'Administrativo',
      },
      summary: 'Criar novo trabalhador',
      riskDisplay: '🟡 Médio (precisa confirmação)',
      requiresConfirmation: true,
      status: 'confirming',
    };
  }

  if (lowerQuery.includes('gerar') && lowerQuery.includes('pgr')) {
    return {
      id: crypto.randomUUID(),
      actionId: 'generatePgrDraft',
      actionName: 'generatePgrDraft',
      parameters: {},
      summary: 'Gerar rascunho de PGR',
      riskDisplay: '🔵 Técnico (rascunho AI)',
      requiresConfirmation: true,
      status: 'confirming',
    };
  }

  if (lowerQuery.includes('gerar') && lowerQuery.includes('pcmso')) {
    return {
      id: crypto.randomUUID(),
      actionId: 'generatePcmsoDraft',
      actionName: 'generatePcmsoDraft',
      parameters: {},
      summary: 'Gerar rascunho de PCMSO',
      riskDisplay: '🔵 Técnico (rascunho AI)',
      requiresConfirmation: true,
      status: 'confirming',
    };
  }

  if (lowerQuery.includes('criar') && lowerQuery.includes('ghe')) {
    return {
      id: crypto.randomUUID(),
      actionId: 'createGhe',
      actionName: 'createGhe',
      parameters: { nome: 'Novo GHE', qtdeTrabalhadores: 1 },
      summary: 'Criar novo GHE',
      riskDisplay: '🔵 Técnico',
      requiresConfirmation: true,
      status: 'confirming',
    };
  }

  if (lowerQuery.includes('adicionar') && (lowerQuery.includes('risco') || lowerQuery.includes('risco'))) {
    return {
      id: crypto.randomUUID(),
      actionId: 'createRiskInventoryItem',
      actionName: 'createRiskInventoryItem',
      parameters: {
        gheId: '00000000-0000-0000-0000-000000000000',
        risco: 'Novo Risco',
        grupoRisco: 'Ergonômico',
        probabilidade: 2,
        severidade: 2,
      },
      summary: 'Adicionar risco ao inventário',
      riskDisplay: '🔵 Técnico (rascunho AI)',
      requiresConfirmation: true,
      status: 'confirming',
    };
  }

  return null;
}

async function executeAction(action: ProposedAction, context: CopilotContext): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (action.status === 'confirming') {
        resolve(`✅ Ação "${action.actionName}" executada com sucesso!\n\nNota: Documentos gerados por IA nascem como rascunho e precisam de validação humana antes da emissão.`);
      } else {
        resolve(`✅ Ação "${action.actionName}" executada.`);
      }
    }, 1500);
  });
}

export default function AdminCopilotPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [proposedAction, setProposedAction] = useState<ProposedAction | null>(null);
  const [context] = useState<CopilotContext>(INITIAL_CONTEXT);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const action = await parseUserQuery(input);

      if (action) {
        setProposedAction(action);

        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Entendi! ${action.summary}\n\nRisco: ${action.riskDisplay}\n\n${
            action.requiresConfirmation
              ? 'Esta ação requer confirmação antes de executar.'
              : 'Executando automaticamente...'
          }`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        const responses = [
          'Posso ajudar com:\n\n' + SAMPLE_ACTIONS.map((a) => '• ' + a).join('\n'),
          'Entendi sua solicitação. Posso executar várias ações como:\n\n• Listar empresas/trabalhadores/ASOs pendentes\n• Criar trabalhadores e cargos\n• Criar GHEs e inventário de riscos\n• Gerar rascunhos de PGR/PCMSO/LTCAT\n• Validar documentos antes da emissão\n\nDigite o que gostaria de fazer.',
        ];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];

        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: randomResponse,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar sua solicitação.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!proposedAction) return;

    setProposedAction((prev) => prev ? { ...prev, status: 'executing' } : null);

    try {
      const result = await executeAction(proposedAction, context);

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);

      setProposedAction(null);
    } catch (error) {
      setProposedAction((prev) => prev ? { ...prev, status: 'failed', result: 'Erro ao executar' } : null);
    }
  };

  const handleCancel = () => {
    setProposedAction(null);

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: 'Ação cancelada. Posso ajudar com outra coisa?',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, assistantMessage]);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 z-50"
        title="Abrir Copiloto IA"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-96 h-[500px] bg-white rounded-xl shadow-2xl flex flex-col z-50 border border-gray-200">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-xl">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span className="text-white font-semibold">Copiloto IA</span>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-white hover:bg-blue-700 p-1 rounded">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <svg className="w-12 h-12 mx-auto mb-2 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <p className="text-sm">Olá! Sou seu assistente IA.</p>
            <p className="text-xs mt-1">Posso ajudar com gestão de empresas, trabalhadores, documentos SST e muito mais.</p>
            <p className="text-xs mt-2 text-blue-500">Experimente: "mostre as empresas pendentes"</p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg p-3 ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-800'
            }`}>
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              <p className={`text-xs mt-1 ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                {msg.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg p-3">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}

        {proposedAction && proposedAction.status === 'confirming' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm font-medium text-yellow-800">Confirmação necessária</p>
            <p className="text-xs text-yellow-600 mt-1">{proposedAction.summary}</p>
            <p className="text-xs mt-2">Risco: {proposedAction.riskDisplay}</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {proposedAction && proposedAction.status === 'confirming' ? (
        <div className="p-3 border-t border-gray-200 bg-gray-50 flex gap-2">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Confirmar
          </button>
        </div>
      ) : (
        <div className="p-3 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Digite sua solicitação..."
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}