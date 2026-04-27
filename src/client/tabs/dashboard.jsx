// ============================================
// DASHBOARD - Módulo do Dashboard do Cliente
// AFA SST Portal - Cliente Modular
// ============================================

import { supabase, empresaLogada } from '../supabase.js';

export async function carregarDashboard() {
    try {
        const dataEl = document.getElementById('dash-data-atual');
        if(dataEl) {
            dataEl.innerText = new Date().toLocaleDateString('pt-BR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        }

        // KPIs básicos
        const { data: status } = await supabase.from('vw_status_dashboard_cliente').select('*').eq('empresa_id', empresaLogada.id).single();
        
        if(status) {
            const vidasEl = document.getElementById('kpi-vidas');
            const asosEl = document.getElementById('kpi-asos');
            const kpiAlertasEl = document.getElementById('kpi-alertas');
            
            if(vidasEl) vidasEl.innerText = status.vidas_ativas || 0;
            if(asosEl) asosEl.innerText = status.asos_pendentes || 0;
            if(kpiAlertasEl) kpiAlertasEl.innerText = 0;
        }

        // Documentos PGR/PCMSO
        const { data: docs } = await supabase.from('documentos').select('*').eq('empresa_id', empresaLogada.id);
        
        const updateBeacon = (tipo, selector) => {
            const doc = docs?.find(d => d.tipo.toUpperCase().includes(tipo));
            const statusEl = document.getElementById(`beacon-${selector}-status`);
            const progressEl = document.getElementById(`beacon-${selector}-progress`);

            if(!statusEl || !progressEl) return;

            if(doc && doc.validade) {
                const validade = new Date(doc.validade);
                const hoje = new Date();
                const daysLeft = Math.ceil((validade - hoje) / (1000 * 60 * 60 * 24));
                
                if(daysLeft > 30) {
                    statusEl.innerText = `Vigente (${daysLeft}d)`;
                    statusEl.className = 'text-[10px] font-black uppercase mt-1 text-green-500';
                    progressEl.className = 'h-full bg-green-500';
                } else if(daysLeft > 0) {
                    statusEl.innerText = `Vence em ${daysLeft}d`;
                    statusEl.className = 'text-[10px] font-black uppercase mt-1 text-yellow-500';
                    progressEl.className = 'h-full bg-yellow-500';
                } else {
                    statusEl.innerText = 'Vencido';
                    statusEl.className = 'text-[10px] font-black uppercase mt-1 text-afa-brand';
                    progressEl.className = 'h-full bg-afa-brand';
                }
                progressEl.style.width = '100%';
            } else {
                statusEl.innerText = 'Não encontrado';
                statusEl.className = 'text-[10px] font-black uppercase mt-1 text-content-muted';
                progressEl.style.width = '0%';
            }
        };

        updateBeacon('PGR', 'pgr');
        updateBeacon('PCMSO', 'pcmso');

        // Alertas de ASO
        const { data: trabs } = await supabase.from('trabalhadores').select('id, asos(data_vencimento)').eq('empresa_id', empresaLogada.id).eq('status_vinculo', 'ativo');
        
        let examesPendentes = 0;
        if(trabs) {
            const hoje = new Date();
            const limite = new Date();
            limite.setDate(hoje.getDate() + 15);

            examesPendentes = trabs.filter(t => {
                const ultimo = t.asos?.sort((a,b) => new Date(b.data_vencimento) - new Date(a.data_vencimento))[0];
                if(!ultimo) return true;
                return new Date(ultimo.data_vencimento) <= limite;
            }).length;
        }

        const asosEl = document.getElementById('kpi-asos');
        const assoTextEl = document.getElementById('asso-alert-text');
        
        if(asosEl) {
            asosEl.innerText = examesPendentes;
            if(examesPendentes > 0) {
                asosEl.className = 'text-3xl font-black tracking-tighter text-afa-brand';
                if(assoTextEl) assoTextEl.innerText = 'pendentes';
                if(assoTextEl) assoTextEl.className = 'text-[9px] text-afa-brand mt-1';
            } else {
                asosEl.className = 'text-3xl font-black tracking-tighter';
                if(assoTextEl) assoTextEl.innerText = 'em dia';
                if(assoTextEl) assoTextEl.className = 'text-[9px] text-green-500 mt-1';
            }
        }

        await carregarServicosDashboard();
    } catch (err) {
        console.error("Erro dashboard:", err);
    }
}

async function carregarServicosDashboard() {
    const containerTem = document.getElementById('blindagem-tem');
    const containerPrecisa = document.getElementById('blindagem-precisa');
    const barra = document.getElementById('blindagem-barra');
    const score = document.getElementById('blindagem-score');
    
    if(!containerTem || !containerPrecisa || !barra || !score) return;

    try {
        const { data: catalogo } = await supabase.from('servicos').select('*').order('categoria');
        const { data: contratados } = await supabase.from('servicos_contratados')
            .select('*, servicos(titulo, codigo, nr_referencia)')
            .eq('empresa_id', empresaLogada.id)
            .eq('status', 'ativo');

        const scodigos = new Set(contratados?.map(c => c.servicos?.codigo) || []);
        const tem = catalogo?.filter(s => scodigos.has(s.codigo)) || [];
        const precisa = catalogo?.filter(s => s.obrigatorio && !scodigos.has(s.codigo)) || [];

        const totalObrigatorios = catalogo?.filter(s => s.obrigatorio).length || 1;
        const conforme = tem.filter(s => s.obrigatorio).length;
        const percent = Math.round((conforme / totalObrigatorios) * 100);

        if(percent < 50) {
            barra.className = 'h-full bg-afa-brand transition-all duration-1000';
            score.className = 'text-4xl font-black tracking-tighter';
        } else if(percent < 80) {
            barra.className = 'h-full bg-yellow-500 transition-all duration-1000';
            score.className = 'text-4xl font-black tracking-tighter';
        } else {
            barra.className = 'h-full bg-white transition-all duration-1000';
            score.className = 'text-4xl font-black tracking-tighter';
        }
        
        barra.style.width = `${percent}%`;
        score.innerText = `${percent}%`;

        if(tem.length === 0) {
            containerTem.innerHTML = `<p class="opacity-50 text-[9px]">Nenhum ativo</p>`;
        } else {
            containerTem.innerHTML = tem.slice(0,3).map(s => `
                <div class="flex items-center gap-2">
                    <i class="ph ph-check-circle text-green-500 text-xs"></i>
                    <span>${s.titulo}</span>
                </div>
            `).join('') + (tem.length > 3 ? `<p class="text-[8px] text-content-muted">+${tem.length - 3} mais...</p>` : '');
        }

        if(precisa.length === 0) {
            containerPrecisa.innerHTML = `<div class="flex items-center gap-2 text-green-500">
                <i class="ph ph-check-circle"></i>
                <span class="text-xs">Tudo em dia!</span>
            </div>`;
        } else {
            containerPrecisa.innerHTML = precisa.slice(0,3).map(s => `
                <div class="flex items-center gap-2 text-afa-brand">
                    <i class="ph ph-warning-circle text-xs"></i>
                    <span>${s.titulo}</span>
                </div>
            `).join('') + (precisa.length > 3 ? `<p class="text-[8px] text-afa-brand">+${precisa.length - 3} mais...</p>` : '');
        }
    } catch (err) {
        console.error("Erro blindagem:", err);
    }
}

window.carregarDashboard = carregarDashboard;
window.carregarServicosDashboard = carregarServicosDashboard;