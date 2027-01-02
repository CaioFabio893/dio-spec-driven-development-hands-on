---
title: "Sonic the Hedgehog — schema do conhecimento"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Sonic the Hedgehog — schema do conhecimento

O conhecimento de Sonic the Hedgehog (1991, Mega Drive) tem seis tipos de página. Identificadores em inglês kebab-case; prosa em português.

## Tipos de página

| `type` | Pasta | Campos obrigatórios | Papel |
|---|---|---|---|
| `area` | `areas/` | `id`, `name`, `order`, `unlocks` | Zona |
| `level` | `levels/` | `id`, `name`, `area`, `kind`, `exits`, `prerequisites`, `rewards`, `boss` | Ato |
| `boss` | `bosses/` | `id`, `name`, `level`, `strategy`, `defeated-unlocks` | Chefe |
| `power-up` | `power-ups/` | `id`, `name`, `effect`, `recommended-for` | Item de monitor |
| `collectible` | `collectibles/` | `id`, `name`, `total`, `found-in` | O que se junta no jogo todo |
| `special-stage` | `special-stages/` | `id`, `name`, `total`, `requirement` | Fase especial |

`area` e `level` podem ter `hazard` e `hazard-tip`: o que mais tira vida ali e como passar.

## Convenções

- As saídas são `normal` e `giant-ring`. O anel gigante traz `requirement: 50-rings`.
- O destino `ending` é o final do jogo e não tem página.
- O gating do jogo não é caminho bloqueado: é oportunidade que acaba. Por isso `exits` e `total` precisam estar certos — a conta das esmeraldas sai deles.
- Toda página traz `sources`.
