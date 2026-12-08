# patches

`src/convertx/` is the adapted copy of `upstream/src/` at `v0.20.0`.
`0001-adapt-to-dopame.patch` is the full diff, with paths relative to the
upstream repository root.

Review or reproduce it:

```bash
# review the changes
diff -ru upstream/src src/convertx

# check that the patch applies to the pinned upstream
git clone upstream /tmp/convertx-upstream
git -C /tmp/convertx-upstream checkout v0.20.0
git -C /tmp/convertx-upstream apply --check -p1 patches/0001-adapt-to-dopame.patch

# the result equals the vendored tree
git -C /tmp/convertx-upstream apply -p1 patches/0001-adapt-to-dopame.patch
diff -r /tmp/convertx-upstream/src src/convertx
```

The build uses the vendored `src/convertx/` tree directly, so a fresh clone
builds without applying patches (and without network access to fetch tools).
