---
title: "Marble Zone Ato 2"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Marble Zone Ato 2

O ato 2 da **Marble Zone**.

## Saídas

- **Normal** → [Marble Zone Ato 3](marble-3.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Marble Zone](../areas/marble.md)
- **Antes**: [Marble Zone Ato 1](marble-1.md)

## Dados

```yaml
type: level
id: marble-2
name: Marble Zone Ato 2
area: marble
kind: main
exits:
  - kind: normal
    goes-to: marble-3
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [marble-1]
rewards: []
boss: false
```
