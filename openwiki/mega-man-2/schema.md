---
title: "Mega Man 2 — schema do conhecimento"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:06:50.152Z
sources:
  - id: openwiki-source-a28465510ea2af966ba69213
    resource: repo://knowledge/sources/mega-man-wiki-mm2-recorte.md
generated: { by: "opencode", at: "2027-01-02T00:06:50.152Z" }
---

# Mega Man 2 — schema do conhecimento

Um recorte de Mega Man 2 (1988, NES): quatro das oito fases iniciais. Existe para mostrar que um jogo sem ordem fixa cabe no mesmo motor.

| `type` | Pasta | Campos obrigatórios | Papel |
|---|---|---|---|
| `area` | `areas/` | `id`, `name`, `order`, `unlocks` | A tela de seleção |
| `level` | `levels/` | `id`, `name`, `area`, `kind`, `exits`, `prerequisites`, `rewards`, `boss` | Fase de um chefe; `rewards` é a arma |
| `boss` | `bosses/` | `id`, `name`, `level`, `weakness`, `strategy` | Robot Master |
| `power-up` | `power-ups/` | `id`, `name`, `effect`, `recommended-for` | Arma especial |

`weakness` lista só armas com página. A fraqueza que está fora do recorte fica na prosa.
