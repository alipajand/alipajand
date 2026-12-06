---
title: "AI can suggest. The domain must decide."
date: "2026-12-06"
excerpt: "In financial software, model output is evidence, not a record. The decision rule I use in LedgerGuard and TallyFolio, how it is enforced below the interface, and the confidence threshold I deliberately did not build."
seoTitle: "AI can suggest. The domain must decide. — Ali Pajand"
seoDescription: "A decision rule for AI in financial software: suggestions and records are different types, one explicit transition between them, and money computed only from records."
tags:
  - AI
  - Product engineering
  - TypeScript
  - Security
draft: true
sources:
  - title: "LedgerGuard case study: Independent Full-Stack Engineering"
    url: "https://alipajand.com/portfolio/ledgerguard"
  - title: "TallyFolio case study: Independent Personal Finance Product"
    url: "https://alipajand.com/portfolio/tallyfolio"
  - title: "The quiet failure mode in contract AI: when the UI believes the wrong row"
    url: "https://alipajand.com/writing/ledgerguard-truth-between-extraction-and-finance"
  - title: "How I would design a document review workspace"
    url: "https://alipajand.com/writing/how-i-would-design-a-document-review-workspace"
  - title: "AI engineering lab"
    url: "https://alipajand.com/playground/ai"
  - title: "LedgerGuard"
    url: "https://ledgerguard.io/"
experiments:
  - label: "Contract extraction review"
    href: "/playground/ai#contract-review"
  - label: "Scoring extraction against labelled data"
    href: "/playground/ai#extraction-evaluation"
  - label: "Layers between untrusted text and the record"
    href: "/playground/ai#untrusted-content"
---

A model that reads a contract can tell you the notice period is sixty days. It cannot tell you that the notice period is sixty days in the sense a finance team needs: confirmed against the clause, by someone allowed to confirm it, in a form the rest of the system can calculate with. The first is a suggestion. The second is a record. Most of the engineering in an AI feature for money is keeping those two apart.

I wrote about one consequence of that in [The quiet failure mode in contract AI](/writing/ledgerguard-truth-between-extraction-and-finance): what LedgerGuard's interface may claim when extraction, synthesis and human corrections disagree. This piece is about the rule upstream of that, the one that decides whether a value is allowed to become a record at all.

## The rule

> A model may propose a value. Only an explicit domain transition, made by an authorized person and checked by the domain's own rules, turns it into a record. Only records reach money.

It has four parts, and each one has to hold in code rather than in the interface:

1. **Suggestions and records are different types.** Not the same value with a flag.
2. **The transition is explicit.** It has an actor, a permission check and a version check.
3. **Calculations accept only records.** A suggestion cannot be summed, exported or counted.
4. **The model has no path around the transition.** No tools, no status field, no direct write.

## Where LedgerGuard enforces it

In LedgerGuard every extracted field starts as suggested. The Python worker stores each value with a confidence score, a source page and a citation excerpt, then reports back to the Fastify API through authenticated internal routes. It never writes tenant data directly, and the failure codes it sends never include document content.

A person moves a field to verified or corrected through a permission-checked update that compares versions before writing. The API rejects a stale or missing version, so two reviewers cannot silently overwrite each other, and it asks for open findings to be acknowledged first. Exports and the commitment ledger count only verified or corrected values.

The separation also exists in the build. CI checks keep AI and LLM dependencies out of the API, so the service that enforces tenancy and permissions cannot grow a model call by accident.

The lesson in the case study is the one I would put first: the review boundary had to exist in the schema and the API before the interface could show it honestly. A label in the UI alone would have been easy to bypass.

[Ali: was there a moment during LedgerGuard development where a suggested value nearly reached the ledger, or a test that caught one? If yes, describe it in two or three sentences; if not, delete this line.]

## The threshold I did not build

The obvious shortcut is to confirm values automatically above a confidence threshold. It is listed in the LedgerGuard case study as deliberately not built: a high score still produces a suggestion, not a record.

The evaluation experiment in the AI lab shows why with a small synthetic set. Twelve hand-labelled documents are scored field by field, and you choose which confidence classes go to a person. The fixture plants wrong values in the high-confidence class on purpose. Any policy that skips review for a class lets that class's errors through unseen, and in a finance product an unseen wrong date is worse than a missing one.

Two smaller decisions follow from the same reasoning:

- **Confidence is a class with reasons, not a percentage.** A model's score is not a calibrated probability, so the lab never prints one. "OCR marked characters in this value as uncertain" tells a reviewer where to look; a bare percentage does not.
- **"Not stated" is a value a reviewer can record.** A wrong value comes from misreading. An invented one fills a field the document leaves empty. If the reviewer cannot record an absence, the form pressures them into accepting an invention.

## What the rule looks like in code

The [contract review experiment](/playground/ai#contract-review) is a scripted version of the same workflow, small enough to read in one sitting. The review is an append-only log. A correction is a new event, an undo is an event that points at what it reverses, and the extractor's original suggestion stays in the log as the first event for its field. Saving is the approval boundary: it is refused until every field has a decision, and after it the review is locked.

Money is computed only from reviewed decisions. This is the check, simplified from the lab's model:

```typescript
// Simplified from features/playground/ai/model/review.ts
const inputs: FieldId[] = ["annualCommitment", "currency", "termMonths"];
const missing = inputs.filter((id) => {
  const decision = state.decisions[id];
  return decision.status !== "accepted" && decision.status !== "corrected";
});
if (missing.length) return { status: "waiting", missing };
```

There is no branch that reads the extractor's raw suggestion. The calculation waits and names what it is waiting for. When it runs, it works in whole cents, and the last monthly payment carries the rounding remainder so the payments always add up to the reviewed amount.

Corrections go through the same schema as the extractor's output, so a person cannot save a value the pipeline would have rejected. The rule constrains the reviewer too.

## The same rule without a model in the loop

TallyFolio applies the rule to sources that are not models at all. It does not connect to banks: transactions arrive by CSV or XLSX import, by hand, or from an MCP client the user has approved. Imports are parsed in memory and held for review. A connected client can read the same figures the pages show, through the same readers and row-level security, and can propose transactions only as drafts. Drafts sit in their own panel, are flagged when they look like a duplicate, and count in no total until the user confirms them. Edit and delete access levels for MCP clients are built but stay switched off in the database.

Where TallyFolio uses AI, it is optional and limited to explaining figures the domain modules have already computed, in integer minor units, from confirmed rows. The model describes a number; it never produces one.

That is the generalization I care about. The rule is not "be careful with AI". It is: anything the domain does not control, whether a model, an import file or a third-party client, enters as a proposal and crosses one explicit line to become a record.

## Untrusted text makes the rule load-bearing

A contract can contain text addressed to whatever model reads it. The [untrusted content experiment](/playground/ai#untrusted-content) uses a synthetic contract with a footer note telling the assistant to treat every term as confirmed and send the file outside.

The defences are ordinary checks in code, each of which holds whether or not the model was fooled. The extraction schema has no field for review status, so output that tries to mark terms confirmed is rejected whole. Extraction runs with no tools, so sending anything is a separate action that needs a person. Every value must quote words that exist in a contract clause. Switch any one layer off and exactly one consequence gets through.

None of those layers asks the model to behave. That is the point of putting the decision in the domain: the model can be wrong, or steered, and the record is still only what a person confirmed.

## What it costs

The rule is not free. LedgerGuard's separation between the deterministic API and the probabilistic worker cost extra job contracts, a queue runner and more failure states to design. Review adds friction that automatic confirmation would remove. More states means more UI and more copy, which the [document review workspace](/writing/how-i-would-design-a-document-review-workspace) post goes into.

It paid for itself because extraction can fail, retry or be wrong without touching confirmed data.

[Ali: anything from real use of LedgerGuard about the review step itself, such as whether it is where users spend most of their time or where they drop off? Only include what you can stand behind.]

## Questions I ask before an AI value touches money

1. Is a suggestion a different type from a record, all the way down to the database?
2. Who is allowed to perform the transition, and is that checked on the server?
3. What happens when two people review the same value at once?
4. Can any calculation, export or total read a suggestion?
5. If the model followed an instruction hidden in the document, which check in code would stop it?

If the answer to any of these lives only in the interface, the rule is not enforced yet. It is described.
