# Archival Research Workflow

`src/research/archival-research.mjs` implements automated subject extraction and license verification:

- **Fictional Projects:** Automatically flagged when fictional markers or `.local` / `.internal` domains appear, or when `--research` is omitted. Never fabricates real external citations; records every procedural environment/interface in `asset-registry.json` as `fictional-demonstration` or `simulated-interface`.
- **Real-World Projects (`--research`):** Queries Wikimedia Commons API for verified public-domain or CC-licensed images (`CC0`, `PD`, `CC BY`, `CC BY-SA`), downloads verified assets into `<project>/research_assets/`, and records `source_url`, `creator`, `publication_date`, `license`, `attribution`, and `verification_status`.

Never associate an unrelated person's photograph with a criminal accusation.
