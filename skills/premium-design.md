# Skill: AFA SST — Design System Limpo & Premium

## Filosofia
Design premium = **clareza, hierarquia e espaço**. O luxo está na simplicidade, não na decoração.
A cor da marca (`#b21212`) é um "accent cirúrgico": deve aparecer **somente** em botões de ação primária, badges de status, links clicáveis e ícones interativos. Nunca em fundos grandes, gradientes decorativos ou ornamentos visuais.

## 1. Regras Absolutas

### Proibido (lista de efeitos banidos)
- ❌ `linear-gradient` em textos (`.text-gradient`, `.text-grad`)
- ❌ `linear-gradient` em bordas (`.border-gradient`)
- ❌ Blobs/orbs decorativos (`.orb`, divs com blur e cor de fundo)
- ❌ `noise-overlay` / camada de ruído no body
- ❌ `card-tilt` / transformações 3D em cards
- ❌ `shimmer` / animações contínuas em botões
- ❌ `card-glow::before` / pseudo-elementos com gradiente
- ❌ Sombras exageradas no hover (`box-shadow: 0 20px 40px`)
- ❌ Hover com `translateY(-8px)` — máximo aceitável: `-2px`

### Permitido
- ✅ Transições suaves de `border-color` e `background` no hover (200–300ms)
- ✅ Fade-in sutil na entrada de conteúdo (`opacity 0→1, translateY 12px→0`)
- ✅ `backdrop-filter: blur()` no header fixo (glassmorphism discreto)
- ✅ `box-shadow: 0 1px 3px rgba(0,0,0,0.08)` em cards (sombra sutil)

## 2. Tokens de Cor (CSS Variables)

```css
:root {
    --bg:      #f8fafc;
    --card:    #ffffff;
    --elem:    #f1f5f9;
    --border:  #e2e8f0;
    --t1:      #0f172a;   /* texto principal */
    --t2:      #475569;   /* texto secundário */
    --t3:      #94a3b8;   /* texto muted */
    --brand:   #b21212;
    --brand-h: #9a0f0f;   /* hover — mais escuro, nunca mais claro */
}
html.dark {
    --bg:      #0a0a0a;
    --card:    #141414;
    --elem:    #1c1c1c;
    --border:  #262626;
    --t1:      #fafafa;
    --t2:      #a1a1aa;
    --t3:      #52525b;
    --brand:   #b21212;
    --brand-h: #d62929;   /* no dark o hover clareia */
}
```

## 3. Tailwind Config Padrão

```html
<script>
    tailwind.config = {
        darkMode: 'class',
        theme: {
            extend: {
                colors: {
                    'brand': { DEFAULT: '#b21212', hover: '#9a0f0f' },
                    'surface': {
                        base: 'var(--bg)',
                        card: 'var(--card)',
                        elem: 'var(--elem)',
                        border: 'var(--border)'
                    },
                    'content': {
                        primary: 'var(--t1)',
                        secondary: 'var(--t2)',
                        muted: 'var(--t3)'
                    }
                },
                fontFamily: {
                    display: ['Sora', 'sans-serif'],
                    body: ['Outfit', 'sans-serif']
                }
            }
        }
    }
</script>
```

## 4. Classes Utilitárias do Sistema

```css
/* Cards */
.card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 12px;
    transition: border-color 0.2s;
}
.card:hover {
    border-color: #b21212;
}

/* Inputs */
.input-field {
    background: var(--elem);
    border: 1px solid var(--border);
    color: var(--t1);
    padding: 10px 16px;
    border-radius: 10px;
    font-size: 14px;
    transition: border-color 0.2s;
}
.input-field:focus {
    border-color: #b21212;
    outline: none;
    box-shadow: 0 0 0 3px rgba(178,18,18,0.08);
}

/* Botão Primário */
.btn-primary {
    background: #b21212;
    color: #fff;
    font-weight: 700;
    border-radius: 10px;
    padding: 12px 24px;
    transition: background 0.2s;
}
.btn-primary:hover {
    background: var(--brand-h);
}

/* Botão Secundário */
.btn-secondary {
    background: var(--elem);
    border: 1px solid var(--border);
    color: var(--t1);
    font-weight: 700;
    border-radius: 10px;
    padding: 12px 24px;
    transition: border-color 0.2s;
}
.btn-secondary:hover {
    border-color: #b21212;
}

/* Glass header */
.glass {
    background: rgba(255,255,255,0.75);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
}
html.dark .glass {
    background: rgba(14,14,14,0.8);
}

/* Nav sidebar */
.nav-btn {
    border-left: 3px solid transparent;
    transition: all 0.2s;
}
.nav-btn:hover {
    background: var(--elem);
}
.active-nav {
    background: rgba(178,18,18,0.08) !important;
    color: #b21212 !important;
    border-left-color: #b21212 !important;
}

/* Hide scrollbar */
.hide-scroll::-webkit-scrollbar { display: none; }
.hide-scroll { -ms-overflow-style: none; scrollbar-width: none; }
```

## 5. Tipografia

| Uso | Fonte | Peso | Exemplo |
|---|---|---|---|
| Títulos / H1-H3 | Sora | 700-800 | `font-display font-bold` |
| Corpo / UI | Outfit | 400-500 | `font-body` |
| KPIs / Números | Sora | 800 | `text-4xl font-black tabular-nums` |
| Labels / Tags | Outfit | 700 | `text-xs font-bold uppercase tracking-wider` |

## 6. Uso da Cor Vermelha (#b21212)

| Contexto | Aceitável? |
|---|---|
| Fundo de botão primário | ✅ Sim |
| Texto de link / CTA | ✅ Sim |
| Badge / pill de status | ✅ Sim (fundo `rgba(178,18,18,0.08)`, texto `#b21212`) |
| Ícone interativo | ✅ Sim |
| Borda de card no hover | ✅ Sim (1px solid, apenas no `:hover`) |
| Fundo de card ou seção | ❌ Não |
| Gradiente decorativo | ❌ Não |
| Texto com gradient clip | ❌ Não |
| Shadow colorido | ❌ Não |

## 7. Animações

- **Entrada de cards:** `opacity: 0 → 1` + `translateY(12px → 0)`, `500ms`, `ease-out`
- **Stagger:** `animation-delay` de `50ms` entre elementos
- **Hover em cards:** apenas `border-color` muda, sem `transform`
## 8. Ícones e Emojis (Estritamente Phosphor Icons)

**É EXPRESSAMENTE PROIBIDO usar emojis do sistema (como 📊, 🏢, ✅, 📂, etc.) em qualquer lugar do layout ou menus.**
Emojis quebram o aspecto premium pois variam conforme o sistema operacional e têm cores divergentes.

### Regra
Use EXCLUSIVAMENTE a biblioteca "Phosphor Icons" via classe CSS.

* **Para menus principais e sidebars:** Use `ph-duotone` (ex: `class="ph-duotone ph-chart-line-up text-xl"`). O estilo duotone traz luxo e modernidade.
* **Para ações e ícones pequenos:** Use Phosphor regular ou bold (ex: `class="ph ph-check-circle"` ou `class="ph-bold ph-plus"`).

**Nunca use:**
`<span>📊</span> Dashboard`

**Use sempre:**
`<i class="ph-duotone ph-chart-line-up text-xl"></i> Dashboard`