---
title: "Marble Zone Ato 1"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Marble Zone Ato 1

O ato 1 da **Marble Zone**. O ritmo é lento. Empurre o bloco até o encaixe para acionar o botão e seguir pela masmorra.

## Saídas

- **Normal** → [Marble Zone Ato 2](marble-2.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Marble Zone](../areas/marble.md)
- **Antes**: [Green Hill Zone Ato 3](green-hill-3.md)

## Dados

```yaml
type: level
id: marble-1
name: Marble Zone Ato 1
area: marble
kind: main
exits:
  - kind: normal
    goes-to: marble-2
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [green-hill-3]
rewards: []
boss: false
```
