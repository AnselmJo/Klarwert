# Klarwert – Architektur

## Schichtenmodell

```
┌─────────────────────────────────────────────┐
│  UI (React, feature-basierte Ordner)         │
│  features/{transaktionen,rechner,import,...}  │
├─────────────────────────────────────────────┤
│  Domänen-Logik  (src/lib/)                   │
│  money.ts · dates.ts · pipeline.ts           │
│  rechner/ · import/ · charts/               │
├─────────────────────────────────────────────┤
│  Repositories  (src/db/repositories/)        │
│  transactions · assets · rules · merchants   │
│  categories · contracts · settings · …      │
├─────────────────────────────────────────────┤
│  Datenbankschicht  (src/db/)                 │
│  migrate.ts · client.ts                     │
│  migrations/001…025_*.sql                   │
├─────────────────────────────────────────────┤
│  SQLite (Tauri plugin-sql, lokale Datei)     │
└─────────────────────────────────────────────┘
```

**Wo liegt Geschäftslogik?**
- Berechnungen (Steuer, FIRE, Zinseszins, Budgets): `src/lib/`
- Kategorisierungs-Pipeline: `src/lib/pipeline.ts`
- Importverarbeitung: `src/lib/import/`
- Repositories sind **nur Datenzugang** – kein Business-Logic darin

**Wo liegt sie nicht?**
- Nicht in React-Komponenten
- Nicht in Migrations-SQL (nur Schema, kein Logic)

---

## Datenfluss beim Import

```
Dateiauswahl (ImportWizard.tsx)
  → Profilerkennung (importProfiles.ts)
  → CSV/Excel-Parsing (csv.ts / read-excel-file)
  → Zod-Validierung (import/schema.ts)
  → runImport() – eine Transaktion
      ├── Zeilen schreiben (transactions)
      ├── Pipeline: pipeline.ts (Regeln → Merchant → Transfer → Verträge)
      └── Import-Log-Eintrag (importLogs)
```

**Transaktionsdisziplin (verbindlich):**
Jeder mehrschrittige Schreibvorgang nutzt `runInTransaction(fn)` aus `src/db/client.ts`.
Niemals manuelles `BEGIN`/`COMMIT` außerhalb dieser Funktion.

---

## i18n-Architektur

- **Framework:** `react-i18next` + `i18next`
- **Sprachen:** `de` (Default), `en`
- **Ressourcen:** `src/locales/{de,en}/{namespace}.json`
- **Namespaces:** je Feature (`rechner`, `transaktionen`, …); global: `app`
- **Typsicherheit:** `src/i18next.d.ts` mit `CustomTypeOptions`

**Trennlinie kuratiert/nutzereigen:**
- Einträge mit `is_builtin=1` (Kategorien, Händler) haben einen stabilen `template_key`
- Anzeigename wird zur Laufzeit über `t(template_key)` aufgelöst → übersetzbar
- Nutzereigene Einträge speichern den wörtlich eingegebenen Text, **werden nie übersetzt**
- Eigennamen (Rewe, Netflix, Amazon) bleiben unübersetzt – auch wenn kuratiert

Vollständiges Muster: `context/CLAUDE.md` → Abschnitt „i18n-Muster"

---

## Wichtige Architekturentscheidungen

→ Vollständige Begründungen: `docs/adr/`

| # | Entscheidung | Kurzfassung |
|---|---|---|
| 001 | Mehrwährungs-Schema, Einwährungs-UI | Schema jetzt, UI-Aggregation später |
| 002 | Keine FX-Umrechnung | Offline-Versprechen, keine Netzwerk-APIs |
| 003 | Kuratiert/Nutzereigen-Trennung bei Übersetzungen | Nutzerdaten sind unveränderlich |
| 004 | Generischer Kontoidentifikator | IBAN ist DE/EU-spezifisch |
| 005 | Deterministische Alias-Prioritätsordnung | Reproduzierbare Kategorisierung |
| 006 | Keine eigene Domain-Schicht | YAGNI; Repositories + lib/ reichen |
| 007 | Kein Laufzeit-Plugin-System | Offline-App, kein Extension-Punkt nötig |

---

## Schema-Freeze (ab Phase A)

Das Datenbankschema gilt nach Migration 025 als **stabil**.

Erlaubt:
- `ALTER TABLE … ADD COLUMN … DEFAULT …` (neue Spalten mit Default)
- neue Tabellen
- neue Indizes

Nicht ohne ausdrücklichen Anlass:
- Spalten umbenennen oder entfernen (Breaking Change für bestehende DBs)
- bestehende CHECK-Constraints ändern (erfordert Table-Rebuild)
- Tabellen-Rebuilds zentraler Tabellen (`transactions`, `assets`, `categories`)
