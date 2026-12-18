# Quality Checklist Reference

Every documentary run verifies:

1. **Stream Compliance:** `1920x1080`, `16:9`, `25 fps`, `h264`, `yuv420p`, `aac`, `48000 Hz`, fast-start MP4.
2. **Visual Integrity (`src/quality/image-analysis.mjs`):**
   - Zero unintended black segments (`blackdetect`)
   - Zero accidental frozen frames (`SSIM >= 0.9994` & `dHash === 0`)
   - Zero unintended repeated shot compositions across separate beats (`SSIM >= 0.85` or `dHash <= 6`)
   - No scanlines over browser UI, redacted documents, evidence comparisons, or archival photos
3. **Audio Mastering (`src/audio/mix-master.mjs`):**
   - Integrated loudness near `-14 LUFS`
   - True peak `<= -1.0 dBTP`
4. **Publishing Readiness:** 3 thumbnail concepts (`A`, `B`, `C`) + `recommended.jpg`, `youtube-package.md`, and `pre-publish-checklist.md`.
