-- =====================================================
-- INSERÇÃO DE SERVIÇOS PADRÃO
-- Execute no Supabase Dashboard > SQL Editor
-- =====================================================

-- BASE (plano padrão - todos clientes)
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('BASE', 'PGR', 'Programa de Gerenciamento de Riscos', 'Inventário de riscos e plano de ação', 'NR-01', true, true, 0),
('BASE', 'PCMSO', 'Programa de Controle Médico de Saúde Ocupacional', 'Exames ocupacionais e ASOs', 'NR-07', true, true, 0),
('BASE', 'LTCAT', 'Laudo Técnico de Condições Ambientais do Trabalho', 'Laudo de insalubridade', 'NR-15', true, true, 0),
('BASE', 'PPP', 'Perfil Profissiográfico Previdenciário', 'Histórico de exposição do trabalhador', 'NR-15', true, true, 0),
('BASE', 'ESOCIAL', 'Eventos eSocial SST', 'S-2210, S-2220, S-2240', 'NR-01', true, true, 0)

ON CONFLICT DO NOTHING;

-- ERGONOMIA (NR-17) - Obrigatório para todos
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('ERGONOMIA', 'AEP', 'Avaliação Ergonômica Preliminar', 'Identificação de riscos ergonômicos e psicossociais', 'NR-17', true, false, 1500),
('ERGONOMIA', 'AET', 'Análise Ergonômica do Trabalho', 'Aprofundamento técnico (se AEP indicar)', 'NR-17', false, false, 2500)

ON CONFLICT DO NOTHING;

-- OCUPACIONAL (por risco - laudos)
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('OCUPACIONAL', 'INSALUBRIDADE', 'Laudo de Insalubridade', 'Avaliação de agentes insalubres', 'NR-15', false, false, 2500),
('OCUPACIONAL', 'PERICULOSIDADE', 'Laudo de Periculosidade', 'Avaliação de atividades perigosas', 'NR-16', false, false, 1800)

ON CONFLICT DO NOTHING;

-- CIPA
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('CIPA', 'IMPLANTA_CIPA', 'Implantação de CIPA', 'Constituição da Comissão', 'NR-05', false, false, 1200),
('CIPA', 'MEMBRO_CIPA', 'Membro CIPA', 'Treinamento de membro titular/suplente', 'NR-05', false, false, 350),
('CIPA', 'TREIN_CIPA', 'Treinamento CIPA', 'Capacitação da Comissão', 'NR-05', false, false, 2500)

ON CONFLICT DO NOTHING;

-- TREINAMENTOS (NRs obrigatórias)
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('TREINAMENTO', 'NR10', 'Treinamento NR-10', 'Segurança em eletricidade', 'NR-10', false, false, 350),
('TREINAMENTO', 'NR35', 'Treinamento NR-35', 'Trabalho em altura', 'NR-35', false, false, 350),
('TREINAMENTO', 'NR12', 'Treinamento NR-12', 'Segurança em máquinas', 'NR-12', false, false, 350),
('TREINAMENTO', 'NR18', 'Treinamento NR-18', 'Construção civil', 'NR-18', false, false, 450),
('TREINAMENTO', 'NR33', 'Treinamento NR-33', 'Espaço confinado', 'NR-33', false, false, 450),
('TREINAMENTO', 'NR06', 'Treinamento NR-06', 'Uso de EPIs', 'NR-06', false, false, 150),
('TREINAMENTO', 'NR01', 'Treinamento NR-01', 'Capacitação inicial em SST', 'NR-01', false, false, 150),
('TREINAMENTO', 'COMBATE_INCENDIO', 'Treinamento Combate a Incêndio', 'Brigada de incêndio', 'NR-23', false, false, 350)

ON CONFLICT DO NOTHING;

-- EMERGENCIAL
INSERT INTO public.servicos (categoria, codigo, titulo, descricao, nr_referencia, obrigatorio, inclui_plano, preco_base) VALUES
('EMERGENCIAL', 'PAE', 'Plano de Atendimento à Emergência', 'Plano de evacuação e resposta', 'NR-01', false, false, 1800),
('EMERGENCIAL', 'BRIGADA', 'Brigada de Incêndio', 'Equipe de combate a incêndio', 'NR-23', false, false, 2500)

ON CONFLICT DO NOTHING;

SELECT 'Serviços padrão inseridos com sucesso!' AS resultado;