-- Views para Dashboard Admin AFA

-- View: Faturamento por Ramo
CREATE OR REPLACE VIEW vw_faturamento_por_ramo AS
SELECT 
    e.ramo,
    SUM(f.valor) AS faturamento_total
FROM empresas e
LEFT JOIN financeiro f ON f.empresa_id = e.id AND f.status = 'pago'
GROUP BY e.ramo;

-- View: MRR Mensal
CREATE OR REPLACE VIEW vw_mrr_mensal AS
SELECT 
    TO_CHAR(f.data_pagamento, 'YYYY-MM') AS mes,
    SUM(f.valor) AS valor
FROM financeiro f
WHERE f.status = 'pago'
GROUP BY TO_CHAR(f.data_pagamento, 'YYYY-MM')
ORDER BY mes;

-- View: Movimentações Mensal
CREATE OR REPLACE VIEW vw_movimentacoes_mensal AS
SELECT 
    TO_CHAR(t.data_admissao, 'YYYY-MM') AS mes,
    COUNT(CASE WHEN t.data_demissao IS NULL THEN 1 END) AS admissao,
    COUNT(CASE WHEN t.data_demissao IS NOT NULL THEN 1 END) AS demissao
FROM trabalhadores t
WHERE t.data_admissao >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months')
GROUP BY TO_CHAR(t.data_admissao, 'YYYY-MM')
ORDER BY mes;

-- View: Top Clientes por Faturamento
CREATE OR REPLACE VIEW vw_top_clientes AS
SELECT 
    e.nome_fantasia AS empresa,
    COALESCE(SUM(f.valor), 0) AS faturamento
FROM empresas e
LEFT JOIN financeiro f ON f.empresa_id = e.id AND f.status = 'pago'
GROUP BY e.id, e.nome_fantasia
ORDER BY faturamento DESC
LIMIT 10;
