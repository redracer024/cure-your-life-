# Genre-11 editorial packages (recovered originals)

These four files are the **original** editorial packages the retained-title
import suite verifies per-pattern copy against. They previously existed only
under `~/Downloads`, so `tests/pattern-genre11-retained-title-import.ts` could
not run on any other checkout.

They were located on 2026-11-11 at:

```
/home/ni/Downloads/cure your life app/APP - Patterns/
  BodySignal_Hypochondriac_Editorial_Package.md
  BodySignal_Emotional_Manipulator_Editorial_Package.md
  BodySignal_Energy_Vampire_Editorial_Package.md
  BodySignal_User_Editorial_Package.md
```

and copied here byte-for-byte (no edits). The test now reads them from this
directory, so package-fidelity checks are reproducible without a personal
Downloads folder.

**Originals vs. imported copies.** These are sources, not app content. The
reader-facing manuscripts they produced live in
`content-import/pattern-handbooks/` (satire and recovery `.md` files with
frontmatter) and are the authority for what a reader sees. If a package and its
imported manuscript disagree, the manuscript is what ships; the package is
provenance.

The other editorial packages in that Downloads folder are not consumed by any
test, so they were not copied. A future package-fidelity suite should add its
package here the same way.
